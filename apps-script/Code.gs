/**
 * 名片會面紀錄 — AI 轉送程式（Google Apps Script）
 *
 * 作用：保管 Claude API 金鑰，只替「您本人、從本 App 登入」的請求轉送給 Claude。
 * 指令碼屬性（專案設定 → 指令碼屬性）需設定：
 *   ANTHROPIC_API_KEY  Claude Console 建立的 API 金鑰（只放這裡）
 *   OWNER_EMAIL        您的 Google 帳號，例如 jule.kuo@gmail.com
 *   CLIENT_ID          App 的 Google OAuth 用戶端 ID
 *   MODEL              （選填）預設 claude-haiku-5-5
 * 部署：部署 → 新增部署作業 → 網頁應用程式；執行身分「我」，存取權「所有人」。
 * 「所有人」只代表網址可被呼叫；每次請求都會向 Google 驗證登入權杖，不是您本人一律拒絕。
 */

const SCRIPT_VERSION = '2.7.0';
const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2026-10-21';

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'bad_request' });
  }
  try {
    const who = verify_(body.token);
    if (body.action === 'ping') {
      return json_({ ok: true, email: who, model: model_(), keySet: !!prop_('ANTHROPIC_API_KEY'), version: SCRIPT_VERSION, scriptId: ScriptApp.getScriptId() });
    }
    if (body.action === 'scanCard') {
      return json_({ ok: true, result: scanCard_(body.image, body.mode) });
    }
    if (body.action === 'scanDocs') {
      return json_({ ok: true, result: scanDocs_(body.files, body.today) });
    }
    if (body.action === 'summarize') {
      return json_({ ok: true, result: summarize_(body.text, body.context, body.files) });
    }
    if (body.action === 'scanPerson') {
      return json_({ ok: true, result: scanPerson_(body.image) });
    }
    if (body.action === 'research') {
      return json_({ ok: true, result: research_(body.person || {}, body.today) });
    }
    return json_({ ok: false, error: 'unknown_action', version: SCRIPT_VERSION });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return json_({ ok: true, service: '名片會面紀錄 AI 轉送', version: SCRIPT_VERSION });
}

/* ---------- 身分驗證 ---------- */

function verify_(token) {
  if (!token) throw new Error('not_signed_in');
  const cache = CacheService.getScriptCache();
  const key = 'tk_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  const hit = cache.get(key);
  if (hit) return hit;
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' +
    encodeURIComponent(token), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('token_invalid');
  const info = JSON.parse(res.getContentText());
  const clientId = prop_('CLIENT_ID');
  const owner = String(prop_('OWNER_EMAIL') || '').toLowerCase();
  if (!clientId || !owner) throw new Error('script_not_configured');
  if (info.aud !== clientId && info.azp !== clientId) throw new Error('wrong_app');
  if (String(info.email || '').toLowerCase() !== owner) throw new Error('not_owner');
  const ttl = Math.min(300, Math.max(0, Number(info.expires_in) - 30));
  if (ttl > 0) cache.put(key, info.email, ttl);
  return info.email;
}

/* ---------- 名片辨識 ---------- */

const CARD_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['cards'],
  properties: {
    cards: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['box', 'rotation', 'side', 'name', 'name_en', 'company', 'department', 'title',
          'phones', 'emails', 'address', 'website', 'other'],
        properties: {
          box: {
            type: 'object', additionalProperties: false,
            required: ['x', 'y', 'width', 'height'],
            properties: { x: { type: 'integer' }, y: { type: 'integer' },
              width: { type: 'integer' }, height: { type: 'integer' } }
          },
          rotation: { type: 'string', enum: ['0', '90', '180', '270'] },
          side: { type: 'string', enum: ['front', 'back', 'unknown'] },
          name: { type: 'string' },
          name_en: { type: 'string' },
          company: { type: 'string' },
          department: { type: 'string' },
          title: { type: 'string' },
          phones: {
            type: 'array',
            items: {
              type: 'object', additionalProperties: false,
              required: ['label', 'number'],
              properties: { label: { type: 'string', enum: ['mobile', 'work', 'fax', 'home', 'other'] },
                number: { type: 'string' } }
            }
          },
          emails: { type: 'array', items: { type: 'string' } },
          address: { type: 'string' },
          website: { type: 'string' },
          other: { type: 'string' }
        }
      }
    }
  }
};

