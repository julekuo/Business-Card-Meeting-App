'use strict';
{
/* ================= 設定 ================= */
const CFG = window.APP_CONFIG || {};
const CLIENT_ID = CFG.GOOGLE_CLIENT_ID || '';
const AI_URL = CFG.APPS_SCRIPT_URL || '';
const SCOPE_CONTACTS = 'https://www.googleapis.com/auth/contacts';
const SCOPE_DRIVE = 'https://www.googleapis.com/auth/drive.file';
const SCOPE_CAL = 'https://www.googleapis.com/auth/calendar.events';
const SCOPES = ['openid', 'email', 'profile', SCOPE_CONTACTS, SCOPE_DRIVE, SCOPE_CAL];
const ROOT = '名片App', IMG_DIR = '名片圖', ORIG_DIR = '名片原始照片', MEET_DIR = '會面', SHEET_NAME = '名片會面資料庫';
const SHEETS = {
  '人物': ['ID', '姓名', '英文名', 'Google聯絡人ID', '標籤', '備註', '建立時間'],
  '名片': ['ID', '人物ID', '姓名', '單位', '部門', '職稱', '電話', 'Email', '地址', '網址', '正面圖ID', '反面圖ID', '取得日期', 'AI原始結果', '原始照片ID'],
  '會面': ['ID', '日期時間', '地點', '主題', '談話內容', 'AI摘要', 'Google日曆事件ID', '時長(分)'],
  '會面參與者': ['會面ID', '人物ID'],
  '附件': ['ID', '會面ID', '類型', '雲端硬碟檔案ID', 'AI轉出文字', '檔名'],
  '標籤': ['名稱', 'Google聯絡人群組ID']
};
const PHONE_LABEL = { mobile: '手機', work: '公司', fax: '傳真', home: '住家', other: '其他' };
const PEOPLE = 'https://people.googleapis.com/v1/';
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets/';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';

/* ================= 小工具 ================= */
const $ = id => document.getElementById(id);
function el(tag, props, ...kids) { const e = document.createElement(tag); Object.assign(e, props || {}); for (const k of kids) if (k != null && k !== false) e.append(k); return e; }
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => ymd(new Date());
const nowHM = () => { const d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
const nowStr = () => today() + ' ' + nowHM();
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const driveLink = id => 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
const digits = s => { let d = String(s || '').replace(/#.*$/, '').replace(/\D/g, ''); if (d.startsWith('886')) d = '0' + d.slice(3); return d; };
const norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
let stT;
function status(msg, ms) { const s = $('status'); s.textContent = msg; s.classList.remove('hide'); clearTimeout(stT); if (ms) stT = setTimeout(() => s.classList.add('hide'), ms); }
function loginErr() { const e = new Error('Google 登入已過期'); e.login = true; return e; }

/* ================= 手機暫存（IndexedDB） ================= */
const DB = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open('bcm', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('photos', { keyPath: 'id' }); d.createObjectStore('items', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = async (store, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); let out; const q = fn(t.objectStore(store));
      if (q) q.onsuccess = () => { out = q.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  };
  return {
    put: (s, v) => run(s, 'readwrite', o => o.put(v)),
    get: (s, k) => run(s, 'readonly', o => o.get(k)),
    del: (s, k) => run(s, 'readwrite', o => o.delete(k)),
    all: s => run(s, 'readonly', o => o.getAll())
  };
})();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ================= 登入 ================= */
let token = null, tokenExp = 0, tokenScope = '', tokenClient = null, ready = false;
function saveToken(t, sec, scope) {
  token = t; tokenExp = Date.now() + (sec - 60) * 1000; tokenScope = scope || '';
  try { localStorage.setItem('tk', JSON.stringify({ t, exp: tokenExp, scope: tokenScope })); } catch (e) {}
}
function loadToken() {
  try {
    const o = JSON.parse(localStorage.getItem('tk') || 'null');
    if (o && o.exp > Date.now() && o.scope.includes(SCOPE_CONTACTS) && o.scope.includes(SCOPE_DRIVE)) { token = o.t; tokenExp = o.exp; tokenScope = o.scope; }
  } catch (e) {}
}
const hasCal = () => tokenScope.includes(SCOPE_CAL);
const everLoggedIn = () => !!localStorage.getItem('store');
function dropToken() {
  token = null; try { localStorage.removeItem('tk'); } catch (e) {}
  if (everLoggedIn()) $('loginBar').classList.remove('hide'); else show('signin');
}
function checkExpiry() { if (token && Date.now() > tokenExp) dropToken(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { checkExpiry(); pumpScan(); pumpSave(); } });
setInterval(checkExpiry, 30000);

async function gfetch(url, opt = {}) {
  checkExpiry();
  if (!token) throw loginErr();
  const o = Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opt.headers || {}) });
  if (o.json !== undefined) { o.body = JSON.stringify(o.json); o.headers['Content-Type'] = 'application/json'; delete o.json; }
  const r = await fetch(url, o);
  if (r.status === 401) { dropToken(); throw loginErr(); }
  if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch (e) {} throw new Error('Google 回應錯誤 ' + r.status + (m ? '：' + m : '')); }
  return r.status === 204 ? {} : r.json();
}

function initGis() {
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID, scope: SCOPES.join(' '),
    callback: r => {
      if (r.error) { $('err').textContent = '登入失敗：' + r.error; return; }
      if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE_CONTACTS, SCOPE_DRIVE)) {
        $('err').textContent = '需要允許「聯絡人」與「雲端硬碟中 App 建立的檔案」，請再登入一次並勾選。'; show('signin'); return;
      }
      saveToken(r.access_token, Number(r.expires_in) || 3600, r.scope);
      $('err').textContent = ''; $('loginBar').classList.add('hide');
      if (!ready) start(); else { pumpScan(); pumpSave(); }
    }
  });
  $('btnIn').disabled = false; $('btnLoginBar').disabled = false;
}
const login = () => tokenClient && tokenClient.requestAccessToken({ prompt: '' });
$('btnIn').onclick = login; $('btnLoginBar').onclick = login;

/* ================= 畫面切換 ================= */
const VIEWS = ['setup', 'signin', 'cards', 'review', 'meet', 'search', 'person', 'settings'];
const TABS = ['cards', 'meet', 'search', 'settings'];
let view = '', backTo = 'search';
function show(v) {
  view = v;
  for (const x of VIEWS) $('v-' + x).classList.toggle('hide', x !== v);
  $('nav').classList.toggle('hide', !(TABS.includes(v) || v === 'person'));
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-current', b.dataset.tab === v);
  $('btnBackTop').classList.toggle('hide', !['review', 'person'].includes(v));
  $('title').textContent = { review: '確認名片', person: '人物', meet: '會面紀錄', search: '查詢', settings: '設定' }[v] || '名片會面紀錄';
  scrollTo(0, 0);
  if (v === 'cards') refreshQueue();
  if (v === 'search') runSearch();
  if (v === 'settings') refreshLocal();
}
for (const b of document.querySelectorAll('nav button')) b.onclick = () => show(b.dataset.tab);
$('btnBackTop').onclick = () => { if (view === 'review') { cur = null; show('cards'); } else show(backTo); };

/* ================= 啟動與資料載入 ================= */
const store = {};
let me = {}, groups = [], contacts = [];
let D = { people: [], cards: [], meets: [], parts: [], atts: [] };

