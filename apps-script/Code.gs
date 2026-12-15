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

const SCRIPT_VERSION = '2.9.4';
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
    // 分兩次請求：搜尋與整理各自有完整的 6 分鐘執行上限
    if (body.action === 'researchSearch') {
      return json_({ ok: true, result: researchSearch_(body.person || {}, body.today) });
    }
    if (body.action === 'researchFormat') {
      return json_({ ok: true, result: researchFormat_(body.state || {}, body.today) });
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
  '・使用者直接貼上的文字（LINE 對話、Email、會議紀錄、筆記），標示為「貼上的文字」。',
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
  '每個檔案最多約 1500 字，超過時保留最重要的部分。貼上的文字不用轉出，該檔案的 text 留空字串。',
  '同一個案件的不同檔案（例如 LINE 對話與相關公文）要歸到同一個 matter，並把公文的文號、地址、當事人一併寫進該次會面的 summary。',
  '公文上的期限（例如陳述意見期限、改善期限）寫進「待辦」並註明日期。',
  '檢查日期合理性：日期是週六、週日或國定假日，或與對話內容矛盾（例如有人質疑時間寫錯），在 summary 第一行寫「⚠ 待確認：」說明原因。',
  '看不清楚的字不要猜，用「○」代替。不要加入檔案中沒有的資訊。'
].join('\n');