const CARD_PROMPT = [
  '這張照片裡有一張或多張名片（多數為台灣的中文名片，可能中英混排、直式或橫式）。',
  '請找出照片中每一張完整可辨識的名片，逐張讀出欄位：',
  '- box：該張名片在照片中的位置，以照片左上角為原點的像素座標（x, y, width, height），框住整張名片。',
  '- rotation：把這張名片裁切下來後，要順時針轉幾度（0、90、180、270），名片上的文字才會字頭朝上、可以正常閱讀。',
  '  直式中文名片的文字由上往下排，字頭朝上即為正確方向。',
  '- side：front 為有姓名的主要面，back 為反面（常見英文版或公司介紹），無法判斷填 unknown。',
  '- name：中文姓名（不含職稱）；name_en：英文姓名。',
  '- company：單位或公司全名；department：部門、科室；title：職稱，多個職稱用「、」分隔。',
  '- phones：每個號碼一筆，label 用 mobile（手機）、work（市話、分機）、fax（傳真）、home、other；',
  '  number 保留名片上的寫法，含分機（例如 04-2228-9111 #12345）。',
  '- emails、address、website：照抄；other：其他值得保存的資訊（LINE ID、統編等），沒有就空字串。',
  '看不清楚或沒有的欄位填空字串，不要猜測。文字一律保留原本的繁體或英文，不要翻譯。'
].join('\n');

const BACK_PROMPT = '這是一張名片的反面（使用者已確認是反面）。照同樣規則讀出欄位，只回傳一張名片，side 填 back。';

function scanCard_(image, mode) {
  if (!image || !image.data) throw new Error('no_image');
  const req = {
    model: model_(),
    max_tokens: 8000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: CARD_SCHEMA } },
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: image.mediaType || 'image/jpeg', data: image.data } },
        { type: 'text', text: CARD_PROMPT + (mode === 'back' ? '\n' + BACK_PROMPT : '') }
      ]
    }]
  };
  const data = callClaude_(req);
  if (data.stop_reason === 'refusal') throw new Error('ai_refused');
  if (data.stop_reason === 'max_tokens') throw new Error('ai_truncated');
  const text = (data.content || []).filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; }).join('');
  const parsed = JSON.parse(text);
  parsed.usage = data.usage;
  parsed.model = data.model;
  return parsed;
}

/* ---------- 會面內容整理重點 ---------- */

function summarize_(text, context, files) {
  files = (files || []).filter(function (f) { return f && f.data; }).slice(0, 8);
  text = String(text || '').trim();
  if (!text && !files.length) throw new Error('no_text');
  const prompt = [
    '以下是一次會面的紀錄：使用者用手機語音輸入的談話內容（可能有錯字、同音字或口語贅詞），' +
      (files.length ? '以及會面附上的照片或文件（例如簡報、名片、現場照片、會議資料）。' : '沒有附件。'),
    context ? '會面資訊：' + context : '',
    '請用繁體中文整理，格式固定如下（沒有內容的段落整段省略）：',
    '重點',
    '・3～8 點，每點一句話',
    '人：出現的人物與其單位、職稱、角色',
    '事：討論或處理的事項、案件名稱',
    '時：提到的日期、期限、時程',
    '地：提到的地點、地址、地號、案場',
    '物：提到的文件、物品、金額、數量、規格',
    '待辦：誰要在何時做什麼，一行一件，用「・」開頭',
    '規則：保留人名、單位、數字、金額、日期與地點；明顯的語音辨識錯字可依上下文與附件修正；',
    '附件中的重要資訊要併入對應段落；不要加入原文與附件都沒有的推測。只輸出上述內容，不要加標題或說明。',
    '',
    '談話內容：',
    text || '（沒有文字，請只依附件整理）'
  ].filter(function (x) { return x !== ''; }).join('\n');
  const content = files.map(function (f) {
    if (f.mediaType === 'application/pdf') {
      return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: f.data }, title: f.name || '附件' };
    }
    return { type: 'image', source: { type: 'base64', media_type: f.mediaType || 'image/jpeg', data: f.data } };
  });
  content.push({ type: 'text', text: prompt });
  const data = callClaude_({
    model: model_(),
    max_tokens: 6000,
    output_config: { effort: 'low' },
    messages: [{ role: 'user', content: content }]
  });
  if (data.stop_reason === 'refusal') throw new Error('ai_refused');
  return {
    text: (data.content || []).filter(function (b) { return b.type === 'text'; })
      .map(function (b) { return b.text; }).join('').trim(),
    usage: data.usage
  };
}