let starting = null;
function start() { return starting || (starting = doStart().finally(() => { starting = null; })); }
async function doStart() {
  ready = false;
  show('cards');
  refreshQueue();
  if (!token) { dropToken(); return; }
  try {
    status('載入資料中…');
    await Promise.all([loadMe(), loadGroups(), loadContacts()]);
    await ensureStore();
    await loadSheets();
    buildIndex();
    ready = true;
    status('', 1);
    renderRecentCards(); renderRecentMeets(); fillTagSelect();
    pumpScan(); pumpSave();
  } catch (e) { status(e.message, 5000); }
}
async function loadMe() {
  me = await gfetch(PEOPLE + 'people/me?personFields=names,emailAddresses,photos');
  $('name').textContent = me.names?.[0]?.displayName || '';
  $('email').textContent = me.emailAddresses?.[0]?.value || '';
  const p = me.photos?.[0]?.url; if (p && p.startsWith('https://')) $('avatar').src = p;
}
async function loadGroups() {
  const r = await gfetch(PEOPLE + 'contactGroups?pageSize=1000&groupFields=name,groupType,memberCount');
  groups = (r.contactGroups || []).filter(g => g.groupType === 'USER_CONTACT_GROUP')
    .map(g => ({ id: g.resourceName, name: g.formattedName || g.name, n: g.memberCount || 0 }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
}
async function loadContacts() {
  contacts = []; let pt = '';
  do {
    const r = await gfetch(PEOPLE + 'people/me/connections?pageSize=1000&personFields=names,emailAddresses,phoneNumbers,organizations,memberships' + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''));
    contacts.push(...(r.connections || [])); pt = r.nextPageToken || '';
  } while (pt);
}
async function driveFind(q) { const r = await gfetch(DRIVE + '?fields=files(id,name)&q=' + encodeURIComponent(q + ' and trashed=false')); return r.files?.[0]; }
async function folder(name, parent) {
  const q = `name='${name.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder'` + (parent ? ` and '${parent}' in parents` : '');
  const f = await driveFind(q); if (f) return f.id;
  return (await gfetch(DRIVE + '?fields=id', { method: 'POST', json: { name, mimeType: 'application/vnd.google-apps.folder', parents: parent ? [parent] : undefined } })).id;
}
async function ensureStore() {
  let c = {}; try { c = JSON.parse(localStorage.getItem('store') || '{}'); } catch (e) {}
  const owner = me.emailAddresses?.[0]?.value;
  if (c.owner === owner && c.sheet && c.orig && c.meet) Object.assign(store, c);
  else {
    store.root = await folder(ROOT);
    store.img = await folder(IMG_DIR, store.root);
    store.orig = await folder(ORIG_DIR, store.root);
    store.meet = await folder(MEET_DIR, store.root);
    store.months = {};
    const f = await driveFind(`name='${SHEET_NAME}' and mimeType='application/vnd.google-apps.spreadsheet'`);
    store.sheet = f ? f.id : await createSheet();
    store.owner = owner;
    saveStore();
  }
  store.months = store.months || {};
  // 補齊各工作表標題列（舊版資料表也會補上新欄位）
  const meta = await gfetch(SHEETS_API + store.sheet + '?fields=sheets.properties.title');
  const have = new Set(meta.sheets.map(s => s.properties.title));
  const add = Object.keys(SHEETS).filter(t => !have.has(t));
  if (add.length) await gfetch(SHEETS_API + store.sheet + ':batchUpdate', { method: 'POST', json: { requests: add.map(t => ({ addSheet: { properties: { title: t, gridProperties: { frozenRowCount: 1 } } } })) } });
  await gfetch(SHEETS_API + store.sheet + '/values:batchUpdate', { method: 'POST', json: { valueInputOption: 'RAW', data: Object.keys(SHEETS).map(t => ({ range: `'${t}'!A1`, values: [SHEETS[t]] })) } });
  $('dataLoc').textContent = '';
  $('dataLoc').append('Google 雲端硬碟「名片App」資料夾：名片圖、原始照片、會面附件，以及 ',
    el('a', { href: 'https://docs.google.com/spreadsheets/d/' + store.sheet, target: '_blank', rel: 'noopener', textContent: '「名片會面資料庫」試算表' }), '。');
}
const saveStore = () => { try { localStorage.setItem('store', JSON.stringify(store)); } catch (e) {} };
async function createSheet() {
  const names = Object.keys(SHEETS);
  const r = await gfetch(SHEETS_API.slice(0, -1), { method: 'POST', json: {
    properties: { title: SHEET_NAME, locale: 'zh_TW', timeZone: 'Asia/Taipei' },
    sheets: names.map(t => ({ properties: { title: t, gridProperties: { frozenRowCount: 1 } } })) } });
  await gfetch(`${DRIVE}/${r.spreadsheetId}?addParents=${store.root}&fields=id`, { method: 'PATCH', json: {} });
  return r.spreadsheetId;
}
async function loadSheets() {
  const rg = ["'人物'!A2:G", "'名片'!A2:O", "'會面'!A2:H", "'會面參與者'!A2:B", "'附件'!A2:F"];
  const r = await gfetch(SHEETS_API + store.sheet + '/values:batchGet?' + rg.map(x => 'ranges=' + encodeURIComponent(x)).join('&'));
  const v = i => r.valueRanges[i].values || [];
  D = { people: v(0), cards: v(1), meets: v(2), parts: v(3), atts: v(4) };
}
async function appendRows(sheet, rows) {
  await gfetch(SHEETS_API + store.sheet + '/values/' + encodeURIComponent(`'${sheet}'!A1`) + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS', { method: 'POST', json: { values: rows } });
}
async function upload(blob, name, parent, mime) {
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify({ name, parents: [parent], mimeType: mime || blob.type || 'application/octet-stream' })], { type: 'application/json' }));
  fd.append('file', blob);
  return (await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', body: fd })).id;
}
async function monthFolder(ym) {
  if (!store.months[ym]) { store.months[ym] = await folder(ym, store.meet); saveStore(); }
  return store.months[ym];
}

/* ================= 人物索引 ================= */
let ents = new Map(), pidKey = new Map();
function buildIndex() {
  ents = new Map(); pidKey = new Map();
  const ent = (key, name) => { if (!ents.has(key)) ents.set(key, { key, name: name || '', contact: null, pids: [], cards: [], meets: [], tags: new Set(), en: '' }); return ents.get(key); };
  for (const c of contacts) {
    const e = ent(c.resourceName, c.names?.[0]?.displayName); e.contact = c;
    for (const m of c.memberships || []) { const g = m.contactGroupMembership?.contactGroupResourceName; if (g) e.tags.add(g); }
  }
  for (const p of D.people) {
    const k = p[3] || ('P:' + p[0]); const e = ent(k, p[1] || p[2]);
    if (!e.name) e.name = p[1] || p[2]; if (p[2]) e.en = p[2];
    e.pids.push(p[0]); pidKey.set(p[0], k);
  }
  for (const c of D.cards) { const e = ents.get(pidKey.get(c[1])); if (e) e.cards.push(c); }
  const mById = new Map(D.meets.map(m => [m[0], m]));
  for (const [mid, pid] of D.parts) { const e = ents.get(pidKey.get(pid)); const m = mById.get(mid); if (e && m && !e.meets.includes(m)) e.meets.push(m); }
  for (const e of ents.values()) {
    e.last = e.meets.reduce((a, m) => (m[1] > a ? m[1] : a), '');
    const lc = e.cards[e.cards.length - 1], o = e.contact?.organizations?.[0];
    e.org = lc ? [lc[3], lc[5]].filter(Boolean).join('・') : o ? [o.name, o.title].filter(Boolean).join('・') : '';
    e.text = norm([e.name, e.en, e.org,
      ...(e.contact?.names || []).map(n => n.displayName), ...(e.contact?.organizations || []).flatMap(o => [o.name, o.department, o.title]),
      ...(e.contact?.emailAddresses || []).map(x => x.value), ...e.cards.flatMap(c => [c[3], c[4], c[5], c[7], c[8]])].join(' '));
    e.phones = [...(e.contact?.phoneNumbers || []).map(p => digits(p.value)), ...e.cards.flatMap(c => String(c[6] || '').split('\n').map(digits))].filter(Boolean);
  }
}
const partNames = mid => D.parts.filter(p => p[0] === mid).map(p => ents.get(pidKey.get(p[1]))?.name || '').filter(Boolean);

