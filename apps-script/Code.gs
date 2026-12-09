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
      return json_({ ok: true, email: who, model: model_(), keySet: !!prop_('ANTHROPIC_API_KEY') });
    }
    if (body.action === 'scanCard') {
      return json_({ ok: true, result: scanCard_(body.image, body.mode) });
    }
    if (body.action === 'summarize') {
      return json_({ ok: true, result: summarize_(body.text, body.context, body.files) });
    }
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return json_({ ok: true, service: '名片會面紀錄 AI 轉送' });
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