/* ---------- 文件、截圖 → 會面紀錄 ---------- */

const DOC_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['meetings', 'transcripts'],
  properties: {
    meetings: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['files', 'doc_type', 'date', 'time', 'duration_min', 'place', 'topic', 'people', 'matters', 'summary'],
        properties: {
          files: { type: 'array', items: { type: 'integer' } },
          doc_type: { type: 'string', enum: ['公文', '會議資料', '簽到表', 'LINE訊息', '陳情案件', '其他'] },
          date: { type: 'string' },
          time: { type: 'string' },
          duration_min: { type: 'integer' },
          place: { type: 'string' },
          topic: { type: 'string' },
          people: {
            type: 'array',
            items: {
              type: 'object', additionalProperties: false, required: ['name', 'org', 'title', 'role'],
              properties: { name: { type: 'string' }, org: { type: 'string' }, title: { type: 'string' },
                role: { type: 'string', enum: ['陳情人', '民意代表', '議員助理', '長官', '承辦', '出席', '其他'] } }
            }
          },
          matters: {
            type: 'array',
            items: {
              type: 'object', additionalProperties: false, required: ['name', 'type', 'case_no'],
              properties: { name: { type: 'string' }, case_no: { type: 'string' },
                type: { type: 'string', enum: ['專案／事件', '單位', '委員會／小組', '其他'] } }
            }
          },
          summary: { type: 'string' }
        }
      }
    },
    transcripts: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['file', 'text'],
        properties: { file: { type: 'integer' }, text: { type: 'string' } } }
    }
  }
};

const DOC_PROMPT = [
  '使用者是都市發展局的承辦人員，用這些檔案建立「會面紀錄」。檔案可能是：',
  '・公文（來文、簽、會簽、開會通知單），注意發文字號、主旨、說明、會議時間地點、出席單位與人員、期限。',
  '・會議資料（議程、簽到表、會議紀錄、簡報）。',
  '・LINE 對話截圖或轉傳的訊息、照片、PDF。常見情境：民眾違規被通知陳述意見或被開單後，',
  '  向議員服務處陳情，議員或助理要求都發局派員到服務處或議員研究室協助討論；',
  '  或長官要求到他辦公室討論某個個案或公文的會商會議。',
  '',
  '請找出檔案中的每一次「會面」（已發生或已約定的會議、會商、會勘、陳情說明、拜訪），一次會面一筆：',
  '・一個檔案可能有多次會面，一次會面也可能跨多個檔案；files 填相關檔案的編號（從 1 起算）。',
  '・如果某個檔案沒有明確的會面，但內容是一個需要處理的案件，仍建立一筆，日期時間留空字串，讓使用者補。',
  '・date 用西元 YYYY-MM-DD（民國年加 1911；訊息只有月日時，依今天日期推斷年份）；time 用 24 小時 HH:MM；不知道就空字串。',
  '・duration_min：寫明的時長或起訖時間換算，不知道填 0。',
  '・place：會面地點（例如某議員服務處、研究室、某長官辦公室、會議室、現場地址）。',
  '・topic：一句話主題，例如「林議員服務處陳情：王○○違規使用案」「副市長室會商：某公文」。',
  '・people：會面的對象，不含使用者本人。name 只放姓名（不含職稱）；看不出姓名只有職稱時，name 放職稱加單位，例如「林議員助理」。',
  '  role：陳情人、民意代表、議員助理、長官、承辦、出席、其他。',
  '・matters：相關的案件或專案，name 用簡短好辨識的名稱（例如「王○○違規使用陳情案」），case_no 放文號、案號、地號或罰單號，沒有就空字串。',
  '・summary：繁體中文，格式：',
  '  重點（・開頭，3～6 點）',
  '  人：…  事：…  時：…  地：…  物：…（沒有的省略）',
  '  待辦：誰在何時要做什麼（・開頭）',
  '',
  'transcripts：每個檔案一筆，逐字轉出檔案上的文字（LINE 對話保留「發話者：內容」與時間），',
  '每個檔案最多約 1500 字，超過時保留最重要的部分。',
  '同一個案件的不同檔案（例如 LINE 對話與相關公文）要歸到同一個 matter，並把公文的文號、地址、當事人一併寫進該次會面的 summary。',
  '公文上的期限（例如陳述意見期限、改善期限）寫進「待辦」並註明日期。',
  '檢查日期合理性：日期是週六、週日或國定假日，或與對話內容矛盾（例如有人質疑時間寫錯），在 summary 第一行寫「⚠ 待確認：」說明原因。',
  '看不清楚的字不要猜，用「○」代替。不要加入檔案中沒有的資訊。'
].join('\n');