/* ================= AI ================= */
async function ai(action, extra) {
  if (!AI_URL) throw new Error('尚未設定 AI 轉送網址');
  checkExpiry();
  if (!token) throw loginErr();
  let j;
  try { j = await (await fetch(AI_URL, { method: 'POST', body: JSON.stringify(Object.assign({ action, token }, extra)) })).json(); }
  catch (e) { throw new Error('連不到 AI 轉送服務，請確認網路'); }
  if (!j.ok) {
    if (j.error === 'token_invalid' || j.error === 'not_signed_in') { dropToken(); throw loginErr(); }
    const m = { not_owner: '這個帳號沒有使用權限', wrong_app: '用戶端 ID 不符', script_not_configured: 'Apps Script 指令碼屬性尚未設定完整', api_key_missing: 'Apps Script 尚未設定 Claude API 金鑰', ai_refused: 'AI 拒絕處理', ai_truncated: 'AI 回應過長被截斷', unknown_action: 'Apps Script 是舊版，請照說明部署新版本', no_text: '沒有內容可以整理' }[j.error];
    throw new Error(m || ('AI 錯誤：' + j.error));
  }
  return j.result;
}

/* ================= 影像 ================= */
// Claude 4.7 之後模型的高解析度上限：長邊 2576 px、4784 個影像 token（每 28×28 一個）
function fitSize(w, h, maxEdge = 2576, maxTok = 4784) {
  const fits = (a, b) => Math.ceil(a / 28) * 28 <= maxEdge && Math.ceil(b / 28) * 28 <= maxEdge && Math.ceil(a / 28) * Math.ceil(b / 28) <= maxTok;
  if (fits(w, h)) return [w, h];
  if (h > w) { const [b, a] = fitSize(h, w, maxEdge, maxTok); return [a, b]; }
  const asp = w / h; let lo = 1, hi = w;
  while (lo + 1 < hi) { const m = (lo + hi) >> 1; if (fits(m, Math.max(Math.round(m / asp), 1))) lo = m; else hi = m; }
  return [lo, Math.max(Math.round(lo / asp), 1)];
}
const toBlob = (c, q = 0.9) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
const toB64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(blob); });
async function loadPhoto(blob) {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const [w, h] = fitSize(bmp.width, bmp.height);
  const c = el('canvas', { width: w, height: h }); c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  return { bmp, w, h, scale: bmp.width / w, b64: await toB64(await toBlob(c, 0.88)) };
}
async function crop(photo, box) {
  let { x, y, width, height } = box || {};
  if (!(width > 20 && height > 20)) { x = 0; y = 0; width = photo.w; height = photo.h; }
  const pad = Math.round(Math.max(width, height) * 0.03);
  x = Math.max(0, x - pad); y = Math.max(0, y - pad);
  width = Math.min(photo.w - x, width + pad * 2); height = Math.min(photo.h - y, height + pad * 2);
  const s = photo.scale, sw = width * s, sh = height * s, k = Math.min(1, 2000 / Math.max(sw, sh));
  const c = el('canvas', { width: Math.round(sw * k), height: Math.round(sh * k) });
  c.getContext('2d').drawImage(photo.bmp, x * s, y * s, sw, sh, 0, 0, c.width, c.height);
  return toBlob(c);
}
async function rotate(blob, deg) {
  deg = ((deg % 360) + 360) % 360; if (!deg) return blob;
  const b = await createImageBitmap(blob);
  const sw = deg % 180 !== 0;
  const c = el('canvas', { width: sw ? b.height : b.width, height: sw ? b.width : b.height });
  const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(deg * Math.PI / 180); g.drawImage(b, -b.width / 2, -b.height / 2);
  return toBlob(c);
}

/* ================= 名片：匯入與背景辨識 ================= */
async function addPhotos(files) {
  if (!files.length) return;
  for (const f of files) await DB.put('photos', { id: uid('F'), created: Date.now(), blob: f, name: f.name || 'photo.jpg', status: 'pending' });
  status(`已存到手機，背景辨識 ${files.length} 張照片`, 2500);
  refreshQueue(); pumpScan();
}
$('inCam').onchange = e => { addPhotos([...e.target.files]); e.target.value = ''; };
$('inLib').onchange = e => { addPhotos([...e.target.files]); e.target.value = ''; };

let scanning = 0;
async function pumpScan() {
  if (!token || !AI_URL) return;
  const ps = (await DB.all('photos')).filter(p => p.status === 'pending').sort((a, b) => a.created - b.created);
  for (const p of ps) {
    if (scanning >= 2) break;
    scanning++; p.status = 'scanning'; await DB.put('photos', p);
    scanOne(p).finally(() => { scanning--; refreshQueue(); pumpScan(); });
  }
}
async function scanOne(p) {
  try {
    const photo = await loadPhoto(p.blob);
    const r = await ai('scanCard', { image: { mediaType: 'image/jpeg', data: photo.b64 } });
    let cards = r.cards || [];
    if (cards.length > 1) cards = cards.filter(c => c.side !== 'back');
    let i = 0;
    for (const c of cards) {
      const front = await rotate(await crop(photo, c.box), +c.rotation || 0);
      await DB.put('items', { id: uid('I'), kind: 'card', created: p.created + (i++), photoId: p.id, status: 'review', data: c, raw: [c], model: r.model, front, back: null, tags: [], match: null });
    }
    p.status = cards.length ? 'done' : 'empty'; p.cards = cards.length; delete p.error;
    if (!cards.length) { p.status = 'error'; p.error = '照片中找不到名片'; }
    await DB.put('photos', p);
    if (view === 'review' && !cur) openNext();
  } catch (e) {
    p.status = e.login ? 'pending' : 'error'; p.error = e.message;
    await DB.put('photos', p);
  }
}

async function refreshQueue() {
  const [ps, its] = await Promise.all([DB.all('photos'), DB.all('items')]);
  const cnt = (arr, f) => arr.filter(f).length;
  const scan = cnt(ps, p => p.status === 'pending' || p.status === 'scanning');
  const perr = ps.filter(p => p.status === 'error');
  const rev = cnt(its, i => i.kind === 'card' && i.status === 'review');
  const up = cnt(its, i => i.status === 'queued' || i.status === 'saving');
  const ierr = its.filter(i => i.status === 'error');
  const box = $('qstat'); box.textContent = '';
  if (scan) box.append(el('span', { className: 'pill', textContent: `辨識中 ${scan} 張照片` + (token ? '' : '（等待登入）') }));
  if (rev) box.append(el('span', { className: 'pill', textContent: `待確認 ${rev} 張` }));
  if (up) box.append(el('span', { className: 'pill', textContent: `上傳中 ${up} 筆` + (token ? '' : '（等待登入）') }));
  for (const p of perr) {
    const b = el('span', { className: 'pill warn' }, `照片辨識失敗：${p.error || ''} `);
    const r = el('button', { className: 'link', type: 'button', textContent: '重試' }); r.onclick = async () => { p.status = 'pending'; await DB.put('photos', p); refreshQueue(); pumpScan(); };
    const d = el('button', { className: 'link', type: 'button', textContent: '刪除' }); d.onclick = async () => { await DB.del('photos', p.id); refreshQueue(); };
    b.append(r, ' ', d); box.append(b);
  }
  if (ierr.length) {
    const b = el('span', { className: 'pill warn' }, `上傳失敗 ${ierr.length} 筆（${ierr[0].error || ''}） `);
    const r = el('button', { className: 'link', type: 'button', textContent: '全部重試' });
    r.onclick = async () => { for (const i of ierr) { i.status = 'queued'; await DB.put('items', i); } refreshQueue(); pumpSave(); };
    b.append(r); box.append(b);
  }
  $('reviewRow').classList.toggle('hide', !rev && !scan);
  $('btnReview').textContent = rev ? `開始確認（${rev} 張）` : '辨識中…';
  $('btnReview').disabled = !rev;
}
$('btnReview').onclick = () => { show('review'); openNext(); };