function scanDocs_(files, today) {
  files = (files || []).filter(function (f) { return f && (f.data || f.text); }).slice(0, 8);
  if (!files.length) throw new Error('no_image');
  const content = [];
  files.forEach(function (f, i) {
    content.push({ type: 'text', text: '【檔案 ' + (i + 1) + '：' + (f.name || '') + '】' });
    if (f.mediaType === 'text/plain') {
      content.push({ type: 'text', text: '（貼上的文字）\n' + String(f.text || '').slice(0, 50000) });
    } else if (f.mediaType === 'application/pdf') {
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
  '7. 社群帳號（Facebook、Instagram、Threads，及 X、LinkedIn、YouTube）：只收確定是本人「公開」經營的帳號或粉絲專頁（含講師、顧問、作家、創作者對外經營的專業帳號），',
  '   例如官方網站、機關或議會頁面、新聞報導連結到的帳號，或帳號名稱與簡介明確寫出相同姓名與職稱。只憑同名就對上的不要收；找不到或無法確認就不填。',
  '   一般民眾的私人帳號不要收。民意代表本人帳號找不到時，可收服務處的官方帳號並註明。維基百科條目「外部連結」列出的帳號可採用。',
  '7-1. 不是公職人員的人（講師、顧問、教授、企業主管、創作者等）：查他公開的專業資訊，例如個人品牌網站、課程平台與講座介紹、企業內訓或研習的講師簡介、',
  '   學校或公司的人員頁、著作、Podcast、YouTube、LinkedIn、新聞專訪。查詢描述中的別名、稱號、學經歷線索（例如「益師傅」「北科大自動化所」）都要拿來組合搜尋。',
  '   查詢描述若不是正式職稱（例如「學術背景為…」），把它當線索，不要當成必須完全吻合的條件。',
  '8. 先判斷類別：民意代表（議員、立委、鄉鎮市長、民代參選人）、建築師及技師、專業機構及廠商（營造業、室內裝修業、公寓大廈管理維護公司、昇降或機械停車設備廠商、公安檢查機構等）、其他。',
  '9. 家庭背景：只收公開報導、且與公共角色或事業有關的部分，例如政治世家（父母、親屬曾任公職）、家族企業、地方派系淵源。',
  '   不收未成年子女、配偶或親屬的私生活、婚姻、健康、財務糾紛。找不到就不填。',
  '10. 政黨：只寫公開紀錄的黨籍與變化（入黨、退黨、轉換、以無黨籍參選、黨內職務），附年份與來源；不是政治人物的，不要推測他的政治立場。',
  '11. 民意代表另查：近兩屆選舉（年份、選區、得票數、得票率、當選與否，以中選會資料或正式報導為準）、',
  '    質詢與提案關注的議題（每項附具體事例）、問政類型判斷：民眾服務（親民、選區服務、陳情協調）、政策提案（法規、預算、監督質詢）、創新政見（新議題、新做法）三面向各 0–5 分並說明依據。',
  '12. 建築師及技師：查開業事務所、證照（建築師證書、開業證書、技師科別與簽證登記）、代表作品或設計監造案件（年份、名稱、角色、地點）、得獎。',
  '    專業機構及廠商：查公司名稱、統一編號、負責人、登記類別與等級（例如營造業甲等）、主要承攬工程或案件。',
  '    可用來源：公司或事務所官網、建築師公會與技師公會名錄、經濟部商工登記、政府電子採購網決標公告、得獎與新聞報導。',
  '    內政部國土管理署全國建管入口網需要驗證碼，不要嘗試代填或繞過，查不到就留空。',
  '13. 全部用繁體中文；人名、單位名照原文。'
].join('\n');

const WEB_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'org', 'title', 'category', 'family', 'party', 'politics', 'pro', 'social', 'missing', 'match', 'match_note', 'summary', 'current', 'birthday', 'profile', 'news', 'education', 'experience', 'sources'],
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
    category: { type: 'string', enum: ['民意代表', '建築師及技師', '專業機構及廠商', '其他'] },
    missing: {
      type: 'object', additionalProperties: false, required: ['family', 'party', 'politics', 'profile', 'birthday', 'social'],
      properties: { family: { type: 'string' }, party: { type: 'string' }, politics: { type: 'string' }, profile: { type: 'string' }, birthday: { type: 'string' }, social: { type: 'string' } }
    },
    family: { type: 'object', additionalProperties: false, required: ['summary', 'url'], properties: { summary: { type: 'string' }, url: { type: 'string' } } },
    party: {
      type: 'object', additionalProperties: false, required: ['current', 'history'],
      properties: {
        current: { type: 'string' },
        history: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['period', 'party', 'note', 'url'],
          properties: { period: { type: 'string' }, party: { type: 'string' }, note: { type: 'string' }, url: { type: 'string' } } } }
      }
    },
    politics: {
      type: 'object', additionalProperties: false, required: ['elections', 'issues', 'style'],
      properties: {
        elections: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['year', 'name', 'district', 'votes', 'rate', 'result', 'url'],
          properties: { year: { type: 'string' }, name: { type: 'string' }, district: { type: 'string' }, votes: { type: 'string' }, rate: { type: 'string' }, result: { type: 'string' }, url: { type: 'string' } } } },
        issues: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['topic', 'detail', 'url'],
          properties: { topic: { type: 'string' }, detail: { type: 'string' }, url: { type: 'string' } } } },
        style: { type: 'object', additionalProperties: false, required: ['service', 'policy', 'innovation', 'label', 'reason'],
          properties: { service: { type: 'integer' }, policy: { type: 'integer' }, innovation: { type: 'integer' }, label: { type: 'string' }, reason: { type: 'string' } } }
      }
    },
    pro: {
      type: 'object', additionalProperties: false, required: ['licenses', 'company', 'works'],
      properties: {
        licenses: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['kind', 'number', 'status', 'url'],
          properties: { kind: { type: 'string' }, number: { type: 'string' }, status: { type: 'string' }, url: { type: 'string' } } } },
        company: { type: 'object', additionalProperties: false, required: ['name', 'tax_id', 'owner', 'grade', 'address', 'url'],
          properties: { name: { type: 'string' }, tax_id: { type: 'string' }, owner: { type: 'string' }, grade: { type: 'string' }, address: { type: 'string' }, url: { type: 'string' } } },
        works: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['year', 'name', 'role', 'place', 'url'],
          properties: { year: { type: 'string' }, name: { type: 'string' }, role: { type: 'string' }, place: { type: 'string' }, url: { type: 'string' } } } }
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
      required: ['enough', 'summary', 'background', 'traits', 'tips'],
      properties: {
        enough: { type: 'boolean' },
        summary: { type: 'string' },
        background: { type: 'string' },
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

// 結構化輸出的 schema 太大會被 API 拒絕（compiled grammar is too large），所以拆成兩份
const EXTRA_KEYS = ['category', 'missing', 'family', 'party', 'politics', 'pro'];
function pickSchema_(keep) {
  const props = {};
  Object.keys(WEB_SCHEMA.properties).forEach(function (k) { if (keep(k)) props[k] = WEB_SCHEMA.properties[k]; });
  return { type: 'object', additionalProperties: false, required: Object.keys(props), properties: props };
}
const WEB_SCHEMA_A = pickSchema_(function (k) { return EXTRA_KEYS.indexOf(k) < 0; });
const WEB_SCHEMA_B = pickSchema_(function (k) { return EXTRA_KEYS.indexOf(k) >= 0; });
// 依 schema 補齊缺的欄位（純 JSON 備援模式可能少欄位）
function fill_(o, sc) {
  if (sc.type === 'object') {
    const r = (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    Object.keys(sc.properties || {}).forEach(function (k) { r[k] = fill_(r[k], sc.properties[k]); });
    return r;
  }
  if (sc.type === 'array') return Array.isArray(o) ? o.map(function (x) { return fill_(x, sc.items); }) : [];
  if (sc.type === 'integer') return Math.round(+o || 0);
  if (sc.type === 'boolean') return !!o;
  return o == null ? '' : String(o);
}
// 呼叫 Claude 取得 JSON：先用結構化輸出；若 schema 被拒，改請它直接輸出 JSON 再解析（jsonCalls_）
// 多個整理請求同時送出（UrlFetchApp.fetchAll），總時間約等於最慢的一個
function callClaudeAll_(reqs) {
  const key = prop_('ANTHROPIC_API_KEY');
  if (!key) throw new Error('api_key_missing');
  const rs = UrlFetchApp.fetchAll(reqs.map(function (r) {
    return { url: API_URL, method: 'post', contentType: 'application/json',
      headers: { 'x-api-key': key, 'anthropic-version': API_VERSION }, payload: JSON.stringify(r), muteHttpExceptions: true };
  }));
  return rs.map(function (res) {
    const code = res.getResponseCode();
    let out; try { out = JSON.parse(res.getContentText() || '{}'); } catch (e) { out = {}; }
    if (code !== 200) return { err: 'claude_' + (out && out.error ? out.error.type + ': ' + out.error.message : 'http_' + code) };
    return { data: out };
  });
}
function jsonCalls_(items, cost) {
  const req = function (it, plain) {
    return plain
      ? { model: model_(), max_tokens: 12000, output_config: { effort: 'low' },
          messages: [{ role: 'user', content: it.content + '\n\n請只輸出一個 JSON 物件，不要任何其他文字或程式碼框，結構如下（JSON Schema）：\n' + JSON.stringify(it.schema) }] }
      : { model: model_(), max_tokens: 12000, output_config: { effort: 'low', format: { type: 'json_schema', schema: it.schema } },
          messages: [{ role: 'user', content: it.content }] };
  };
  const res = callClaudeAll_(items.map(function (it) { return req(it, false); }));
  const redo = [];
  res.forEach(function (r, i) {
    if (r.err && /grammar|schema|too large|too complex/i.test(r.err)) redo.push(i);
    else if (r.err) throw new Error(r.err);
  });
  if (redo.length) {
    const r2 = callClaudeAll_(redo.map(function (i) { return req(items[i], true); }));
    r2.forEach(function (r, k) { if (r.err) throw new Error(r.err); res[redo[k]] = r; });
  }
  return res.map(function (r) {
    const data = r.data;
    addCost_(cost, data);
    if (data.stop_reason === 'refusal') throw new Error('ai_refused');
    if (data.stop_reason === 'max_tokens') throw new Error('ai_truncated');
    const txt = (data.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
    const a = txt.indexOf('{'), z = txt.lastIndexOf('}');
    try { return JSON.parse(a >= 0 ? txt.slice(a, z + 1) : txt); } catch (e) { throw new Error('ai_bad_json'); }
  });
}

function research_(p, today) { return researchFormat_(researchSearch_(p, today), today); }

// 第一段：搜尋與閱讀網頁，回傳整理筆記與可用的來源網址
function researchSearch_(p, today) {
  const t0 = Date.now();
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
  const pol = POL_RE.test([p.title, p.org, p.query, p.hints].join(' '));
  const budget = budgetUsd_(pol);
  // 先直接讀的頁面：維基百科條目（公眾人物多有生日、黨籍、家庭、選舉資料）與已知的官方網頁。讀網頁不另收搜尋費，只算 token。
  const reads = ['https://zh.wikipedia.org/wiki/' + encodeURIComponent(name)].concat((p.urls || []).filter(function (u) { return /^https?:\/\//.test(u); }).slice(0, 3));
  const tools = [
    { type: 'web_search_20260318', name: 'web_search', max_uses: Math.max(2, Math.min(10, Math.floor(budget / 0.016))),
      user_location: { type: 'approximate', country: 'TW', timezone: 'Asia/Taipei' } },
    { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: pol ? 5 : 3, max_content_tokens: 10000 }
  ];
  const messages = [{ role: 'user', content: '今天是 ' + (today || '') + '。\n' + WEB_PROMPT + '\n\n查詢對象：\n' + who +
    '\n\n請先用 web_fetch 直接讀取下列頁面（不存在就略過），再視需要搜尋：\n' + reads.map(function (u) { return '- ' + u; }).join('\n') +
    (pol ? '\n這是民意代表：生日、黨籍、家庭背景、歷屆得票通常在維基百科條目、中選會選舉資料庫（db.cec.gov.tw）、議會議員介紹頁都查得到，請務必讀到再整理；' +
      '搜尋結果出現議會個人頁、中選會候選人頁、維基百科條目時，用 web_fetch 讀全文。社群帳號查不到本人的，就找服務處的官方粉專或帳號，note 註明「服務處」。' : '') +
    '\n\n請先判斷類別，再搜尋（現職與近況、公開的辦公室或服務處聯絡方式、學經歷、公開簡介中的生日、能看出處事風格的發言或事例、本人公開的 Facebook／Instagram／Threads 等社群帳號、公開報導的家庭背景；民意代表另查黨籍變化、選舉得票、質詢與提案議題；建築專業另查證照、事務所或公司登記、作品或案件）。搜尋次數有限，請合併關鍵字、優先找能一次涵蓋多項的頁面（例如議會個人頁、維基百科、公司官網），再用條列寫出你找到的內容，每點附上來源網址。' }];
  // 第一步：讓 Claude 搜尋並寫出整理（伺服器端工具，可能要接續 pause_turn）
  let data, found = [], notes = [], searches = 0, fetchN = 0;
  const cost = { usd: 0 }, fetched = [];
  for (let i = 0; i < 4; i++) {
    data = callClaude_({ model: model_(), max_tokens: 8000, output_config: { effort: 'low' }, tools: tools, messages: messages });
    addCost_(cost, data);
    const st = data.usage && data.usage.server_tool_use;
    searches += (st && st.web_search_requests) || 0; fetchN += (st && st.web_fetch_requests) || 0;
    (data.content || []).forEach(function (b) {
      if (b.type === 'text') notes.push(b.text);
      if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
        b.content.forEach(function (r) { if (r.url) found.push({ title: r.title || '', url: r.url, age: r.page_age || '' }); });
      }
      // 直接讀到的網頁：網址算可用來源；頁面內文裡的連結（例如維基百科列的粉專）也收進來供社群帳號比對
      if (b.type === 'web_fetch_tool_result' && b.content && b.content.type === 'web_fetch_result') {
        const doc = b.content.content || {}, txt = String((doc.source && doc.source.data) || '');
        found.push({ title: doc.title || b.content.url, url: b.content.url, age: '' });
        (txt.match(/https?:\/\/[^\s)\]"'<>]+/g) || []).forEach(function (u) { fetched.push(u); });
      }
    });
    if (data.stop_reason !== 'pause_turn') break;
    if (cost.usd > budget * 0.7) break; // 接近預算上限：用已查到的資料整理
    if (Date.now() - t0 > 150000) break; // 已查超過 2.5 分鐘：用已查到的資料整理，避免超過執行上限
    messages.push({ role: 'assistant', content: data.content });
  }
  if (data.stop_reason === 'refusal') throw new Error('ai_refused');
  const seen = {};
  found = found.filter(function (r) { if (seen[r.url]) return false; seen[r.url] = 1; return true; }).slice(0, 40);
  return { name: name, who: who, budget: budget, notes: notes.join('\n').slice(0, 30000), found: found,
    fetched: fetched.filter(function (u, i, a) { return a.indexOf(u) === i; }).slice(0, 400),
    usd: cost.usd, searches: searches, fetches: fetchN, secs: Math.round((Date.now() - t0) / 1000) };
}

// 第二段：把筆記整理成固定格式（不用工具），兩部分同時送出
function researchFormat_(st, today) {
  const name = String(st.name || '').trim(), who = String(st.who || ''), budget = +st.budget || budgetUsd_(false);
  const found = Array.isArray(st.found) ? st.found.slice(0, 40) : [], fetched = Array.isArray(st.fetched) ? st.fetched.slice(0, 400) : [];
  const searches = +st.searches || 0, fetchN = +st.fetches || 0, cost = { usd: +st.usd || 0 };
  if (!name) throw new Error('no_name');
  const ctx = '今天是 ' + (today || '') + '。以下是針對這個人的網路搜尋整理，請轉成指定格式。\n' +
      '查詢對象：\n' + who + '\n\n搜尋整理：\n' + String(st.notes || '').slice(0, 30000) +
      '\n\n可用的來源網址（url 只能從這裡選，沒有就留空）：\n' +
      found.map(function (r) { return '- ' + r.title + ' ' + r.url + (r.age ? '（' + r.age + '）' : ''); }).join('\n') +
      '\n\n欄位說明：name、org、title 是查到的這個人的姓名、目前單位與職稱；contact 只填來源公開的公務聯絡方式（辦公室或服務處電話 label 填 work、傳真 fax、公務 Email、辦公地址、官方網站），沒有就留空；birthday.date 寫 YYYY-MM-DD 或只寫 YYYY，沒有公開來源就留空，url 寫來源；' +
      'category 是類別；family.summary 公開報導的家庭背景一兩句（只限與公共角色或事業相關），url 來源；party.current 目前黨籍（非政治人物或無資料留空），party.history 黨籍變化（period、party、note 說明、url）；' +
      'politics 只有民意代表才填：elections 選舉紀錄（year、name 例如「2022 臺中市議員選舉」、district 選區、votes 得票數、rate 得票率含 %、result 當選／落選、url），最新在前最多 4 筆；issues 質詢與提案關注議題（topic 議題、detail 具體事例一句、url），最多 6 項；' +
      'style 問政類型：service 民眾服務（親民）、policy 政策提案、innovation 創新政見，各 0 到 5 的整數，label 一句類型名稱（例如「選區服務型，兼重預算監督」），reason 依據；不是民意代表就全部留空、分數填 0；' +
      'pro 只有建築師及技師、專業機構及廠商才填：licenses 證照或登記（kind 例如「建築師開業證書」「結構技師」「營造業甲等」、number 證號、status 狀態或有效期限、url），company 事務所或公司（name、tax_id 統一編號、owner 負責人、grade 等級或類別、address、url），works 作品或承攬案件（year、name、role 例如設計、監造、承造、place、url），最多 8 件；' +
      'missing 是各項查不到或資料不全的原因（family 家庭背景、party 黨籍、politics 選舉或問政資料、profile 側寫、birthday 生日、social 社群帳號），例如「維基百科與新聞報導都未提及」「只查到 2022 年，2026 年結果尚未公布」；查得到且完整的項目留空；' +
      'profile 是處事風格側寫：enough 表示有沒有至少三則具體公開言行可支持（政見、質詢、提案、新聞中的發言或作為都算；民意代表的競選政見與質詢也算），summary 兩三句概述，background 依家庭背景、學歷、經歷、黨籍變化推論他的養成與立場脈絡（兩三句，明寫是推論），traits 每點寫特質、事例與來源 url（最多 6 點），tips 與他開會或溝通時的建議（最多 4 點）；資訊不足時 enough 填 false，其他留空；' +
      'match 是查到的資料與查詢對象為同一人的把握；match_note 說明依據或疑點；summary 三到五句話的人物概述；' +
      'current 目前職務；news 最新動態（最新在前，最多 8 則）；education、experience 學歷與經歷（period 只寫年份或屆次，例如「2018–2022」「2020 起」「第16屆」，不知道就留空；text 只寫單位與職稱或學校系所學位，例如「臺中市議會 議員（北屯區）」，不要寫成句子；不確定的只在最後加「（待確認）」，不要寫「舊資料，現況待確認」；最新在前，各最多 12 筆）；' +
      'social 是確定為本人（或其服務處）公開經營的社群帳號（服務處的帳號 note 要寫「服務處」；platform 平台、account 帳號或專頁名稱、url 帳號首頁網址、note 確認依據，例如「議會網站連結」「粉專簡介寫明現職」）；無法確認就不要列；' +
      'sources 主要參考來源（最多 8 個）。查無資料時 match 填「查無資料」，其他欄位留空。';
  const two = jsonCalls_([
    { content: ctx + '\n\n這一次只輸出基本資料欄位（姓名、聯絡方式、生日、社群帳號、側寫、動態、學經歷、來源）。', schema: WEB_SCHEMA_A },
    { content: ctx + '\n\n這一次只輸出類別、家庭背景、黨籍、從政資料、專業資格、查不到的原因。', schema: WEB_SCHEMA_B }], cost);
  const outA = two[0], outB = two[1];
  const out = Object.assign(fill_(outA, WEB_SCHEMA_A), fill_(outB, WEB_SCHEMA_B));

  // 只保留真的出現在搜尋結果裡的網址
  const ok = {}; found.forEach(function (r) { ok[r.url] = 1; });
  out.news.forEach(function (n) { if (!ok[n.url]) n.url = ''; });
  if (!ok[out.birthday.url]) out.birthday = { date: '', url: '' }; // 生日沒有真實來源就不採用
  out.profile.traits.forEach(function (t) { if (!ok[t.url]) t.url = ''; });
  out.sources = out.sources.filter(function (s) { return ok[s.url]; });
  const fix = function (o) { if (o && o.url && !ok[o.url]) o.url = ''; };
  fix(out.family); (out.party.history || []).forEach(fix);
  (out.politics.elections || []).forEach(fix); (out.politics.issues || []).forEach(fix);
  (out.pro.licenses || []).forEach(fix); fix(out.pro.company); (out.pro.works || []).forEach(fix);
  ['service', 'policy', 'innovation'].forEach(function (k) { out.politics.style[k] = Math.max(0, Math.min(5, Math.round(+out.politics.style[k] || 0))); });
  // 社群帳號：網址要出現在搜尋結果（或搜尋結果是該帳號底下的頁面），且網域要對得上平台
  const HOST = { Facebook: /(^|\.)(facebook|fb)\.com$/, Instagram: /(^|\.)instagram\.com$/, Threads: /(^|\.)threads\.(net|com)$/,
    X: /(^|\.)(x|twitter)\.com$/, LinkedIn: /(^|\.)linkedin\.com$/, YouTube: /(^|\.)youtube\.com$/ };
  const host = function (u) { const m = String(u || '').match(/^https?:\/\/([^\/?#]+)/i); return m ? m[1].toLowerCase() : ''; };
  const base = function (u) {
    const id = String(u || '').match(/profile\.php\?(?:.*&)?id=(\d+)/i); // Facebook 數字帳號
    return (String(u || '').replace(/^https?:\/\/(www\.|m\.)?/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '') + (id ? '?id=' + id[1] : '')).toLowerCase();
  };
  const fb = found.map(function (r) { return base(r.url); }).concat(fetched.map(function (u) { try { return base(decodeURI(u)); } catch (e) { return base(u); } }));
  out.social = (out.social || []).filter(function (x) {
    let b; try { b = base(decodeURI(x.url)); } catch (e) { b = base(x.url); }
    if (!b || b.indexOf('/') < 0) return false; // 只有網域、沒有帳號的不要
    if (HOST[x.platform] && !HOST[x.platform].test(host(x.url))) return false;
    return fb.some(function (f) { return f === b || f.indexOf(b + '/') === 0; });
  });
  out.model = model_();
  out.script = SCRIPT_VERSION;
  out.searches = searches;
  if (out.category === '建築師及技師' || out.category === '專業機構及廠商') out.registry = registry_(out, name);
  out.cost = { usd: Math.round(cost.usd * 10000) / 10000, twd: Math.round(cost.usd * fx_() * 10) / 10, budget_twd: Math.round(budget * fx_() * 10) / 10, fetches: fetchN };
  return out;
}

// 費用估算：依模型牌價（美元／百萬 token）與網路搜尋每次 0.01 美元
const PRICE = { 'claude-haiku-5-5': [0.10, 0.50], 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20], 'claude-haiku-4-5': [1, 5], 'claude-sonnet-5': [2, 10] };
function addCost_(cost, data) {
  const u = data.usage || {}, pr = PRICE[String(data.model || model_()).replace(/-\d{8}$/, '')] || [1, 5];
  const inTok = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
  const k = (/haiku-5-5/.test(data.model || '') && inTok > 100000) ? 5 : 1; // Haiku 5.5 超過 10 萬 token 的提示另計
  cost.usd += ((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * 0.1) * pr[0] * k / 1e6
    + (u.output_tokens || 0) * pr[1] * k / 1e6 + ((u.server_tool_use && u.server_tool_use.web_search_requests) || 0) * 0.01;
}
function fx_() { return +prop_('FX_TWD') || 32; }
function budgetUsd_(pol) { return (pol ? (+prop_('BUDGET_POL_TWD') || 5) : (+prop_('BUDGET_TWD') || 3)) / fx_(); }
const POL_RE = /議員|議長|立委|立法委員|市長|縣長|鄉長|鎮長|民意代表|國代|參選人|候選人/;

// 全國建管入口網 OpenData（免驗證碼的公開 API）。網站常拒絕自動連線，被拒時只回傳人工查詢連結。
const NLMA = 'https://cloudbm.nlma.gov.tw/EIX/RSAPI/V1/opendata/';
function registry_(out, name) {
  const pro = out.category === '建築師及技師';
  const comp = (out.pro && out.pro.company && out.pro.company.name) || out.org || '';
  const q = pro
    ? [['ars', 'name', name, '建築師登記'], ['arso', 'name', name, '建築師開業'], ['etr', 'name', name, '技師簽證登記']]
    : [['cim', 'compname', comp, '營造業'], ['iri', 'compname', comp, '室內裝修業'], ['lem', 'compname', comp, '昇降設備廠商'],
       ['mpm', 'compname', comp, '機械停車設備廠商'], ['amc', 'compname', comp, '公寓大廈管理維護公司'], ['bsa', 'compname', comp, '公安檢查機構']];
  const links = pro
    ? [['建築師登記查詢', 'https://cloudbm.nlma.gov.tw/CPTL/cpt0401m.do'], ['建築師開業查詢', 'https://cloudbm.nlma.gov.tw/CPTL/cpt0412m.do'],
       ['專業工程技師查詢', 'https://cloudbm.nlma.gov.tw/CPTL/cpt0411m.do'], ['建築工程履歷（設計人）', 'https://cloudbm.nlma.gov.tw/CPTL/cpt0416mP02.do']]
    : [['營造業資訊', 'https://cloudbm.nlma.gov.tw/CPTL/getParamsCpt05Action.do'], ['建築行為人（公司／機構）', 'https://cloudbm.nlma.gov.tw/CPTL/cpt0602m.do'],
       ['建築工程履歷（承造人）', 'https://cloudbm.nlma.gov.tw/CPTL/cpt0416mP04.do']];
  const res = { status: '', items: [], links: links.map(function (l) { return { title: l[0], url: l[1] }; }) };
  const kw = String(q[0][2] || '').trim();
  if (!kw) { res.status = '沒有可查的姓名或公司名稱'; return res; }
  let rs;
  try {
    rs = UrlFetchApp.fetchAll(q.map(function (x) {
      return { url: NLMA + x[0] + '?start=1&' + x[1] + '=' + encodeURIComponent(String(x[2]).trim()), muteHttpExceptions: true };
    }));
  } catch (e) { res.status = '無法連線，請用下方連結人工查詢'; return res; }
  let rejected = 0;
  rs.forEach(function (r, i) {
    let j; try { j = JSON.parse(r.getContentText()); } catch (e) { rejected++; return; }
    const key = Object.keys(j || {})[0]; let arr = key ? j[key] : [];
    if (!Array.isArray(arr)) arr = arr ? [arr] : [];
    arr.forEach(function (o) {
      const v = function () { for (let a = 0; a < arguments.length; a++) { const t = o[arguments[a]]; if (t) return String(t); } return ''; };
      const who = v('姓名', '建築師姓名', '專業機構名稱', '營造業名稱', '廠商名稱', '公司名稱');
      if (pro ? who !== kw : who.indexOf(kw) < 0 && kw.indexOf(who) < 0) return;
      res.items.push({ kind: q[i][3], name: who,
        number: v('證書字號', '開業證書完整字號', '登記證號碼', '登記證號', '認可證號'),
        status: [v('登記現況', '申請或登記事由', '最近申請事項', '登記事項'), v('有效期限', '證書有效期限', '認可證有效期限')].filter(String).join('，'),
        detail: [v('事務所名稱'), v('營造業等級'), v('(事務所)完整地址', '公司地址', '公司登記地址'), v('工程人員姓名')].filter(String).join('，') });
    });
  });
  res.items = res.items.slice(0, 12);
  res.status = rejected === rs.length ? '官方資料庫拒絕自動查詢，請用下方連結人工查詢（需輸入驗證碼）'
    : res.items.length ? '已從全國建管入口網 OpenData 查到' : '全國建管入口網 OpenData 查無相符資料';
  return res;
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