function scanDocs_(files, today) {
  files = (files || []).filter(function (f) { return f && f.data; }).slice(0, 8);
  if (!files.length) throw new Error('no_image');
  const content = [];
  files.forEach(function (f, i) {
    content.push({ type: 'text', text: '【檔案 ' + (i + 1) + '：' + (f.name || '') + '】' });
    if (f.mediaType === 'application/pdf') {
      content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: f.data } });
    } else {
      content.push({ type: 'image', source: { type: 'base64', media_type: f.mediaType || 'image/jpeg', data: f.data } });
    }
  });
  content.push({ type: 'text', text: '今天是 ' + (today || '') + '。\n' + DOC_PROMPT });
  const data = callClaude_({
    model: model_(),
    max_tokens: 16000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: DOC_SCHEMA } },
    messages: [{ role: 'user', content: content }]
  });
  if (data.stop_reason === 'refusal') throw new Error('ai_refused');
  if (data.stop_reason === 'max_tokens') throw new Error('ai_truncated');
  const text = (data.content || []).filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; }).join('');
  const parsed = JSON.parse(text);
  parsed.usage = data.usage;
  parsed.model = data.model;
  return parsed;
}

/* ---------- 從照片讀出人名（名牌、海報、議程、名單、新聞截圖） ---------- */

const PERSON_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['people'],
  properties: {
    people: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['name', 'org', 'title', 'note'],
        properties: { name: { type: 'string' }, org: { type: 'string' }, title: { type: 'string' }, note: { type: 'string' } }
      }
    }
  }
};

function scanPerson_(image) {
  if (!image || !image.data) throw new Error('no_image');
  const data = callClaude_({
    model: model_(), max_tokens: 4000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: PERSON_SCHEMA } },
    messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: image.mediaType || 'image/jpeg', data: image.data } },
      { type: 'text', text: '請讀出照片中「以文字寫出」的人名，以及同一處寫的單位、職稱（例如名牌、桌牌、海報、議程、簽到表、名單、新聞或網頁截圖）。' +
        '只依照片上的文字，不要依長相辨認或猜測任何人是誰；照片上沒有寫出的人名就不要列。note 寫這個人名出現在哪裡（例如「桌牌」「議程第2項」）。繁體中文。' }
    ] }]
  });
  if (data.stop_reason === 'refusal') throw new Error('ai_refused');
  return JSON.parse((data.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join(''));
}

/* ---------- 網路蒐集人物資訊 ---------- */