/* ================= 名片：確認 ================= */
let cur = null;
async function openNext() {
  const its = (await DB.all('items')).filter(i => i.kind === 'card' && i.status === 'review').sort((a, b) => a.created - b.created);
  const ps = (await DB.all('photos')).filter(p => p.status === 'pending' || p.status === 'scanning');
  cur = its[0] || null;
  $('qProg').textContent = its.length ? `剩 ${its.length} 張` : '';
  $('waitBox').classList.toggle('hide', !!cur);
  $('reviewBody').classList.toggle('hide', !cur);
  if (!cur) { if (!ps.length) { show('cards'); status('全部確認完成', 2000); } else $('waitBox').textContent = token ? `辨識中，還有 ${ps.length} 張照片…` : '等待重新登入後繼續辨識…'; return; }
  cur.tags = cur.tags || [];
  renderShots(); fillForm();
}
const urls = [];
function renderShots() {
  urls.splice(0).forEach(u => URL.revokeObjectURL(u));
  const box = $('shots'); box.textContent = '';
  for (const side of ['front', 'back']) {
    const b = cur[side]; if (!b) continue;
    const u = URL.createObjectURL(b); urls.push(u);
    const w = el('div', { className: 'shotwrap' }, el('img', { className: 'shot', src: u, alt: side === 'front' ? '名片正面' : '名片反面' }));
    const r = el('div', { className: 'rot' });
    for (const [t, d, lab] of [['↺', -90, '逆時針轉'], ['↻', 90, '順時針轉']]) {
      const btn = el('button', { type: 'button', textContent: t, ariaLabel: lab });
      btn.onclick = async () => { collect(); cur[side] = await rotate(cur[side], d); await DB.put('items', cur); renderShots(); };
      r.append(btn);
    }
    w.append(r); box.append(w);
  }
}
function multiRow(box, kind, v) {
  const row = el('div', { className: 'multi' + (kind === 'email' ? ' one' : '') });
  if (kind === 'phone') {
    const s = el('select'); for (const [k, t] of Object.entries(PHONE_LABEL)) s.append(el('option', { value: k, textContent: t, selected: k === (v.label || 'mobile') }));
    row.append(s, el('input', { type: 'tel', value: v.number || '' }));
  } else row.append(el('input', { type: 'email', value: v || '' }));
  const x = el('button', { type: 'button', textContent: '✕', ariaLabel: '刪除' }); x.onclick = () => row.remove(); row.append(x);
  box.append(row);
}
function fillForm() {
  const d = cur.data;
  $('fName').value = d.name || ''; $('fNameEn').value = d.name_en || ''; $('fCompany').value = d.company || '';
  $('fDept').value = d.department || ''; $('fTitle').value = d.title || ''; $('fAddr').value = d.address || '';
  $('fWeb').value = d.website || ''; $('fNote').value = d.other || '';
  $('fPhones').textContent = ''; (d.phones || []).forEach(p => multiRow($('fPhones'), 'phone', p));
  $('fEmails').textContent = ''; (d.emails || []).forEach(x => multiRow($('fEmails'), 'email', x));
  renderTags(); renderDups();
}
function collect() {
  if (!cur) return;
  const d = cur.data;
  d.name = $('fName').value.trim(); d.name_en = $('fNameEn').value.trim(); d.company = $('fCompany').value.trim();
  d.department = $('fDept').value.trim(); d.title = $('fTitle').value.trim(); d.address = $('fAddr').value.trim();
  d.website = $('fWeb').value.trim(); d.other = $('fNote').value.trim();
  d.phones = [...$('fPhones').children].map(r => ({ label: r.children[0].value, number: r.children[1].value.trim() })).filter(p => p.number);
  d.emails = [...$('fEmails').children].map(r => r.children[0].value.trim()).filter(Boolean);
  return d;
}
// 編輯中的內容隨時存回手機
let draftT;
$('reviewBody').addEventListener('input', () => { clearTimeout(draftT); draftT = setTimeout(() => { if (cur) { collect(); DB.put('items', cur); } }, 600); });
$('addPhone').onclick = () => multiRow($('fPhones'), 'phone', {});
$('addEmail').onclick = () => multiRow($('fEmails'), 'email', '');
$('fName').addEventListener('change', () => { collect(); renderDups(); });

function renderTags() {
  const box = $('fTags'); box.textContent = '';
  if (!groups.length) { box.append(el('span', { className: 'mute', textContent: '登入後顯示聯絡人標籤' })); return; }
  for (const g of groups) {
    const b = el('button', { type: 'button', className: 'tag', textContent: g.name });
    b.setAttribute('aria-pressed', cur.tags.includes(g.id));
    b.onclick = () => { const i = cur.tags.indexOf(g.id); if (i >= 0) cur.tags.splice(i, 1); else cur.tags.push(g.id); b.setAttribute('aria-pressed', i < 0); DB.put('items', cur); };
    box.append(b);
  }
}
$('btnNewTag').onclick = async () => {
  const name = $('newTag').value.trim(); if (!name || !cur) return;
  const ex = groups.find(g => g.name === name);
  try {
    const id = ex ? ex.id : (await gfetch(PEOPLE + 'contactGroups', { method: 'POST', json: { contactGroup: { name } } })).resourceName;
    if (!ex) { groups.push({ id, name, n: 0 }); groups.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant')); fillTagSelect(); status('已在 Google 聯絡人建立標籤「' + name + '」', 2000); }
    if (!cur.tags.includes(id)) cur.tags.push(id);
    renderTags(); $('newTag').value = ''; DB.put('items', cur);
  } catch (e) { status(e.message, 4000); }
};

function findDups(d) {
  const ph = new Set((d.phones || []).map(p => digits(p.number)).filter(x => x.length >= 8));
  const em = new Set((d.emails || []).map(x => x.toLowerCase()));
  const nm = norm(d.name), ne = norm(d.name_en), out = [];
  for (const c of contacts) {
    let score = 0; const why = [];
    if ((c.phoneNumbers || []).some(p => ph.has(digits(p.value)))) { score += 3; why.push('電話相同'); }
    if ((c.emailAddresses || []).some(e => em.has(String(e.value).toLowerCase()))) { score += 3; why.push('Email 相同'); }
    const cn = (c.names || []).map(n => norm(n.displayName));
    if (nm && cn.includes(nm)) { score += 2; why.push('姓名相同'); } else if (ne && cn.includes(ne)) { score += 1; why.push('英文名相同'); }
    if (score) out.push({ c, score, why });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 3);
}
function renderDups() {
  const box = $('dupBox'); box.textContent = '';
  const dups = findDups(cur.data);
  if (!dups.length) { cur.match = null; return; }
  if (!cur.match || (cur.match !== 'new' && !dups.some(x => x.c.resourceName === cur.match))) cur.match = dups[0].score >= 2 ? dups[0].c.resourceName : 'new';
  const wrap = el('div', { className: 'dup' }, el('b', { textContent: '聯絡人裡可能已有這個人' }));
  const opt = (val, title, sub) => { const r = el('input', { type: 'radio', name: 'dup', value: val, checked: cur.match === val }); r.onchange = () => { cur.match = val; DB.put('items', cur); }; wrap.append(el('label', {}, r, el('span', {}, el('b', { textContent: title }), el('span', { className: 'mute', textContent: sub })))); };
  for (const { c, why } of dups) { const o = c.organizations?.[0] || {}; opt(c.resourceName, '合併到：' + (c.names?.[0]?.displayName || '（無姓名）'), ' ' + [o.name, o.title].filter(Boolean).join('・') + '（' + why.join('、') + '）'); }
  opt('new', '新增為另一個人', '');
  box.append(wrap);
}

async function handleBack(file) {
  if (!file || !cur) return;
  const item = cur;
  try {
    status('辨識反面中…');
    const photo = await loadPhoto(file);
    const r = await ai('scanCard', { mode: 'back', image: { mediaType: 'image/jpeg', data: photo.b64 } });
    const b = r.cards?.[0];
    item.back = await rotate(await crop(photo, b?.box), +(b?.rotation) || 0);
    if (b) { item.raw.push(b); if (item === cur) collect(); mergeInto(item.data, b); }
    await DB.put('items', item);
    if (item === cur) { renderShots(); fillForm(); }
    status('已加入反面', 1800);
  } catch (e) { status(e.message, 4000); }
}
$('inBackCam').onchange = e => { handleBack(e.target.files[0]); e.target.value = ''; };
$('inBackLib').onchange = e => { handleBack(e.target.files[0]); e.target.value = ''; };
function mergeInto(a, b) {
  for (const k of ['name', 'name_en', 'company', 'department', 'title', 'address', 'website']) if (!a[k] && b[k]) a[k] = b[k];
  if (b.other) a.other = [a.other, b.other].filter(Boolean).join('\n');
  a.phones = a.phones || []; a.emails = a.emails || [];
  const pn = new Set(a.phones.map(p => digits(p.number)));
  for (const p of b.phones || []) if (!pn.has(digits(p.number))) a.phones.push(p);
  const em = new Set(a.emails.map(x => x.toLowerCase()));
  for (const x of b.emails || []) if (!em.has(x.toLowerCase())) a.emails.push(x);
}

$('btnSave').onclick = async () => {
  if (!cur) return;
  const d = collect();
  if (!d.name && !d.name_en && !d.company) { status('至少要有姓名或單位', 2500); return; }
  cur.status = 'queued'; cur.queuedAt = Date.now();
  await DB.put('items', cur);
  status('已排入上傳：' + (d.name || d.name_en || d.company), 1500);
  cur = null; pumpSave(); openNext();
};
$('btnDiscard').onclick = async () => {
  if (!cur || !confirmInline('btnDiscard', '確定刪除？')) return;
  await DB.del('items', cur.id); await cleanupPhoto(cur.photoId); cur = null; openNext();
};
function confirmInline(id, msg) {
  const b = $(id);
  if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; return true; }
  b.dataset.label = b.textContent; b.dataset.armed = '1'; b.textContent = msg;
  setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; } }, 3000);
  return false;
}
async function cleanupPhoto(pid) {
  if (!pid) return;
  const left = (await DB.all('items')).some(i => i.photoId === pid);
  if (!left) await DB.del('photos', pid);
}

/* ================= 背景上傳 ================= */
let saving = false;
async function pumpSave() {
  if (saving || !token || !ready) return;
  saving = true;
  try {
    for (;;) {
      const it = (await DB.all('items')).filter(i => i.status === 'queued' || i.status === 'saving').sort((a, b) => (a.queuedAt || a.created) - (b.queuedAt || b.created))[0];
      if (!it) break;
      it.status = 'saving'; await DB.put('items', it); refreshQueue();
      try {
        if (it.kind === 'card') await saveCard(it); else await saveMeeting(it);
        await DB.del('items', it.id);
        if (it.kind === 'card') await cleanupPhoto(it.photoId);
        buildIndex(); renderRecentCards(); renderRecentMeets();
      } catch (e) {
        it.status = e.login ? 'queued' : 'error'; it.error = e.message; await DB.put('items', it);
        if (e.login) break;
      }
    }
  } finally { saving = false; refreshQueue(); }
}
const step = async (it, key, fn) => { if (it[key] === undefined || it[key] === null) { it[key] = await fn(); await DB.put('items', it); } return it[key]; };

async function saveCard(it) {
  const d = it.data, who = d.name || d.name_en || d.company, day = today();
  await step(it, 'origId', async () => {
    const p = await DB.get('photos', it.photoId);
    if (!p) return '';
    if (!p.origId) { p.origId = await upload(p.blob, `${day}_${who}_原始照片.jpg`, store.orig, p.blob.type || 'image/jpeg'); await DB.put('photos', p); }
    return p.origId;
  });
  await step(it, 'frontId', () => upload(it.front, `${day}_${who}_正面.jpg`, store.img, 'image/jpeg'));
  if (it.back) await step(it, 'backId', () => upload(it.back, `${day}_${who}_反面.jpg`, store.img, 'image/jpeg'));
  await step(it, 'contactId', () => (it.match && it.match !== 'new') ? updateContact(it.match, d) : createContact(d));
  it.tagDone = it.tagDone || [];
  for (const g of it.tags || []) if (!it.tagDone.includes(g)) {
    await gfetch(PEOPLE + g + '/members:modify', { method: 'POST', json: { resourceNamesToAdd: [it.contactId] } });
    it.tagDone.push(g); await DB.put('items', it);
    const c = contacts.find(x => x.resourceName === it.contactId);
    if (c) (c.memberships = c.memberships || []).push({ contactGroupMembership: { contactGroupResourceName: g } });
  }
  const tagNames = (it.tags || []).map(id => groups.find(g => g.id === id)?.name).filter(Boolean).join('、');
  const pid = await step(it, 'personId', async () => {
    const ex = D.people.find(p => p[3] === it.contactId); if (ex) return ex[0];
    const row = [uid('P'), d.name, d.name_en, it.contactId, tagNames, '', nowStr()];
    await appendRows('人物', [row]); D.people.push(row); return row[0];
  });
  await step(it, 'rowDone', async () => {
    const row = [uid('C'), pid, d.name, d.company, d.department, d.title,
      (d.phones || []).map(p => PHONE_LABEL[p.label] + ' ' + p.number).join('\n'), (d.emails || []).join('\n'), d.address, d.website,
      it.frontId, it.backId || '', day, JSON.stringify({ model: it.model, ai: it.raw }), it.origId || ''];
    await appendRows('名片', [row]); D.cards.push(row); return true;
  });
}
function personBody(d) {
  const b = {
    names: [{ unstructuredName: d.name || d.name_en }],
    organizations: (d.company || d.title || d.department) ? [{ name: d.company, department: d.department, title: d.title, type: 'work' }] : [],
    phoneNumbers: (d.phones || []).map(p => ({ value: p.number, type: p.label === 'fax' ? 'workFax' : p.label })),
    emailAddresses: (d.emails || []).map(v => ({ value: v, type: 'work' })),
    addresses: d.address ? [{ formattedValue: d.address, type: 'work' }] : [],
    urls: d.website ? [{ value: d.website, type: 'work' }] : []
  };
  if (d.name && d.name_en) b.nicknames = [{ value: d.name_en }];
  return b;
}
async function createContact(d) {
  const b = personBody(d);
  b.biographies = [{ value: `由名片 App 建立 ${today()}` + (d.other ? '\n' + d.other : ''), contentType: 'TEXT_PLAIN' }];
  const r = await gfetch(PEOPLE + 'people:createContact?personFields=names', { method: 'POST', json: b });
  contacts.push(Object.assign(r, { phoneNumbers: b.phoneNumbers, emailAddresses: b.emailAddresses, organizations: b.organizations, memberships: [] }));
  return r.resourceName;
}
// 只補上新的電話、Email、地址、網址；單位職稱換成最新名片；姓名與備註不動
async function updateContact(rn, d) {
  const fields = 'phoneNumbers,emailAddresses,organizations,addresses,urls';
  const p = await gfetch(PEOPLE + rn + '?personFields=' + fields);
  const n = personBody(d);
  const have = (arr, key, f) => new Set((arr || []).map(x => f(x[key])));
  const ph = have(p.phoneNumbers, 'value', digits), em = have(p.emailAddresses, 'value', x => String(x).toLowerCase());
  const ad = have(p.addresses, 'formattedValue', norm), ur = have(p.urls, 'value', x => String(x).toLowerCase());
  const body = { etag: p.etag,
    phoneNumbers: [...(p.phoneNumbers || []), ...n.phoneNumbers.filter(x => !ph.has(digits(x.value)))],
    emailAddresses: [...(p.emailAddresses || []), ...n.emailAddresses.filter(x => !em.has(x.value.toLowerCase()))],
    addresses: [...(p.addresses || []), ...n.addresses.filter(x => !ad.has(norm(x.formattedValue)))],
    urls: [...(p.urls || []), ...n.urls.filter(x => !ur.has(x.value.toLowerCase()))],
    organizations: n.organizations.length ? [...n.organizations, ...(p.organizations || []).filter(o => o.name !== d.company)] : (p.organizations || [])
  };
  await gfetch(PEOPLE + rn + ':updateContact?updatePersonFields=' + fields, { method: 'PATCH', json: body });
  const c = contacts.find(x => x.resourceName === rn);
  if (c) Object.assign(c, { phoneNumbers: body.phoneNumbers, emailAddresses: body.emailAddresses, organizations: body.organizations });
  return rn;
}