const WEB_PROMPT = [
  '請用網路搜尋，查這個人目前公開的職務與近況，並整理學歷、經歷。',
  '這是公務聯繫用的名片與人脈紀錄（使用者是臺中市政府都市發展局同仁），對象多為議員、議員助理、公務員、建築師、技師、業者、學者等。',
  '規則：',
  '1. 先確認是不是同一個人：比對姓名與單位、職稱。同名的人很多，對不上就說「可能不是同一人」，不要把別人的資料算進來。',
  '2. 只蒐集與公開職務、專業相關的資訊：現職、職務異動、學歷、經歷、專長、公開發言、新聞報導、得獎、著作、所屬單位的公開資訊。',
  '   不要蒐集住家地址、私人電話、家人、健康、財務、身分證字號等私人資料。',
  '   聯絡方式只收公開的公務聯絡資訊：辦公室、服務處、公司的電話、傳真、公務 Email、辦公地址、官方網站。',
  '3. 「最新資訊」以近兩年為主，最新的在前，每則都要有日期（不確定就寫大約年月）與來源網址。',
  '4. 只寫搜尋結果裡看得到的內容，不要推測；不確定的加註「待確認」。',
  '5. 生日：只採用官方簡介、議會或機關網站、維基百科、正式報導等公開來源明載的出生日期（只有年份就只寫年份），並記下來源網址；找不到就留空，不要推算。',
  '6. 處事風格側寫：從公開言行找具體事例，例如質詢或發言的重點與語氣、關注的議題、處理陳情或爭議的方式、合作對象、媒體形容。',
  '   每一點都要有事例與來源；不要做心理診斷，不要評論宗教、性傾向、健康、家庭等私人面向。事例不足三則就說資訊不足。',
  '7. 社群帳號（Facebook、Instagram、Threads，及 X、LinkedIn、YouTube）：只收確定是本人「公開」經營的帳號或粉絲專頁，',
  '   例如官方網站、機關或議會頁面、新聞報導連結到的帳號，或帳號名稱與簡介明確寫出相同姓名與職稱。只憑同名就對上的不要收；找不到或無法確認就不填。',
  '   一般民眾的私人帳號不要收。',
  '8. 全部用繁體中文；人名、單位名照原文。'
].join('\n');

const WEB_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'org', 'title', 'social', 'match', 'match_note', 'summary', 'current', 'birthday', 'profile', 'news', 'education', 'experience', 'sources'],
  properties: {
    name: { type: 'string' },
    org: { type: 'string' },
    title: { type: 'string' },
    contact: {
      type: 'object', additionalProperties: false,
      required: ['phones', 'emails', 'address', 'website'],
      properties: {
        phones: {
          type: 'array',
          items: {
            type: 'object', additionalProperties: false,
            required: ['label', 'number'],
            properties: { label: { type: 'string', enum: ['work', 'fax', 'mobile', 'other'] }, number: { type: 'string' } }
          }
        },
        emails: { type: 'array', items: { type: 'string' } },
        address: { type: 'string' },
        website: { type: 'string' }
      }
    },
    social: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['platform', 'account', 'url', 'note'],
        properties: {
          platform: { type: 'string', enum: ['Facebook', 'Instagram', 'Threads', 'X', 'LinkedIn', 'YouTube', '其他'] },
          account: { type: 'string' }, url: { type: 'string' }, note: { type: 'string' }
        }
      }
    },
    birthday: {
      type: 'object', additionalProperties: false,
      required: ['date', 'url'],
      properties: { date: { type: 'string' }, url: { type: 'string' } }
    },
    profile: {
      type: 'object', additionalProperties: false,
      required: ['enough', 'summary', 'traits', 'tips'],
      properties: {
        enough: { type: 'boolean' },
        summary: { type: 'string' },
        traits: {
          type: 'array',
          items: {
            type: 'object', additionalProperties: false,
            required: ['trait', 'evidence', 'url'],
            properties: { trait: { type: 'string' }, evidence: { type: 'string' }, url: { type: 'string' } }
          }
        },
        tips: { type: 'array', items: { type: 'string' } }
      }
    },
    match: { type: 'string', enum: ['高', '中', '低', '查無資料'] },
    match_note: { type: 'string' },
    summary: { type: 'string' },
    current: { type: 'string' },
    news: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['date', 'title', 'text', 'url'],
        properties: { date: { type: 'string' }, title: { type: 'string' }, text: { type: 'string' }, url: { type: 'string' } }
      }
    },
    education: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['period', 'text'],
        properties: { period: { type: 'string' }, text: { type: 'string' } }
      }
    },
    experience: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['period', 'text'],
        properties: { period: { type: 'string' }, text: { type: 'string' } }
      }
    },
    sources: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['title', 'url'],
        properties: { title: { type: 'string' }, url: { type: 'string' } }
      }
    }
  }
};