function renderRecentCards() {
  const box = $('recentCards'); box.textContent = '';
  const rows = D.cards.slice(-20).reverse();
  if (!rows.length) { box.append(el('p', { className: 'mute', textContent: '還沒有名片。' })); return; }
  for (const v of rows) {
    const it = el('div', { className: 'item' }, el('div', {}, el('b', { textContent: v[2] || '（無姓名）' }), el('span', { className: 'mute', textContent: [v[3], v[5]].filter(Boolean).join('・') })), el('span', { className: 'when', textContent: v[12] || '' }));
    it.onclick = () => openPerson(pidKey.get(v[1]), 'cards');
    box.append(it);
  }
}

/* ================= 會面 ================= */
let mDraft = null;
const DRAFT_ID = 'meet-draft';
async function loadDraft() {
  mDraft = await DB.get('items', DRAFT_ID);
  if (!mDraft) mDraft = { id: DRAFT_ID, kind: 'draft', status: 'draft', m: { date: today(), time: nowHM(), dur: '60', place: '', topic: '', content: '', summary: '', parts: [], cal: true }, files: [] };
  const m = mDraft.m;
  $('mDate').value = m.date; $('mTime').value = m.time; $('mDur').value = m.dur; $('mPlace').value = m.place; $('mTopic').value = m.topic;
  $('mContent').value = m.content; $('mSummary').value = m.summary; $('mCal').checked = m.cal;
  renderParts(); renderFiles();
}
function collectMeet() {
  const m = mDraft.m;
  m.date = $('mDate').value || today(); m.time = $('mTime').value || '09:00'; m.dur = $('mDur').value;
  m.place = $('mPlace').value.trim(); m.topic = $('mTopic').value.trim();
  m.content = $('mContent').value; m.summary = $('mSummary').value; m.cal = $('mCal').checked;
}
let mT;
$('v-meet').addEventListener('input', e => { if (e.target.id === 'mWho') return; clearTimeout(mT); mT = setTimeout(() => { collectMeet(); DB.put('items', mDraft); }, 500); });
$('mCal').onchange = () => { collectMeet(); DB.put('items', mDraft); };

function renderParts() {
  const box = $('mParts'); box.textContent = '';
  for (const p of mDraft.m.parts) {
    const x = el('button', { type: 'button', textContent: '✕', ariaLabel: '移除' + p.name });
    x.onclick = () => { mDraft.m.parts = mDraft.m.parts.filter(q => q.key !== p.key); DB.put('items', mDraft); renderParts(); };
    box.append(el('span', { className: 'chip' }, p.name, x));
  }
}
function addPart(e) {
  if (!mDraft.m.parts.some(p => p.key === e.key)) mDraft.m.parts.push({ key: e.key, name: e.name, contact: e.contact?.resourceName || '', pid: e.pids[0] || '' });
  DB.put('items', mDraft); renderParts();
  $('mWho').value = ''; $('mSugg').classList.add('hide');
}
$('mWho').addEventListener('input', () => {
  const q = norm($('mWho').value), box = $('mSugg'); box.textContent = '';
  if (!q) { box.classList.add('hide'); return; }
  const res = [...ents.values()].filter(e => e.name && e.text.includes(q)).sort((a, b) => (b.last || '').localeCompare(a.last || '') || b.cards.length - a.cards.length).slice(0, 12);
  for (const e of res) { const d = el('div', {}, el('b', { textContent: e.name }), ' ', el('span', { className: 'mute', textContent: e.org })); d.onclick = () => addPart(e); box.append(d); }
  if (!res.length) box.append(el('div', { className: 'mute', textContent: '找不到。新認識的人請先拍名片存檔。' }));
  box.classList.remove('hide');
});

function renderFiles() {
  const box = $('mFiles'); box.textContent = '';
  mDraft.files.forEach((f, i) => {
    const x = el('button', { type: 'button', className: 'link', textContent: '移除' });
    x.onclick = () => { mDraft.files.splice(i, 1); DB.put('items', mDraft); renderFiles(); };
    box.append(el('div', { className: 'item' }, el('div', {}, el('b', { textContent: f.name }), el('span', { className: 'mute', textContent: Math.ceil(f.blob.size / 1024) + ' KB' })), x));
  });
}
async function addFiles(list) {
  for (const f of list) mDraft.files.push({ name: f.name || ('照片_' + nowHM().replace(':', '') + '.jpg'), blob: f });
  await DB.put('items', mDraft); renderFiles();
}
$('mCam').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
$('mPick').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };

$('btnSum').onclick = async () => {
  collectMeet();
  if (!mDraft.m.content.trim()) { status('先輸入談話內容', 2000); return; }
  $('btnSum').disabled = true; $('sumState').textContent = '整理中…';
  try {
    const ctx = [mDraft.m.date, mDraft.m.place, mDraft.m.topic, mDraft.m.parts.map(p => p.name).join('、')].filter(Boolean).join('；');
    const r = await ai('summarize', { text: mDraft.m.content, context: ctx });
    $('mSummary').value = r.text; collectMeet(); await DB.put('items', mDraft);
    $('sumState').textContent = '完成，可以再修改';
  } catch (e) { $('sumState').textContent = e.message; }
  finally { $('btnSum').disabled = false; }
};

$('btnMeetSave').onclick = async () => {
  collectMeet();
  const m = mDraft.m;
  if (!m.parts.length && !m.topic && !m.content.trim()) { status('至少要有對象、主題或內容', 2500); return; }
  const it = { id: uid('M'), kind: 'meeting', status: 'queued', created: Date.now(), queuedAt: Date.now(), m: JSON.parse(JSON.stringify(m)), files: mDraft.files };
  await DB.put('items', it);
  await DB.del('items', DRAFT_ID); await loadDraft();
  status('已排入上傳', 1500); refreshQueue(); pumpSave();
};
$('btnMeetClear').onclick = async () => { if (!confirmInline('btnMeetClear', '確定清空？')) return; await DB.del('items', DRAFT_ID); await loadDraft(); };

async function resolvePerson(p) {
  if (p.pid && D.people.some(r => r[0] === p.pid)) return p.pid;
  if (p.contact) { const ex = D.people.find(r => r[3] === p.contact); if (ex) return ex[0]; }
  const e = ents.get(p.key);
  const tags = [...(e?.tags || [])].map(id => groups.find(g => g.id === id)?.name).filter(Boolean).join('、');
  const row = [uid('P'), p.name, '', p.contact || '', tags, '', nowStr()];
  await appendRows('人物', [row]); D.people.push(row); buildIndex();
  return row[0];
}
async function saveMeeting(it) {
  const m = it.m, title = (m.topic || m.parts.map(p => p.name).join('、') || '會面').slice(0, 40);
  it.mid = it.mid || uid('M');
  if (it.files.length) {
    const fid = await step(it, 'folderId', () => monthFolder(m.date.slice(0, 7)));
    it.fileIds = it.fileIds || [];
    for (let i = 0; i < it.files.length; i++) if (!it.fileIds[i]) {
      const f = it.files[i];
      it.fileIds[i] = await upload(f.blob, `${m.date}_${title}_${f.name}`, fid, f.blob.type);
      await DB.put('items', it);
    }
  }
  const pids = await step(it, 'pids', async () => { const out = []; for (const p of m.parts) out.push(await resolvePerson(p)); return out; });
  if (m.cal && hasCal()) await step(it, 'eventId', async () => {
    const start = new Date(`${m.date}T${m.time}:00`), end = new Date(start.getTime() + (+m.dur || 60) * 60000);
    const iso = d => ymd(d) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':00';
    const names = m.parts.map(p => p.name).join('、');
    const desc = [names && '對象：' + names, m.summary || m.content, '（由名片會面紀錄 App 建立）'].filter(Boolean).join('\n\n');
    const r = await gfetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', { method: 'POST', json: {
      summary: '會面：' + (m.topic ? m.topic + (names ? '（' + names + '）' : '') : names || '會面'),
      location: m.place || undefined, description: desc,
      start: { dateTime: iso(start), timeZone: 'Asia/Taipei' }, end: { dateTime: iso(end), timeZone: 'Asia/Taipei' } } });
    return r.id;
  });
  await step(it, 'rowM', async () => { const row = [it.mid, `${m.date} ${m.time}`, m.place, m.topic, m.content, m.summary, it.eventId || '', m.dur]; await appendRows('會面', [row]); D.meets.push(row); return true; });
  if (pids.length) await step(it, 'rowP', async () => { const rows = pids.map(p => [it.mid, p]); await appendRows('會面參與者', rows); D.parts.push(...rows); return true; });
  if (it.files.length) await step(it, 'rowA', async () => {
    const rows = it.files.map((f, i) => [uid('A'), it.mid, /^image\//.test(f.blob.type) ? '照片' : /^audio\//.test(f.blob.type) ? '錄音' : '文件', it.fileIds[i], '', f.name]);
    await appendRows('附件', rows); D.atts.push(...rows); return true;
  });
}

function meetEl(m, opts = {}) {
  const names = partNames(m[0]).join('、');
  const atts = D.atts.filter(a => a[1] === m[0]);
  const det = el('details', {},
    el('summary', {}, el('div', { className: 'item', style: 'border:0;padding:0' },
      el('div', {}, el('b', { textContent: m[3] || names || '會面' }), el('div', { className: 'mute', textContent: [opts.noNames ? '' : (m[3] ? names : ''), m[2]].filter(Boolean).join('・') }), opts.snip || null),
      el('span', { className: 'when', textContent: m[1] || '' }))));
  const body = el('div', { style: 'padding:8px 0 4px' });
  if (m[5]) body.append(el('div', { className: 'f', textContent: '重點摘要' }), el('div', { className: 'pre', textContent: m[5] }));
  if (m[4]) body.append(el('div', { className: 'f', textContent: '談話內容' }), el('div', { className: 'pre', textContent: m[4] }));
  if (atts.length) { body.append(el('div', { className: 'f', textContent: '附件' })); for (const a of atts) body.append(el('div', {}, el('a', { href: driveLink(a[3]), target: '_blank', rel: 'noopener', textContent: (a[2] || '檔案') + '：' + (a[5] || a[3]) }))); }
  if (!opts.noNames) {
    const ps = D.parts.filter(p => p[0] === m[0]).map(p => pidKey.get(p[1])).filter(Boolean);
    if (ps.length) { const r = el('div', { className: 'row' }); for (const k of ps) { const b = el('button', { type: 'button', className: 'ghost small', textContent: ents.get(k)?.name || '' }); b.onclick = () => openPerson(k, view); r.append(b); } body.append(r); }
  }
  det.append(body);
  return el('div', { className: 'item', style: 'display:block' }, det);
}
function renderRecentMeets() {
  const box = $('recentMeets'); box.textContent = '';
  const rows = [...D.meets].sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 20);
  if (!rows.length) { box.append(el('p', { className: 'mute', textContent: '還沒有會面紀錄。' })); return; }
  for (const m of rows) box.append(meetEl(m));
}

/* ================= 查詢 ================= */
function fillTagSelect() {
  const s = $('sTag'), v = s.value; s.textContent = ''; s.append(el('option', { value: '', textContent: '全部' }));
  for (const g of groups) s.append(el('option', { value: g.id, textContent: `${g.name}（${g.n}）` }));
  s.value = v;
}
for (const b of document.querySelectorAll('[data-range]')) b.onclick = () => {
  const n = new Date(); let a, z = n;
  if (b.dataset.range === 'week') { a = new Date(n); a.setDate(n.getDate() - ((n.getDay() + 6) % 7)); }
  if (b.dataset.range === 'month') a = new Date(n.getFullYear(), n.getMonth(), 1);
  if (b.dataset.range === 'lastmonth') { a = new Date(n.getFullYear(), n.getMonth() - 1, 1); z = new Date(n.getFullYear(), n.getMonth(), 0); }
  if (b.dataset.range === 'year') a = new Date(n.getFullYear(), 0, 1);
  $('sFrom').value = ymd(a); $('sTo').value = ymd(z); runSearch();
};
$('sClear').onclick = () => { $('sQ').value = ''; $('sFrom').value = ''; $('sTo').value = ''; $('sTag').value = ''; runSearch(); };
let sT;
for (const id of ['sQ', 'sFrom', 'sTo', 'sTag']) $(id).addEventListener('input', () => { clearTimeout(sT); sT = setTimeout(runSearch, 200); });