function research_(p, today) {
  const name = String(p.name || p.name_en || p.query || '').trim();
  if (!name) throw new Error('no_name');
  const who = [
    '姓名：' + name + (p.name_en && p.name_en !== name ? '（' + p.name_en + '）' : ''),
    p.query ? '使用者輸入的查詢描述：' + String(p.query).slice(0, 300) : '',
    p.org ? '單位：' + p.org : '',
    p.title ? '職稱：' + p.title : '',
    p.hints ? '其他線索：' + String(p.hints).slice(0, 1000) : '',
    p.known ? '已知學經歷：\n' + String(p.known).slice(0, 2000) : '',
    p.last ? '上次查詢（' + (p.lastAt || '') + '）摘要：' + String(p.last).slice(0, 1000) + '\n這次請著重上次之後的新消息。' : ''
  ].filter(function (x) { return x; }).join('\n');
  const tools = [{ type: 'web_search_20260318', name: 'web_search', max_uses: 7,
    user_location: { type: 'approximate', country: 'TW', timezone: 'Asia/Taipei' } }];
  const messages = [{ role: 'user', content: '今天是 ' + (today || '') + '。\n' + WEB_PROMPT + '\n\n查詢對象：\n' + who +
    '\n\n請先搜尋（現職與近況、公開的辦公室或服務處聯絡方式、學經歷、公開簡介中的生日、能看出處事風格的發言或事例、本人公開的 Facebook／Instagram／Threads 等社群帳號），再用條列寫出你找到的內容，每點附上來源網址。' }];
  // 第一步：讓 Claude 搜尋並寫出整理（伺服器端工具，可能要接續 pause_turn）
  let data, found = [], notes = [], searches = 0;
  for (let i = 0; i < 4; i++) {
    data = callClaude_({ model: model_(), max_tokens: 8000, output_config: { effort: 'low' }, tools: tools, messages: messages });
    const st = data.usage && data.usage.server_tool_use;
    searches += (st && st.web_search_requests) || 0;
    (data.content || []).forEach(function (b) {
      if (b.type === 'text') notes.push(b.text);
      if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
        b.content.forEach(function (r) { if (r.url) found.push({ title: r.title || '', url: r.url, age: r.page_age || '' }); });
      }
    });
    if (data.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: data.content });
  }
  if (data.stop_reason === 'refusal') throw new Error('ai_refused');
  const seen = {};
  found = found.filter(function (r) { if (seen[r.url]) return false; seen[r.url] = 1; return true; }).slice(0, 40);
  // 第二步：整理成固定格式（不用工具，只用上一步的內容）
  const data2 = callClaude_({
    model: model_(), max_tokens: 10000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: WEB_SCHEMA } },
    messages: [{ role: 'user', content: '今天是 ' + (today || '') + '。以下是針對這個人的網路搜尋整理，請轉成指定格式。\n' +
      '查詢對象：\n' + who + '\n\n搜尋整理：\n' + notes.join('\n').slice(0, 20000) +
      '\n\n可用的來源網址（url 只能從這裡選，沒有就留空）：\n' +
      found.map(function (r) { return '- ' + r.title + ' ' + r.url + (r.age ? '（' + r.age + '）' : ''); }).join('\n') +
      '\n\n欄位說明：name、org、title 是查到的這個人的姓名、目前單位與職稱；contact 只填來源公開的公務聯絡方式（辦公室或服務處電話 label 填 work、傳真 fax、公務 Email、辦公地址、官方網站），沒有就留空；birthday.date 寫 YYYY-MM-DD 或只寫 YYYY，沒有公開來源就留空，url 寫來源；' +
      'profile 是處事風格側寫：enough 表示有沒有至少三則具體公開事例可支持，summary 兩三句概述，traits 每點寫特質、事例與來源 url（最多 6 點），tips 與他開會或溝通時的建議（最多 4 點）；資訊不足時 enough 填 false，其他留空；' +
      'match 是查到的資料與查詢對象為同一人的把握；match_note 說明依據或疑點；summary 三到五句話的人物概述；' +
      'current 目前職務；news 最新動態（最新在前，最多 8 則）；education、experience 學歷與經歷（period 只寫年份或屆次，例如「2018–2022」「2020 起」「第16屆」，不知道就留空；text 只寫單位與職稱或學校系所學位，例如「臺中市議會 議員（北屯區）」，不要寫成句子；不確定的只在最後加「（待確認）」，不要寫「舊資料，現況待確認」；最新在前，各最多 12 筆）；' +
      'social 是確定為本人公開經營的社群帳號（platform 平台、account 帳號或專頁名稱、url 帳號首頁網址、note 確認依據，例如「議會網站連結」「粉專簡介寫明現職」）；無法確認就不要列；' +
      'sources 主要參考來源（最多 8 個）。查無資料時 match 填「查無資料」，其他欄位留空。' }]
  });
  if (data2.stop_reason === 'refusal') throw new Error('ai_refused');
  if (data2.stop_reason === 'max_tokens') throw new Error('ai_truncated');
  const out = JSON.parse((data2.content || []).filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; }).join(''));
  // 只保留真的出現在搜尋結果裡的網址
  const ok = {}; found.forEach(function (r) { ok[r.url] = 1; });
  out.news.forEach(function (n) { if (!ok[n.url]) n.url = ''; });
  if (!ok[out.birthday.url]) out.birthday = { date: '', url: '' }; // 生日沒有真實來源就不採用
  out.profile.traits.forEach(function (t) { if (!ok[t.url]) t.url = ''; });
  out.sources = out.sources.filter(function (s) { return ok[s.url]; });
  // 社群帳號：網址要出現在搜尋結果（或搜尋結果是該帳號底下的頁面），且網域要對得上平台
  const HOST = { Facebook: /(^|\.)(facebook|fb)\.com$/, Instagram: /(^|\.)instagram\.com$/, Threads: /(^|\.)threads\.(net|com)$/,
    X: /(^|\.)(x|twitter)\.com$/, LinkedIn: /(^|\.)linkedin\.com$/, YouTube: /(^|\.)youtube\.com$/ };
  const host = function (u) { const m = String(u || '').match(/^https?:\/\/([^\/?#]+)/i); return m ? m[1].toLowerCase() : ''; };
  const base = function (u) {
    const id = String(u || '').match(/profile\.php\?(?:.*&)?id=(\d+)/i); // Facebook 數字帳號
    return (String(u || '').replace(/^https?:\/\/(www\.|m\.)?/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '') + (id ? '?id=' + id[1] : '')).toLowerCase();
  };
  const fb = found.map(function (r) { return base(r.url); });
  out.social = (out.social || []).filter(function (x) {
    const b = base(x.url);
    if (!b || b.indexOf('/') < 0) return false; // 只有網域、沒有帳號的不要
    if (HOST[x.platform] && !HOST[x.platform].test(host(x.url))) return false;
    return fb.some(function (f) { return f === b || f.indexOf(b + '/') === 0; });
  });
  out.model = data2.model;
  out.searches = searches;
  return out;
}

function callClaude_(req) {
  const key = prop_('ANTHROPIC_API_KEY');
  if (!key) throw new Error('api_key_missing');
  const res = UrlFetchApp.fetch(API_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': API_VERSION },
    payload: JSON.stringify(req),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  const out = JSON.parse(res.getContentText() || '{}');
  if (code !== 200) {
    const msg = out && out.error ? out.error.type + ': ' + out.error.message : 'http_' + code;
    throw new Error('claude_' + msg);
  }
  return out;
}

/* ---------- 工具 ---------- */

function model_() { return prop_('MODEL') || 'claude-haiku-5-5'; }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