function hl(text, q) {
  const s = String(text || ''); if (!q) return s;
  const i = s.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return s;
  const a = Math.max(0, i - 20);
  return el('span', {}, (a ? '…' : '') + s.slice(a, i), el('mark', { textContent: s.slice(i, i + q.length) }), s.slice(i + q.length, i + q.length + 60));
}
function runSearch() {
  const box = $('sResults'); box.textContent = '';
  if (!ready) { $('sCount').textContent = '登入並載入資料後即可查詢。'; return; }
  const raw = $('sQ').value.trim(), q = norm(raw), qd = digits(raw), from = $('sFrom').value, to = $('sTo').value, tag = $('sTag').value;
  if (!q && !from && !to && !tag) { $('sCount').textContent = '輸入關鍵字，或選日期區間、標籤。'; return; }
  const out = [];
  for (const e of ents.values()) {
    if (!e.name) continue;
    if (tag && !e.tags.has(tag)) continue;
    let ms = e.meets;
    if (from || to) { ms = ms.filter(m => { const d = String(m[1]).slice(0, 10); return (!from || d >= from) && (!to || d <= to); }); if (!ms.length) continue; }
    let snip = null, hit = !q;
    if (q) {
      if (e.text.includes(q) || (qd.length >= 4 && e.phones.some(p => p.includes(qd)))) hit = true;
      const mm = ms.find(m => norm([m[2], m[3], m[4], m[5]].join(' ')).includes(q));
      if (mm) { hit = true; const src = [m4(mm, raw)].find(Boolean); snip = el('span', { className: 'snip' }, `${String(mm[1]).slice(0, 10)}：`, hl(src, raw)); }
    }
    if (!hit) continue;
    out.push({ e, snip, last: ms.reduce((a, m) => (m[1] > a ? m[1] : a), '') });
  }
  out.sort((a, b) => (b.last || '').localeCompare(a.last || '') || b.e.cards.length - a.e.cards.length || a.e.name.localeCompare(b.e.name, 'zh-Hant'));
  $('sCount').textContent = `找到 ${out.length} 人` + (out.length > 100 ? '，顯示前 100 位' : '');
  for (const { e, snip, last } of out.slice(0, 100)) {
    const it = el('div', { className: 'item' }, el('div', {}, el('b', { textContent: e.name }), el('span', { className: 'mute', textContent: e.org }), snip), el('span', { className: 'when', textContent: last ? last.slice(0, 10) : '' }));
    it.onclick = () => openPerson(e.key, 'search');
    box.append(it);
  }
}
function m4(m, raw) { const r = raw.toLowerCase(); return [m[5], m[4], m[3], m[2]].find(x => String(x || '').toLowerCase().includes(r)) || m[5] || m[4] || m[3]; }

/* ================= 人物頁 ================= */
function openPerson(key, from) {
  const e = ents.get(key); if (!e) return;
  backTo = from || 'search';
  const h = $('pHead'); h.textContent = '';
  h.append(el('h2', { style: 'font-size:22px;margin:0', textContent: e.name }));
  if (e.en) h.append(el('div', { className: 'mute', textContent: e.en }));
  if (e.org) h.append(el('div', { textContent: e.org }));
  const phones = new Map();
  for (const p of e.contact?.phoneNumbers || []) phones.set(digits(p.value), p.value);
  for (const c of e.cards) for (const l of String(c[6] || '').split('\n')) if (l.trim()) { const v = l.replace(/^\S+\s/, ''); if (!phones.has(digits(v))) phones.set(digits(v), v); }
  for (const v of phones.values()) h.append(el('div', {}, el('a', { href: 'tel:' + v.replace(/#.*/, '').replace(/[^\d+]/g, ''), textContent: v })));
  const mails = new Set([...(e.contact?.emailAddresses || []).map(x => x.value), ...e.cards.flatMap(c => String(c[7] || '').split('\n'))].filter(Boolean));
  for (const v of mails) h.append(el('div', {}, el('a', { href: 'mailto:' + v, textContent: v })));
  const tg = [...e.tags].map(id => groups.find(g => g.id === id)?.name).filter(Boolean);
  if (tg.length) { const t = el('div', { className: 'tags', style: 'margin-top:8px' }); for (const n of tg) t.append(el('span', { className: 'tag', textContent: n })); h.append(t); }
  const r = el('div', { className: 'row' });
  const nb = el('button', { type: 'button', textContent: '新增會面' });
  nb.onclick = async () => { await loadDraft(); addPart(e); show('meet'); };
  r.append(nb);
  if (e.contact) r.append(el('a', { className: 'btn ghost small', href: 'https://contacts.google.com/person/' + e.contact.resourceName.split('/')[1], target: '_blank', rel: 'noopener', textContent: 'Google 聯絡人' }));
  h.append(r);

  const tl = $('pTimeline'); tl.textContent = '';
  const evs = [...e.meets.map(m => ({ d: String(m[1]), m })), ...e.cards.map(c => ({ d: String(c[12] || ''), c }))].sort((a, b) => b.d.localeCompare(a.d));
  if (!evs.length) tl.append(el('p', { className: 'mute', textContent: '還沒有名片或會面紀錄。' }));
  for (const v of evs) {
    if (v.m) tl.append(el('div', { className: 'ev' }, meetEl(v.m, { noNames: false })));
    else {
      const c = v.c, links = el('div', { className: 'row', style: 'margin-top:4px' });
      for (const [id, t] of [[c[10], '正面'], [c[11], '反面'], [c[14], '原始照片']]) if (id) links.append(el('a', { href: driveLink(id), target: '_blank', rel: 'noopener', textContent: t }));
      tl.append(el('div', { className: 'ev cardev' }, el('div', { className: 'd', textContent: (c[12] || '') + '　取得名片' }), el('div', { textContent: [c[3], c[4], c[5]].filter(Boolean).join('・') }), links));
    }
  }
  show('person');
}

/* ================= 設定 ================= */
$('btnOut').onclick = () => { if (token && window.google) google.accounts.oauth2.revoke(token, () => {}); token = null; try { localStorage.removeItem('tk'); } catch (e) {} ready = false; show('signin'); };
$('btnPing').onclick = async () => {
  $('aiState').className = 'mute'; $('aiState').textContent = '測試中…';
  try {
    if (!token) throw loginErr();
    const j = await (await fetch(AI_URL, { method: 'POST', body: JSON.stringify({ action: 'ping', token }) })).json();
    if (!j.ok) throw new Error(j.error);
    $('aiState').className = 'okc'; $('aiState').textContent = `連線正常：${j.email}，模型 ${j.model}，金鑰${j.keySet ? '已設定' : '尚未設定'}`;
  } catch (e) { $('aiState').className = 'err'; $('aiState').textContent = e.message; }
};
async function refreshLocal() {
  const [ps, its] = await Promise.all([DB.all('photos'), DB.all('items')]);
  const size = [...ps.map(p => p.blob?.size || 0), ...its.map(i => (i.front?.size || 0) + (i.back?.size || 0) + (i.files || []).reduce((a, f) => a + f.blob.size, 0))].reduce((a, b) => a + b, 0);
  $('localState').textContent = `照片 ${ps.length} 張、待處理項目 ${its.filter(i => i.kind !== 'draft').length} 筆，約 ${(size / 1048576).toFixed(1)} MB。上傳完成後會自動清除。` + (hasCal() ? '' : ' 尚未允許 Google 日曆權限，會面不會同步到日曆；登出後重新登入並勾選即可。');
}

/* ================= 開始 ================= */
async function boot() {
  if (!CLIENT_ID) { show('setup'); return; }
  const s = el('script', { src: 'https://accounts.google.com/gsi/client', async: true }); s.onload = initGis;
  s.onerror = () => { $('err').textContent = '無法載入 Google 登入，請確認網路。'; };
  document.head.append(s);
  // 中斷的辨識改回待處理
  for (const p of await DB.all('photos')) if (p.status === 'scanning') { p.status = 'pending'; await DB.put('photos', p); }
  for (const i of await DB.all('items')) if (i.status === 'saving') { i.status = 'queued'; await DB.put('items', i); }
  await loadDraft();
  loadToken();
  if (token || everLoggedIn()) start(); else show('signin');
}
boot();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
