'use strict';
{
/* ================= 版本 ================= */
const APP_VERSION = '2.21.1';
const SCRIPT_NEED = '2.9.4'; // 需要的 Apps Script 版本
const pendWebs = new Map(); // 排隊存檔中的名片帶的網路資訊（姓名 → web）
const APP_DATE = '2026-12-28';
const CHANGES = [
  'v2.21.1（2026-12-28）：圖示檔換新檔名，避免手機安裝時沿用舊圖示',
  'v2.21.0（2026-12-27）：查詢可同時找行程、會面、人物與單位並分組顯示，可依行事曆與行程標籤篩選，結果可匯出 CSV；行程詳情新增「複製行程」；桌機新增或編輯行程時，月曆先顯示虛線的暫定行程',
  'v2.20.0（2026-12-27）：登出時清除這台裝置上的人物、會面、行程與圖片暫存（雲端資料不動；有未上傳的資料會先提醒）；會面同步的行程預設放「公務」行事曆，改名或換裝置都不受影響；App 裡改過的行事曆名稱會同步到 Google 日曆',
  'v2.19.0（2026-12-27）：桌機行事曆放到全版，格子與每天顯示的行程數隨視窗大小調整；點行程或新增行程時，右側面板滑入、月曆留在旁邊；週檢視改為時間軸（整天列、目前時間線、點空白處新增）；側欄可收合；名片、行程、會面清單加上分隔線與類型符號，標籤改莫蘭迪藍、重點摘要改莫蘭迪深綠',
  'v2.18.0（2026-12-24）：桌機／寬螢幕版面：選單移到左側；螢幕夠寬時右邊多一個側欄，可切換「行程」（預設，顯示選取那天的行程）、「名片」（找人、看名片與會面紀錄）、「會面」（最近的會面）；點月曆上的會面行程，側欄直接顯示參加者的名片。手機版不變',
  'v2.17.0（2026-12-24）：行事曆設定新增「搬移行程」，可把 Google 主日曆的行程整批搬到「正工程司」等行事曆（事件 ID 不變，會面連結、提醒、重複設定都保留）；新增「會面紀錄同步的行程放在」設定，預設「正工程司」，並自動套「會面」標籤顏色；會面表單選既有行程時，會查所有行事曆',
  'v2.16.0（2026-12-24）：設定頁新增「介面顏色」：7 組配色可選（含配合新圖示的青綠），也能自訂主色與強調色；外觀可選跟隨系統、淺色或深色',
  'v2.15.1（2026-12-24）：換上新的 App 圖示（立體月曆、名片與會面圖示）',
  'v2.15.0（2026-12-24）：新增行程可加「會面對象」（從聯絡人挑選，或拍照辨識到的出席者）；有對象的行程會同時建立「預定會面」，行事曆上標「預定會面」，打開可看每位對象上次見面的重點（會前準備）；會面結束後，行事曆最上方列出「待補會面紀錄」，可直接寫紀錄或略過；刪除行程時，沒寫內容的預定會面一起刪除',
  'v2.14.0（2026-12-24）：App 改名為「人脈曆」並換上新圖示（月曆裡用線串起的人像）；「設定」分頁新增「行事曆設定」入口，行事曆上的按鈕改為「⚙ 設定」；行事曆設定新增「新增行程預設放在哪本行事曆」與「預設提醒」',
  'v2.13.0（2026-12-24）：主分頁左右滑動改為整個畫面都能滑（含空白處、標題列、底部分頁列），並加上跟手與滑入動畫；只有月曆格子、星期列表（換月／換週）與輸入欄位不算。新增行程可拍照或匯入圖片／PDF（開會通知單、公文、邀請函）自動填入標題、日期時間、地點與出席對象',
  'v2.12.0（2026-12-24）：行事曆改版：「正工程司」「私人」身份行事曆（在您的 Google 帳號各建一本日曆，可勾選同時顯示；需重新登入一次並允許）；每本行事曆有自己的標籤名稱與顏色；月曆跨日行程顯示成色帶、格子加大；新增「星期」檢視（每天一列）；行事曆設定頁（預設檢視、一週起始日、國定假日、聯絡人生日、標籤管理）；新增行程可選行事曆與標籤；主分頁可左右滑動切換',
  'v2.11.0（2026-12-23）：新增「行事曆」分頁：月曆顯示 Google 主日曆行程與國定假日，有會面紀錄的行程以橘色標示；點行程可看會面對象、重點摘要與每位對象上次見面的重點；沒有紀錄的行程可一鍵「寫會面紀錄」（帶入時間地點並連結該行程）；可在 App 內新增、編輯、刪除行程（整天、重複、提醒）；左右滑動換月，離線時顯示上次讀到的行程',
  'v2.10.0（2026-12-15）：新增「Claude收件匣」：Claude 把名片或會面寫進試算表的收件匣分頁，App 同步時自動匯入；名片照一般流程建 Google 聯絡人，只有姓名相同的人先放進待確認；會面的對象或事項對不上、沒有日期或疑似重複時放進「確認辨識結果」核對；匯入後從收件匣刪除',
  'v2.9.6（2026-12-15）：從文件建立會面可「貼上文字」（LINE 對話、Email、會議紀錄）讓 AI 辨識；辨識結果可選「併入既有會面」或「連結 Google 日曆上已有的行程」，新增會面表單也能直接選既有會面補充、或帶入日曆行程（連結的日曆行程不會被修改，也不會另建事件）（需更新 Apps Script 2.9.4）',
  'v2.9.5（2026-12-15）：AI 查詢中改用醒目顏色並加上轉圈動畫；人物頁偵測同一人底下內容相同的重複名片，可一鍵「移除重複」（保留有照片或最早的一張）',
  'v2.9.4（2026-12-14）：修正網路蒐集「連不到 AI 轉送服務」：查詢時間超過 Apps Script 6 分鐘上限被中止。改為先搜尋、再整理兩次請求，整理的兩部分同時送出，搜尋超過 2.5 分鐘就用已查到的資料整理；錯誤訊息分清楚是沒網路還是執行逾時（需更新 Apps Script 2.9.3）',
  'v2.9.3（2026-12-14）：修正網路蒐集「compiled grammar is too large」錯誤（整理步驟拆成兩段，格式被拒時自動改用備援方式）；講師、顧問等非公職人物放寬為查公開專業資訊，稱號與學經歷線索也會拿來搜尋；人物頁出現同名人物時可「合併到這一位」（名片、會面、檔案、關係、履歷一併移過來，Google 聯絡人資料合併後刪除重複的一筆）；同一人連續加入名片時不再重複建立聯絡人或內容相同的名片；設定頁說明 App 與 Apps Script 版本各自編號（需更新 Apps Script 2.9.2）',
  'v2.9.2（2026-12-13）：人物側寫改為分項：處事風格、家庭背景、政黨傾向、問政類型、背景推論、互動建議，查不到的項目逐項說明原因；側寫改用不同顏色與較大字；舊版 Apps Script 查的資料會提示更新後重查（需更新 Apps Script 2.9.1）',
  'v2.9.1（2026-12-13）：網路蒐集會先直接讀取維基百科條目與已知官方網頁（議會個人頁等），民意代表的生日、黨籍、家庭背景、歷屆得票、粉專更容易查到；本人查不到社群帳號時改找服務處官方帳號；民意代表花費上限調為約 NT$5，其他維持 NT$3（需更新 Apps Script 2.9.0）',
  'v2.9.0（2026-12-13）：網路蒐集加上類別判斷、家庭背景（限公開報導且與公職或事業相關）、黨籍變化；民意代表另列選舉得票、議案關注、問政類型（民眾服務／政策提案／創新政見）；建築師、技師與專業廠商另列證照登記、事務所或公司、作品案件，並試查全國建管入口網 OpenData；人物側寫加入背景推論與星座生肖民俗說法；每次查詢顯示花費，預設上限約 NT$3（需更新 Apps Script 2.8.0）',
  'v2.8.0（2026-12-13）：名片頁網路資訊按「加入名片」後，學經歷、生日、人物側寫、最新動態都一併存入，存檔途中打開人物頁也看得到，不必重查；人物頁重新上網查詢前會先確認；網路蒐集加上 Facebook、Instagram、Threads 等本人公開社群帳號（查不到顯示「--」），加入名片時一併存進 Google 聯絡人網址（需更新 Apps Script 2.7.0）',
  'v2.7.1（2026-12-12）：名片頁網路蒐集結果的「加入名片」「只記在 App」按鈕移到結果最上方（底部也保留一組）；舊版查詢結果缺姓名時改用查詢字詞，不再隱藏按鈕',
  'v2.7.0（2026-12-12）：人物頁分為基本資料（生日可自填、星座、生肖）、聯絡資料、個人履歷、人物側寫；網路查到的公開聯絡方式可加入；網路蒐集結果與只記在 App 的人物可「轉成名片」建立 Google 聯絡人',
  'v2.6.1（2026-12-12）：人物頁加上生肖（依農曆新年計算）；生日、星座、生肖、現職查不到時顯示「--」',
  'v2.6.0（2026-12-12）：名片頁可直接上網蒐集人物資訊（輸入姓名職銜，或拍名牌、海報、議程讀出姓名）；網路資訊加上生日與星座，資訊足夠時整理「人物側寫」；標題改為「名片」',
  'v2.5.4（2026-12-12）：人物頁時間軸可刪除舊名片（名片圖移到雲端硬碟垃圾桶，聯絡人不變）',
  'v2.5.3（2026-12-12）：App 有新版時自動更新，不必手動關閉重開',
  'v2.5.2（2026-12-12）：履歷排版改為期間與內容分欄、長文字整齊換行，附註縮小；網路查詢的學經歷寫法更精簡',
  'v2.5.1（2026-12-12）：設定頁可一鍵更新 Apps Script（寫入最新程式並更新原網址的部署）；網路搜尋未開啟時提示設定位置',
  'v2.5.0（2026-12-11）：人物頁新增「個人履歷」（學歷、經歷）與「網路蒐集資訊」（AI 上網查最新動態，附來源）；確認名片時也能先上網查此人',
  'v2.4.2（2026-12-10）：設定頁可查看與更改 Apps Script 網址；連線測試通過後自動重試失敗的辨識',
  'v2.4.1（2026-12-10）：文件辨識會合併同一案件的對話與公文、標出期限與可疑日期；設定頁檢查 Apps Script 版本',
  'v2.4.0（2026-12-10）：從公文、會議資料、LINE 截圖或 PDF 建立會面；一次多檔、一檔多筆；對象與相關事項自動比對；找不到的人只記在 App；文件全文可查詢',
  'v2.3.0（2026-12-09）：會面可標記「相關事項」（專案、案件、活動），事項頁列出所有相關會面；可直接在會面表單建立新事項',
  'v2.2.0（2026-12-09）：單位／學校／專案事件等群組，人物可加入並註明角色；群組頁列出成員與相關會面；依任職單位建議成員',
  'v2.1.0（2026-12-09）：人物與會面可編輯、補充檔案照片；AI 依附件整理人事時地物；手機端資料快取與定時同步；圖片快取；相關人物；版本資訊',
  'v2.0.0（2026-12-08）：手機暫存、背景辨識與上傳、名片轉向、原始照片、會面紀錄、查詢、人物時間軸',
  'v1.0.0（2026-12-07）：拍名片、AI 辨識、標籤、存到聯絡人與雲端'
];

/* ================= 設定 ================= */
const CFG = window.APP_CONFIG || {};
const CLIENT_ID = CFG.GOOGLE_CLIENT_ID || '';
let AI_URL = ''; try { AI_URL = localStorage.getItem('aiUrl') || ''; } catch (e) {}
AI_URL = AI_URL || CFG.APPS_SCRIPT_URL || '';
const SCOPE_CONTACTS = 'https://www.googleapis.com/auth/contacts';
const SCOPE_DRIVE = 'https://www.googleapis.com/auth/drive.file';
const SCOPE_CAL = 'https://www.googleapis.com/auth/calendar.events';
// App 自己建立的日曆（公務、私人…）：只能管理 App 建的那幾本
const SCOPE_APPCAL = 'https://www.googleapis.com/auth/calendar.app.created';
const SCOPES = ['openid', 'email', 'profile', SCOPE_CONTACTS, SCOPE_DRIVE, SCOPE_CAL, SCOPE_APPCAL];
const ROOT = '名片App', IMG_DIR = '名片圖', ORIG_DIR = '名片原始照片', MEET_DIR = '會面', PPL_DIR = '人物檔案', SHEET_NAME = '名片會面資料庫';
const SHEETS = {
  '人物': ['ID', '姓名', '英文名', 'Google聯絡人ID', '標籤', '備註', '建立時間', '更新時間', '單位', '職稱'],
  '名片': ['ID', '人物ID', '姓名', '單位', '部門', '職稱', '電話', 'Email', '地址', '網址', '正面圖ID', '反面圖ID', '取得日期', 'AI原始結果', '原始照片ID'],
  '會面': ['ID', '日期時間', '地點', '主題', '談話內容', 'AI摘要', 'Google日曆事件ID', '時長(分)', '更新時間'],
  '會面參與者': ['會面ID', '人物ID'],
  '附件': ['ID', '會面ID', '類型', '雲端硬碟檔案ID', 'AI轉出文字', '檔名', '人物ID', '建立時間'],
  '關係': ['ID', '人物ID_A', '人物ID_B', '關係', '備註', '建立時間'],
  '團體': ['ID', '名稱', '類型', '備註', '建立時間', '更新時間'],
  '團體成員': ['ID', '團體ID', '人物ID', '角色', '備註', '建立時間'],
  '會面事項': ['會面ID', '團體ID'],
  '人物履歷': ['人物ID', '學歷', '經歷', '網路資訊', '網路查詢時間', '更新時間', '生日'],
  '標籤': ['名稱', 'Google聯絡人群組ID'],
  // Claude（或其他工具）寫入的待匯入資料；App 同步時匯入後清掉。欄位說明見 README
  '行事曆': ['ID', '名稱', 'Google日曆ID', '顏色', '標籤', '順序', '更新時間'],
  'Claude收件匣': ['ID', '類型', '姓名', '英文名', '單位', '部門', '職稱', '電話', 'Email', '地址', '網址', '日期', '時間', '時長(分)', '地點', '主題', '內容', '重點摘要', '參與者', '相關事項', '同步日曆', '備註', '建立時間']
};
const INBOX = 'Claude收件匣';
const SKEY = { '人物': 'people', '名片': 'cards', '會面': 'meets', '會面參與者': 'parts', '附件': 'atts', '關係': 'rels', '團體': 'orgs', '團體成員': 'mems', '會面事項': 'mlinks', '人物履歷': 'profs', '行事曆': 'books' };
const LOAD = ['人物', '名片', '會面', '會面參與者', '附件', '關係', '團體', '團體成員', '會面事項', '人物履歷', '行事曆'];
const PHONE_LABEL = { mobile: '手機', work: '公司', fax: '傳真', home: '住家', other: '其他' };
// 關係是「B 是 A 的 ○○」；從 B 的頁面看要換成相反的稱呼
const REL_TYPES = ['認識', '同事', '朋友', '合作夥伴', '上司', '部屬', '介紹人', '經他介紹', '親屬', '其他'];
const ORG_TYPES = ['單位', '學校', '專案／事件', '委員會／小組', '社團／協會', '其他'];
const REL_INV = { '上司': '部屬', '部屬': '上司', '介紹人': '經他介紹', '經他介紹': '介紹人' };
const PEOPLE = 'https://people.googleapis.com/v1/';
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets/';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const SYNC_EVERY = 15 * 60000, SYNC_ON_RETURN = 5 * 60000, IMG_CACHE_MAX = 200 * 1048576;

/* ================= 小工具 ================= */
const $ = id => document.getElementById(id);
function el(tag, props, ...kids) { const e = document.createElement(tag); Object.assign(e, props || {}); for (const k of kids) if (k != null && k !== false) e.append(k); return e; }
// 類型符號（線條圖示，顏色跟著文字）
const ICP = {
  ppl: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16c.6-1.7 1.8-2.4 3.2-2.4s2.6.7 3.2 2.4M15 10h3.5M15 14h3.5"/>',
  ev: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  meet: '<path d="M4 5h11a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 15 13H9l-3.5 3v-3H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 5z"/><path d="M19 9.5h.5A1.5 1.5 0 0 1 21 11v5a1.5 1.5 0 0 1-1.5 1.5H19V20l-3-2.500h-4"/>',
  org: '<path d="M4 20V6l8-3v17M12 9h8v11M3 20h18M7.500 8.500v.01M7.500 12v.01M7.500 15.500v.01M16 13v.01M16 16.500v.01"/>',
  hol: '<path d="M6 21V4M6 5h12l-2.500 4L18 13H6"/>',
  bd: '<path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 15.500c2 1.500 3 1.500 4 0 1 1.500 3 1.500 4 0 1 1.500 3 1.500 4 0 1 1.500 2 1.500 4 0M12 11V7M12 4.500v.01"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  who: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c.8-4 3.500-6 7-6s6.200 2 7 6"/>',
  pin: '<path d="M12 21c4.500-5 6.500-8 6.500-11a6.500 6.500 0 0 0-13 0c0 3 2 6 6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
};
const ico = (k, cls) => { const i = el('span', { className: 'ico ' + (cls || ''), ariaHidden: 'true' }); i.innerHTML = `<svg viewBox="0 0 24 24">${ICP[k]}</svg>`; return i; };
const meta = (k, ...t) => el('div', { className: 'meta' }, ico(k, 'sm'), el('span', {}, ...t));
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => ymd(new Date());
const nowHM = () => { const d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
const nowStr = () => today() + ' ' + nowHM();
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let seqN = 0; const seq = () => Date.now() * 1000 + (seqN++ % 1000);
const driveLink = id => 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
const digits = s => { let d = String(s || '').replace(/#.*$/, '').replace(/\D/g, ''); if (d.startsWith('886')) d = '0' + d.slice(3); return d; };
const parseJ = (s, d) => { if (!s) return d; try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
const norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
const fmtTime = t => { if (!t) return '尚未'; const d = new Date(t); return ymd(d) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
const attType = mime => /^image\//.test(mime) ? '照片' : /^audio\//.test(mime) ? '錄音' : '文件';
let stT;
function status(msg, ms) { const s = $('status'); s.textContent = msg; s.classList.toggle('hide', !msg); clearTimeout(stT); if (ms) stT = setTimeout(() => s.classList.add('hide'), ms); }
function loginErr() { const e = new Error('Google 登入已過期'); e.login = true; return e; }
function confirmInline(b, msg) {
  if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; return true; }
  b.dataset.label = b.textContent; b.dataset.armed = '1'; b.textContent = msg;
  setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; } }, 3000);
  return false;
}

/* ================= 手機暫存（IndexedDB） ================= */
const DB = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open('bcm', 2);
    r.onupgradeneeded = () => {
      const d = r.result, have = d.objectStoreNames;
      if (!have.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
      if (!have.contains('items')) d.createObjectStore('items', { keyPath: 'id' });
      if (!have.contains('cache')) d.createObjectStore('cache', { keyPath: 'k' });
      if (!have.contains('imgs')) d.createObjectStore('imgs', { keyPath: 'id' });
    };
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
    all: s => run(s, 'readonly', o => o.getAll()),
    clear: s => run(s, 'readwrite', o => o.clear())
  };
})();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ================= 登入 ================= */
let token = null, tokenExp = 0, tokenScope = '', tokenClient = null;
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

async function gfetch(url, opt = {}) {
  checkExpiry();
  if (!token) throw loginErr();
  const o = Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opt.headers || {}) });
  if (o.json !== undefined) { o.body = JSON.stringify(o.json); o.headers['Content-Type'] = 'application/json'; delete o.json; }
  let r;
  try { r = await fetch(url, o); } catch (e) { const x = new Error('網路連線中斷，稍後自動重試'); x.net = true; throw x; }
  if (r.status === 401) { dropToken(); throw loginErr(); }
  if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch (e) {} const x = new Error('Google 回應錯誤 ' + r.status + (m ? '：' + m : '')); x.status = r.status; throw x; }
  if (opt.blob) return r.blob();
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
      if (gsWant) { const f = gsWant; gsWant = null; f(r); }
      if (view === 'signin' || !ready) start(); else sync();
    }
  });
  $('btnIn').disabled = false; $('btnLoginBar').disabled = false;
}
const login = () => tokenClient && tokenClient.requestAccessToken({ prompt: '' });
$('btnIn').onclick = login; $('btnLoginBar').onclick = login;

/* ================= 更新 Apps Script（Apps Script API） ================= */
const SCOPE_GS = ['https://www.googleapis.com/auth/script.projects', 'https://www.googleapis.com/auth/script.deployments'];
const GS_API = 'https://script.googleapis.com/v1/projects/';
let gsWant = null;
const hasGs = () => SCOPE_GS.every(s => tokenScope.includes(s));
function gsMsg(t, cls) { $('gsState').className = cls || 'mute'; $('gsState').textContent = t; }
function gsErr(e) {
  const m = e.message || '';
  if (/has not enabled the Apps Script API|usersettings/i.test(m)) return '尚未開啟 Apps Script API：請到「第一次使用前的設定」第 1 步開啟，等一兩分鐘再試。';
  if (/has not been used in project|is disabled|SERVICE_DISABLED/i.test(m)) return 'Google Cloud 專案尚未啟用 Apps Script API：請做「第一次使用前的設定」第 2 步，等一兩分鐘再試。';
  if (e.status === 404) return '找不到這個指令碼 ID 或部署：請確認指令碼 ID，以及 App 連到的網址就是這個專案的部署。';
  if (e.status === 403) return '沒有權限：' + m;
  return m;
}
$('gsId').value = localStorage.getItem('gsId') || '';
$('gsId').onchange = () => { try { localStorage.setItem('gsId', $('gsId').value.trim()); } catch (e) {} };
$('btnGsUp').onclick = () => {
  const id = $('gsId').value.trim(), dep = (AI_URL.match(/\/macros\/s\/([\w-]+)\/exec/) || [])[1];
  if (!/^[\w-]{20,}$/.test(id)) { gsMsg('請先填入指令碼 ID（在 Apps Script 編輯器的「專案設定」）', 'err'); return; }
  if (!dep) { gsMsg('App 的 Apps Script 網址格式不對，請先在上方設定網址', 'err'); return; }
  try { localStorage.setItem('gsId', id); } catch (e) {}
  if (!token || !hasGs()) {
    // 需要額外權限：只在按這個按鈕時才向 Google 要求
    gsWant = r => { if (SCOPE_GS.every(s => String(r.scope).includes(s))) updateScript(id, dep); else gsMsg('沒有取得 Apps Script 權限，請再按一次並允許', 'err'); };
    tokenClient.requestAccessToken({ prompt: '', scope: SCOPES.concat(SCOPE_GS).join(' '), include_granted_scopes: true });
    return;
  }
  updateScript(id, dep);
};
async function updateScript(id, dep) {
  $('btnGsUp').disabled = true;
  try {
    gsMsg('讀取 App 附帶的最新 Code.gs…');
    const src = await (await fetch('apps-script/Code.gs', { cache: 'no-store' })).text();
    const ver = (src.match(/SCRIPT_VERSION = '([\d.]+)'/) || [])[1];
    if (!ver || !/function doPost/.test(src)) throw new Error('讀不到最新的 Code.gs');
    gsMsg('讀取 Apps Script 專案…');
    const c = await gfetch(GS_API + id + '/content');
    const files = c.files || [];
    const code = files.filter(f => f.type === 'SERVER_JS');
    const target = code.length === 1 ? code[0] : code.find(f => /SCRIPT_VERSION|doPost/.test(f.source || ''));
    if (!target) throw new Error('專案裡有多個程式檔，找不到要更新的那一個');
    const now = (String(target.source).match(/SCRIPT_VERSION = '([\d.]+)'/) || [])[1] || '舊版';
    let live = ''; try { live = (await (await fetch(AI_URL + '?t=' + Date.now(), { cache: 'no-store' })).json()).version || ''; } catch (e) {}
    if (now === ver && live === ver) { gsMsg(`已是最新版 ${ver}，不需要更新`, 'okc'); return; }
    target.source = src;
    // 網頁應用程式設定寫在 manifest：沒有的話補上「執行身分：我／存取權：所有人」
    const man = files.find(f => f.type === 'JSON' && f.name === 'appsscript');
    if (man) { const m = JSON.parse(man.source || '{}'); if (!m.webapp) { m.webapp = { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' }; man.source = JSON.stringify(m, null, 2); } }
    gsMsg(`寫入程式（${now} → ${ver}）…`);
    await gfetch(GS_API + id + '/content', { method: 'PUT', json: { scriptId: id, files } });
    gsMsg('建立新版本…');
    const v = await gfetch(GS_API + id + '/versions', { method: 'POST', json: { description: 'App 更新 ' + ver + '（' + nowStr() + '）' } });
    gsMsg(`更新部署到第 ${v.versionNumber} 版…`);
    await gfetch(GS_API + id + '/deployments/' + dep, { method: 'PUT', json: { deploymentConfig: { scriptId: id, versionNumber: v.versionNumber, manifestFileName: 'appsscript', description: 'v' + ver } } });
    gsMsg('確認新版是否生效…');
    let got = '';
    for (let i = 0; i < 5 && got !== ver; i++) {
      await new Promise(r => setTimeout(r, i ? 3000 : 1500));
      try { got = (await (await fetch(AI_URL + '?t=' + Date.now(), { cache: 'no-store' })).json()).version || ''; } catch (e) {}
    }
    if (got === ver) { gsMsg(`更新完成：Apps Script 已是 ${ver}，網址不變`, 'okc'); $('btnPing').click(); }
    else gsMsg(`已部署第 ${v.versionNumber} 版，但網址目前回應 ${got || '無法連線'}；請過一分鐘按「測試 AI 連線」確認`, 'err');
  } catch (e) { if (e.login) gsMsg('Google 登入已過期，請重新登入後再按', 'err'); else gsMsg('更新失敗：' + gsErr(e), 'err'); }
  finally { $('btnGsUp').disabled = false; }
}

/* ================= 畫面切換 ================= */
const VIEWS = ['setup', 'signin', 'cards', 'review', 'meet', 'cal', 'search', 'person', 'group', 'docs', 'settings'];
const TABS = ['cards', 'meet', 'cal', 'search', 'settings'];
let swReg = null, updReady = false, reloading = false;
let view = '', backTo = 'search', curPerson = null, curGroup = null, hist = [];
// 在人物、群組頁之間點來點去時記住路徑，返回時一層層回去
function pushHere(kind, id) {
  if (view === 'person') { if (!(kind === 'p' && id === curPerson)) hist.push(['p', curPerson]); }
  else if (view === 'group') { if (!(kind === 'g' && id === curGroup)) hist.push(['g', curGroup]); }
  else { hist = []; backTo = view || 'search'; }
}
function show(v) {
  const from = view;
  view = v;
  if (updReady) setTimeout(applyUpdate, 0);
  for (const x of VIEWS) $('v-' + x).classList.toggle('hide', x !== v);
  $('nav').classList.toggle('hide', !(TABS.includes(v) || v === 'person' || v === 'group'));
  $('side').classList.toggle('hide', !(TABS.includes(v) || v === 'person' || v === 'group' || v === 'review' || v === 'docs'));
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-current', b.dataset.tab === v);
  $('btnBackTop').textContent = '返回';
  $('btnBackTop').classList.toggle('hide', !['review', 'person', 'group', 'docs'].includes(v));
  $('title').textContent = { review: '確認名片', person: '人物', group: '單位／事項', docs: '確認文件辨識', meet: '會面紀錄', cal: '行事曆', search: '查詢', settings: '設定' }[v] || '名片';
  scrollTo(0, 0);
  if (v === 'cards') refreshQueue();
  if (v === 'search') runSearch();
  if (v === 'settings') refreshLocal();
  if (v === 'meet') refreshDocs();
  if (v === 'cal') renderCal();
  layout(); drawSide();
  tabAnim(from, v);
}
// 主分頁切換的滑入動畫：往右邊的分頁從右滑入，往左邊的從左滑入
function tabAnim(a, b) {
  const i = TABS.indexOf(a), j = TABS.indexOf(b), sec = $('v-' + b);
  if (i < 0 || j < 0 || i === j || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  sec.classList.remove('inL', 'inR'); void sec.offsetWidth; sec.classList.add(j > i ? 'inL' : 'inR');
  setTimeout(() => sec.classList.remove('inL', 'inR'), 300);
}
for (const b of document.querySelectorAll('nav button')) b.onclick = () => { if (calFrom) { calFrom = ''; if (calMode === 'detail') calMode = 'month'; } show(b.dataset.tab); };
$('btnBackTop').onclick = () => { if (view === 'cal' && calFrom) { calFrom = ''; calMode = 'month'; show('search'); return; } if (view === 'cal') { calMode = calMode === 'edit' && calEditing ? 'detail' : 'month'; renderCal(); return; } if (view === 'review') { cur = null; show('cards'); } else if (view === 'docs') show('meet'); else if (hist.length) { const [k, id] = hist.pop(); if (k === 'p') openPerson(id, null, 'back'); else openGroup(id, 'back'); } else show(backTo); };

/* ================= 資料：本機快取 + 雲端同步 ================= */
function emptyD() { return { people: [], cards: [], meets: [], parts: [], atts: [], rels: [], orgs: [], mems: [], mlinks: [], profs: [], books: [] }; }
const store = {};
let me = {}, groups = [], contacts = [];
let D = emptyD();
let ready = false, storeOk = false, syncing = false, lastSync = 0;

let cacheT;
let saveCacheSoon = () => { clearTimeout(cacheT); cacheT = setTimeout(() => DB.put('cache', { k: 'data', D, contacts, groups, me, at: lastSync, owner: store.owner }).catch(() => {}), 800); };
async function loadCache() {
  const c = await DB.get('cache', 'data').catch(() => null);
  if (!c) return false;
  D = Object.assign(emptyD(), c.D);
  contacts = c.contacts || []; groups = c.groups || []; me = c.me || {}; lastSync = c.at || 0;
  showMe(); buildIndex(); ready = true; renderAll();
  return true;
}
function renderAll() {
  renderRecentCards(); renderWq(); renderRecentMeets(); fillTagSelect(); refreshQueue();
  if (view === 'search') runSearch();
  if (view === 'person' && curPerson && !pEditing) openPerson(curPerson, backTo, true);
  if (view === 'group' && curGroup && !gEditing) openGroup(curGroup, true);
  if (view === 'settings') refreshLocal();
  if (view === 'cal') renderCal();
  drawSide();
}

let starting = null;
function start() { return starting || (starting = doStart().finally(() => { starting = null; })); }
async function doStart() {
  if (view === 'signin' || !view) show('cards');
  if (!ready) await loadCache();
  refreshQueue();
  if (!token) { dropToken(); return; }
  await sync();
}
async function sync(force) {
  if (syncing || !token) return;
  syncing = true; setSyncState();
  const first = !ready;
  try {
    if (first) status('第一次載入雲端資料…');
    await Promise.all([loadMe(), loadGroups(), loadContacts()]);
    if (!storeOk) { await ensureStore(); storeOk = true; }
    const its = (await DB.all('items')).filter(i => i.status === 'queued' || i.status === 'saving' || i.status === 'error');
    // 還沒上傳完的修改，重新套用到剛下載的資料上，畫面才不會倒退
    for (const i of its) if (i.kind === 'person' && i.contactId) { const c = contacts.find(x => x.resourceName === i.contactId); if (c) patchContact(c, i.d, i.tags); }
    if (!its.length || first) await loadSheets();
    if (first) for (const i of its.sort((a, b) => a.queuedAt - b.queuedAt)) for (const [k, op] of (i.ops || []).entries()) if (!(i.opsDone || []).includes(k)) applyLocal(op);
    buildIndex(); ready = true; lastSync = Date.now();
    saveCacheSoon(); renderAll();
    if (first || force) status(force ? '已與雲端同步' : '', force ? 1500 : 1);
    pruneImgs();
  } catch (e) { if (!e.login) status((e.net ? '' : '同步失敗：') + e.message, 4000); }
  finally { syncing = false; setSyncState(); }
  if (ready && storeOk && token) await importInbox();
  pumpScan(); pumpSave(); pumpDocs();
}
// 回到 App、或開著時每 15 分鐘，自動同步
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  checkExpiry();
  if (token && Date.now() - lastSync > SYNC_ON_RETURN) sync(); else { pumpScan(); pumpSave(); pumpDocs(); }
});
setInterval(() => { checkExpiry(); if (document.visibilityState === 'visible' && token && Date.now() - lastSync > SYNC_EVERY) sync(); }, 60000);
addEventListener('online', () => { pumpSave(); });

function showMe() {
  $('name').textContent = me.names?.[0]?.displayName || '';
  $('email').textContent = me.emailAddresses?.[0]?.value || '';
  const p = me.photos?.[0]?.url; if (p && p.startsWith('https://')) $('avatar').src = p;
}
async function loadMe() { me = await gfetch(PEOPLE + 'people/me?personFields=names,emailAddresses,photos'); showMe(); }
async function loadGroups() {
  const r = await gfetch(PEOPLE + 'contactGroups?pageSize=1000&groupFields=name,groupType,memberCount');
  groups = (r.contactGroups || []).filter(g => g.groupType === 'USER_CONTACT_GROUP')
    .map(g => ({ id: g.resourceName, name: g.formattedName || g.name, n: g.memberCount || 0 }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
}
async function loadContacts() {
  const out = []; let pt = '';
  do {
    const r = await gfetch(PEOPLE + 'people/me/connections?pageSize=1000&personFields=names,nicknames,emailAddresses,phoneNumbers,organizations,addresses,memberships,birthdays' + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''));
    out.push(...(r.connections || [])); pt = r.nextPageToken || '';
  } while (pt);
  contacts = out;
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
  if (c.owner === owner && c.sheet && c.orig && c.meet && c.ppl) Object.assign(store, c);
  else {
    if (c.owner && c.owner !== owner) { await DB.del('cache', 'data'); D = emptyD(); }
    store.root = await folder(ROOT);
    store.img = await folder(IMG_DIR, store.root);
    store.orig = await folder(ORIG_DIR, store.root);
    store.meet = await folder(MEET_DIR, store.root);
    store.ppl = await folder(PPL_DIR, store.root);
    store.months = c.owner === owner ? (c.months || {}) : {};
    const f = await driveFind(`name='${SHEET_NAME}' and mimeType='application/vnd.google-apps.spreadsheet'`);
    store.sheet = f ? f.id : await createSheet();
    store.owner = owner;
    saveStore();
  }
  store.months = store.months || {};
  // 補齊各工作表與標題列（舊版資料表也會補上新欄位）
  const meta = await gfetch(SHEETS_API + store.sheet + '?fields=sheets.properties.title');
  const have = new Set(meta.sheets.map(s => s.properties.title));
  const add = Object.keys(SHEETS).filter(t => !have.has(t));
  if (add.length) await gfetch(SHEETS_API + store.sheet + ':batchUpdate', { method: 'POST', json: { requests: add.map(t => ({ addSheet: { properties: { title: t, gridProperties: { frozenRowCount: 1 } } } })) } });
  await gfetch(SHEETS_API + store.sheet + '/values:batchUpdate', { method: 'POST', json: { valueInputOption: 'RAW', data: Object.keys(SHEETS).map(t => ({ range: `'${t}'!A1`, values: [SHEETS[t]] })) } });
  $('dataLoc').textContent = '';
  $('dataLoc').append('Google 雲端硬碟「名片App」資料夾：名片圖、原始照片、會面附件、人物檔案，以及 ',
    el('a', { href: 'https://docs.google.com/spreadsheets/d/' + store.sheet, target: '_blank', rel: 'noopener', textContent: '「名片會面資料庫」試算表' }), '。試算表的「Claude收件匣」分頁裡的資料，同步時會自動匯入。');
}
const saveStore = () => { try { localStorage.setItem('store', JSON.stringify(store)); } catch (e) {} };
async function createSheet() {
  const r = await gfetch(SHEETS_API.slice(0, -1), { method: 'POST', json: {
    properties: { title: SHEET_NAME, locale: 'zh_TW', timeZone: 'Asia/Taipei' },
    sheets: Object.keys(SHEETS).map(t => ({ properties: { title: t, gridProperties: { frozenRowCount: 1 } } })) } });
  await gfetch(`${DRIVE}/${r.spreadsheetId}?addParents=${store.root}&fields=id`, { method: 'PATCH', json: {} });
  return r.spreadsheetId;
}
const colOf = n => String.fromCharCode(64 + n);
const rangeOf = (t, from = 2, to = '') => `'${t}'!A${from}:${colOf(SHEETS[t].length)}${to}`;
const padRow = (r, w) => { const x = (r || []).map(v => v == null ? '' : v); while (x.length < w) x.push(''); return x.slice(0, w); };
async function loadSheets() {
  const r = await gfetch(SHEETS_API + store.sheet + '/values:batchGet?' + LOAD.map(t => 'ranges=' + encodeURIComponent(rangeOf(t))).join('&'));
  LOAD.forEach((t, i) => { D[SKEY[t]] = (r.valueRanges[i].values || []).filter(x => x.some(v => v !== '')); });
}
async function appendRows(sheet, rows) {
  await gfetch(SHEETS_API + store.sheet + '/values/' + encodeURIComponent(`'${sheet}'!A1`) + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS', { method: 'POST', json: { values: rows } });
}
// 修改、刪除：讀最新的整張表 → 套用變更 → 先寫回、再清掉多出來的列（不會先清空）
async function mutateSheet(sheet, fn) {
  const w = SHEETS[sheet].length;
  const r = await gfetch(SHEETS_API + store.sheet + '/values/' + encodeURIComponent(rangeOf(sheet)));
  const rows = (r.values || []).map(x => padRow(x, w));
  const out = fn(rows).map(x => padRow(x, w));
  if (out.length) await gfetch(SHEETS_API + store.sheet + '/values/' + encodeURIComponent(rangeOf(sheet, 2, out.length + 1)) + '?valueInputOption=RAW', { method: 'PUT', json: { values: out } });
  if (rows.length > out.length) await gfetch(SHEETS_API + store.sheet + '/values/' + encodeURIComponent(rangeOf(sheet, out.length + 2, rows.length + 1)) + ':clear', { method: 'POST', json: {} });
}
function applyOp(rows, op) {
  const c = op.col || 0;
  if (op.t === 'append') return rows.concat(op.rows);
  if (op.t === 'upsert') { const i = rows.findIndex(r => r[c] === op.row[c]); if (i < 0) return rows.concat([op.row]); const o = rows.slice(); o[i] = op.row; return o; }
  if (op.t === 'replaceWhere') return rows.filter(r => r[c] !== op.val).concat(op.rows);
  if (op.t === 'deleteWhere') return rows.filter(r => r[c] !== op.val);
  if (op.t === 'repoint') return rows.map(r => op.cols.some(k => r[k] === op.from) ? r.map((v, k) => op.cols.includes(k) && v === op.from ? op.to : v) : r);
  return rows;
}
const applyLocal = op => { D[SKEY[op.s]] = applyOp(D[SKEY[op.s]], op); };
async function applyRemote(op) { if (op.t === 'append') await appendRows(op.s, op.rows); else await mutateSheet(op.s, rows => applyOp(rows, op)); }
async function runOps(it) {
  it.opsDone = it.opsDone || [];
  for (let i = 0; i < it.ops.length; i++) if (!it.opsDone.includes(i)) { await applyRemote(it.ops[i]); it.opsDone.push(i); await DB.put('items', it); }
}
// 先改手機上的資料（畫面立刻更新），再排入背景上傳
async function queue(item, ops) {
  for (const op of ops || []) applyLocal(op);
  if (ops) item.ops = (item.ops || []).concat(ops);
  item.id = item.id || uid('Q'); item.status = 'queued'; item.queuedAt = seq(); item.created = item.created || Date.now();
  await DB.put('items', item);
  buildIndex(); saveCacheSoon(); renderAll(); pumpSave();
}
const queueOps = ops => queue({ kind: 'ops' }, ops);
async function upload(blob, name, parent, mime) {
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify({ name, parents: [parent], mimeType: mime || blob.type || 'application/octet-stream' })], { type: 'application/json' }));
  fd.append('file', blob);
  const id = (await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', body: fd })).id;
  cachePut(id, blob);
  return id;
}
async function monthFolder(ym) {
  if (!store.months[ym]) { store.months[ym] = await folder(ym, store.meet); saveStore(); }
  return store.months[ym];
}

/* ================= 圖片快取與檢視 ================= */
async function cachePut(id, blob) {
  if (!blob || blob.size > 12 * 1048576 || !/^image\/|pdf/.test(blob.type || '')) return;
  await DB.put('imgs', { id, blob, t: Date.now(), size: blob.size }).catch(() => {});
}
async function getFile(id) {
  const rec = await DB.get('imgs', id).catch(() => null);
  if (rec) { rec.t = Date.now(); DB.put('imgs', rec).catch(() => {}); return rec.blob; }
  const b = await gfetch(DRIVE + '/' + encodeURIComponent(id) + '?alt=media', { blob: true });
  cachePut(id, b);
  return b;
}
async function pruneImgs() {
  const all = await DB.all('imgs').catch(() => []);
  let total = all.reduce((a, r) => a + (r.size || 0), 0);
  for (const r of all.sort((a, b) => a.t - b.t)) { if (total <= IMG_CACHE_MAX) break; await DB.del('imgs', r.id); total -= r.size || 0; }
}
let vUrl = '';
async function viewFile(id, name) {
  const v = $('viewer'); $('vName').textContent = name || ''; $('vDrive').href = driveLink(id);
  $('vImg').classList.add('hide'); $('vMsg').textContent = '載入中…'; v.classList.remove('hide');
  try {
    const b = await getFile(id);
    if (vUrl) URL.revokeObjectURL(vUrl); vUrl = URL.createObjectURL(b);
    if (/^image\//.test(b.type)) { $('vImg').src = vUrl; $('vImg').classList.remove('hide'); $('vMsg').textContent = ''; }
    else { $('vMsg').textContent = ''; $('vMsg').append(el('a', { href: vUrl, target: '_blank', rel: 'noopener', textContent: '開啟檔案' })); }
  } catch (e) { $('vMsg').textContent = e.login ? '請先重新登入，或按右上「雲端硬碟」開啟。' : '無法載入：' + e.message; }
}
$('vClose').onclick = () => { $('viewer').classList.add('hide'); $('vImg').removeAttribute('src'); };
async function thumb(id, img) {
  try { const b = await getFile(id); img.src = URL.createObjectURL(b); } catch (e) { img.alt = '（離線無法顯示）'; }
}
const fileLink = (id, text, kind) => {
  if (kind === '照片' || kind === 'img') { const b = el('button', { type: 'button', className: 'link', textContent: text }); b.onclick = () => viewFile(id, text); return b; }
  return el('a', { href: driveLink(id), target: '_blank', rel: 'noopener', textContent: text });
};

/* ================= 人物索引 ================= */
let ents = new Map(), pidKey = new Map(), orgs = new Map(), mOrgs = new Map();
function buildIndex() {
  ents = new Map(); pidKey = new Map();
  const ent = (key, name) => { if (!ents.has(key)) ents.set(key, { key, name: name || '', contact: null, pids: [], rows: [], cards: [], meets: [], files: [], rels: [], orgs: [], tags: new Set(), en: '' }); return ents.get(key); };
  for (const c of contacts) {
    const e = ent(c.resourceName, c.names?.[0]?.displayName); e.contact = c;
    e.en = c.nicknames?.[0]?.value || '';
    for (const m of c.memberships || []) { const g = m.contactGroupMembership?.contactGroupResourceName; if (g) e.tags.add(g); }
  }
  for (const p of D.people) {
    const k = p[3] || ('P:' + p[0]); const e = ent(k, p[1] || p[2]);
    if (p[1]) e.name = p[1]; if (p[2]) e.en = p[2];
    e.pids.push(p[0]); e.rows.push(p); pidKey.set(p[0], k);
  }
  for (const c of D.cards) { const e = ents.get(pidKey.get(c[1])); if (e) e.cards.push(c); }
  const mById = new Map(D.meets.map(m => [m[0], m]));
  for (const [mid, pid] of D.parts) { const e = ents.get(pidKey.get(pid)); const m = mById.get(mid); if (e && m && !e.meets.includes(m)) e.meets.push(m); }
  for (const a of D.atts) if (a[6]) { const e = ents.get(pidKey.get(a[6])); if (e) e.files.push(a); }
  for (const r of D.rels) {
    const a = ents.get(pidKey.get(r[1])), b = ents.get(pidKey.get(r[2]));
    if (a && b) { a.rels.push({ id: r[0], other: b.key, type: r[3], note: r[4] }); b.rels.push({ id: r[0], other: a.key, type: REL_INV[r[3]] || r[3], note: r[4] }); }
  }
  orgs = new Map();
  for (const g of D.orgs) orgs.set(g[0], { id: g[0], name: g[1] || '', type: g[2] || '其他', note: g[3] || '', row: g, mems: [], meets: [] });
  mOrgs = new Map();
  for (const [mid, gid] of D.mlinks) { const g = orgs.get(gid), m = mById.get(mid); if (g && m) { if (!g.meets.includes(m)) g.meets.push(m); if (!mOrgs.has(mid)) mOrgs.set(mid, []); if (!mOrgs.get(mid).includes(gid)) mOrgs.get(mid).push(gid); } }
  for (const m of D.mems) {
    const g = orgs.get(m[1]), k = pidKey.get(m[2]), e = ents.get(k);
    if (g && e && !e.orgs.some(o => o.gid === g.id)) { g.mems.push({ id: m[0], key: k, role: m[3] || '', note: m[4] || '' }); e.orgs.push({ id: m[0], gid: g.id, role: m[3] || '' }); }
  }
  const profBy = new Map(D.profs.map(r => [r[0], r]));
  for (const e of ents.values()) {
    const pr0 = e.pids.map(id => profBy.get(id)).find(Boolean);
    e.prof = pr0 ? { pid: pr0[0], edu: parseJ(pr0[1], []), exp: parseJ(pr0[2], []), web: parseJ(pr0[3], null), webAt: pr0[4] || '', bday: pr0[6] || '', row: pr0 } : { edu: [], exp: [], web: null, webAt: '', bday: '' };
    e.last = e.meets.reduce((a, m) => (m[1] > a ? m[1] : a), '');
    const lc = e.cards[e.cards.length - 1], o = e.contact?.organizations?.[0];
    const pr = e.rows.find(r => r[8] || r[9]);
    e.org = o ? [o.name, o.title].filter(Boolean).join('・') : lc ? [lc[3], lc[5]].filter(Boolean).join('・') : pr ? [pr[8], pr[9]].filter(Boolean).join('・') : '';
    e.note = e.rows.map(r => r[5]).filter(Boolean).join('\n');
    e.text = norm([e.name, e.en, e.org, e.note, ...e.prof.edu.map(x => x.text), ...e.prof.exp.map(x => x.text), e.prof.web?.summary, e.prof.web?.current, ...e.orgs.map(o => orgs.get(o.gid)?.name),
      ...(e.contact?.names || []).map(n => n.displayName), ...(e.contact?.organizations || []).flatMap(o => [o.name, o.department, o.title]),
      ...(e.contact?.emailAddresses || []).map(x => x.value), ...e.cards.flatMap(c => [c[3], c[4], c[5], c[7], c[8]])].join(' '));
    e.phones = [...(e.contact?.phoneNumbers || []).map(p => digits(p.value)), ...e.cards.flatMap(c => String(c[6] || '').split('\n').map(digits))].filter(Boolean);
  }
}
const meetOrgNames = mid => (mOrgs.get(mid) || []).map(id => orgs.get(id)?.name).filter(Boolean);
const partNames = mid => D.parts.filter(p => p[0] === mid).map(p => ents.get(pidKey.get(p[1]))?.name || '').filter(Boolean);
const tagNamesOf = ids => [...ids].map(id => groups.find(g => g.id === id)?.name).filter(Boolean).join('、');
// 每個人在試算表「人物」裡要有一列，關係、檔案、會面才能對上；沒有就先在手機上建立
function ensurePid(key, fallback) {
  const e = ents.get(key);
  if (e && e.pids.length) return e.pids[0];
  const name = e?.name || fallback?.name || '', rn = e?.contact?.resourceName || fallback?.contact || '';
  const row = [uid('P'), name, e?.en || '', rn, e ? tagNamesOf(e.tags) : '', '', nowStr(), nowStr()];
  const op = { s: '人物', t: 'append', rows: [row] };
  applyLocal(op); buildIndex();
  pendingPeopleOps.push(op);
  return row[0];
}
// 只記在 App、沒有 Google 聯絡人的人物（例如簽到表、陳情文件上的人）
function newAppPerson(name, org, title, note) {
  const row = [uid('P'), name, '', '', '', note || '', nowStr(), nowStr(), org || '', title || ''];
  const op = { s: '人物', t: 'append', rows: [row] };
  applyLocal(op); buildIndex(); pendingPeopleOps.push(op);
  return 'P:' + row[0];
}
// 新建的人物列併入下一個上傳項目的最前面，確保比引用它的資料先寫入
let pendingPeopleOps = [];
const takePeopleOps = () => { const o = pendingPeopleOps; pendingPeopleOps = []; return o; };

/* ================= AI ================= */
async function ai(action, extra) {
  if (!AI_URL) throw new Error('尚未設定 AI 轉送網址');
  checkExpiry();
  if (!token) throw loginErr();
  let res, txt, j;
  try { res = await fetch(AI_URL, { method: 'POST', body: JSON.stringify(Object.assign({ action, token }, extra)) }); txt = await res.text(); }
  catch (e) { throw new Error(navigator.onLine === false ? '手機目前沒有網路' : '連不到 AI 轉送服務（網路中斷，或 Apps Script 執行太久被中止），請再試一次'); }
  try { j = JSON.parse(txt); }
  catch (e) { throw new Error(/exceed|maximum execution|超過|逾時|timed? ?out/i.test(txt) ? 'Apps Script 執行超過 6 分鐘上限被中止，請再試一次' : 'Apps Script 回傳的不是資料（可能執行逾時或發生錯誤），請再試一次'); }
  if (!j.ok) {
    if (j.error === 'token_invalid' || j.error === 'not_signed_in') { dropToken(); throw loginErr(); }
    const m = { not_owner: '這個帳號沒有使用權限', wrong_app: '用戶端 ID 不符', script_not_configured: 'Apps Script 指令碼屬性尚未設定完整', api_key_missing: 'Apps Script 尚未設定 Claude API 金鑰', ai_refused: 'AI 拒絕處理', ai_truncated: 'AI 回應過長被截斷', ai_bad_json: 'AI 回傳格式有誤，請再試一次', unknown_action: 'Apps Script 尚未更新：請貼上新版 Code.gs，並在「管理部署作業」把版本改成「新版本」後部署', no_text: '沒有內容可以整理', no_image: '沒有可辨識的檔案（貼上文字要先到設定更新 Apps Script）' }[j.error];
    if (!m && /web.?search/i.test(j.error) && /not enabled|disabled/i.test(j.error)) throw new Error('Claude 組織的網路搜尋被關閉了：請到 platform.claude.com/settings/capabilities 開啟');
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
async function loadPhoto(blob, maxEdge, maxTok) {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const [w, h] = fitSize(bmp.width, bmp.height, maxEdge, maxTok);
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
    p.cards = cards.length; delete p.error;
    p.status = cards.length ? 'done' : 'error'; if (!cards.length) p.error = '照片中找不到名片';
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
  pendWebs.clear();
  for (const i of its) if (i.kind === 'card' && i.web && i.status !== 'review') { const k = norm(i.data?.name || ''); if (k) pendWebs.set(k, { web: i.web, cv: i.webCv !== false }); }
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
  setSyncState(up, ierr.length);
}
$('btnReview').onclick = () => { show('review'); openNext(); };

/* ================= 共用：電話／Email 多列、標籤按鈕 ================= */
function multiRow(box, kind, v) {
  const row = el('div', { className: 'multi' + (kind === 'email' ? ' one' : '') });
  if (kind === 'phone') {
    const s = el('select'); for (const [k, t] of Object.entries(PHONE_LABEL)) s.append(el('option', { value: k, textContent: t, selected: k === (v.label || 'mobile') }));
    row.append(s, el('input', { type: 'tel', value: v.number || '' }));
  } else row.append(el('input', { type: 'email', value: v || '' }));
  const x = el('button', { type: 'button', textContent: '✕', ariaLabel: '刪除' }); x.onclick = () => row.remove(); row.append(x);
  box.append(row);
}
const readPhones = box => [...box.children].map(r => ({ label: r.children[0].value, number: r.children[1].value.trim() })).filter(p => p.number);
const readEmails = box => [...box.children].map(r => r.children[0].value.trim()).filter(Boolean);
function tagButtons(box, sel, onChange) {
  box.textContent = '';
  if (!groups.length) { box.append(el('span', { className: 'mute', textContent: '登入後顯示聯絡人標籤' })); return; }
  for (const g of groups) {
    const b = el('button', { type: 'button', className: 'tag', textContent: g.name });
    b.setAttribute('aria-pressed', sel.includes(g.id));
    b.onclick = () => { const i = sel.indexOf(g.id); if (i >= 0) sel.splice(i, 1); else sel.push(g.id); b.setAttribute('aria-pressed', i < 0); onChange && onChange(); };
    box.append(b);
  }
}
async function createTag(name) {
  const ex = groups.find(g => g.name === name); if (ex) return ex.id;
  const id = (await gfetch(PEOPLE + 'contactGroups', { method: 'POST', json: { contactGroup: { name } } })).resourceName;
  groups.push({ id, name, n: 0 }); groups.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant')); fillTagSelect(); saveCacheSoon();
  status('已在 Google 聯絡人建立標籤「' + name + '」', 2000);
  return id;
}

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
function fillForm() {
  const d = cur.data;
  $('fName').value = d.name || ''; $('fNameEn').value = d.name_en || ''; $('fCompany').value = d.company || '';
  $('fDept').value = d.department || ''; $('fTitle').value = d.title || ''; $('fAddr').value = d.address || '';
  $('fWeb').value = d.website || ''; $('fNote').value = d.other || '';
  $('fPhones').textContent = ''; (d.phones || []).forEach(p => multiRow($('fPhones'), 'phone', p));
  $('fEmails').textContent = ''; (d.emails || []).forEach(x => multiRow($('fEmails'), 'email', x));
  tagButtons($('fTags'), cur.tags, () => DB.put('items', cur)); renderDups(); renderRvWeb();
}
function collect() {
  if (!cur) return;
  const d = cur.data;
  d.name = $('fName').value.trim(); d.name_en = $('fNameEn').value.trim(); d.company = $('fCompany').value.trim();
  d.department = $('fDept').value.trim(); d.title = $('fTitle').value.trim(); d.address = $('fAddr').value.trim();
  d.website = $('fWeb').value.trim(); d.other = $('fNote').value.trim();
  d.phones = readPhones($('fPhones')); d.emails = readEmails($('fEmails'));
  return d;
}
let draftT;
$('reviewBody').addEventListener('input', () => { clearTimeout(draftT); draftT = setTimeout(() => { if (cur) { collect(); DB.put('items', cur); } }, 600); });
$('addPhone').onclick = () => multiRow($('fPhones'), 'phone', {});
$('addEmail').onclick = () => multiRow($('fEmails'), 'email', '');
$('fName').addEventListener('change', () => { collect(); renderDups(); });
$('btnNewTag').onclick = async () => {
  const name = $('newTag').value.trim(); if (!name || !cur) return;
  try { const id = await createTag(name); if (!cur.tags.includes(id)) cur.tags.push(id); tagButtons($('fTags'), cur.tags, () => DB.put('items', cur)); $('newTag').value = ''; DB.put('items', cur); }
  catch (e) { status(e.message, 4000); }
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
  cur.status = 'queued'; cur.queuedAt = seq();
  await DB.put('items', cur);
  status('已排入上傳：' + (d.name || d.name_en || d.company), 1500);
  cur = null; pumpSave(); openNext();
};
$('btnDiscard').onclick = async () => {
  if (!cur || !confirmInline($('btnDiscard'), '確定刪除？')) return;
  await DB.del('items', cur.id); await cleanupPhoto(cur.photoId); cur = null; openNext();
};
async function cleanupPhoto(pid) {
  if (!pid) return;
  const left = (await DB.all('items')).some(i => i.photoId === pid);
  if (!left) await DB.del('photos', pid);
}

/* ================= 背景上傳 ================= */
let saving = false;
async function pumpSave() {
  if (saving || !token || !storeOk) return;
  saving = true;
  try {
    for (;;) {
      const it = (await DB.all('items')).filter(i => i.status === 'queued' || i.status === 'saving').sort((a, b) => (a.queuedAt || a.created) - (b.queuedAt || b.created))[0];
      if (!it) break;
      it.status = 'saving'; await DB.put('items', it); refreshQueue();
      try {
        if (it.kind === 'card') await saveCard(it);
        else if (it.kind === 'meeting') await saveMeeting(it);
        else if (it.kind === 'person') await savePersonRemote(it);
        else if (it.kind === 'pfiles') await savePersonFiles(it);
        else if (it.kind === 'delcard') await saveDelCard(it);
        else if (it.kind === 'merge') await saveMerge(it);
        else if (it.ops) await runOps(it);
        await DB.del('items', it.id);
        if (it.kind === 'card') await cleanupPhoto(it.photoId);
        if (it.kind === 'card' && it.web) status(`${it.data.name || ''} 已存成名片，網路資訊、學經歷與人物側寫已一併存入`, 3000);
        buildIndex(); saveCacheSoon(); renderAll();
      } catch (e) {
        it.status = (e.login || e.net) ? 'queued' : 'error'; it.error = e.message; await DB.put('items', it);
        if (e.login || e.net) break;
      }
    }
  } finally { saving = false; refreshQueue(); }
  if (inboxAgain && !inboxBusy && storeOk) { inboxAgain = false; importInbox(true); }
}
const step = async (it, key, fn) => { if (it[key] === undefined || it[key] === null) { it[key] = await fn(); await DB.put('items', it); } return it[key]; };

async function saveCard(it) {
  const d = it.data, who = d.name || d.name_en || d.company, day = today();
  await step(it, 'origId', async () => {
    if (!it.photoId) return ''; // 由網路資料轉成的名片沒有照片
    const p = await DB.get('photos', it.photoId);
    if (!p) return '';
    if (!p.origId) { p.origId = await upload(p.blob, `${day}_${who}_原始照片.jpg`, store.orig, p.blob.type || 'image/jpeg'); await DB.put('photos', p); }
    return p.origId;
  });
  if (it.front) await step(it, 'frontId', () => upload(it.front, `${day}_${who}_正面.jpg`, store.img, 'image/jpeg'));
  if (it.back) await step(it, 'backId', () => upload(it.back, `${day}_${who}_反面.jpg`, store.img, 'image/jpeg'));
  await step(it, 'contactId', () => {
    const so = socialOf(it.web || cardWeb.get(it.id)?.web);
    let m = it.match && it.match !== 'new' ? it.match : '';
    // 確認畫面當時沒發現重複（例如前一張同一人的名片還在上傳），存檔前再比對一次：同姓名且同單位、電話或 Email 就併入
    if (!m && it.match !== 'new') { const hit = findDups(d).find(x => x.why.includes('姓名相同') && (x.score >= 5 || (x.c.organizations || []).some(o => norm(o.name) === norm(d.company)))); if (hit) m = hit.c.resourceName; }
    return m ? updateContact(m, d, so) : createContact(d, so);
  });
  it.tagDone = it.tagDone || [];
  for (const g of it.tags || []) if (!it.tagDone.includes(g)) {
    await gfetch(PEOPLE + g + '/members:modify', { method: 'POST', json: { resourceNamesToAdd: [it.contactId] } });
    it.tagDone.push(g); await DB.put('items', it);
    const c = contacts.find(x => x.resourceName === it.contactId);
    if (c) (c.memberships = c.memberships || []).push({ contactGroupMembership: { contactGroupResourceName: g } });
  }
  const pid = await step(it, 'personId', async () => {
    const ex = D.people.find(p => p[3] === it.contactId); if (ex) return ex[0];
    // 原本只記在 App 的人物：把新建的聯絡人接到同一列
    const own = it.linkPid && D.people.find(p => p[0] === it.linkPid);
    if (own) { const row = padRow(own, 10); row[3] = it.contactId; row[7] = nowStr(); const op = { s: '人物', t: 'upsert', row }; await applyRemote(op); applyLocal(op); return row[0]; }
    const row = [uid('P'), d.name, d.name_en, it.contactId, tagNamesOf(it.tags || []), '', nowStr(), nowStr()];
    await appendRows('人物', [row]); D.people.push(row); return row[0];
  });
  await step(it, 'profDone', async () => {
    const j = cardWeb.get(it.id), w = it.web || j?.web;
    if (w) { const op = profOp(pid, webPatch(pid, w, it.webCv !== false)); await applyRemote(op); applyLocal(op); }
    else if (j && j.run) { j.pid = pid; j.cv = it.webCv; }
    return true;
  });
  await step(it, 'rowDone', async () => {
    const sig = x => [x[2], x[3], x[5], x[6], x[7]].map(v => norm(String(v || ''))).join('|');
    const same = !it.front && !it.back && D.cards.some(c => c[1] === pid && sig(c) === sig(['', '', d.name, d.company, '', d.title, (d.phones || []).map(p => PHONE_LABEL[p.label] + ' ' + p.number).join('\n'), (d.emails || []).join('\n')]));
    if (same) return true; // 同一人已有內容相同的名片紀錄
    const row = [uid('C'), pid, d.name, d.company, d.department, d.title,
      (d.phones || []).map(p => PHONE_LABEL[p.label] + ' ' + p.number).join('\n'), (d.emails || []).join('\n'), d.address, d.website,
      it.frontId || '', it.backId || '', day, JSON.stringify({ model: it.model, ai: it.raw }), it.origId || ''];
    await appendRows('名片', [row]); D.cards.push(row); return true;
  });
}
function personBody(d, social) {
  const b = {
    names: [{ unstructuredName: d.name || d.name_en }],
    organizations: (d.company || d.title || d.department) ? [{ name: d.company, department: d.department, title: d.title, type: 'work' }] : [],
    phoneNumbers: (d.phones || []).map(p => ({ value: p.number, type: p.label === 'fax' ? 'workFax' : p.label })),
    emailAddresses: (d.emails || []).map(v => ({ value: v, type: 'work' })),
    addresses: d.address ? [{ formattedValue: d.address, type: 'work' }] : [],
    urls: [...(d.website ? [{ value: d.website, type: 'work' }] : []), ...(social || []).map(x => ({ value: x.url, type: x.platform || 'profile' }))]
  };
  if (d.name && d.name_en) b.nicknames = [{ value: d.name_en }];
  return b;
}
async function createContact(d, social) {
  const b = personBody(d, social);
  b.biographies = [{ value: `由名片 App 建立 ${today()}` + (d.other ? '\n' + d.other : ''), contentType: 'TEXT_PLAIN' }];
  const r = await gfetch(PEOPLE + 'people:createContact?personFields=names', { method: 'POST', json: b });
  contacts.push(Object.assign(r, { nicknames: b.nicknames, phoneNumbers: b.phoneNumbers, emailAddresses: b.emailAddresses, organizations: b.organizations, addresses: b.addresses, memberships: [] }));
  return r.resourceName;
}
// 從名片合併：只補上新的電話、Email、地址、網址；單位職稱換成最新名片；姓名與備註不動
async function updateContact(rn, d, social) {
  const fields = 'phoneNumbers,emailAddresses,organizations,addresses,urls';
  const p = await gfetch(PEOPLE + rn + '?personFields=' + fields);
  const n = personBody(d, social);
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
  if (c) Object.assign(c, { phoneNumbers: body.phoneNumbers, emailAddresses: body.emailAddresses, organizations: body.organizations, addresses: body.addresses });
  return rn;
}

function renderRecentCards() {
  const box = $('recentCards'); box.textContent = '';
  const rows = D.cards.slice(-20).reverse();
  if (!rows.length) { box.append(el('p', { className: 'mute', textContent: ready ? '還沒有名片。' : '登入後顯示' })); return; }
  for (const v of rows) {
    const it = el('div', { className: 'item' }, ico('ppl', 'type'), el('div', {}, el('b', { textContent: v[2] || '（無姓名）' }), el('span', { className: 'mute', textContent: [v[3], v[5]].filter(Boolean).join('・') })), el('span', { className: 'when', textContent: v[12] || '' }));
    it.onclick = () => openPerson(pidKey.get(v[1]), 'cards');
    box.append(it);
  }
}

// 刪除一張名片：移除試算表那一列，名片圖移到雲端硬碟垃圾桶（30 天內可還原）；Google 聯絡人不動
let delArm = {};
async function deleteCard(c) {
  const others = D.cards.filter(x => x[0] !== c[0]);
  const shared = new Set(others.flatMap(x => [x[10], x[11], x[14]]));
  const files = [c[10], c[11], c[14]].filter(id => id && !shared.has(id));
  await queue({ kind: 'delcard', files }, [{ s: '名片', t: 'deleteWhere', val: c[0] }]);
  status('已刪除名片；聯絡人資料沒有變動', 2500);
}
async function saveDelCard(it) {
  await runOps(it);
  it.trashed = it.trashed || [];
  for (const id of it.files || []) if (!it.trashed.includes(id)) {
    try { await gfetch(DRIVE + '/' + id + '?fields=id', { method: 'PATCH', json: { trashed: true } }); }
    catch (e) { if (e.status !== 404 && e.status !== 403) throw e; }
    it.trashed.push(id); await DB.put('items', it);
  }
}

/* ================= 合併同一人 ================= */
// 把 drop 這個人的名片、會面、檔案、關係、單位、履歷都改掛到 keep，再刪掉 drop；兩邊都有 Google 聯絡人時，資料併入 keep 的聯絡人後刪除 drop 的聯絡人
async function mergePeople(keepKey, dropKey) {
  const A = ents.get(keepKey), B = ents.get(dropKey); if (!A || !B || A === B) return;
  const pa = ensurePid(keepKey), pbs = B.pids.slice(), ops = [...takePeopleOps()];
  for (const pb of pbs) ops.push(
    { s: '名片', t: 'repoint', cols: [1], from: pb, to: pa }, { s: '會面參與者', t: 'repoint', cols: [1], from: pb, to: pa },
    { s: '附件', t: 'repoint', cols: [6], from: pb, to: pa }, { s: '關係', t: 'repoint', cols: [1, 2], from: pb, to: pa },
    { s: '團體成員', t: 'repoint', cols: [2], from: pb, to: pa });
  // 履歷：學經歷、生日取有資料的一方；網路資訊取較新的
  const ra = D.profs.find(r => r[0] === pa), rb = pbs.map(pb => D.profs.find(r => r[0] === pb)).find(Boolean);
  if (rb) {
    const row = padRow(ra || [pa, '[]', '[]', '', '', '', ''], 7); row[0] = pa;
    if ((!row[1] || row[1] === '[]') && rb[1]) row[1] = rb[1];
    if ((!row[2] || row[2] === '[]') && rb[2]) row[2] = rb[2];
    if (rb[3] && String(rb[4] || '') > String(row[4] || '')) { row[3] = rb[3]; row[4] = rb[4]; }
    if (!row[6] && rb[6]) row[6] = rb[6];
    row[5] = nowStr(); ops.push({ s: '人物履歷', t: 'upsert', row });
  }
  for (const pb of pbs) ops.push({ s: '人物履歷', t: 'deleteWhere', val: pb });
  // 人物列：備註合併；A 沒有聯絡人而 B 有，就接過來
  const rowA = padRow(D.people.find(r => r[0] === pa), 10), rowsB = pbs.map(pb => D.people.find(r => r[0] === pb)).filter(Boolean);
  const bc = B.contact?.resourceName || rowsB.map(r => r[3]).find(Boolean) || '';
  let dropContact = '';
  if (bc && !rowA[3]) rowA[3] = bc; else if (bc && bc !== rowA[3]) dropContact = bc;
  const notes = [rowA[5], ...rowsB.map(r => r[5])].filter(Boolean); rowA[5] = [...new Set(notes)].join('\n');
  if (!rowA[8]) rowA[8] = rowsB.map(r => r[8]).find(Boolean) || ''; if (!rowA[9]) rowA[9] = rowsB.map(r => r[9]).find(Boolean) || '';
  rowA[7] = nowStr(); ops.push({ s: '人物', t: 'upsert', row: rowA });
  for (const pb of pbs) ops.push({ s: '人物', t: 'deleteWhere', val: pb });
  if (dropContact) contacts = contacts.filter(c => c.resourceName !== dropContact); // 畫面先移除，背景再刪
  await queue({ kind: 'merge', keep: rowA[3], drop: dropContact }, ops);
  status('已合併為同一人', 2000);
  const k = rowA[3] || 'P:' + pa; openPerson(ents.has(k) ? k : keepKey, 'cards', true);
}
async function saveMerge(it) {
  await runOps(it);
  if (!it.drop || !it.keep) return;
  await step(it, 'cMerged', async () => {
    let p;
    try { p = await gfetch(PEOPLE + it.drop + '?personFields=phoneNumbers,emailAddresses,addresses,urls,memberships'); }
    catch (e) { if (e.status === 404) return 'gone'; throw e; }
    const d = { name: '', company: '', title: '', department: '', phones: (p.phoneNumbers || []).map(x => ({ number: x.value, label: LABEL_OF[x.type] || 'other' })),
      emails: (p.emailAddresses || []).map(x => x.value), address: p.addresses?.[0]?.formattedValue || '', website: '' };
    await updateContact(it.keep, d, (p.urls || []).map(u => ({ url: u.value, platform: u.type || 'profile' })));
    for (const m of p.memberships || []) {
      const g = m.contactGroupMembership?.contactGroupResourceName;
      if (g && !/contactGroups\/(myContacts|starred|all|chatBuddies|friends|family|coworkers|blocked)$/.test(g)) await gfetch(PEOPLE + g + '/members:modify', { method: 'POST', json: { resourceNamesToAdd: [it.keep] } });
    }
    return 'ok';
  });
  await step(it, 'cDeleted', async () => {
    try { await gfetch(PEOPLE + it.drop + ':deleteContact', { method: 'DELETE' }); } catch (e) { if (e.status !== 404) throw e; }
    return true;
  });
}
// 人物頁：同名的其他人物，提供合併
// 同一人底下內容相同的名片（例如連按兩次加入）：保留有照片或最早的一張，其餘列為重複
const cardSig = c => [2, 3, 4, 5, 6, 7, 8, 9].map(i => norm(c[i])).join('|');
function dupCards(e) {
  const keep = new Map(), dups = [];
  const order = [...e.cards].sort((a, b) => (!!(b[10] || b[14]) - !!(a[10] || a[14])) || String(a[12] || '').localeCompare(String(b[12] || '')));
  for (const c of order) { const k = cardSig(c); if (keep.has(k)) dups.push(c); else keep.set(k, c); }
  return dups;
}
function renderSame(e) {
  const box = $('pSame'); box.textContent = '';
  const n = norm(e.name), others = n ? [...ents.values()].filter(x => x !== e && norm(x.name) === n) : [];
  const dups = dupCards(e);
  box.classList.toggle('hide', !others.length && !dups.length);
  if (dups.length) {
    const b = el('button', { type: 'button', className: 'small', textContent: `移除重複的 ${dups.length} 張` });
    b.onclick = async () => {
      if (!confirmInline(b, '確定移除？（保留一張）')) return;
      b.disabled = true;
      for (const c of dups) await deleteCard(c);
      status(`已移除 ${dups.length} 張重複名片`, 2500);
    };
    box.append(el('div', { className: 'row', style: 'align-items:center;flex-wrap:wrap' },
      el('div', { className: 'grow' }, el('b', { textContent: `這位有 ${dups.length + 1} 張內容相同的名片` }),
        el('div', { className: 'mute', style: 'font-size:13px', textContent: '多半是同一張名片加入了兩次。移除後保留有照片或最早的一張，聯絡人資料不變。' })), b));
  }
  if (!others.length) return;
  if (dups.length) box.append(el('hr'));
  box.append(el('b', { textContent: `還有 ${others.length} 位同名的「${e.name}」，可能是同一人` }));
  for (const x of others) {
    const o = x.contact?.organizations?.[0], r0 = x.rows[0] || [];
    const info = [o?.name || r0[8] || x.cards.at(-1)?.[3], o?.title || r0[9] || x.cards.at(-1)?.[5]].filter(Boolean).join('・') || '（無單位）';
    const meta = `${x.cards.length} 張名片、${x.meets.length} 次會面` + (x.contact ? '' : '、只記在 App');
    const row = el('div', { className: 'row', style: 'margin-top:6px;align-items:center;flex-wrap:wrap' }, el('div', { className: 'grow' }, info, el('div', { className: 'mute', style: 'font-size:13px', textContent: meta })));
    const v = el('button', { type: 'button', className: 'ghost small', textContent: '查看' }); v.onclick = () => openPerson(x.key, 'p');
    const m = el('button', { type: 'button', className: 'small', textContent: '合併到這一位' });
    m.onclick = () => { if (!confirmInline(m, '確定合併？（另一位會被移除）')) return; mergePeople(e.key, x.key); };
    row.append(v, m); box.append(row);
  }
  box.append(el('div', { className: 'mute', style: 'font-size:13px;margin-top:6px', textContent: '合併後，對方的名片、會面、檔案、關係、履歷會移到這一位；兩邊都有 Google 聯絡人時，對方的電話、Email、地址、網址、標籤會併入這一位，再刪除對方的聯絡人。' }));
}

/* ================= 人物：編輯 ================= */
let pEditing = false, pTags = [];
const LABEL_OF = { mobile: 'mobile', work: 'work', home: 'home', workFax: 'fax', homeFax: 'fax', otherFax: 'fax', main: 'work' };
const LABEL_TXT = Object.fromEntries(Object.entries(PHONE_LABEL).map(([k, v]) => [v, k]));
function openEdit(e) {
  pEditing = true;
  const c = e.contact, pr = e.rows.find(r => r[8] || r[9]) || [], o = c?.organizations?.[0] || { name: pr[8], title: pr[9] }, lc = e.cards[e.cards.length - 1] || [];
  $('eName').value = e.name || ''; $('eNameEn').value = e.en || '';
  $('eCompany').value = o.name || lc[3] || ''; $('eDept').value = o.department || lc[4] || ''; $('eTitle').value = o.title || lc[5] || '';
  $('eAddr').value = c?.addresses?.[0]?.formattedValue || lc[8] || '';
  $('eNote').value = e.note || '';
  $('ePhones').textContent = ''; $('eEmails').textContent = '';
  const phones = c ? (c.phoneNumbers || []).map(p => ({ label: LABEL_OF[p.type] || 'other', number: p.value }))
    : String(lc[6] || '').split('\n').filter(Boolean).map(l => { const [a, ...b] = l.split(' '); return { label: LABEL_TXT[a] || 'other', number: b.join(' ') || a }; });
  phones.forEach(p => multiRow($('ePhones'), 'phone', p));
  const mails = c ? (c.emailAddresses || []).map(x => x.value) : String(lc[7] || '').split('\n').filter(Boolean);
  mails.forEach(x => multiRow($('eEmails'), 'email', x));
  pTags = [...e.tags];
  $('eTagsWrap').classList.toggle('hide', !c);
  tagButtons($('eTags'), pTags);
  $('eNoContact').classList.toggle('hide', !!c);
  $('pEdit').classList.remove('hide'); $('pHead').classList.add('hide');
  $('pEdit').scrollIntoView({ block: 'start' });
}
$('addEPhone').onclick = () => multiRow($('ePhones'), 'phone', {});
$('addEEmail').onclick = () => multiRow($('eEmails'), 'email', '');
$('btnPCancel').onclick = () => { pEditing = false; $('pEdit').classList.add('hide'); $('pHead').classList.remove('hide'); };
$('btnPSave').onclick = async () => {
  const e = ents.get(curPerson); if (!e) return;
  const d = { name: $('eName').value.trim(), name_en: $('eNameEn').value.trim(), company: $('eCompany').value.trim(), department: $('eDept').value.trim(),
    title: $('eTitle').value.trim(), address: $('eAddr').value.trim(), note: $('eNote').value.trim(), phones: readPhones($('ePhones')), emails: readEmails($('eEmails')) };
  if (!d.name && !d.name_en) { status('姓名不能空白', 2000); return; }
  const pid = ensurePid(curPerson);
  const old = D.people.find(r => r[0] === pid) || [];
  const rn = e.contact?.resourceName || old[3] || '';
  const before = new Set(e.tags);
  const add = rn ? pTags.filter(g => !before.has(g)) : [], rem = rn ? [...before].filter(g => !pTags.includes(g)) : [];
  const row = [pid, d.name, d.name_en, rn, rn ? tagNamesOf(pTags) : (old[4] || ''), d.note, old[6] || nowStr(), nowStr(), d.company, d.title];
  // 手機上的聯絡人資料先更新，畫面立刻反映
  if (e.contact) patchContact(e.contact, d, pTags);
  pEditing = false; $('pEdit').classList.add('hide'); $('pHead').classList.remove('hide');
  await queue({ kind: 'person', contactId: rn, d, add, rem, tags: [...pTags] }, [...takePeopleOps(), { s: '人物', t: 'upsert', row }]);
  status('已更新，背景同步到雲端', 1500);
};
function patchContact(c, d, tags) {
  const b = personBody(d);
  c.names = [{ displayName: d.name || d.name_en }]; c.nicknames = b.nicknames || [];
  c.organizations = [...b.organizations, ...(c.organizations || []).slice(1)];
  c.phoneNumbers = b.phoneNumbers; c.emailAddresses = b.emailAddresses;
  if (d.address) c.addresses = [{ formattedValue: d.address, type: 'work' }, ...(c.addresses || []).slice(1)];
  if (tags) c.memberships = tags.map(g => ({ contactGroupMembership: { contactGroupResourceName: g } }));
}
async function savePersonRemote(it) {
  const rn = it.contactId, d = it.d;
  if (rn) await step(it, 'contactDone', async () => {
    const fields = 'names,nicknames,organizations,phoneNumbers,emailAddresses,addresses';
    const p = await gfetch(PEOPLE + rn + '?personFields=' + fields);
    const b = personBody(d);
    // 保留原本電話、Email 的類型與其他屬性，只依使用者編輯的清單增刪
    const keepPh = new Map((p.phoneNumbers || []).map(x => [digits(x.value), x]));
    const keepEm = new Map((p.emailAddresses || []).map(x => [String(x.value).toLowerCase(), x]));
    const body = { etag: p.etag, names: b.names, nicknames: b.nicknames || [],
      organizations: [...b.organizations, ...(p.organizations || []).slice(1)],
      phoneNumbers: b.phoneNumbers.map(x => { const o = keepPh.get(digits(x.value)); return o && (LABEL_OF[o.type] || 'other') === (d.phones.find(q => q.number === x.value)?.label) ? Object.assign({}, o, { value: x.value }) : x; }),
      emailAddresses: b.emailAddresses.map(x => keepEm.get(x.value.toLowerCase()) || x),
      addresses: d.address ? [{ formattedValue: d.address, type: p.addresses?.[0]?.type || 'work' }, ...(p.addresses || []).slice(1)] : (p.addresses || []).slice(1) };
    await gfetch(PEOPLE + rn + ':updateContact?updatePersonFields=' + fields, { method: 'PATCH', json: body });
    return true;
  });
  it.tagsDone = it.tagsDone || [];
  for (const g of it.add || []) if (!it.tagsDone.includes('+' + g)) { await gfetch(PEOPLE + g + '/members:modify', { method: 'POST', json: { resourceNamesToAdd: [rn] } }); it.tagsDone.push('+' + g); await DB.put('items', it); }
  for (const g of it.rem || []) if (!it.tagsDone.includes('-' + g)) { await gfetch(PEOPLE + g + '/members:modify', { method: 'POST', json: { resourceNamesToRemove: [rn] } }); it.tagsDone.push('-' + g); await DB.put('items', it); }
  await runOps(it);
}

/* ================= 人物：檔案 ================= */
async function addPersonFiles(list) {
  const e = ents.get(curPerson); if (!e || !list.length) return;
  const pid = ensurePid(curPerson);
  await queue({ kind: 'pfiles', pid, who: e.name, files: list.map(f => ({ name: f.name || ('照片_' + nowHM().replace(':', '') + '.jpg'), blob: f })) }, takePeopleOps());
  status(`已排入上傳 ${list.length} 個檔案`, 1500);
}
$('pCam').onchange = e => { addPersonFiles([...e.target.files]); e.target.value = ''; };
$('pPick').onchange = e => { addPersonFiles([...e.target.files]); e.target.value = ''; };
async function savePersonFiles(it) {
  await runOps(it);
  it.fileIds = it.fileIds || [];
  for (let i = 0; i < it.files.length; i++) if (!it.fileIds[i]) {
    const f = it.files[i];
    it.fileIds[i] = await upload(f.blob, `${today()}_${it.who}_${f.name}`, store.ppl, f.blob.type);
    await DB.put('items', it);
  }
  await step(it, 'rowA', async () => {
    const rows = it.files.map((f, i) => [uid('A'), '', attType(f.blob.type), it.fileIds[i], '', f.name, it.pid, nowStr()]);
    await appendRows('附件', rows); D.atts.push(...rows); return true;
  });
}
async function pendingFilesFor(pid) {
  return (await DB.all('items')).filter(i => i.kind === 'pfiles' && i.pid === pid && i.status !== 'error').flatMap(i => i.files.map(f => f.name));
}

/* ================= 人物：履歷與網路蒐集 ================= */
const cvKey = x => norm(x.text).replace(/[・,，、()（）]/g, '');
function mergeCv(list, add) {
  const out = list.slice(), have = new Set(list.map(cvKey));
  for (const x of add || []) if (x && x.text && !have.has(cvKey(x))) { out.push({ period: x.period || '', text: x.text }); have.add(cvKey(x)); }
  return out;
}
// 寫入「人物履歷」一列：保留沒改到的欄位
// 試算表一格上限 50,000 字，太長時先刪新聞內文、再刪來源與舊新聞
function webJson(w) {
  let j = JSON.stringify(w); if (j.length < 45000) return j;
  const x = JSON.parse(j); (x.news || []).forEach(n => { n.text = ''; }); j = JSON.stringify(x); if (j.length < 45000) return j;
  x.sources = (x.sources || []).slice(0, 3); x.news = (x.news || []).slice(0, 4); return JSON.stringify(x).slice(0, 49000);
}
function profOp(pid, patch) {
  const old = D.profs.find(r => r[0] === pid) || [pid, '[]', '[]', '', '', '', ''];
  const row = padRow(old, 7);
  if (patch.bday !== undefined) row[6] = patch.bday;
  if (patch.edu) row[1] = JSON.stringify(patch.edu);
  if (patch.exp) row[2] = JSON.stringify(patch.exp);
  if (patch.web) { row[3] = webJson(patch.web); row[4] = patch.web.at || ''; }
  row[5] = nowStr();
  return { s: '人物履歷', t: 'upsert', row };
}
// 名片存檔時一併寫入網路資訊；學經歷只在把握不低時才併入履歷
function webPatch(pid, web, withCv) {
  const p = { web }, r = D.profs.find(x => x[0] === pid) || [];
  if (withCv && web.match !== '低' && web.match !== '查無資料') { p.edu = mergeCv(parseJ(r[1], []), web.education); p.exp = mergeCv(parseJ(r[2], []), web.experience); }
  return p;
}
async function saveProf(key, patch) {
  const pid = ensurePid(key);
  await queueOps([...takePeopleOps(), profOp(pid, patch)]);
}
// 送去網路查詢的資料：只用姓名、單位、職稱、任職單位與學校、學經歷；不送備註
function researchReq(e) {
  const o = e.contact?.organizations?.[0], lc = e.cards[e.cards.length - 1] || [], pr = e.rows.find(r => r[8] || r[9]) || [];
  const p = e.prof || {};
  return {
    name: e.name, name_en: e.en,
    org: [o?.name || lc[3] || pr[8], o?.department || lc[4]].filter(Boolean).join(' '),
    title: o?.title || lc[5] || pr[9] || '',
    hints: e.orgs.map(x => orgs.get(x.gid)).filter(g => g && (g.type === '單位' || g.type === '學校')).map(g => g.name).join('、'),
    known: [...(p.edu || []), ...(p.exp || [])].map(x => (x.period ? x.period + ' ' : '') + x.text).join('\n'),
    last: p.web?.summary || '', lastAt: p.webAt || '',
    urls: [...new Set([lc[9], p.web?.contact?.website, ...(e.contact?.urls || []).map(u => u.value)].filter(u => /^https?:\/\//.test(u || '')))]
  };
}
// 分兩次請求：先搜尋、再整理，各自有 Apps Script 6 分鐘的執行上限；舊版 Apps Script 改用一次完成的 research
async function research(person, onStep) {
  let r;
  try {
    const st = await ai('researchSearch', { person, today: today() });
    onStep?.('已查完網路資料，正在整理…');
    r = await ai('researchFormat', { state: st, today: today() });
  } catch (e) {
    if (!/尚未更新/.test(e.message)) throw e;
    r = await ai('research', { person, today: today() });
  }
  r.at = nowStr(); r.q = [person.name, person.org, person.title].filter(Boolean).join('／');
  return r;
}
const ZOD = [[119, '摩羯座'], [218, '水瓶座'], [320, '雙魚座'], [419, '牡羊座'], [520, '金牛座'], [620, '雙子座'], [722, '巨蟹座'], [822, '獅子座'], [922, '處女座'], [1023, '天秤座'], [1122, '天蠍座'], [1221, '射手座'], [1231, '摩羯座']];
// 生日 → 日期、星座、生肖、年齡；星座與生肖由日期計算，不交給 AI。查不到的顯示「--」
const ANIMALS = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
// 民俗說法（只當聊天話題，不作為側寫依據）
const ZOD_TXT = { 牡羊座: '積極、直率', 金牛座: '穩健、務實', 雙子座: '靈活、善溝通', 巨蟹座: '重感情、念舊', 獅子座: '自信、重面子', 處女座: '細心、要求高',
  天秤座: '重和諧、講公平', 天蠍座: '專注、重隱私', 射手座: '樂觀、愛自由', 摩羯座: '自律、重成就', 水瓶座: '獨立、有創見', 雙魚座: '敏感、富同理心' };
const ANI_TXT = { 鼠: '機靈', 牛: '勤懇', 虎: '有魄力', 兔: '溫和', 龍: '有抱負', 蛇: '冷靜', 馬: '熱情', 羊: '溫厚', 猴: '聰敏', 雞: '精明守時', 狗: '忠誠', 豬: '隨和' };
function folkLine(bi) {
  const z = ZOD_TXT[bi.zodiac], a = ANI_TXT[bi.animal[0]];
  if (!z && !a) return '';
  return '民俗說法：' + [z ? bi.zodiac + '常被形容' + z : '', a ? '屬' + bi.animal[0] + '常被形容' + a : ''].filter(Boolean).join('；') + '。僅供聊天話題，不作為判斷依據。';
}
const A = (url, t) => url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: t || '來源' }) : '';
const has = a => Array.isArray(a) && a.length > 0;
const isPol = w => w?.category === '民意代表' || has(w?.politics?.elections) || has(w?.politics?.issues);
const isPro = w => w?.category === '建築師及技師' || w?.category === '專業機構及廠商' || has(w?.pro?.licenses) || has(w?.pro?.works) || !!w?.pro?.company?.name;
// 從政資料：政黨變化、選舉、議案關注、問政類型
function politicsEl(w) {
  const box = el('div'), p = w?.politics || {}, pa = w?.party || {};
  const ph = el('div');
  if (has(pa.history)) for (const h of pa.history) ph.append(el('div', {}, el('span', { className: 'mute', textContent: (h.period || '') + '　' }), el('b', { textContent: h.party || '' }), h.note ? '　' + h.note : '', ' ', A(h.url)));
  else ph.append(pa.current || '--');
  box.append(kv('政黨變化', ph));
  const ev = el('div');
  if (has(p.elections)) {
    for (const x of p.elections) ev.append(el('div', { style: 'margin-bottom:4px' },
      el('div', {}, el('b', { textContent: (x.year || '') + ' ' + (x.name || '') }), x.district ? '（' + x.district + '）' : ''),
      el('div', {}, (x.votes ? x.votes + ' 票' : '-- 票') + '｜得票率 ' + (x.rate || '--') + '｜', el('b', { textContent: x.result || '--' }), ' ', A(x.url))));
  } else ev.append('--');
  box.append(kv('選舉得票', ev));
  const iv = el('div');
  if (has(p.issues)) for (const x of p.issues) iv.append(el('div', { style: 'margin-bottom:4px' }, el('b', { textContent: x.topic || '' }), x.detail ? '：' + x.detail : '', ' ', A(x.url)));
  else iv.append('--');
  box.append(kv('議案關注', iv));
  const st = p.style || {}, sc = [['民眾服務', st.service], ['政策提案', st.policy], ['創新政見', st.innovation]];
  const sv = el('div');
  if (sc.some(x => x[1] > 0)) {
    for (const [k, v] of sc) sv.append(el('div', { className: 'bar' }, el('span', { textContent: k }), el('i', {}, el('b', { style: `width:${(v || 0) * 20}%` })), el('em', { textContent: (v || 0) + '/5' })));
    if (st.label) sv.append(el('div', { style: 'margin-top:4px' }, el('b', { textContent: st.label })));
    if (st.reason) sv.append(el('div', { className: 'mute', style: 'font-size:13px', textContent: st.reason }));
  } else sv.append('--');
  box.append(kv('問政類型', sv));
  return box;
}
// 專業資格與作品：證照、事務所／公司、作品案件、全國建管入口網
function proEl(w) {
  const box = el('div'), p = w?.pro || {}, c = p.company || {}, rg = w?.registry;
  const lv = el('div');
  if (has(p.licenses)) for (const x of p.licenses) lv.append(el('div', {}, el('b', { textContent: x.kind || '' }), x.number ? '　' + x.number : '', x.status ? el('span', { className: 'mute', textContent: '　' + x.status }) : '', ' ', A(x.url)));
  if (rg && has(rg.items)) for (const x of rg.items) lv.append(el('div', {}, el('b', { textContent: x.kind }), x.number ? '　' + x.number : '', el('span', { className: 'mute', textContent: [x.status, x.detail].filter(Boolean).map(t => '　' + t).join('') }), el('span', { className: 'pill', style: 'margin-left:4px', textContent: '官方' })));
  if (!lv.childNodes.length) lv.append('--');
  box.append(kv('證照登記', lv));
  const cv = el('div');
  if (c.name) cv.append(el('div', {}, el('b', { textContent: c.name }), ' ', A(c.url)), el('div', { className: 'mute', textContent: [c.grade, c.tax_id ? '統編 ' + c.tax_id : '', c.owner ? '負責人 ' + c.owner : '', c.address].filter(Boolean).join('｜') }));
  else cv.append('--');
  box.append(kv(w?.category === '專業機構及廠商' ? '公司' : '事務所', cv));
  const wv = el('div');
  if (has(p.works)) for (const x of p.works) wv.append(el('div', { style: 'margin-bottom:3px' }, el('span', { className: 'mute', textContent: (x.year || '') + '　' }), x.name || '', x.role ? el('span', { className: 'pill', style: 'margin-left:4px', textContent: x.role }) : '', x.place ? el('span', { className: 'mute', textContent: '　' + x.place }) : '', ' ', A(x.url)));
  else wv.append('--');
  box.append(kv('作品案件', wv));
  if (rg) {
    const r = el('div', {}, el('div', { className: 'mute', style: 'font-size:13px', textContent: rg.status || '' }));
    if (has(rg.links)) r.append(el('div', {}, ...rg.links.flatMap((l, i) => [i ? '　' : '', A(l.url, l.title)])));
    box.append(kv('建管查詢', r));
  }
  return box;
}
const costLine = w => w?.cost ? `本次花費約 NT$${w.cost.twd}（搜尋 ${w.searches || 0} 次${w.cost.fetches ? '、直接讀取網頁 ' + w.cost.fetches + ' 頁' : ''}，上限 NT$${w.cost.budget_twd}）` : '';
function birthInfo(b) {
  const d = String(b?.date || '').trim(), m = d.match(/^(\d{4})(?:-(\d{1,2})-(\d{1,2}))?/);
  const o = { date: d || '--', zodiac: '--', animal: '--', age: '' };
  if (!m) return o;
  const y = +m[1];
  if (m[2]) {
    const md = +m[2] * 100 + +m[3]; o.zodiac = ZOD.find(z => md <= z[0])[1];
    // 生肖以農曆新年為界：用瀏覽器內建的農曆換算
    let ly = y;
    try { const pt = new Intl.DateTimeFormat('zh-TW-u-ca-chinese', { year: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(Date.UTC(y, +m[2] - 1, +m[3], 12))).find(x => x.type === 'relatedYear'); if (pt) ly = +pt.value; }
    catch (e) { if (md < 204) ly = y - 1; }
    o.animal = ANIMALS[((ly - 4) % 12 + 12) % 12];
  } else o.animal = ANIMALS[((y - 4) % 12 + 12) % 12] + '（依年份推估）';
  const now = new Date(); let age = now.getFullYear() - y;
  if (m[2] && (now.getMonth() + 1) * 100 + now.getDate() < +m[2] * 100 + +m[3]) age--;
  if (age > 0 && age < 120) o.age = (m[2] ? '' : '約 ') + age + ' 歲';
  return o;
}
const birthLine = b => { const o = birthInfo(b); return `生日 ${o.date}${o.age ? '（' + o.age + '）' : ''}｜星座 ${o.zodiac}｜生肖 ${o.animal}`; };
function profileEl(pf) {
  if (!pf || (!pf.enough && !pf.background)) return null;
  const box = el('div', { className: 'prof' }, el('h3', { textContent: '人物側寫' }));
  if (pf.summary) box.append(el('div', { textContent: pf.summary }));
  if (pf.background) box.append(el('div', { style: 'margin-top:6px' }, el('b', { textContent: '背景推論：' }), pf.background));
  if ((pf.traits || []).length) {
    const ul = el('ul');
    for (const t of pf.traits) {
      const li = el('li', {}, el('b', { textContent: t.trait }));
      if (t.evidence || t.url) { const ev = el('div', { className: 'ev', textContent: t.evidence || '' }); if (t.url) ev.append(' ', el('a', { href: t.url, target: '_blank', rel: 'noopener noreferrer', textContent: '來源' })); li.append(ev); }
      ul.append(li);
    }
    box.append(ul);
  }
  if ((pf.tips || []).length) { box.append(el('div', { style: 'margin-top:6px', textContent: '互動建議' })); const ul = el('ul'); for (const t of pf.tips) ul.append(el('li', { textContent: t })); box.append(ul); }
  box.append(el('div', { className: 'mute', style: 'font-size:12px', textContent: '依公開言行歸納，僅供參考，不代表本人實際性格。' }));
  return box;
}
const webErr = e => e.login ? 'Google 登入已過期，請重新登入後再查' : e.message;
// 社群帳號：Facebook、Instagram、Threads 固定列出，查不到顯示「--」
const SOC = ['Facebook', 'Instagram', 'Threads'];
const SOC_HOST = { Facebook: /(^|\.)(facebook|fb)\.com$/, Instagram: /(^|\.)instagram\.com$/, Threads: /(^|\.)threads\.(net|com)$/ };
function socHost(u) { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } }
function socialOf(w, contact) {
  const list = (w?.social || []).filter(x => x && /^https?:\/\//.test(x.url || ''));
  for (const u of contact?.urls || []) {
    const h = socHost(u.value || ''), pf = SOC.find(k => SOC_HOST[k].test(h));
    if (pf && !list.some(x => x.url.toLowerCase() === String(u.value).toLowerCase())) list.push({ platform: pf, account: '', url: u.value, note: '' });
  }
  return list;
}
function socialEl(list) {
  const box = el('div');
  const link = x => el('div', {}, el('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer', textContent: x.account || x.url.replace(/^https?:\/\/(www\.)?/, '') }), x.note ? el('span', { className: 'mute', textContent: '　' + x.note }) : '');
  for (const k of SOC) {
    const xs = list.filter(x => x.platform === k);
    const v = el('div'); if (xs.length) xs.forEach(x => v.append(link(x))); else v.append('--');
    box.append(kv(k, v));
  }
  for (const x of list.filter(x => !SOC.includes(x.platform))) box.append(kv(x.platform || '其他', link(x)));
  return box;
}
function webEl(w, opt = {}) {
  const box = el('div', { className: 'web' });
  if (!w) return box;
  const low = w.match === '低' || w.match === '查無資料';
  box.append(el('div', { style: 'margin-top:8px' }, el('span', { className: 'lv' + (low ? ' low' : ''), textContent: w.match === '查無資料' ? '查無資料' : '同一人把握：' + w.match }),
    w.category && w.category !== '其他' ? el('span', { className: 'lv', textContent: w.category }) : '',
    el('span', { className: 'mute', textContent: (w.at || '') + ' 查詢' })));
  if (w.match_note) box.append(el('div', { className: 'mute', style: 'margin-top:4px', textContent: w.match_note }));
  if (oldWeb(w)) box.append(el('div', { className: 'note', style: 'color:var(--bad)', textContent: '這筆是舊版 Apps Script 查的，沒有黨籍、家庭背景、從政資料與花費紀錄。請到「設定」更新 Apps Script，再重新查詢。' }));
  box.append(el('div', { style: 'margin-top:6px' }, el('b', { textContent: '現職：' }), w.current || '--'));
  const bi = birthInfo(w.birthday);
  const br = el('div', { style: 'margin-top:4px' }, el('b', { textContent: '生日：' }), bi.date + (bi.age ? '（' + bi.age + '）' : ''));
  if (w.birthday?.url) br.append(' ', el('a', { href: w.birthday.url, target: '_blank', rel: 'noopener noreferrer', textContent: '來源' }));
  box.append(br, el('div', { style: 'margin-top:4px' }, el('b', { textContent: '星座：' }), bi.zodiac, el('b', { textContent: '　生肖：' }), bi.animal));
  if (!opt.noSocial) { box.append(el('div', { className: 'f', textContent: '社群帳號' })); box.append(socialEl(socialOf(w))); }
  if (!opt.noExtra && !opt.short) {
    if (w.family?.summary || w.party?.current) box.append(kv('家庭背景', el('div', {}, w.family?.summary || '--', ' ', A(w.family?.url))), kv('黨籍', w.party?.current || '--'));
    if (isPol(w)) { box.append(el('div', { className: 'f', textContent: '從政資料' })); box.append(politicsEl(w)); }
    if (isPro(w)) { box.append(el('div', { className: 'f', textContent: '專業資格與作品' })); box.append(proEl(w)); }
  }
  if (w.summary) box.append(el('div', { className: 'pre note', textContent: w.summary }));
  const pf = profileEl(w.profile);
  if (pf && !opt.short && !opt.noProfile) box.append(pf);
  else if (pf) box.append(el('div', { className: 'mute', textContent: '已有足夠資訊整理「人物側寫」，存檔後在人物頁查看' }));
  const news = (w.news || []).slice(0, opt.short ? 3 : 8);
  if (news.length) {
    box.append(el('div', { className: 'f', textContent: '最新動態' }));
    const ul = el('ul');
    for (const n of news) {
      const li = el('li', {}, el('span', { className: 'mute', textContent: (n.date || '') + '　' }), n.title ? el('b', { textContent: n.title }) : '', n.text ? ' ' + n.text : '');
      if (n.url) li.append(' ', el('a', { href: n.url, target: '_blank', rel: 'noopener noreferrer', textContent: '來源' }));
      ul.append(li);
    }
    box.append(ul);
  }
  if (opt.short) {
    const n = (w.education || []).length + (w.experience || []).length;
    if (n) box.append(el('div', { className: 'mute', textContent: `查到學經歷 ${n} 筆` }));
  }
  if (!opt.short && (w.sources || []).length) {
    const d = el('details', {}, el('summary', { className: 'mute', textContent: `參考來源（${w.sources.length}）▾` }));
    const ul = el('ul'); for (const s of w.sources) ul.append(el('li', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', textContent: s.title || s.url })));
    d.append(ul); box.append(d);
  }
  if (w.cost) box.append(el('div', { className: 'mute', style: 'margin-top:6px;font-size:12px', textContent: costLine(w) }));
  box.append(el('div', { className: 'mute', style: 'margin-top:6px;font-size:12px', textContent: '由 AI 依網路搜尋結果整理，可能有誤或同名誤認，重要資訊請點來源確認。' }));
  return box;
}

// 人物頁：履歷
let cvEditing = false;
function cvList(title, list) {
  const d = el('div', { className: 'cv', style: 'margin-top:8px' }, el('b', { textContent: title }));
  if (!list.length) d.append(el('div', { className: 'mute', textContent: '（無）' }));
  for (const x of list) {
    // 括號裡的「待確認」等附註縮小變淡，正文比較好讀
    const m = String(x.text).match(/^(.*?)\s*([（(][^（()）]*(待確認|舊資料|不明)[^（()）]*[）)])$/);
    const t = el('div', { className: 't' }, m ? m[1] : x.text);
    if (m) t.append(' ', el('small', { textContent: m[2] }));
    d.append(el('div', { className: 'r' }, el('div', { className: 'p', textContent: x.period || '' }), t));
  }
  return d;
}
function renderCv(e) {
  const b = $('pCv'); b.textContent = '';
  const { edu, exp } = e.prof;
  if (!edu.length && !exp.length) b.append(el('p', { className: 'mute', textContent: '尚未填寫。可以按「編輯」自己填，或用下方「查最新資訊」從網路帶入。' }));
  else b.append(cvList('學歷', edu), cvList('經歷', exp));
  if (!cvEditing) { $('pCvEdit').classList.add('hide'); b.classList.remove('hide'); }
}
function cvRow(box, x, ph) {
  const r = el('div', { className: 'cvrow' },
    el('input', { type: 'text', value: x.period || '', placeholder: '期間', autocomplete: 'off' }),
    el('input', { type: 'text', value: x.text || '', placeholder: ph, autocomplete: 'off' }));
  const rm = el('button', { type: 'button', className: 'ghost small', textContent: '✕', ariaLabel: '移除' }); rm.onclick = () => r.remove();
  r.append(rm); box.append(r);
}
const readCv = box => [...box.children].map(r => ({ period: r.children[0].value.trim(), text: r.children[1].value.trim() })).filter(x => x.text);
$('btnCvEdit').onclick = () => {
  const e = ents.get(curPerson); if (!e) return;
  cvEditing = true;
  $('cvEdu').textContent = ''; $('cvExp').textContent = '';
  e.prof.edu.forEach(x => cvRow($('cvEdu'), x, '學校、系所、學位'));
  e.prof.exp.forEach(x => cvRow($('cvExp'), x, '單位、職稱'));
  if (!e.prof.edu.length) cvRow($('cvEdu'), {}, '學校、系所、學位');
  if (!e.prof.exp.length) cvRow($('cvExp'), {}, '單位、職稱');
  $('pCvEdit').classList.remove('hide'); $('pCv').classList.add('hide');
};
$('addCvEdu').onclick = () => cvRow($('cvEdu'), {}, '學校、系所、學位');
$('addCvExp').onclick = () => cvRow($('cvExp'), {}, '單位、職稱');
$('btnCvCancel').onclick = () => { cvEditing = false; const e = ents.get(curPerson); if (e) renderCv(e); };
$('btnCvSave').onclick = async () => {
  const key = curPerson; if (!ents.get(key)) return;
  cvEditing = false;
  await saveProf(key, { edu: readCv($('cvEdu')), exp: readCv($('cvExp')) });
  status('履歷已儲存', 1500);
};

// 人物頁：基本資料、聯絡資料、人物側寫
const bdayOf = e => e.prof?.bday ? { date: e.prof.bday, url: '' } : e.prof?.web?.birthday;
const kv = (k, v) => el('div', { className: 'kv' }, el('b', { textContent: k }), v instanceof Node ? v : el('div', { textContent: v || '--' }));
function renderBasic(e) {
  const b = $('pBasic'); b.textContent = '';
  const bi = birthInfo(bdayOf(e)), src = e.prof?.bday ? '（自行填寫）' : e.prof?.web?.birthday?.date ? '（網路查到）' : '';
  const bd = el('div', {}, bi.date + (bi.age ? '（' + bi.age + '）' : ''), el('span', { className: 'mute', textContent: bi.date !== '--' ? ' ' + src : '' }));
  if (!e.prof?.bday && e.prof?.web?.birthday?.url) bd.append(' ', el('a', { href: e.prof.web.birthday.url, target: '_blank', rel: 'noopener noreferrer', textContent: '來源' }));
  b.append(kv('生日', bd), kv('星座', bi.zodiac), kv('生肖', bi.animal));
  const w = e.prof?.web;
  if (w?.category) b.append(kv('類別', w.category));
  if (w) b.append(kv('黨籍', w.party?.current || '--'), kv('家庭背景', el('div', {}, w.family?.summary || '--', ' ', A(w.family?.url))));
  $('pBdEdit').classList.add('hide'); $('pBasic').classList.remove('hide');
}
$('btnBdEdit').onclick = () => { const e = ents.get(curPerson); if (!e) return; $('bdIn').value = e.prof.bday || ''; $('pBdEdit').classList.remove('hide'); $('pBasic').classList.add('hide'); $('bdIn').focus(); };
$('btnBdCancel').onclick = () => { const e = ents.get(curPerson); if (e) renderBasic(e); };
$('btnBdSave').onclick = async () => {
  const v = $('bdIn').value.trim().replace(/[/.]/g, '-');
  if (v && !/^\d{4}(-\d{1,2}-\d{1,2})?$/.test(v)) { status('格式：1968-03-05 或 1968', 2500); return; }
  const n = v.replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/, (_, y, m, d) => y + '-' + pad2(m) + '-' + pad2(d));
  await saveProf(curPerson, { bday: n }); status('生日已儲存', 1500);
};
function contactOf(e) {
  const phones = new Map(), mails = new Set();
  for (const p of e.contact?.phoneNumbers || []) phones.set(digits(p.value), { label: PHONE_LABEL[LABEL_OF[p.type] || 'other'], v: p.value });
  if (!e.contact) for (const c of e.cards) for (const l of String(c[6] || '').split('\n')) if (l.trim()) { const v = l.replace(/^\S+\s/, ''), lab = l.match(/^(\S+)\s/)?.[1] || ''; if (!phones.has(digits(v))) phones.set(digits(v), { label: lab, v }); }
  for (const v of e.contact ? (e.contact.emailAddresses || []).map(x => x.value) : e.cards.flatMap(c => String(c[7] || '').split('\n'))) if (v) mails.add(v);
  const lc = e.cards[e.cards.length - 1] || [];
  return { phones, mails, addr: e.contact?.addresses?.[0]?.formattedValue || lc[8] || '', web: lc[9] || '' };
}
function renderContact(e) {
  const b = $('pContact'); b.textContent = '';
  const c = contactOf(e);
  const ph = el('div'); for (const x of c.phones.values()) ph.append(el('div', {}, el('a', { href: 'tel:' + x.v.replace(/#.*/, '').replace(/[^\d+]/g, ''), textContent: x.v }), el('span', { className: 'mute', textContent: x.label ? '　' + x.label : '' })));
  const em = el('div'); for (const v of c.mails) em.append(el('div', {}, el('a', { href: 'mailto:' + v, textContent: v })));
  b.append(kv('電話', c.phones.size ? ph : ''), kv('Email', c.mails.size ? em : ''), kv('地址', c.addr), kv('網址', c.web ? el('a', { href: /^https?:/.test(c.web) ? c.web : 'https://' + c.web, target: '_blank', rel: 'noopener noreferrer', textContent: c.web }) : ''));
  b.append(socialEl(socialOf(e.prof?.web, e.contact)));
  // 網路查到、但聯絡資料裡還沒有的公開聯絡方式
  const wc = e.prof?.web?.contact; if (!wc) return;
  const newPh = (wc.phones || []).filter(p => p.number && !c.phones.has(digits(p.number)));
  const newEm = (wc.emails || []).filter(x => x && ![...c.mails].some(m => m.toLowerCase() === x.toLowerCase()));
  const newAd = wc.address && !c.addr ? wc.address : '';
  if (!newPh.length && !newEm.length && !newAd) return;
  const box = el('div', { className: 'note' }, el('b', { textContent: '網路查到的公開聯絡方式' }));
  for (const p of newPh) box.append(el('div', { textContent: (PHONE_LABEL[p.label] || '') + ' ' + p.number }));
  for (const x of newEm) box.append(el('div', { textContent: x }));
  if (newAd) box.append(el('div', { textContent: newAd }));
  const btn = el('button', { type: 'button', className: 'ghost small', style: 'margin-top:6px', textContent: e.contact ? '加入聯絡資料' : '轉成名片並加入' });
  btn.onclick = () => {
    const x = ents.get(e.key); if (!x) return;
    if (!x.contact) { personToCard(x); return; }
    openEdit(x);
    newPh.forEach(p => multiRow($('ePhones'), 'phone', { label: p.label, number: p.number }));
    newEm.forEach(v => multiRow($('eEmails'), 'email', v));
    if (newAd && !$('eAddr').value) $('eAddr').value = newAd;
    status('已帶入，確認後按「儲存」', 2500);
  };
  box.append(btn); b.append(box);
}
function renderExtra(e) {
  const w = e.prof?.web, pol = isPol(w), pro = isPro(w);
  $('pPolCard').classList.toggle('hide', !pol); $('pProCard').classList.toggle('hide', !pro);
  $('pPol').textContent = ''; $('pPro').textContent = '';
  if (pol) $('pPol').append(politicsEl(w));
  if (pro) $('pPro').append(proEl(w));
}
// 舊版 Apps Script（2.8.0 以前）查的資料沒有黨籍、家庭背景、從政資料欄位
const oldWeb = w => !!w && !w.cost && !('family' in w);
// 某一項查不到時的說明：沒查過／舊版沒查這項／AI 交代的原因／查不到
function why(w, key) {
  if (!w) return '尚未上網查詢，按下方「上網查詢」';
  if (oldWeb(w)) return '舊版查詢未包含此項';
  return w.missing?.[key] || '已查詢，公開資料中查不到';
}
function profItem(label, content, reason) {
  const d = el('div', { className: 'pitem' }, el('div', { className: 'plabel', textContent: label }));
  if (content) d.append(content); else d.append(el('div', { className: 'pmiss' }, '--', el('span', { textContent: '　' + reason })));
  return d;
}
function renderProfile(e) {
  const b = $('pProfile'); b.textContent = '';
  const w = e.prof?.web, pf = w?.profile, box = el('div', { className: 'prof' });
  if (oldWeb(w)) b.append(el('div', { className: 'note', style: 'color:var(--bad);margin-bottom:8px', textContent: '這筆網路資料是舊版 Apps Script 查的，沒有家庭背景、政黨、問政類型等項目。請到「設定」更新 Apps Script，再按下方「重新查最新資訊」。' }));
  // 1. 綜合側寫：概述與特質事例
  let main = null;
  if (pf && (pf.enough || pf.summary)) {
    main = el('div');
    if (pf.summary) main.append(el('div', { textContent: pf.summary }));
    if (pf.enough && (pf.traits || []).length) {
      const ul = el('ul');
      for (const x of pf.traits) {
        const li = el('li', {}, el('b', { textContent: x.trait }));
        if (x.evidence || x.url) { const ev = el('div', { className: 'ev', textContent: x.evidence || '' }); if (x.url) ev.append(' ', A(x.url)); li.append(ev); }
        ul.append(li);
      }
      main.append(ul);
    }
  }
  box.append(profItem('處事風格', main, w && !oldWeb(w) && pf && !pf.enough ? (w.missing?.profile || '公開言行事例少於三則，暫不歸納') : why(w, 'profile')));
  // 2. 家庭背景
  box.append(profItem('家庭背景', w?.family?.summary ? el('div', {}, w.family.summary, ' ', A(w.family.url)) : null, why(w, 'family')));
  // 3. 政黨傾向：目前黨籍與變化
  let pc = null;
  if (w?.party?.current || has(w?.party?.history)) {
    pc = el('div', {}, w.party.current ? el('div', {}, '目前黨籍：', el('b', { textContent: w.party.current })) : '');
    if (has(w.party.history)) pc.append(el('div', { className: 'ev', textContent: '變化：' + w.party.history.map(h => [h.period, h.party, h.note].filter(Boolean).join(' ')).join(' → ') }));
  }
  box.append(profItem('政黨傾向', pc, why(w, 'party')));
  // 4. 問政類型（民意代表）
  if (!w || oldWeb(w) || isPol(w)) {
    const st = w?.politics?.style, ok = st && (st.service || st.policy || st.innovation);
    let sc = null;
    if (ok) {
      sc = el('div');
      for (const [k, v] of [['民眾服務', st.service], ['政策提案', st.policy], ['創新政見', st.innovation]]) sc.append(el('div', { className: 'bar' }, el('span', { textContent: k }), el('i', {}, el('b', { style: `width:${(v || 0) * 20}%` })), el('em', { textContent: (v || 0) + '/5' })));
      if (st.label) sc.append(el('div', { style: 'margin-top:4px' }, el('b', { textContent: st.label })));
      if (st.reason) sc.append(el('div', { className: 'ev', textContent: st.reason }));
    }
    box.append(profItem('問政類型', sc, why(w, 'politics')));
  }
  // 5. 背景推論
  box.append(profItem('背景推論', pf?.background ? el('div', { textContent: pf.background }) : null, why(w, 'profile')));
  // 6. 互動建議
  if (pf?.enough && has(pf.tips)) { const ul = el('ul'); for (const x of pf.tips) ul.append(el('li', { textContent: x })); box.append(profItem('互動建議', ul, '')); }
  box.append(el('div', { className: 'mute', style: 'font-size:12px;margin-top:6px', textContent: '依公開言行與公開資料歸納，背景推論為推測，僅供參考，不代表本人實際性格。' }));
  b.append(box);
  const fl = folkLine(birthInfo(bdayOf(e)));
  if (fl) b.append(el('div', { className: 'mute', style: 'margin-top:8px;font-size:14px', textContent: fl }));
}

// 轉成名片：開「確認名片」畫面（沒有照片），存檔後建立 Google 聯絡人與名片紀錄
const webCardData = w => ({ name: w?.name || '', company: w?.org || '', title: w?.title || '',
  phones: (w?.contact?.phones || []).map(p => ({ label: p.label, number: p.number })), emails: w?.contact?.emails || [],
  address: w?.contact?.address || '', website: w?.contact?.website || '' });
async function openCardItem(d, extra) {
  const it = Object.assign({ id: uid('I'), kind: 'card', created: 1, status: 'review', raw: [], model: 'web', front: null, back: null, tags: [], match: null,
    data: Object.assign({ name: '', name_en: '', company: '', department: '', title: '', phones: [], emails: [], address: '', website: '', other: '' }, d) }, extra || {});
  await DB.put('items', it);
  show('review'); openNext();
  status('確認資料後按「存檔」，會建立 Google 聯絡人', 3000);
}
function personToCard(e) {
  const pr = e.rows.find(r => r[8] || r[9]) || [], w = e.prof?.web, c = contactOf(e);
  const d = webCardData(w);
  d.name = e.name || d.name; d.name_en = e.en || ''; d.company = pr[8] || d.company; d.title = pr[9] || d.title;
  d.phones = [...[...c.phones.values()].map(x => ({ label: LABEL_TXT[x.label] || 'other', number: x.v })), ...d.phones.filter(p => !c.phones.has(digits(p.number)))];
  d.emails = [...new Set([...c.mails, ...d.emails])];
  d.address = c.addr || d.address; d.other = e.note || '';
  openCardItem(d, { linkPid: ensurePid(e.key), webCv: false });
}

// 人物頁：網路蒐集（查詢期間可以離開頁面，結果會自動存回）
const webRun = new Map();
function renderWeb(e) {
  const b = $('pWeb'); b.textContent = '';
  const run = webRun.get(e.key);
  $('btnWeb').disabled = !!run;
  $('btnWeb').textContent = run ? '查詢中…' : (e.prof.web ? '重新查最新資訊' : '上網查詢'); delete $('btnWeb').dataset.armed;
  if (run) b.append(el('p', { className: 'busy', textContent: 'AI 正在上網搜尋，約需 1 到 3 分鐘；可以先去做別的事，查完會自動存檔。' }));
  if (e.webErr && !run) b.append(el('p', { style: 'color:var(--bad)', textContent: '查詢失敗：' + e.webErr }));
  const w = e.prof.web;
  if (!w) { if (!run) b.append(el('p', { className: 'mute', textContent: '還沒查過。會用姓名、單位、職稱上網搜尋現職、近況與學經歷，不會送出備註。' })); return; }
  if (e.prof.pending) b.append(el('p', { className: 'note', textContent: '這份網路資訊是從「名片」頁帶過來的，正在跟名片一起存檔，不用再查一次。' }));
  b.append(webEl(w, { noProfile: true, noSocial: true, noExtra: true }));
  const addE = mergeCv(e.prof.edu, w.education).length - e.prof.edu.length, addX = mergeCv(e.prof.exp, w.experience).length - e.prof.exp.length;
  if (addE + addX > 0) {
    const btn = el('button', { type: 'button', className: 'ghost small', style: 'margin-top:8px', textContent: `把查到的學經歷加入履歷（新增 ${addE + addX} 筆）` });
    btn.onclick = async () => { await saveProf(e.key, { edu: mergeCv(e.prof.edu, w.education), exp: mergeCv(e.prof.exp, w.experience) }); status('已加入履歷，可再編輯', 1500); };
    b.append(btn);
  }
}
const webErrs = new Map();
$('btnWeb').onclick = async () => {
  const key = curPerson, e = ents.get(key); if (!e || webRun.has(key)) return;
  if (e.prof.pending) { status('網路資訊正在跟名片一起存檔，不用再查', 2500); return; }
  if (e.prof.web && !confirmInline($('btnWeb'), '會再用一次 AI 上網查，確定？')) return;
  webRun.set(key, true); webErrs.delete(key); renderWeb(e);
  try {
    const w = await research(researchReq(e));
    const cur2 = ents.get(key);
    await saveProf(key, { web: w });
    status(`${cur2?.name || ''} 的網路資訊已更新`, 2500);
  } catch (err) { webErrs.set(key, webErr(err)); status('網路查詢失敗：' + webErr(err), 4000); }
  finally {
    webRun.delete(key);
    const x = ents.get(key); if (x) { x.webErr = webErrs.get(key); if (curPerson === key && view === 'person') renderWeb(x); }
  }
};

// 確認名片時上網查：結果記在名片項目上；若查完時名片已存檔，就直接寫進那個人的履歷資料
const cardWeb = new Map(); // 名片項目 ID → { run, web, err, pid, cv }
function renderRvWeb() {
  if (!cur) return;
  const j = cardWeb.get(cur.id) || {}, w = cur.web || j.web;
  $('btnRvWeb').disabled = !!j.run;
  $('btnRvWeb').textContent = j.run ? '查詢中…' : w ? '重新查詢' : '從網路蒐集此人資訊';
  $('rvWebSt').textContent = j.run ? '查詢中，約 1 到 3 分鐘，可以先存檔' : ''; $('rvWebSt').classList.toggle('busy', !!j.run);
  const b = $('rvWeb'); b.textContent = '';
  if (j.err && !j.run) b.append(el('p', { style: 'color:var(--bad);margin:6px 0 0', textContent: '查詢失敗：' + j.err }));
  if (w) b.append(webEl(w, { short: true }));
  const hasCv = w && ((w.education || []).length + (w.experience || []).length) > 0;
  $('rvWebCvWrap').classList.toggle('hide', !hasCv && !j.run);
  $('rvWebCv').checked = cur.webCv !== false;
}
$('rvWebCv').onchange = () => { if (cur) { cur.webCv = $('rvWebCv').checked; DB.put('items', cur); } };
$('btnRvWeb').onclick = async () => {
  if (!cur) return;
  const d = collect(), id = cur.id;
  if (!d.name && !d.name_en) { status('請先填姓名', 2000); return; }
  const j = { run: true }; cardWeb.set(id, j); renderRvWeb();
  try {
    j.web = await research({ name: d.name || d.name_en, name_en: d.name_en, org: [d.company, d.department].filter(Boolean).join(' '), title: d.title });
    const it = await DB.get('items', id);
    if (it && it.status === 'review') { it.web = j.web; await DB.put('items', it); if (cur && cur.id === id) cur.web = j.web; }
    else if (j.pid) await queueOps([profOp(j.pid, webPatch(j.pid, j.web, j.cv !== false))]);
    // 其餘情況：名片正在排隊存檔，存到人物那一步時會自己帶上 j.web
    status(`${d.name || d.name_en} 的網路資訊查好了`, 2500);
  } catch (err) { j.err = webErr(err); }
  finally { j.run = false; if (cur && cur.id === id) renderRvWeb(); }
};


// 名片頁：沒有名片時直接上網查人（輸入文字，或從照片上的名牌、海報讀出姓名）
let wqRun = false, wqLast = parseJ(localStorage.getItem('wqLast'), null);
const saveWq = () => { try { localStorage.setItem('wqLast', JSON.stringify(wqLast)); } catch (e) {} };
function renderWq() {
  $('btnWq').disabled = wqRun; $('btnWq').textContent = wqRun ? '查詢中…' : '網路蒐集人物資訊';
  const pb = $('wqPeople'); pb.textContent = '';
  for (const x of wqLast?.people || []) {
    const b = el('button', { type: 'button', className: 'tag', textContent: [x.name, x.org, x.title].filter(Boolean).join(' ') });
    b.title = x.note || ''; b.onclick = () => { $('wq').value = [x.name, x.org, x.title].filter(Boolean).join(' '); $('wq').focus(); };
    pb.append(b);
  }
  const box = $('wqRes'); box.textContent = '';
  const w = wqLast?.w; if (!w) return;
  box.append(el('div', { className: 'f', textContent: '查詢：' + wqLast.q }));
  if (!w.name) w.name = String(wqLast.q || '').trim().split(/\s+/)[0] || '';
  if (w.name) box.append(el('div', { style: 'margin-top:6px' }, el('b', { style: 'font-size:18px', textContent: w.name }), el('span', { className: 'mute', textContent: '　' + [w.org, w.title].filter(Boolean).join('・') })));
  const nf = w.match === '查無資料';
  if (w.name) box.append(wqActs(w, nf));
  box.append(webEl(w));
  if (w.name && !nf) box.append(wqActs(w, nf));
}
function wqActs(w, nf) {
  const row = el('div', { className: 'row', style: 'margin-top:10px;flex-wrap:wrap' });
  if (!nf) {
    const same = [...ents.values()].filter(e => norm(e.name) === norm(w.name));
    for (const e of same.slice(0, 3)) {
      const b = el('button', { type: 'button', className: 'ghost small', textContent: '存到「' + e.name + (e.org ? '（' + e.org.slice(0, 12) + '）' : '') + '」' });
      b.onclick = () => saveWqTo(e.key);
      row.append(b);
    }
  }
  const cb0 = el('button', { type: 'button', className: 'small', textContent: '加入名片（建立 Google 聯絡人）' });
  cb0.onclick = async () => { const w2 = wqLast.w; if (!w2.name) w2.name = w.name; wqLast = null; saveWq(); renderWq(); await openCardItem(webCardData(w2), { web: nf ? null : w2, webCv: !nf }); };
  row.append(cb0);
  if (!nf) { const nb = el('button', { type: 'button', className: 'ghost small', textContent: '只記在 App（不建聯絡人）' }); nb.onclick = () => saveWqTo(null); row.append(nb); }
  const cb = el('button', { type: 'button', className: 'link', textContent: '清除結果' });
  cb.onclick = () => { wqLast = null; saveWq(); renderWq(); }; row.append(cb);
  return row;
}
async function saveWqTo(key) {
  const w = wqLast?.w; if (!w) return;
  if (!key) key = newAppPerson(w.name, w.org, w.title, '');
  const pid = ensurePid(key);
  await queueOps([...takePeopleOps(), profOp(pid, webPatch(pid, w, true))]);
  wqLast = null; saveWq(); renderWq();
  status('已存到人物頁', 1500);
  openPerson(key, 'cards');
}
async function runWq() {
  const q = $('wq').value.trim();
  if (!q) { status('請輸入姓名與職銜，或先拍照', 2000); return; }
  if (wqRun) return;
  wqRun = true; $('wqSt').textContent = 'AI 正在上網搜尋，約需 1 到 3 分鐘；可以先去做別的事。'; $('wqSt').classList.add('busy'); renderWq();
  try {
    const w = await research({ query: q, name: q.split(/\s+/)[0] }, m => { $('wqSt').textContent = m; });
    wqLast = { q, w, people: wqLast?.people || [] }; saveWq();
    $('wqSt').textContent = '';
    status('網路蒐集完成：' + (w.name || q), 2500);
  } catch (e) { $('wqSt').textContent = '查詢失敗：' + webErr(e); }
  finally { wqRun = false; $('wqSt').classList.remove('busy'); renderWq(); }
}
$('btnWq').onclick = runWq;
$('wq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runWq(); } });
async function wqPhoto(file) {
  if (!file) return;
  $('wqSt').textContent = '讀取照片上的姓名…';
  try {
    const p = await loadPhoto(file, 1568, 1600);
    const r = await ai('scanPerson', { image: { mediaType: 'image/jpeg', data: p.b64 } });
    const people = (r.people || []).filter(x => x.name);
    wqLast = Object.assign({}, wqLast || {}, { people }); saveWq();
    if (!people.length) $('wqSt').textContent = '照片上沒有讀到寫出來的姓名（只讀名牌、海報等文字，不會依長相辨認）。';
    else { $('wq').value = [people[0].name, people[0].org, people[0].title].filter(Boolean).join(' '); $('wqSt').textContent = people.length > 1 ? `讀到 ${people.length} 人，點選要查的人，再按「網路蒐集人物資訊」` : '已帶入姓名，確認後按「網路蒐集人物資訊」'; }
  } catch (e) { $('wqSt').textContent = '照片辨識失敗：' + webErr(e); }
  renderWq();
}
$('wqCam').onchange = e => { wqPhoto(e.target.files[0]); e.target.value = ''; };
$('wqPick').onchange = e => { wqPhoto(e.target.files[0]); e.target.value = ''; };
renderWq();

/* ================= 人物：相關人物 ================= */
$('rType').append(...REL_TYPES.map(t => el('option', { value: t, textContent: t })));
function suggest(input, box, exclude, onPick) {
  const q = norm(input.value); box.textContent = '';
  if (!q) { box.classList.add('hide'); return; }
  const res = [...ents.values()].filter(e => e.name && !exclude.includes(e.key) && e.text.includes(q)).sort((a, b) => (b.last || '').localeCompare(a.last || '') || b.cards.length - a.cards.length).slice(0, 12);
  for (const e of res) { const d = el('div', {}, el('b', { textContent: e.name }), ' ', el('span', { className: 'mute', textContent: e.org })); d.onclick = () => { input.value = ''; box.classList.add('hide'); onPick(e); }; box.append(d); }
  if (!res.length) box.append(el('div', { className: 'mute', textContent: '找不到。新認識的人請先拍名片存檔。' }));
  box.classList.remove('hide');
}
$('rWho').addEventListener('input', () => suggest($('rWho'), $('rSugg'), [curPerson], async o => {
  const a = ensurePid(curPerson), b = ensurePid(o.key);
  if (a === b) return;
  const row = [uid('R'), a, b, $('rType').value, $('rNote').value.trim(), nowStr()];
  $('rNote').value = '';
  await queue({ kind: 'ops' }, [...takePeopleOps(), { s: '關係', t: 'append', rows: [row] }]);
  status('已加入相關人物', 1500);
}));
function renderRels(e) {
  const box = $('pRels'); box.textContent = '';
  for (const r of e.rels) {
    const o = ents.get(r.other); if (!o) continue;
    const x = el('button', { type: 'button', className: 'link', textContent: '移除' });
    x.onclick = () => { if (confirmInline(x, '確定？')) queueOps([{ s: '關係', t: 'deleteWhere', val: r.id }]); };
    const n = el('div', {}, el('b', { textContent: o.name }), el('span', { className: 'mute', textContent: [r.type, o.org, r.note].filter(Boolean).join('・') }));
    n.onclick = () => openPerson(o.key, backTo);
    box.append(el('div', { className: 'item' }, n, x));
  }
  // 一起出席過會面的人，作為可能的相關人物
  const co = new Map(), linked = new Set(e.rels.map(r => r.other));
  for (const m of e.meets) for (const p of D.parts) if (p[0] === m[0]) { const k = pidKey.get(p[1]); if (k && k !== e.key && !linked.has(k)) co.set(k, (co.get(k) || 0) + 1); }
  if (!e.rels.length && !co.size) box.append(el('p', { className: 'mute', textContent: '還沒有相關人物。' }));
  if (co.size) {
    const w = el('div', { className: 'f', textContent: '一起開過會（點選加為「認識」）' }); box.append(w);
    const t = el('div', { className: 'tags', style: 'margin-top:6px' });
    for (const [k, n] of [...co].sort((a, b) => b[1] - a[1]).slice(0, 12)) {
      const o = ents.get(k); if (!o) continue;
      const b = el('button', { type: 'button', className: 'tag', textContent: o.name }, el('i', { textContent: n + ' 次' }));
      b.onclick = async () => { const a = ensurePid(e.key), bb = ensurePid(k); await queue({ kind: 'ops' }, [...takePeopleOps(), { s: '關係', t: 'append', rows: [[uid('R'), a, bb, '認識', '一起開會', nowStr()]] }]); };
      t.append(b);
    }
    box.append(t);
  }
}

/* ================= 單位／學校／事項（群組） ================= */
for (const id of ['oType', 'gType']) $(id).append(...ORG_TYPES.map(t => el('option', { value: t, textContent: t })));
const orgByName = name => [...orgs.values()].find(g => norm(g.name) === norm(name));
function newOrg(name, type) { const row = [uid('O'), name.trim(), type || '單位', '', nowStr(), nowStr()]; return { id: row[0], op: { s: '團體', t: 'append', rows: [row] } }; }
async function joinOrg(key, gid, role, extra) {
  const e = ents.get(key); if (!e) return;
  if (e.orgs.some(o => o.gid === gid)) { status('已經在這個群組裡', 1500); return; }
  const pid = ensurePid(key);
  await queue({ kind: 'ops' }, [...(extra || []), ...takePeopleOps(), { s: '團體成員', t: 'append', rows: [[uid('G'), gid, pid, role || '', '', nowStr()]] }]);
}
// 這個人目前與過去的單位（聯絡人、各張名片），作為建議
function companiesOf(e) {
  const m = new Map();
  for (const o of e.contact?.organizations || []) if (o.name) m.set(norm(o.name), { name: o.name, role: o.title || '' });
  for (const c of e.cards) if (c[3] && !m.has(norm(c[3]))) m.set(norm(c[3]), { name: c[3], role: c[5] || '' });
  return [...m.values()];
}
function orgSuggest(input, box, onPick, onCreate) {
  const raw = input.value.trim(), q = norm(raw); box.textContent = '';
  if (!q) { box.classList.add('hide'); return; }
  const res = [...orgs.values()].filter(g => norm(g.name).includes(q)).slice(0, 10);
  for (const g of res) { const d = el('div', {}, el('b', { textContent: g.name }), ' ', el('span', { className: 'mute', textContent: `${g.type}・${g.mems.length} 人` })); d.onclick = () => { input.value = ''; box.classList.add('hide'); onPick(g); }; box.append(d); }
  if (onCreate && !res.some(g => norm(g.name) === q)) { const d = el('div', {}, '＋ 建立「', el('b', { textContent: raw }), '」'); d.onclick = () => { input.value = ''; box.classList.add('hide'); onCreate(raw); }; box.append(d); }
  box.classList.remove('hide');
}
$('oWho').addEventListener('input', () => orgSuggest($('oWho'), $('oSugg'),
  g => { joinOrg(curPerson, g.id, $('oRole').value.trim()); $('oRole').value = ''; },
  name => { const n = newOrg(name, $('oType').value); joinOrg(curPerson, n.id, $('oRole').value.trim(), [n.op]); $('oRole').value = ''; status('已建立並加入「' + name + '」', 1500); }));
function renderOrgs(e) {
  const box = $('pOrgs'); box.textContent = '';
  for (const o of e.orgs) {
    const g = orgs.get(o.gid); if (!g) continue;
    const x = el('button', { type: 'button', className: 'link', textContent: '移除' });
    x.onclick = () => { if (confirmInline(x, '確定？')) queueOps([{ s: '團體成員', t: 'deleteWhere', val: o.id }]); };
    const n = el('div', {}, el('b', { textContent: g.name }), el('span', { className: 'mute', textContent: [g.type, o.role, `${g.mems.length} 人`].filter(Boolean).join('・') }));
    n.onclick = () => openGroup(g.id);
    box.append(el('div', { className: 'item' }, n, x));
  }
  const joined = new Set(e.orgs.map(o => norm(orgs.get(o.gid)?.name)));
  const sug = companiesOf(e).filter(c => !joined.has(norm(c.name)));
  if (!e.orgs.length && !sug.length) box.append(el('p', { className: 'mute', textContent: '還沒有加入任何單位或事項。' }));
  if (sug.length) {
    box.append(el('div', { className: 'f', textContent: '名片／聯絡人上的單位（點選加入）' }));
    const t = el('div', { className: 'tags', style: 'margin-top:6px' });
    for (const c of sug) {
      const b = el('button', { type: 'button', className: 'tag', textContent: '＋ ' + c.name });
      b.onclick = () => { const g = orgByName(c.name); if (g) joinOrg(e.key, g.id, c.role); else { const n = newOrg(c.name, '單位'); joinOrg(e.key, n.id, c.role, [n.op]); } };
      t.append(b);
    }
    box.append(t);
  }
}

let gEditing = false;
function openGroup(gid, mode) {
  const g = orgs.get(gid); if (!g) return;
  if (mode !== true) { if (mode !== 'back') pushHere('g', gid); gEditing = false; $('gEdit').classList.add('hide'); $('gHead').classList.remove('hide'); }
  curGroup = gid;
  if (view !== 'group') show('group');
  const h = $('gHead'); h.textContent = '';
  h.append(el('h2', { style: 'font-size:22px;margin:0', textContent: g.name }), el('div', { className: 'mute', textContent: `${g.type}・${g.mems.length} 人・${g.meets.length} 次相關會面` }));
  if (g.note) h.append(el('div', { className: 'pre note', textContent: g.note }));
  const r = el('div', { className: 'row' });
  const eb = el('button', { type: 'button', className: 'ghost', textContent: '編輯' });
  eb.onclick = () => { gEditing = true; $('gName').value = g.name; $('gType').value = g.type; $('gNote').value = g.note; $('gEdit').classList.remove('hide'); $('gHead').classList.add('hide'); };
  const nb = el('button', { type: 'button', textContent: '與成員新增會面' });
  nb.onclick = async () => { await useDraft('meet-draft'); for (const m of orgs.get(gid).mems) addPart(ents.get(m.key)); addMOrg({ gid, name: g.name }); if (!mDraft.m.topic && g.type === '專案／事件') mDraft.m.topic = g.name; await DB.put('items', mDraft); renderDraft(); show('meet'); };
  r.append(eb, nb); h.append(r);

  const box = $('gMembers'); box.textContent = '';
  const mems = g.mems.map(m => ({ m, e: ents.get(m.key) })).filter(x => x.e).sort((a, b) => (b.e.last || '').localeCompare(a.e.last || '') || a.e.name.localeCompare(b.e.name, 'zh-Hant'));
  for (const { m, e } of mems) {
    const x = el('button', { type: 'button', className: 'link', textContent: '移除' });
    x.onclick = () => { if (confirmInline(x, '確定？')) queueOps([{ s: '團體成員', t: 'deleteWhere', val: m.id }]); };
    const n = el('div', {}, el('b', { textContent: e.name }), el('span', { className: 'mute', textContent: [m.role, e.org].filter(Boolean).join('・') }));
    n.onclick = () => openPerson(e.key);
    box.append(el('div', { className: 'item' }, n, x));
  }
  if (!mems.length) box.append(el('p', { className: 'mute', textContent: '還沒有成員。' }));
  // 單位、學校：聯絡人或名片上寫著這個名稱的人
  const sb = $('gSuggest'); sb.textContent = '';
  if (['單位', '學校'].includes(g.type) && norm(g.name).length >= 2) {
    const q = norm(g.name), have = new Set(g.mems.map(m => m.key));
    const cand = [...ents.values()].filter(e => e.name && !have.has(e.key) && companiesOf(e).some(c => norm(c.name).includes(q) || q.includes(norm(c.name)))).slice(0, 30);
    if (cand.length) {
      sb.append(el('div', { className: 'f', textContent: '可能也是這個單位的人（點選加入）' }));
      const t = el('div', { className: 'tags', style: 'margin-top:6px' });
      for (const e of cand) { const c = companiesOf(e).find(c => norm(c.name).includes(q) || q.includes(norm(c.name))); const b = el('button', { type: 'button', className: 'tag', textContent: '＋ ' + e.name }); b.onclick = () => joinOrg(e.key, g.id, c?.role || ''); t.append(b); }
      sb.append(t);
    }
  }
  {
    const have = new Set(g.mems.map(m => m.key)), cnt = new Map();
    for (const m of g.meets) for (const p of D.parts) if (p[0] === m[0]) { const k = pidKey.get(p[1]); if (k && !have.has(k)) cnt.set(k, (cnt.get(k) || 0) + 1); }
    if (cnt.size) {
      sb.append(el('div', { className: 'f', textContent: '出席過相關會面、但還不是成員（點選加入）' }));
      const t = el('div', { className: 'tags', style: 'margin-top:6px' });
      for (const [k, n] of [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 20)) { const e = ents.get(k); if (!e) continue; const b = el('button', { type: 'button', className: 'tag', textContent: '＋ ' + e.name }, el('i', { textContent: n + ' 次' })); b.onclick = () => joinOrg(k, g.id, ''); t.append(b); }
      sb.append(t);
    }
  }
  const ml = $('gMeets'); ml.textContent = '';
  const linked = [...g.meets].sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  for (const m of linked) ml.append(meetEl(m));
  if (!linked.length) ml.append(el('p', { className: 'mute', textContent: '還沒有標記這個事項的會面。在會面表單的「相關事項」選它即可。' }));
  const ml2 = $('gMeets2'); ml2.textContent = '';
  const keys = new Set(g.mems.map(m => m.key));
  const ms = D.meets.filter(m => !g.meets.includes(m) && D.parts.some(p => p[0] === m[0] && keys.has(pidKey.get(p[1])))).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 30);
  for (const m of ms) ml2.append(meetEl(m));
  $('gOther').classList.toggle('hide', !ms.length); $('gOtherN').textContent = ms.length;
  if (view !== 'group') show('group');
}
$('gWho').addEventListener('input', () => suggest($('gWho'), $('gSugg'), orgs.get(curGroup)?.mems.map(m => m.key) || [], e => { joinOrg(e.key, curGroup, $('gRole').value.trim()); $('gRole').value = ''; }));
$('btnGCancel').onclick = () => { gEditing = false; $('gEdit').classList.add('hide'); $('gHead').classList.remove('hide'); };
$('btnGSave').onclick = async () => {
  const g = orgs.get(curGroup); if (!g) return;
  const name = $('gName').value.trim(); if (!name) { status('名稱不能空白', 1500); return; }
  gEditing = false; $('gEdit').classList.add('hide'); $('gHead').classList.remove('hide');
  await queueOps([{ s: '團體', t: 'upsert', row: [g.id, name, $('gType').value, $('gNote').value.trim(), g.row[4] || nowStr(), nowStr()] }]);
};
$('btnGDel').onclick = async () => {
  if (!confirmInline($('btnGDel'), '確定刪除？成員關聯一併移除')) return;
  const gid = curGroup; gEditing = false;
  await queueOps([{ s: '團體成員', t: 'deleteWhere', col: 1, val: gid }, { s: '團體', t: 'deleteWhere', val: gid }]);
  $('btnBackTop').click();
};

/* ================= 人物頁 ================= */
async function openPerson(key, from, keepScroll) {
  const e = ents.get(key); if (!e) return;
  if (keepScroll !== true) { if (!keepScroll) pushHere('p', key); pEditing = false; $('pEdit').classList.add('hide'); $('pHead').classList.remove('hide'); }
  curPerson = key;
  if (view !== 'person') show('person');
  const h = $('pHead'); h.textContent = '';
  const lc = e.cards[e.cards.length - 1];
  const top = el('div', { className: 'phead' });
  const info = el('div', { className: 'grow' }, el('h2', { style: 'font-size:22px;margin:0', textContent: e.name }));
  if (e.en) info.append(el('div', { className: 'mute', textContent: e.en }));
  if (e.org) info.append(el('div', { textContent: e.org }));
  top.append(info);
  if (lc && lc[10]) { const im = el('img', { className: 'thumb', alt: '名片' }); im.onclick = () => viewFile(lc[10], e.name + ' 名片'); thumb(lc[10], im); top.append(im); }
  h.append(top);
  if (e.note) h.append(el('div', { className: 'pre note', textContent: e.note }));
  const tg = [...e.tags].map(id => groups.find(g => g.id === id)?.name).filter(Boolean);
  if (tg.length) { const t = el('div', { className: 'tags', style: 'margin-top:8px' }); for (const n of tg) t.append(el('span', { className: 'tag', textContent: n })); h.append(t); }
  const r = el('div', { className: 'row' });
  const nb = el('button', { type: 'button', textContent: '新增會面' });
  nb.onclick = async () => { await useDraft('meet-draft'); addPart(ents.get(key)); show('meet'); };
  const eb = el('button', { type: 'button', className: 'ghost', textContent: '編輯' }); eb.onclick = () => openEdit(ents.get(key));
  r.append(nb, eb);
  if (e.contact) r.append(el('a', { className: 'btn ghost small', href: 'https://contacts.google.com/person/' + e.contact.resourceName.split('/')[1], target: '_blank', rel: 'noopener', textContent: 'Google 聯絡人' }));
  else { const cb = el('button', { type: 'button', className: 'ghost small', textContent: '轉成名片' }); cb.onclick = () => personToCard(ents.get(key)); r.append(cb); }
  h.append(r);

  if (keepScroll !== true) cvEditing = false;
  e.webErr = webErrs.get(key);
  const pw = !e.prof.web && pendWebs.get(norm(e.name));
  if (pw) e.prof = Object.assign({}, e.prof, { web: pw.web, pending: true,
    edu: e.prof.edu.length || !pw.cv ? e.prof.edu : pw.web.education || [], exp: e.prof.exp.length || !pw.cv ? e.prof.exp : pw.web.experience || [] });
  else if (e.prof.pending && !pendWebs.has(norm(e.name))) e.prof = Object.assign({}, e.prof, { web: null, pending: false });
  renderBasic(e); renderContact(e); renderCv(e); renderProfile(e); renderWeb(e); renderExtra(e); renderSame(e);
  renderRels(e);
  renderOrgs(e);

  // 檔案與照片
  const fb = $('pFileList'); fb.textContent = '';
  const imgs = el('div', { className: 'thumbs' });
  for (const a of [...e.files].reverse()) {
    if (a[2] === '照片') { const im = el('img', { className: 'thumb', alt: a[5] || '照片' }); im.onclick = () => viewFile(a[3], a[5]); thumb(a[3], im); imgs.append(im); }
    else fb.append(el('div', {}, fileLink(a[3], (a[2] || '檔案') + '：' + (a[5] || a[3]), a[2]), el('span', { className: 'mute', textContent: '　' + String(a[7] || '').slice(0, 10) })));
  }
  if (imgs.children.length) fb.prepend(imgs);
  const pend = e.pids.length ? await pendingFilesFor(e.pids[0]) : [];
  for (const n of pend) fb.append(el('div', { className: 'mute', textContent: '上傳中：' + n }));
  if (!e.files.length && !pend.length) fb.append(el('p', { className: 'mute', textContent: '還沒有檔案。可以加上照片、簡報、文件。' }));

  const tl = $('pTimeline'); tl.textContent = '';
  const evs = [...e.meets.map(m => ({ d: String(m[1]), m })), ...e.cards.map(c => ({ d: String(c[12] || ''), c }))].sort((a, b) => b.d.localeCompare(a.d));
  if (!evs.length) tl.append(el('p', { className: 'mute', textContent: '還沒有名片或會面紀錄。' }));
  for (const v of evs) {
    if (v.m) tl.append(el('div', { className: 'ev' }, meetEl(v.m)));
    else {
      const c = v.c, links = el('div', { className: 'row', style: 'margin-top:4px' });
      for (const [id, t] of [[c[10], '正面'], [c[11], '反面'], [c[14], '原始照片']]) if (id) links.append(fileLink(id, t, 'img'));
      // 確認狀態記在變數裡，背景同步重畫畫面時也不會被清掉
      const armed = delArm.id === c[0] && Date.now() - delArm.t < 4000;
      const del = el('button', { type: 'button', className: 'link small', textContent: armed ? '再按一次確認刪除' : '刪除這張名片' });
      del.onclick = () => {
        if (delArm.id === c[0] && Date.now() - delArm.t < 4000) { delArm = {}; deleteCard(c); return; }
        delArm = { id: c[0], t: Date.now() }; del.textContent = '再按一次確認刪除';
        setTimeout(() => { if (delArm.id === c[0] && Date.now() - delArm.t >= 4000) { delArm = {}; del.textContent = '刪除這張名片'; } }, 4100);
      };
      links.append(del);
      tl.append(el('div', { className: 'ev cardev' }, el('div', { className: 'd', textContent: (c[12] || '') + '　取得名片' }), el('div', { textContent: [c[3], c[4], c[5]].filter(Boolean).join('・') }), links));
    }
  }
  if (view !== 'person') show('person');
}

/* ================= 會面 ================= */
let mDraft = null;
const NEW_ID = 'meet-draft', EDIT_ID = 'meet-edit';
const blankDraft = () => ({ id: NEW_ID, kind: 'draft', status: 'draft', m: { date: today(), time: nowHM(), dur: '60', place: '', topic: '', content: '', summary: '', parts: [], orgs: [], cal: true }, files: [] });
async function useDraft(id) {
  mDraft = (await DB.get('items', id)) || (id === NEW_ID ? blankDraft() : null);
  if (!mDraft) mDraft = blankDraft();
  try { localStorage.setItem('activeDraft', mDraft.id); } catch (e) {}
  renderDraft();
}
function renderExist() {
  const m = mDraft.m, edit = mDraft.id === EDIT_ID;
  $('mExistRow').classList.toggle('hide', edit);
  const note = $('mEvNote');
  note.classList.toggle('hide', !m.ev && !edit);
  if (edit) { const r = D.meets.find(x => x[0] === mDraft.editId); note.textContent = isExt(r?.[6]) ? '這筆會面連結到您 Google 日曆上的行程，App 不會修改那個行程。' : ''; note.classList.toggle('hide', !note.textContent); }
  else if (m.ev) note.textContent = '已連結 Google 日曆上的行程，存檔時不會另建事件，也不會修改那個行程。';
  if (!edit) fillTarget($('mExist'), $('mDate').value || m.date, '', '補充既有會面，或帶入日曆行程…');
  $('mCal').disabled = !!m.ev; $('mCal').parentElement.classList.toggle('hide', !!m.ev);
}
$('mExist').onchange = async () => {
  const v = $('mExist').value, sel = $('mExist');
  if (v.startsWith('M:')) {
    const r = D.meets.find(x => x[0] === v.slice(2)); if (!r) return;
    collectMeet();
    const cur0 = mDraft.m, dirty = cur0.topic || cur0.content.trim() || cur0.summary.trim() || cur0.parts.length || mDraft.files.length;
    const files = mDraft.files;
    editMeeting(r);
    if (dirty) { // 表單上已寫的內容併入這筆會面
      mDraft.m = mergedMeet(r[0], cur0) || mDraft.m; mDraft.files = files;
      await DB.put('items', mDraft); await DB.del('items', NEW_ID); renderDraft();
      status('已把表單內容併入這筆會面，確認後按「儲存修改」', 3000);
    } else status('已開啟這筆會面，可以補充後按「儲存修改」', 2500);
  } else if (v.startsWith('E:')) {
    const e = (sel._evs || []).find(x => 'E:' + x.id === v); if (!e) return;
    collectMeet(); applyEv(mDraft.m, e); await DB.put('items', mDraft); renderDraft();
    status('已帶入日曆行程的時間、地點、主題', 2500);
  }
};
$('mDate').addEventListener('change', () => { if (mDraft && mDraft.id !== EDIT_ID) fillTarget($('mExist'), $('mDate').value, '', '補充既有會面，或帶入日曆行程…'); });
function renderDraft() {
  const m = mDraft.m, edit = mDraft.id === EDIT_ID;
  $('mHead').textContent = edit ? '編輯會面' : '新增會面';
  $('btnMeetClear').textContent = edit ? '取消編輯' : '清空';
  $('btnMeetSave').textContent = edit ? '儲存修改' : '存檔';
  $('mDate').value = m.date; $('mTime').value = m.time; $('mDur').value = m.dur; $('mPlace').value = m.place; $('mTopic').value = m.topic;
  $('mContent').value = m.content; $('mSummary').value = m.summary; $('mCal').checked = m.cal; $('sumState').textContent = '';
  m.orgs = m.orgs || [];
  renderParts(); renderMOrgs(); renderFiles(); renderExist();
}
function collectMeet() {
  const m = mDraft.m;
  m.date = $('mDate').value || today(); m.time = $('mTime').value || '09:00'; m.dur = $('mDur').value;
  m.place = $('mPlace').value.trim(); m.topic = $('mTopic').value.trim();
  m.content = $('mContent').value; m.summary = $('mSummary').value; m.cal = $('mCal').checked;
}
let mT;
$('v-meet').addEventListener('input', e => { if (e.target.id === 'mWho' || e.target.id === 'mOrgWho') return; clearTimeout(mT); mT = setTimeout(() => { collectMeet(); DB.put('items', mDraft); }, 500); });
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
  if (!e) return;
  if (!mDraft.m.parts.some(p => p.key === e.key)) mDraft.m.parts.push({ key: e.key, name: e.name, contact: e.contact?.resourceName || '', pid: e.pids[0] || '' });
  DB.put('items', mDraft); renderParts();
}
$('mWho').addEventListener('input', () => suggest($('mWho'), $('mSugg'), mDraft.m.parts.map(p => p.key), addPart));

function renderMOrgs() {
  const box = $('mOrgs'); box.textContent = '';
  for (const o of mDraft.m.orgs || []) {
    const x = el('button', { type: 'button', textContent: '✕', ariaLabel: '移除' + o.name });
    x.onclick = () => { mDraft.m.orgs = mDraft.m.orgs.filter(q => q.gid !== o.gid); DB.put('items', mDraft); renderMOrgs(); };
    box.append(el('span', { className: 'chip acc' }, o.name, x));
  }
}
function addMOrg(o) {
  mDraft.m.orgs = mDraft.m.orgs || [];
  if (!mDraft.m.orgs.some(q => q.gid === o.gid)) mDraft.m.orgs.push(o);
  DB.put('items', mDraft); renderMOrgs();
}
$('mOrgWho').addEventListener('input', () => orgSuggest($('mOrgWho'), $('mOrgSugg'),
  g => addMOrg({ gid: g.id, name: g.name }),
  name => { const n = newOrg(name, '專案／事件'); addMOrg({ gid: n.id, name: n.op.rows[0][1], row: n.op.rows[0] }); }));
function renderFiles() {
  const box = $('mFiles'); box.textContent = '';
  for (const a of mDraft.oldAtts || []) {
    const gone = (mDraft.removeAtts || []).includes(a[0]);
    const x = el('button', { type: 'button', className: 'link', textContent: gone ? '復原' : '移除' });
    x.onclick = () => { const r = mDraft.removeAtts = mDraft.removeAtts || []; const i = r.indexOf(a[0]); if (i >= 0) r.splice(i, 1); else r.push(a[0]); DB.put('items', mDraft); renderFiles(); };
    const name = el('div', {}, fileLink(a[3], a[5] || a[2] || '檔案', a[2]), el('span', { className: 'mute', textContent: gone ? '存檔後移除（雲端檔案保留）' : '已上傳' }));
    box.append(el('div', { className: 'item' + (gone ? ' gone' : '') }, name, x));
  }
  mDraft.files.forEach((f, i) => {
    const x = el('button', { type: 'button', className: 'link', textContent: '移除' });
    x.onclick = () => { mDraft.files.splice(i, 1); DB.put('items', mDraft); renderFiles(); };
    box.append(el('div', { className: 'item' }, el('div', {}, el('b', { textContent: f.name }), el('span', { className: 'mute', textContent: Math.ceil(f.blob.size / 1024) + ' KB・尚未上傳' })), x));
  });
}
async function addFiles(list) {
  for (const f of list) mDraft.files.push({ name: f.name || ('照片_' + nowHM().replace(':', '') + '.jpg'), blob: f });
  await DB.put('items', mDraft); renderFiles();
}
$('mCam').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
$('mPick').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };

// 附件給 AI：照片縮小後送出，PDF 原檔送出（太大的略過）
async function aiFiles() {
  const list = [...mDraft.files.map(f => ({ name: f.name, get: async () => f.blob })),
    ...(mDraft.oldAtts || []).filter(a => !(mDraft.removeAtts || []).includes(a[0]) && (a[2] === '照片' || /\.pdf$/i.test(a[5] || ''))).map(a => ({ name: a[5], get: () => getFile(a[3]) }))];
  const out = []; let skipped = 0;
  for (const f of list) {
    if (out.length >= 8) { skipped++; continue; }
    try {
      const b = await f.get();
      if (/^image\//.test(b.type)) { const p = await loadPhoto(b, 1568, 1600); out.push({ name: f.name, mediaType: 'image/jpeg', data: p.b64 }); }
      else if (b.type === 'application/pdf' && b.size < 4 * 1048576) out.push({ name: f.name, mediaType: 'application/pdf', data: await toB64(b) });
      else skipped++;
    } catch (e) { skipped++; }
  }
  return { files: out, skipped };
}
$('btnSum').onclick = async () => {
  collectMeet();
  const hasFiles = mDraft.files.length || (mDraft.oldAtts || []).length;
  if (!mDraft.m.content.trim() && !hasFiles) { status('先輸入談話內容或加上附件', 2000); return; }
  $('btnSum').disabled = true; $('sumState').textContent = hasFiles ? '準備附件…' : '整理中…';
  try {
    const { files, skipped } = await aiFiles();
    $('sumState').textContent = '整理中…' + (files.length ? `（含 ${files.length} 個附件）` : '');
    const ctx = [mDraft.m.date, mDraft.m.place, mDraft.m.topic, (mDraft.m.orgs || []).length ? '相關事項：' + mDraft.m.orgs.map(o => o.name).join('、') : '', mDraft.m.parts.map(p => { const e = ents.get(p.key); return p.name + (e?.org ? '（' + e.org + '）' : ''); }).join('、')].filter(Boolean).join('；');
    const r = await ai('summarize', { text: mDraft.m.content, context: ctx, files });
    $('mSummary').value = r.text; collectMeet(); await DB.put('items', mDraft);
    $('sumState').textContent = '完成，可以再修改' + (skipped ? `（${skipped} 個附件格式不支援或太大，未讀取）` : '');
  } catch (e) { $('sumState').textContent = e.message; }
  finally { $('btnSum').disabled = false; }
};

// 會面列 → 表單資料。ext: 開頭的是連結到使用者自己的日曆行程，App 不修改它
const isExt = ev => /^ext:/.test(ev || '');
function meetFromRow(m) {
  const parts = D.parts.filter(p => p[0] === m[0]).map(p => { const k = pidKey.get(p[1]); const e = ents.get(k); return { key: k || ('P:' + p[1]), name: e?.name || '', contact: e?.contact?.resourceName || '', pid: p[1] }; });
  const [date, time] = String(m[1] || '').split(' ');
  return { date: date || today(), time: time || '09:00', dur: String(m[7] || '60'), place: m[2] || '', topic: m[3] || '', content: m[4] || '', summary: m[5] || '', parts, orgs: (mOrgs.get(m[0]) || []).map(gid => ({ gid, name: orgs.get(gid)?.name || '' })), cal: !!m[6] && !isExt(m[6]) };
}
// 把新資料併入既有會面：對象、事項取聯集，摘要與內容接在後面，地點主題只補空白
function mergedMeet(mid, m2) {
  const r = D.meets.find(x => x[0] === mid); if (!r) return null;
  const b = meetFromRow(r);
  for (const p of m2.parts || []) if (!b.parts.some(q => q.key === p.key)) b.parts.push(p);
  for (const o of m2.orgs || []) if (!b.orgs.some(q => q.gid === o.gid)) b.orgs.push(o);
  b.place = b.place || m2.place || ''; b.topic = b.topic || m2.topic || '';
  const add = (a, x) => !String(x || '').trim() ? a : !String(a || '').trim() ? x : a.includes(x.trim()) ? a : a + '\n\n【補充】\n' + x;
  b.summary = add(b.summary, m2.summary); b.content = add(b.content, m2.content);
  return b;
}
async function mergeMeeting(mid, m2, files) {
  const b = mergedMeet(mid, m2);
  if (!b) return queueMeeting(m2, files);
  await queueMeeting(b, files, { edit: true, mid });
}
// 某天附近的既有會面（前後 7 天，近的在前）
function meetsNear(date) {
  const t = d => new Date(String(d).slice(0, 10) + 'T00:00:00').getTime();
  const all = [...D.meets];
  if (!date) return all.sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 8);
  const t0 = t(date);
  return all.map(m => ({ m, d: Math.abs(t(m[1]) - t0) / 864e5 })).filter(x => x.d <= 7).sort((a, b) => a.d - b.d || String(a.m[1]).localeCompare(String(b.m[1]))).slice(0, 10).map(x => x.m);
}
const meetLabel = m => `${m[1] || ''}　${m[3] || partNames(m[0]).join('、') || '會面'}`;
// Google 日曆上某天的行程（已連結到會面的不列）
const evCache = new Map();
async function calEvents(date) {
  if (!hasCal() || !date) return [];
  const hit = evCache.get(date); if (hit && Date.now() - hit.t < 300000) return hit.list;
  const next = ymd(new Date(new Date(date + 'T12:00:00').getTime() + 864e5));
  const list = [];
  await Promise.all(books().map(async b => {
    try {
      const r = await gfetch(CAL_API + encodeURIComponent(b.cal) + '/events?singleEvents=true&orderBy=startTime&maxResults=30&timeMin=' + encodeURIComponent(date + 'T00:00:00+08:00') + '&timeMax=' + encodeURIComponent(next + 'T00:00:00+08:00'));
      list.push(...(r.items || []).filter(e => e.status !== 'cancelled').map(e => ({ id: e.id, summary: e.summary || '（無標題）', location: e.location || '', start: e.start?.dateTime || e.start?.date || '', end: e.end?.dateTime || e.end?.date || '' })));
    } catch (e) { if (b.cal === 'primary') throw e; }
  }));
  list.sort((a, b) => a.start.localeCompare(b.start));
  evCache.set(date, { t: Date.now(), list });
  return list;
}
const linkedEv = id => D.meets.some(m => m[6] === id || m[6] === 'ext:' + id);
const evLabel = e => `${/T/.test(e.start) ? e.start.slice(11, 16) : '整天'}　${e.summary}${e.location ? '（' + e.location + '）' : ''}`;
// 日曆行程的日期、時間、時長、地點、主題套到會面上（文件或表單已填的地點、主題優先）
function applyEv(m, e) {
  if (/T/.test(e.start)) { m.date = e.start.slice(0, 10); m.time = e.start.slice(11, 16); const min = (new Date(e.end) - new Date(e.start)) / 60000; if (min > 0) m.dur = String(DUR_OPTS.reduce((a, b) => Math.abs(b - min) < Math.abs(a - min) ? b : a, 60)); }
  else if (e.start) m.date = e.start.slice(0, 10);
  m.place = m.place || e.location; m.topic = m.topic || e.summary;
  m.ev = e.id; m.cal = false;
  return m;
}
// 下拉選單：存成新會面／併入既有會面／連結日曆行程
async function fillTarget(sel, date, cur, newText) {
  sel.textContent = '';
  sel.append(el('option', { value: '', textContent: newText }));
  const ms = meetsNear(date);
  if (ms.length) { const g = el('optgroup', { label: '併入既有會面' }); for (const m of ms) g.append(el('option', { value: 'M:' + m[0], textContent: meetLabel(m), selected: cur === 'M:' + m[0] })); sel.append(g); }
  if (!hasCal() || !date) return;
  try {
    const evs = (await calEvents(date)).filter(e => !linkedEv(e.id));
    if (evs.length) { const g = el('optgroup', { label: `Google 日曆行程（${date}）` }); for (const e of evs) g.append(el('option', { value: 'E:' + e.id, textContent: evLabel(e), selected: cur === 'E:' + e.id })); sel.append(g); }
    sel._evs = evs;
  } catch (e) { /* 讀不到日曆就只列既有會面 */ }
}

function editMeeting(m) {
  mDraft = { id: EDIT_ID, kind: 'draft', status: 'draft', editId: m[0],
    m: meetFromRow(m), files: [], oldAtts: D.atts.filter(a => a[1] === m[0]), removeAtts: [] };
  DB.put('items', mDraft);
  try { localStorage.setItem('activeDraft', EDIT_ID); } catch (e) {}
  renderDraft(); show('meet');
}

// 會面排入上傳（表單存檔與文件辨識共用）
async function queueMeeting(m, files, opt = {}) {
  const edit = !!opt.edit, mid = opt.mid || uid('M');
  const pids = m.parts.map(p => (p.pid && D.people.some(r => r[0] === p.pid)) ? p.pid : ensurePid(p.key, p));
  const old = D.meets.find(r => r[0] === mid);
  const row = [mid, `${m.date} ${m.time}`, m.place, m.topic, m.content, m.summary, old?.[6] || (m.ev ? 'ext:' + m.ev : ''), m.dur, nowStr()];
  const ops = [...takePeopleOps(), { s: '會面', t: edit ? 'upsert' : 'append', ...(edit ? { row } : { rows: [row] }) },
    edit ? { s: '會面參與者', t: 'replaceWhere', col: 0, val: mid, rows: pids.map(p => [mid, p]) } : (pids.length ? { s: '會面參與者', t: 'append', rows: pids.map(p => [mid, p]) } : null),
    ...(opt.removeAtts || []).map(id => ({ s: '附件', t: 'deleteWhere', val: id }))].filter(Boolean);
  const mo = m.orgs || [];
  const newOrgs = mo.filter(o => o.row && !D.orgs.some(r => r[0] === o.gid)).map(o => o.row);
  if (newOrgs.length) ops.unshift({ s: '團體', t: 'append', rows: newOrgs });
  if (edit) ops.push({ s: '會面事項', t: 'replaceWhere', col: 0, val: mid, rows: mo.map(o => [mid, o.gid]) });
  else if (mo.length) ops.push({ s: '會面事項', t: 'append', rows: mo.map(o => [mid, o.gid]) });
  await queue({ kind: 'meeting', mid, edit, m: JSON.parse(JSON.stringify(m)), files }, ops);
}
$('btnMeetSave').onclick = async () => {
  collectMeet();
  const m = mDraft.m, edit = mDraft.id === EDIT_ID;
  if (!m.parts.length && !m.topic && !m.content.trim()) { status('至少要有對象、主題或內容', 2500); return; }
  const files = mDraft.files, opt = { edit, mid: edit ? mDraft.editId : '', removeAtts: mDraft.removeAtts };
  await DB.del('items', mDraft.id);
  await queueMeeting(m, files, opt);
  await useDraft(NEW_ID);
  status(edit ? '已更新，背景同步到雲端' : '已存檔，背景上傳', 1500);
};
$('btnMeetClear').onclick = async () => {
  if (mDraft.id === EDIT_ID) { await DB.del('items', EDIT_ID); await useDraft(NEW_ID); return; }
  if (!confirmInline($('btnMeetClear'), '確定清空？')) return;
  await DB.del('items', NEW_ID); await useDraft(NEW_ID);
};

const calBody = m => {
  const start = new Date(`${m.date}T${m.time}:00`), end = new Date(start.getTime() + (+m.dur || 60) * 60000);
  const iso = d => ymd(d) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':00';
  const names = m.parts.map(p => p.name).join('、');
  return {
    summary: '會面：' + (m.topic ? m.topic + (names ? '（' + names + '）' : '') : names || '會面'),
    location: m.place || '', description: [(m.orgs || []).length && '相關事項：' + m.orgs.map(o => o.name).join('、'), names && '對象：' + names, m.summary || m.content, '（由人脈曆 App 建立）'].filter(Boolean).join('\n\n'),
    start: { dateTime: iso(start), timeZone: 'Asia/Taipei' }, end: { dateTime: iso(end), timeZone: 'Asia/Taipei' }
  };
};
async function saveMeeting(it) {
  const m = it.m, title = (m.topic || m.parts.map(p => p.name).join('、') || '會面').slice(0, 40);
  // 1. 會面列、參與者等（手機上已先套用）
  await runOps(it);
  // 2. 附件
  if (it.files.length) {
    const fid = await step(it, 'folderId', () => monthFolder(m.date.slice(0, 7)));
    it.fileIds = it.fileIds || [];
    for (let i = 0; i < it.files.length; i++) if (!it.fileIds[i]) {
      const f = it.files[i];
      // 同一個檔案屬於多次會面時只上傳一次
      const done = f.sid ? await DB.get('cache', 'up:' + f.sid).catch(() => null) : null;
      it.fileIds[i] = done ? done.id : await upload(f.blob, `${m.date}_${title}_${f.name}`, fid, f.blob.type);
      if (f.sid && !done) await DB.put('cache', { k: 'up:' + f.sid, id: it.fileIds[i], t: Date.now() });
      await DB.put('items', it);
    }
    await step(it, 'rowA', async () => {
      const rows = it.files.map((f, i) => [uid('A'), it.mid, attType(f.blob.type), it.fileIds[i], String(f.text || '').slice(0, 45000), f.name, '', nowStr()]);
      await appendRows('附件', rows); D.atts.push(...rows); return true;
    });
  }
  // 3. Google 日曆：已有事件就更新，沒有就新增
  if (m.cal && hasCal() && !isExt(D.meets.find(r => r[0] === it.mid)?.[6])) await step(it, 'calDone', async () => {
    const row = D.meets.find(r => r[0] === it.mid);
    let ev = row?.[6] || '';
    const body = calBody(m);
    if (ev) {
      // 事件可能在會面行事曆或主日曆（搬移前建立的），依序找
      let ok = false;
      for (const c of [...new Set([meetCal(), 'primary'])]) {
        try { await gfetch(CAL_API + encodeURIComponent(c) + '/events/' + encodeURIComponent(ev), { method: 'PATCH', json: body }); ok = true; break; }
        catch (e) { if (e.status !== 404 && e.status !== 410) throw e; }
      }
      if (!ok) ev = '';
    }
    if (!ev) {
      ev = (await gfetch(CAL_API + encodeURIComponent(meetCal()) + '/events', { method: 'POST', json: Object.assign(body, meetColor()) })).id;
      const op = { s: '會面', t: 'upsert', row: padRow(Object.assign([], row || [], { 6: ev }), SHEETS['會面'].length) };
      op.row[0] = it.mid;
      await applyRemote(op); applyLocal(op);
    }
    return true;
  });
}

function meetEl(m) {
  const names = partNames(m[0]).join('、');
  const atts = D.atts.filter(a => a[1] === m[0]);
  const on = meetOrgNames(m[0]);
  const det = el('details', { className: 'mrow' },
    el('summary', {}, el('div', { className: 'mi' }, ico('meet', 'type'),
      el('div', {}, el('b', { textContent: m[3] || names || '會面' }), meta('clock', m[1] || ''),
        m[3] && names ? meta('who', names) : null, m[2] ? meta('pin', m[2]) : null,
        on.length ? el('div', { className: 'htags' }, ...on.map(n => el('span', { className: 'htag', textContent: '#' + n }))) : null))));
  const body = el('div', { style: 'padding:8px 0 4px' });
  if (m[5]) body.append(el('div', { className: 'f fsum', textContent: '重點摘要' }), el('div', { className: 'pre sum', textContent: m[5] }));
  if (m[4]) body.append(el('div', { className: 'f flab', textContent: '談話內容' }), el('div', { className: 'pre', textContent: m[4] }));
  if (atts.length) {
    body.append(el('div', { className: 'f flab', textContent: '附件' }));
    for (const a of atts) body.append(el('div', {}, fileLink(a[3], (a[2] || '檔案') + '：' + (a[5] || a[3]), a[2])));
  }
  const mg = mOrgs.get(m[0]) || [];
  if (mg.length) {
    const t = el('div', { className: 'tags', style: 'margin-top:8px' });
    for (const gid of mg) { const g = orgs.get(gid); if (!g || (view === 'group' && gid === curGroup)) continue; const b = el('button', { type: 'button', className: 'tag blue', textContent: '# ' + g.name }); b.onclick = () => openGroup(gid); t.append(b); }
    if (t.children.length) body.append(el('div', { className: 'f flab', textContent: '相關事項' }), t);
  }
  const r = el('div', { className: 'row' });
  const eb = el('button', { type: 'button', className: 'small', textContent: '編輯／補充' }); eb.onclick = () => editMeeting(m);
  r.append(eb);
  for (const k of D.parts.filter(p => p[0] === m[0]).map(p => pidKey.get(p[1])).filter(Boolean)) {
    if (view === 'person' && k === curPerson) continue;
    const b = el('button', { type: 'button', className: 'ghost small', textContent: ents.get(k)?.name || '' }); b.onclick = () => openPerson(k, view === 'person' ? backTo : view); r.append(b);
  }
  body.append(r);
  det.append(body);
  return el('div', { className: 'item', style: 'display:block' }, det);
}
function renderRecentMeets() {
  const box = $('recentMeets'); box.textContent = '';
  const rows = [...D.meets].sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 20);
  if (!rows.length) { box.append(el('p', { className: 'mute', textContent: ready ? '還沒有會面紀錄。' : '登入後顯示' })); return; }
  for (const m of rows) box.append(meetEl(m));
}

/* ================= 文件、截圖 → 會面 ================= */
const TRAY_ID = 'doc-tray', DOC_BATCH = 8, DUR_OPTS = [30, 60, 90, 120, 180];
async function tray() { return (await DB.get('items', TRAY_ID)) || { id: TRAY_ID, kind: 'draft', status: 'draft', files: [] }; }
async function addToTray(list) {
  const t = await tray();
  for (const f of list) {
    if (f.type === 'application/pdf' && f.size > 4.5 * 1048576) { status(`「${f.name}」超過 4.5 MB，請先拆成較小的 PDF`, 4000); continue; }
    t.files.push({ name: f.name || ('照片_' + nowHM().replace(':', '') + '.jpg'), blob: f });
  }
  await DB.put('items', t); refreshDocs();
}
$('dCam').onchange = e => { addToTray([...e.target.files]); e.target.value = ''; };
$('dPick').onchange = e => { addToTray([...e.target.files]); e.target.value = ''; };
$('dPasteBtn').onclick = () => { $('dPasteBox').classList.remove('hide'); $('dPaste').focus(); };
$('dPasteCancel').onclick = () => { $('dPaste').value = ''; $('dPasteBox').classList.add('hide'); };
$('dPasteAdd').onclick = async () => {
  const t = $('dPaste').value.trim();
  if (!t) { status('請先貼上文字', 2000); return; }
  await addToTray([new File([t], '貼上文字_' + nowHM().replace(':', '') + '.txt', { type: 'text/plain' })]);
  $('dPaste').value = ''; $('dPasteBox').classList.add('hide');
  status('已加入，按「開始辨識」', 2000);
};
const isTxt = b => /^text\//.test(b?.type || '');
$('btnDocGo').onclick = async () => {
  const t = await tray(); if (!t.files.length) return;
  for (let i = 0; i < t.files.length; i += DOC_BATCH)
    await DB.put('items', { id: uid('D'), kind: 'docscan', status: 'scan-wait', created: Date.now() + i, files: t.files.slice(i, i + DOC_BATCH), cands: [] });
  await DB.del('items', TRAY_ID);
  status('已存到手機，背景辨識中，可以先做別的事', 2500);
  refreshDocs(); pumpDocs();
};
const trayUrls = [];
async function refreshDocs() {
  const t = await tray(), its = await DB.all('items');
  trayUrls.splice(0).forEach(u => URL.revokeObjectURL(u));
  const box = $('dTray'); box.textContent = '';
  t.files.forEach((f, i) => {
    const x = el('button', { type: 'button', textContent: '✕', ariaLabel: '移除' + f.name });
    x.onclick = async () => { t.files.splice(i, 1); await DB.put('items', t); refreshDocs(); };
    let pv; if (/^image\//.test(f.blob.type)) { const u = URL.createObjectURL(f.blob); trayUrls.push(u); pv = el('img', { src: u, alt: f.name }); } else pv = el('span', { className: 'pdf', textContent: isTxt(f.blob) ? '文字' : 'PDF' });
    box.append(el('div', { className: 'trayitem' }, pv, el('span', { className: 'nm', textContent: f.name }), x));
  });
  $('btnDocGo').classList.toggle('hide', !t.files.length);
  $('btnDocGo').textContent = `開始辨識（${t.files.length} 個檔案）`;
  const ds = its.filter(i => i.kind === 'docscan');
  const wait = ds.filter(i => i.status === 'scan-wait' || i.status === 'scan-run').length;
  const rev = ds.filter(i => i.status === 'scan-review').reduce((a, i) => a + i.cands.length, 0);
  const st = $('dStat'); st.textContent = '';
  if (wait) st.append(el('span', { className: 'pill', textContent: `辨識中 ${wait} 批` + (token ? '' : '（等待登入）') }));
  for (const d of ds.filter(i => i.status === 'scan-fail')) {
    const b = el('span', { className: 'pill warn' }, `辨識失敗：${d.error || ''} `);
    const r = el('button', { className: 'link', type: 'button', textContent: '重試' }); r.onclick = async () => { d.status = 'scan-wait'; await DB.put('items', d); refreshDocs(); pumpDocs(); };
    const x = el('button', { className: 'link', type: 'button', textContent: '刪除' }); x.onclick = async () => { await DB.del('items', d.id); refreshDocs(); };
    b.append(r, ' ', x); st.append(b);
  }
  $('btnDocs').classList.toggle('hide', !rev);
  $('btnDocs').textContent = `確認辨識結果（${rev} 筆會面）`;
  if (view === 'docs') renderDocs();
}
$('btnDocs').onclick = () => { show('docs'); renderDocs(); };

let docBusy = false;
async function pumpDocs() {
  if (docBusy || !token || !AI_URL) return;
  docBusy = true;
  try {
    for (;;) {
      const d = (await DB.all('items')).filter(i => i.kind === 'docscan' && i.status === 'scan-wait').sort((a, b) => a.created - b.created)[0];
      if (!d) break;
      d.status = 'scan-run'; await DB.put('items', d); refreshDocs();
      try { await scanDoc(d); }
      catch (e) { d.status = e.login ? 'scan-wait' : 'scan-fail'; d.error = e.message; await DB.put('items', d); if (e.login) break; }
      refreshDocs();
    }
  } finally { docBusy = false; }
}
async function scanDoc(d) {
  const files = [];
  for (const f of d.files) {
    if (/^image\//.test(f.blob.type)) { const p = await loadPhoto(f.blob); files.push({ name: f.name, mediaType: 'image/jpeg', data: p.b64 }); }
    else if (isTxt(f.blob)) files.push({ name: f.name, mediaType: 'text/plain', text: await f.blob.text() });
    else files.push({ name: f.name, mediaType: 'application/pdf', data: await toB64(f.blob) });
  }
  const r = await ai('scanDocs', { files, today: today() });
  d.texts = []; for (const t of r.transcripts || []) if (t.file >= 1 && t.file <= d.files.length) d.texts[t.file - 1] = t.text;
  for (let i = 0; i < d.files.length; i++) if (isTxt(d.files[i].blob)) d.texts[i] = files[i].text.slice(0, 45000); // 貼上的文字原文保留
  d.cands = (r.meetings || []).map(mt => {
    let fi = (mt.files || []).map(i => i - 1).filter(i => i >= 0 && i < d.files.length);
    if (!fi.length) fi = d.files.map((_, i) => i);
    const dur = DUR_OPTS.reduce((a, b) => Math.abs(b - (mt.duration_min || 60)) < Math.abs(a - (mt.duration_min || 60)) ? b : a, 60);
    return { id: uid('K'), files: fi, type: mt.doc_type, date: mt.date || '', time: mt.time || '', dur: String(dur), place: mt.place || '', topic: mt.topic || '',
      summary: mt.summary || '', cal: !!mt.date && mt.date >= today(),
      people: (mt.people || []).filter(p => p.name).map(p => Object.assign({}, p, { pick: matchPerson(p.name) })),
      matters: (mt.matters || []).filter(x => x.name).map(x => Object.assign({}, x, { pick: matchOrg(x) })) };
  });
  d.model = r.model; d.status = d.cands.length ? 'scan-review' : 'scan-fail';
  if (!d.cands.length) d.error = '檔案中找不到會面或案件';
  await DB.put('items', d);
  if (d.cands.length) status(`辨識完成：${d.cands.length} 筆會面待確認`, 2500);
}
function personChoices(name) {
  const q = norm(name); if (!q) return [];
  const all = [...ents.values()].filter(e => e.name);
  const exact = all.filter(e => norm(e.name) === q);
  const part = q.length >= 2 ? all.filter(e => !exact.includes(e) && (norm(e.name).includes(q) || q.includes(norm(e.name)) && norm(e.name).length >= 2)).slice(0, 4) : [];
  return [...exact, ...part];
}
function matchPerson(name) { const ex = personChoices(name).filter(e => norm(e.name) === norm(name)); return ex.length ? ex[0].key : 'new'; }
function orgChoices(x) {
  const q = norm(x.name), cn = norm(x.case_no);
  return [...orgs.values()].filter(g => norm(g.name) === q || (cn.length >= 4 && norm(g.name + g.note).includes(cn)) || (q.length >= 4 && (norm(g.name).includes(q) || q.includes(norm(g.name))))).slice(0, 5);
}
function matchOrg(x) { const c = orgChoices(x); return c.length ? c[0].id : 'new'; }

const docUrls = [];
let docSaveT;
function saveDocSoon(d) { clearTimeout(docSaveT); docSaveT = setTimeout(() => DB.put('items', d), 400); }
async function renderDocs() {
  docUrls.splice(0).forEach(u => URL.revokeObjectURL(u));
  const box = $('docList'); box.textContent = '';
  const ds = (await DB.all('items')).filter(i => i.kind === 'docscan' && i.status === 'scan-review' && i.cands.length).sort((a, b) => a.created - b.created);
  const total = ds.reduce((a, d) => a + d.cands.length, 0);
  $('docCount').textContent = total ? `共 ${total} 筆，請核對後存檔。存檔後在背景上傳。` : '';
  if (!total) { show('meet'); status('辨識結果都已處理完畢', 2000); return; }
  for (const d of ds) {
    const urls = d.files.map(f => { if (!/^image\//.test(f.blob.type)) return ''; const u = URL.createObjectURL(f.blob); docUrls.push(u); return u; });
    for (const c of d.cands) box.append(candCard(d, c, urls));
  }
}
function candCard(d, c, urls) {
  const save = () => saveDocSoon(d);
  const inp = (label, type, key, extra) => { const i = el('input', Object.assign({ type, value: c[key] || '' }, extra || {})); i.oninput = () => { c[key] = i.value; save(); }; return el('label', { className: 'f' }, label, i); };
  const card = el('div', { className: 'card' });
  card.append(el('div', { className: 'row', style: 'margin:0' }, el('span', { className: 'pill', textContent: c.type || '文件' }), el('span', { className: 'mute', textContent: c.src === 'inbox' ? '來源：Claude 收件匣' : '來源：' + c.files.map(i => '檔案 ' + (i + 1)).join('、') })));
  const th = el('div', { className: 'thumbs', style: 'margin-top:8px' });
  for (const i of c.files) { const f = d.files[i]; if (urls[i]) { const im = el('img', { className: 'thumb', src: urls[i], alt: f.name }); im.onclick = () => { $('vName').textContent = f.name; $('vDrive').removeAttribute('href'); $('vImg').src = urls[i]; $('vImg').classList.remove('hide'); $('vMsg').textContent = ''; $('viewer').classList.remove('hide'); }; th.append(im); } else th.append(el('span', { className: 'pill', textContent: (isTxt(f.blob) ? '文字：' : 'PDF：') + f.name })); }
  card.append(th);
  if (c.why?.length) card.append(el('p', { className: 'mute', style: 'margin:6px 0 0', textContent: '請確認：' + c.why.join('；') }));
  const tg = el('select', { ariaLabel: '存到哪一筆會面' }), tgNote = el('p', { className: 'mute', style: 'margin:4px 0 0' });
  const tgText = () => { tgNote.textContent = c.target?.startsWith('M:') ? '會把對象、事項、摘要、附件併入那筆會面；日期時間以那筆為準。' : c.target?.startsWith('E:') ? '會用日曆行程的日期與時間，並連結那個行程（不另建事件，也不修改它）。' : ''; };
  fillTarget(tg, c.date, c.target || '', '存成新的會面').then(tgText);
  tg.onchange = () => { c.target = tg.value; c.ev = (tg._evs || []).find(x => 'E:' + x.id === tg.value) || null; save(); tgText(); };
  card.append(el('label', { className: 'f' }, '存到', tg), tgNote);
  const dur = el('select'); for (const v of DUR_OPTS) dur.append(el('option', { value: String(v), textContent: v < 60 ? v + ' 分' : (v / 60) + ' 小時', selected: String(v) === c.dur })); dur.onchange = () => { c.dur = dur.value; save(); };
  card.append(el('div', { className: 'three' }, inp('日期', 'date', 'date'), inp('時間', 'time', 'time'), el('label', { className: 'f' }, '時長', dur)));
  if (!c.date) card.append(el('p', { className: 'mute', style: 'margin:4px 0 0', textContent: '文件上沒有日期；不填會用今天。' }));
  card.append(inp('地點', 'text', 'place'), inp('主題', 'text', 'topic'));
  // 對象
  card.append(el('div', { className: 'f', textContent: '對象（找不到的人只記在 App，不建 Google 聯絡人）' }));
  for (const p of c.people) {
    const s = el('select', { ariaLabel: p.name + ' 對應的人' });
    for (const e of personChoices(p.name)) s.append(el('option', { value: e.key, textContent: `${e.name}${e.org ? '（' + e.org + '）' : ''}`, selected: p.pick === e.key }));
    s.append(el('option', { value: 'new', textContent: '新人物（只記在 App）', selected: p.pick === 'new' }), el('option', { value: 'skip', textContent: '略過', selected: p.pick === 'skip' }));
    s.onchange = () => { p.pick = s.value; save(); };
    const n = el('input', { type: 'text', value: p.name, ariaLabel: '姓名' }); n.oninput = () => { p.name = n.value; save(); };
    card.append(el('div', { className: 'pmap' }, el('div', {}, n, el('span', { className: 'mute', textContent: [p.role, p.org, p.title].filter(Boolean).join('・') })), s));
  }
  if (!c.people.length) card.append(el('p', { className: 'mute', style: 'margin:4px 0', textContent: '沒有讀到對象，可存檔後再編輯補上。' }));
  // 相關事項
  card.append(el('div', { className: 'f', textContent: '相關事項' }));
  for (const x of c.matters) {
    const s = el('select', { ariaLabel: x.name + ' 對應的事項' });
    for (const g of orgChoices(x)) s.append(el('option', { value: g.id, textContent: `${g.name}（${g.type}）`, selected: x.pick === g.id }));
    s.append(el('option', { value: 'new', textContent: '建立新事項', selected: x.pick === 'new' }), el('option', { value: 'skip', textContent: '略過', selected: x.pick === 'skip' }));
    s.onchange = () => { x.pick = s.value; save(); };
    const n = el('input', { type: 'text', value: x.name, ariaLabel: '事項名稱' }); n.oninput = () => { x.name = n.value; save(); };
    card.append(el('div', { className: 'pmap' }, el('div', {}, n, el('span', { className: 'mute', textContent: x.case_no ? '案號／文號：' + x.case_no : '' })), s));
  }
  if (!c.matters.length) card.append(el('p', { className: 'mute', style: 'margin:4px 0', textContent: '沒有讀到相關事項。' }));
  const sm = el('textarea', { value: c.summary, style: 'min-height:140px' }); sm.oninput = () => { c.summary = sm.value; save(); };
  card.append(el('label', { className: 'f' }, '重點摘要', sm));
  const cb = el('input', { type: 'checkbox', checked: c.cal, style: 'width:20px;height:20px' }); cb.onchange = () => { c.cal = cb.checked; save(); };
  card.append(el('label', { className: 'row', style: 'gap:8px' }, cb, ' 同步到 Google 日曆'));
  const r = el('div', { className: 'row', style: 'margin-top:12px' });
  const b1 = el('button', { type: 'button', className: 'grow', textContent: '存檔' }); b1.onclick = async () => { await saveCand(d, c, new Map()); renderDocs(); refreshDocs(); status('已存檔，背景上傳', 1500); };
  const b2 = el('button', { type: 'button', className: 'ghost', textContent: '到表單編輯' }); b2.onclick = () => candToForm(d, c);
  const b3 = el('button', { type: 'button', className: 'ghost', textContent: '刪除' }); b3.onclick = async () => { if (!confirmInline(b3, '確定？')) return; await dropCand(d, c); renderDocs(); refreshDocs(); };
  r.append(b1, b2, b3); card.append(r);
  return card;
}
// 把辨識結果轉成會面資料；同一批存檔時，同名的新人物、新事項只建立一次
function candToMeeting(d, c, made) {
  const parts = [];
  for (const p of c.people) {
    if (p.pick === 'skip' || !p.name.trim()) continue;
    let key = p.pick;
    if (key === 'new') {
      key = made.get('p:' + norm(p.name));
      if (!key) { const ex = [...ents.values()].filter(e => !e.contact && norm(e.name) === norm(p.name)); key = ex.length === 1 ? ex[0].key : newAppPerson(p.name.trim(), p.org, p.title, p.role ? '角色：' + p.role : ''); made.set('p:' + norm(p.name), key); }
    }
    const e = ents.get(key); if (!e || parts.some(q => q.key === key)) continue;
    parts.push({ key, name: e.name, contact: e.contact?.resourceName || '', pid: e.pids[0] || '' });
  }
  const mo = [];
  for (const x of c.matters) {
    if (x.pick === 'skip' || !x.name.trim()) continue;
    if (x.pick === 'new') {
      let o = made.get('o:' + norm(x.name));
      if (!o) { const n = newOrg(x.name, x.type === '單位' ? '單位' : x.type === '委員會／小組' ? '委員會／小組' : '專案／事件'); if (x.case_no) n.op.rows[0][3] = '案號／文號：' + x.case_no; o = { gid: n.id, name: x.name.trim(), row: n.op.rows[0] }; made.set('o:' + norm(x.name), o); }
      if (!mo.some(q => q.gid === o.gid)) mo.push(o);
    } else { const g = orgs.get(x.pick); if (g && !mo.some(q => q.gid === g.id)) mo.push({ gid: g.id, name: g.name }); }
  }
  const m = { date: c.date || today(), time: c.time || '09:00', dur: c.dur || '60', place: c.place, topic: c.topic, content: c.content || '', summary: c.summary, parts, orgs: mo, cal: c.cal };
  const files = c.files.map(i => ({ name: d.files[i].name, blob: d.files[i].blob, sid: d.id + ':' + i, text: d.texts?.[i] || '' }));
  return { m, files };
}
async function dropCand(d, c) {
  d.cands = d.cands.filter(x => x.id !== c.id);
  if (d.cands.length) await DB.put('items', d); else await DB.del('items', d.id);
}
async function saveCand(d, c, made) {
  const { m, files } = candToMeeting(d, c, made);
  if (c.target?.startsWith('M:')) await mergeMeeting(c.target.slice(2), m, files);
  else if (c.target?.startsWith('E:') && c.ev) await queueMeeting(applyEv(m, c.ev), files);
  else await queueMeeting(m, files);
  await dropCand(d, c);
}
/* ================= Claude 收件匣 ================= */
// 別的工具（例如 Claude）把名片或會面寫進試算表「Claude收件匣」分頁；同步時在這裡匯入：
// 名片走一般存檔流程（建 Google 聯絡人）；會面的對象都能明確對上才直接存，否則放進「確認辨識結果」讓使用者核對。
// 匯入過的列記在手機上（避免清除失敗時重複匯入），再從分頁刪掉；格式看不懂的列留在原處。
const splitList = v => String(v || '').split(/[\n、,，;；]+/).map(x => x.trim()).filter(Boolean);
const yes = v => /^(是|y|yes|true|1|v|✓|要)$/i.test(String(v || '').trim());
function inboxDate(v) {
  const s = String(v || '').trim(); if (!s) return '';
  const m = s.match(/(\d{3,4})\D(\d{1,2})\D(\d{1,2})/); if (!m) return '';
  let y = +m[1]; if (y < 1911) y += 1911; // 民國年
  return y + '-' + pad2(+m[2]) + '-' + pad2(+m[3]);
}
function inboxTime(v) {
  const s = String(v || '').trim(); const m = s.match(/(\d{1,2})[:：](\d{2})/); if (!m) return '';
  let h = +m[1]; if (/下午|晚上|pm/i.test(s) && h < 12) h += 12; if (/上午|am/i.test(s) && h === 12) h = 0;
  return h > 23 ? '' : pad2(h) + ':' + m[2];
}
function inboxPhones(v) {
  return splitList(v).map(x => {
    const lab = /手機|行動/.test(x) ? 'mobile' : /傳真|fax/i.test(x) ? 'fax' : /住家|家/.test(x) ? 'home' : /公司|辦公|分機|電話/.test(x) ? 'work' : '';
    let n = x.replace(/^(手機|行動電話|行動|傳真|住家|公司|辦公室|電話)[:：\s]*/i, '').trim();
    if (/^9\d{8}$/.test(n)) n = '0' + n; // 試算表把開頭的 0 吃掉
    return { label: lab || (/^(\+?886\s*)?0?9\d{2}/.test(n.replace(/[\s-]/g, '')) ? 'mobile' : 'work'), number: n };
  }).filter(p => p.number);
}
const inboxKey = r => r[0] ? String(r[0]) : 'H:' + r.slice(1).join('|').slice(0, 300);
function inboxCard(r) {
  const d = { name: r[2] || '', name_en: r[3] || '', company: r[4] || '', department: r[5] || '', title: r[6] || '', phones: inboxPhones(r[7]),
    emails: splitList(r[8]).filter(x => x.includes('@')), address: r[9] || '', website: r[10] || '', other: r[21] || '' };
  for (const k of ['name', 'name_en', 'company', 'department', 'title', 'address', 'website', 'other']) d[k] = String(d[k]).trim();
  if (!d.name && !d.name_en && !d.company) return null;
  const dups = findDups(d);
  // 跟 saveCard 用同樣的標準：同姓名且同單位、電話或 Email → 存檔時自動併入；只有姓名相同 → 讓使用者確認
  const strong = dups.find(x => x.why.includes('姓名相同') && (x.score >= 5 || (x.c.organizations || []).some(o => norm(o.name) === norm(d.company))));
  const weak = !strong && dups.length;
  const it = { id: uid('I'), kind: 'card', created: Date.now(), status: weak ? 'review' : 'queued', queuedAt: seq(), raw: [], model: 'claude收件匣', front: null, back: null, tags: [], match: null, data: d };
  // 只記在 App 的同名人物：建聯絡人後接到那一列，不另外多一個人
  if (!strong && !weak && d.name) { const own = [...ents.values()].filter(e => !e.contact && e.pids.length && norm(e.name) === norm(d.name)); if (own.length === 1) it.linkPid = own[0].pids[0]; }
  return it;
}
function inboxCand(r) {
  const c = { id: uid('K'), src: 'inbox', files: [], type: '會面', date: inboxDate(r[11]), time: inboxTime(r[12]), dur: '60', place: String(r[14] || '').trim(), topic: String(r[15] || '').trim(),
    content: String(r[16] || '').trim(), summary: String(r[17] || '').trim(), cal: yes(r[20]),
    people: splitList(r[18]).map(name => ({ name, pick: matchPerson(name) })),
    matters: splitList(r[19]).map(name => ({ name, pick: matchOrg({ name }) })) };
  const n = +String(r[13] || '').replace(/[^\d]/g, ''); if (n) c.dur = String(DUR_OPTS.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a, 60));
  if (r[21]) c.content = [c.content, '備註：' + r[21]].filter(Boolean).join('\n\n');
  if (!c.people.length && !c.topic && !c.content && !c.summary) return null;
  // 要人工確認：對象有同名多人或只有部分相同、事項只對到相似名稱、沒有日期、同一天已有同一個對象的會面（可能重複）
  const why = [];
  for (const p of c.people) { const ch = personChoices(p.name), ex = ch.filter(e => norm(e.name) === norm(p.name)); if (ex.length > 1 || (!ex.length && ch.length)) why.push('對象「' + p.name + '」要確認是誰'); }
  for (const x of c.matters) { const ch = orgChoices(x); if (ch.length && !ch.some(g => norm(g.name) === norm(x.name))) why.push('事項「' + x.name + '」要確認'); }
  if (!c.date) why.push('沒有日期');
  const keys = c.people.map(p => p.pick).filter(k => k !== 'new');
  if (c.date && D.meets.some(m => String(m[1]).slice(0, 10) === c.date && D.parts.some(p => p[0] === m[0] && keys.includes(pidKey.get(p[1]))))) why.push('同一天已有這位對象的會面');
  c.why = why;
  return c;
}
let inboxBusy = false, inboxAgain = false;
async function importInbox(quiet) {
  if (inboxBusy) return;
  inboxBusy = true;
  try {
    const r = await gfetch(SHEETS_API + store.sheet + '/values/' + encodeURIComponent(rangeOf(INBOX)));
    const rows = (r.values || []).map(x => padRow(x, SHEETS[INBOX].length)).filter(x => x.some(v => String(v).trim() !== ''));
    if (!rows.length) return;
    const done = new Set(parseJ(localStorage.getItem('inboxDone'), []));
    const took = [], bad = [], review = [], made = new Map();
    let cards = 0, meets = 0, rev = 0, wait = 0;
    // 還沒存好的名片上的人：會面要等名片存好、有了人物資料再匯入，才不會多建一個同名的人
    const pend = new Set((await DB.all('items')).filter(i => i.kind === 'card' && i.status !== 'error').map(i => norm(i.data?.name)).filter(Boolean));
    const order = rows.map((x, i) => [x, i]).sort((a, b) => (/會面|會議|拜訪|見面/.test(a[0][1]) ? 1 : 0) - (/會面|會議|拜訪|見面/.test(b[0][1]) ? 1 : 0) || a[1] - b[1]).map(x => x[0]);
    for (const row of order) {
      const k = inboxKey(row);
      if (done.has(k)) { took.push(k); continue; }
      const t = String(row[1] || '').trim();
      if (/名片|人物|聯絡人/.test(t)) {
        const it = inboxCard(row); if (!it) { bad.push(k); continue; }
        await DB.put('items', it); if (it.status === 'review') rev++; else cards++;
        if (it.data.name) pend.add(norm(it.data.name));
      } else if (/會面|會議|拜訪|見面/.test(t)) {
        if (splitList(row[18]).some(n => pend.has(norm(n)))) { wait++; inboxAgain = true; continue; }
        const c = inboxCand(row); if (!c) { bad.push(k); continue; }
        if (c.why.length) { review.push(c); rev++; }
        else { const { m } = candToMeeting({ files: [] }, c, made); await queueMeeting(m, []); meets++; }
      } else { bad.push(k); continue; }
      took.push(k); done.add(k);
    }
    if (review.length) await DB.put('items', { id: uid('D'), kind: 'docscan', status: 'scan-review', created: Date.now(), files: [], texts: [], cands: review, model: 'claude收件匣' });
    try { localStorage.setItem('inboxDone', JSON.stringify([...done].slice(-500))); } catch (e) {}
    if (took.length) { const tk = new Set(took); await mutateSheet(INBOX, rs => rs.filter(x => !tk.has(inboxKey(padRow(x, SHEETS[INBOX].length))))); }
    if (cards + meets + rev + wait) {
      buildIndex(); saveCacheSoon(); renderAll(); refreshQueue(); refreshDocs(); pumpSave();
      status(`從 Claude 收件匣匯入：` + [cards && `名片 ${cards} 筆`, meets && `會面 ${meets} 筆`, rev && `${rev} 筆待你確認`].filter(Boolean).join('、') + (wait ? `；${wait} 筆會面等名片存好再匯入` : '') + (bad.length ? `；${bad.length} 筆格式看不懂，留在收件匣` : ''), 5000);
    } else if (bad.length && !quiet) status(`Claude 收件匣有 ${bad.length} 筆格式看不懂，留在收件匣`, 4000);
  } catch (e) { if (!e.login) status('Claude 收件匣匯入失敗：' + e.message, 4000); }
  finally { inboxBusy = false; }
}
$('btnDocAll').onclick = async () => {
  if (!confirmInline($('btnDocAll'), '確定全部存檔？')) return;
  const made = new Map();
  const ds = (await DB.all('items')).filter(i => i.kind === 'docscan' && i.status === 'scan-review');
  let n = 0;
  for (const d of ds) for (const c of [...d.cands]) { await saveCand(d, c, made); n++; }
  status(`已存檔 ${n} 筆，背景上傳`, 2000); refreshDocs(); renderDocs();
};
async function candToForm(d, c) {
  const cur0 = await DB.get('items', NEW_ID);
  if (cur0 && (cur0.m.topic || cur0.m.content.trim() || cur0.m.parts.length || cur0.files.length)) { status('會面表單裡還有未存檔的內容，請先存檔或清空', 3500); return; }
  const { m, files } = candToMeeting(d, c, new Map());
  // 新建的人物、事項先排入上傳，表單才能引用
  const ops = takePeopleOps();
  const newOrgs = m.orgs.filter(o => o.row).map(o => o.row);
  if (newOrgs.length) ops.push({ s: '團體', t: 'append', rows: newOrgs });
  m.orgs = m.orgs.map(o => ({ gid: o.gid, name: o.name }));
  if (ops.length) await queueOps(ops);
  const tm = c.target?.startsWith('M:') && D.meets.find(x => x[0] === c.target.slice(2));
  if (tm) mDraft = { id: EDIT_ID, kind: 'draft', status: 'draft', editId: tm[0], m: mergedMeet(tm[0], m), files, oldAtts: D.atts.filter(a => a[1] === tm[0]), removeAtts: [] };
  else mDraft = { id: NEW_ID, kind: 'draft', status: 'draft', m: c.target?.startsWith('E:') && c.ev ? applyEv(m, c.ev) : m, files };
  await DB.put('items', mDraft);
  try { localStorage.setItem('activeDraft', mDraft.id); } catch (e) {}
  await dropCand(d, c);
  renderDraft(); show('meet');
}

/* ================= 查詢 ================= */
function fillTagSelect() {
  const s = $('sTag'), v = s.value; s.textContent = ''; s.append(el('option', { value: '', textContent: '全部' }));
  for (const g of groups) s.append(el('option', { value: g.id, textContent: `${g.name}（${g.n}）` }));
  s.value = v;
  const o = $('sGrp'), ov = o.value; o.textContent = ''; o.append(el('option', { value: '', textContent: '全部' }));
  for (const g of [...orgs.values()].sort((a, b) => a.type.localeCompare(b.type, 'zh-Hant') || a.name.localeCompare(b.name, 'zh-Hant'))) o.append(el('option', { value: g.id, textContent: `${g.name}（${g.type}・${g.mems.length} 人）` }));
  o.value = ov;
}
for (const b of document.querySelectorAll('[data-range]')) b.onclick = () => {
  const n = new Date(); let a, z = n;
  if (b.dataset.range === 'week') { a = new Date(n); a.setDate(n.getDate() - ((n.getDay() + 6) % 7)); }
  if (b.dataset.range === 'month') a = new Date(n.getFullYear(), n.getMonth(), 1);
  if (b.dataset.range === 'lastmonth') { a = new Date(n.getFullYear(), n.getMonth() - 1, 1); z = new Date(n.getFullYear(), n.getMonth(), 0); }
  if (b.dataset.range === 'year') a = new Date(n.getFullYear(), 0, 1);
  $('sFrom').value = ymd(a); $('sTo').value = ymd(z); runSearch();
};
$('sClear').onclick = () => { $('sQ').value = ''; $('sFrom').value = ''; $('sTo').value = ''; $('sTag').value = ''; $('sGrp').value = ''; $('sBook').value = ''; $('sLabel').value = ''; sMore = {}; runSearch(); };
let sT;
for (const id of ['sQ', 'sFrom', 'sTo', 'sTag', 'sGrp']) $(id).addEventListener('input', () => { clearTimeout(sT); sT = setTimeout(runSearch, 200); });

function hl(text, q) {
  const s = String(text || ''); if (!q) return s;
  const i = s.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return s;
  const a = Math.max(0, i - 20);
  return el('span', {}, (a ? '…' : '') + s.slice(a, i), el('mark', { textContent: s.slice(i, i + q.length) }), s.slice(i + q.length, i + q.length + 60));
}
/* ---------- 查詢：行程、會面、人物、單位一起找，分組顯示 ---------- */
let sKind = 'all', sMore = {}, sHits = null, evPool = null, evPoolBusy = '';
const visText = e => norm([e.summary, e.location, e.desc].join(' '));
// 行程的搜尋範圍：有選日期就用日期；沒選就前後各一年
function evRange(from, to) { const t = today(); return [from || (to && to < t ? addDays(to, -365) : addDays(t, -365)), to || (from && from > t ? addDays(from, 365) : addDays(t, 365))]; }
// 取得範圍內的行程；讀取中先回傳 null，讀完自動重畫
function evsForSearch(a, b) {
  const sig = books().map(x => x.cal).join('|');
  if (evPool && evPool.sig === sig && evPool.a <= a && evPool.b >= b && Date.now() - evPool.t < 300000) return evPool;
  if (!token || !hasCal()) { // 沒登入：用這台裝置上已有的月份
    const m = new Map(); for (const v of calData.values()) for (const e of v.evs) m.set(e.cal + e.id, e);
    return { evs: [...m.values()], off: true };
  }
  const key = a + b + sig; if (evPoolBusy === key) return null; evPoolBusy = key;
  (async () => {
    const evs = [], bad = [];
    await Promise.all(books().map(async bk => { try { evs.push(...(await listEvents(bk.cal, new Date(a + 'T00:00:00'), new Date(addDays(b, 1) + 'T00:00:00'))).map(e => normEv(e, bk.cal))); } catch (e) { bad.push(bk.name); } }));
    evPool = { a, b, sig, evs, bad, t: Date.now() };
  })().finally(() => { if (evPoolBusy === key) evPoolBusy = ''; if (view === 'search') runSearch(); });
  return null;
}
function fillEvFilters() {
  const b = $('sBook'), l = $('sLabel'), bv = b.value, lv = l.value, bs = books();
  b.textContent = ''; b.append(el('option', { value: '', textContent: '全部' }), ...bs.map(x => el('option', { value: x.cal, textContent: x.name })));
  b.value = bs.some(x => x.cal === bv) ? bv : '';
  l.textContent = ''; l.append(el('option', { value: '', textContent: '全部' }));
  for (const x of bs) if (x.labels.length && (!b.value || b.value === x.cal)) { const g = el('optgroup', { label: x.name }); for (const [id, n] of x.labels) g.append(el('option', { value: x.cal + '|' + id, textContent: n })); l.append(g); }
  l.value = [...l.options].some(o => o.value === lv) ? lv : '';
}
function searchRow(x) { // 行程列
  const e = x.ev, lb = labelOf(e), bk = bookOf(e.cal);
  const it = el('div', { className: 'item', role: 'button', tabIndex: 0 }, el('i', { className: 'cbarv', style: `background:${colorOf(e)}` }), ico(x.row ? 'meet' : 'ev', 'type'),
    el('div', {}, el('b', {}, hl(e.summary.replace(/^會面：/, ''), $('sQ').value.trim())), meta('clock', (e.sd === e.ed ? e.sd : `${e.sd} 至 ${e.ed}`) + (e.allDay ? '（全天）' : ` ${e.st}–${e.et}`)), e.location ? meta('pin', e.location) : null,
      el('div', { className: 'htags' }, el('span', { className: 'htag', textContent: bk.name + (lb ? '・' + lb : '') }))));
  it.onclick = () => { calFrom = 'search'; calSel = e.sd; calMonth = new Date(+e.sd.slice(0, 4), +e.sd.slice(5, 7) - 1, 1); calCur = { ev: e, rowId: x.row?.[0] || '' }; calMode = 'detail'; show('cal'); };
  it.onkeydown = ev => { if (ev.key === 'Enter') it.onclick(); };
  return it;
}
function runSearch() {
  const box = $('sResults'); box.textContent = ''; sHits = null; $('sCsv').classList.add('hide');
  fillEvFilters();
  for (const b of document.querySelectorAll('#sKinds button')) b.setAttribute('aria-pressed', b.dataset.k === sKind);
  if (!ready) { $('sCount').textContent = '登入並載入資料後即可查詢。'; return; }
  const raw = $('sQ').value.trim(), q = norm(raw), qd = digits(raw), from = $('sFrom').value, to = $('sTo').value, tag = $('sTag').value, grp = $('sGrp').value, bk = $('sBook').value, lab = $('sLabel').value;
  if (!q && !from && !to && !tag && !grp && !bk && !lab) { $('sCount').textContent = '輸入關鍵字，或選日期區間、標籤、行事曆。行程、會面、人物會一起找。'; return; }
  const inR = d => (!from || d >= from) && (!to || d <= to), evOnly = !!(bk || lab);
  const tagOk = mid => !tag || D.parts.some(p => p[0] === mid && ents.get(pidKey.get(p[1]))?.tags.has(tag));
  const grpOk = mid => !grp || (mOrgs.get(mid) || []).includes(grp) || D.parts.some(p => p[0] === mid && ents.get(pidKey.get(p[1]))?.orgs.some(o => o.gid === grp));
  /* 人物 */
  const ppl = [];
  if (!evOnly) for (const e of ents.values()) {
    if (!e.name) continue;
    if (tag && !e.tags.has(tag)) continue;
    if (grp && !e.orgs.some(o => o.gid === grp) && !e.meets.some(m => (mOrgs.get(m[0]) || []).includes(grp))) continue;
    let ms = e.meets;
    if (from || to) { ms = ms.filter(m => inR(String(m[1]).slice(0, 10))); if (!ms.length) continue; }
    let snip = null, hit = !q;
    if (q) {
      if (e.text.includes(q) || (qd.length >= 4 && e.phones.some(p => p.includes(qd)))) hit = true;
      const mm = ms.find(m => norm([m[2], m[3], m[4], m[5], ...meetOrgNames(m[0]), ...D.atts.filter(a => a[1] === m[0]).map(a => a[4])].join(' ')).includes(q));
      if (mm) { hit = true; const r = raw.toLowerCase(); const src = [mm[5], mm[4], mm[3], mm[2], ...D.atts.filter(a => a[1] === mm[0]).map(a => a[4])].find(x => String(x || '').toLowerCase().includes(r)) || mm[5] || mm[4] || mm[3]; snip = el('span', { className: 'snip' }, `${String(mm[1]).slice(0, 10)}：`, hl(src, raw)); }
    }
    if (hit) ppl.push({ e, snip, last: ms.reduce((a, m) => (m[1] > a ? m[1] : a), '') });
  }
  ppl.sort((a, b) => (b.last || '').localeCompare(a.last || '') || b.e.cards.length - a.e.cards.length || a.e.name.localeCompare(b.e.name, 'zh-Hant'));
  const gs = q && !evOnly ? [...orgs.values()].filter(g => norm(g.name + ' ' + g.note).includes(q)) : [];
  /* 會面 */
  const mts = evOnly ? [] : D.meets.filter(m => inR(String(m[1]).slice(0, 10)) && tagOk(m[0]) && grpOk(m[0]) &&
    (!q || norm([m[2], m[3], m[4], m[5], ...partNames(m[0]), ...meetOrgNames(m[0]), ...D.atts.filter(a => a[1] === m[0]).map(a => a[4])].join(' ')).includes(q)))
    .sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  /* 行程 */
  const [a, b] = evRange(from, to), pool = evsForSearch(a, b), mi = meetIndex(), shown = new Set(mts.map(m => m[0]));
  let evs = [];
  if (pool) evs = pool.evs.filter(e => e.ed >= a && e.sd <= b && (!bk || e.cal === bk) && (!lab || lab === e.cal + '|' + e.colorId) && (!q || visText(e).includes(q)))
    .map(ev => ({ ev, row: mi.get(ev.id) || null })).filter(x => (!tag && !grp) || (x.row && tagOk(x.row[0]) && grpOk(x.row[0])));
  const evAll = evs; if (sKind === 'all') evs = evs.filter(x => !x.row || !shown.has(x.row[0])); // 已列在會面的不重複
  const td = today(), next = evs.filter(x => x.ev.ed >= td).sort((p, r) => p.ev.sd.localeCompare(r.ev.sd) || p.ev.st.localeCompare(r.ev.st)), past = evs.filter(x => x.ev.ed < td).sort((p, r) => r.ev.sd.localeCompare(p.ev.sd) || r.ev.st.localeCompare(p.ev.st));
  sHits = { ppl, mts, evs: evAll };
  /* 畫面 */
  const n = { ev: evAll.length, mt: mts.length, pp: ppl.length + gs.length };
  $('sCount').textContent = `行程 ${pool ? n.ev : '讀取中…'}・會面 ${n.mt}・人物與單位 ${n.pp}` + (pool?.bad?.length ? `（${pool.bad.join('、')}讀不到）` : pool?.off ? '（未登入，行程只找這台裝置上已有的月份）' : from || to ? '' : '。行程找前後各一年，要找更早的請選日期');
  $('sCsv').classList.toggle('hide', !(n.ev + n.mt + ppl.length) || !pool);
  const sec = (key, title, rows, draw) => {
    if (!rows.length) return;
    const lim = sMore[key] || (sKind === 'all' ? 6 : 100);
    box.append(el('h3', { className: 'sSec', textContent: `${title}（${rows.length}）` })); for (const r of rows.slice(0, lim)) box.append(draw(r));
    if (rows.length > lim) { const m = el('button', { type: 'button', className: 'ghost small sMoreB', textContent: `再顯示（還有 ${rows.length - lim} 筆）` }); m.onclick = () => { sMore[key] = lim + 100; runSearch(); }; box.append(m); }
  };
  const on = k => sKind === 'all' || sKind === k;
  if (on('ev')) { sec('next', '接下來的行程', next, searchRow); }
  if (on('mt')) sec('mt', '會面紀錄', mts, meetEl);
  if (on('pp')) {
    sec('gs', '單位與事項', gs, g => { const it = el('div', { className: 'item' }, ico('org', 'type'), el('div', {}, el('b', { textContent: g.name }), el('span', { className: 'mute', textContent: `${g.type}・${g.mems.length} 人` }))); it.onclick = () => openGroup(g.id); return it; });
    sec('pp', '人物', ppl, ({ e, snip, last }) => { const it = el('div', { className: 'item' }, ico('ppl', 'type'), el('div', {}, el('b', { textContent: e.name }), el('span', { className: 'mute', textContent: e.org }), snip), el('span', { className: 'when', textContent: last ? last.slice(0, 10) : '' })); it.onclick = () => openPerson(e.key, 'search'); return it; });
  }
  if (on('ev')) sec('past', '過去的行程', past, searchRow);
  if (!box.children.length && pool) box.append(el('p', { className: 'mute', textContent: '沒有符合的資料。' }));
}
for (const b of document.querySelectorAll('#sKinds button')) b.onclick = () => { sKind = b.dataset.k; sMore = {}; runSearch(); };
$('sBook').onchange = runSearch; $('sLabel').onchange = runSearch;
$('sCsv').onclick = () => {
  if (!sHits) return;
  const c = v => { let s = String(v ?? '').replace(/\r?\n/g, ' '); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const rows = [['類型', '日期', '結束日期', '時間', '標題或姓名', '地點或單位', '行事曆', '標籤', '對象', '重點摘要']];
  if (sKind === 'all' || sKind === 'ev') for (const { ev: e, row } of [...sHits.evs].sort((p, q) => p.ev.sd.localeCompare(q.ev.sd))) rows.push(['行程', e.sd, e.ed, e.allDay ? '全天' : `${e.st}–${e.et}`, e.summary, e.location, bookOf(e.cal).name, labelOf(e) || '', row ? partNames(row[0]).join('、') : '', '']);
  if (sKind === 'all' || sKind === 'mt') for (const m of sHits.mts) rows.push(['會面', String(m[1]).slice(0, 10), '', String(m[1]).slice(11), m[3], m[2], '', meetOrgNames(m[0]).join('、'), partNames(m[0]).join('、'), m[5]]);
  if (sKind === 'all' || sKind === 'pp') for (const { e, last } of sHits.ppl) rows.push(['人物', (last || '').slice(0, 10), '', '', e.name, e.org, '', '', '', '']);
  const u = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(c).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const l = el('a', { href: u, download: `人脈曆查詢_${today()}.csv` }); document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
};

/* ================= 設定 ================= */
$('ver').textContent = `v${APP_VERSION}（${APP_DATE} 更新）`;
$('changes').append(...CHANGES.map(t => el('li', { textContent: t })));
function setSyncState(up, err) {
  const s = $('syncState'); if (!s) return;
  s.textContent = (syncing ? '同步中…' : '上次與雲端同步：' + fmtTime(lastSync)) +
    (up ? `；待上傳 ${up} 筆` : '') + (err ? `；上傳失敗 ${err} 筆（到「名片」分頁重試）` : '') + (token ? '' : '；目前未登入');
}
$('btnSync').onclick = () => { if (!token) { login(); return; } sync(true); };
$('btnOut').onclick = async () => {
  const b = $('btnOut');
  const [ps, its] = await Promise.all([DB.all('photos').catch(() => []), DB.all('items').catch(() => [])]);
  const n = ps.filter(p => p.status === 'pending' || p.status === 'scanning' || p.status === 'error').length +
    its.filter(i => ['queued', 'saving', 'error', 'review'].includes(i.status) || (i.status === 'draft' && ((i.files || []).length || (i.m && (i.m.topic || i.m.content?.trim() || i.m.summary?.trim() || i.m.parts?.length))))).length;
  if (n && !confirmInline(b, `有 ${n} 筆還沒上傳，再按一次會一起刪除`)) return;
  b.disabled = true; status('正在登出並清除這台裝置上的資料…');
  if (token && window.google) { try { google.accounts.oauth2.revoke(token, () => {}); } catch (e) {} }
  token = null; clearTimeout(cacheT); saveCacheSoon = () => {};
  let ok = true;
  for (const t of ['cache', 'imgs', 'photos', 'items']) await DB.clear(t).catch(() => { ok = false; });
  // 留下外觀、行事曆檢視等偏好與 AI 服務網址；帳號、資料位置與草稿一併清掉
  try { for (const k of ['tk', 'store', 'activeDraft', 'booksMade', 'booksName']) localStorage.removeItem(k); } catch (e) {}
  if (!ok) { b.disabled = false; status('已登出，但有些暫存清不掉；請到瀏覽器設定清除這個網站的資料', 6000); show('signin'); return; }
  location.reload();
};
$('btnPing').onclick = async () => {
  $('aiState').className = 'mute'; $('aiState').textContent = '測試中…';
  try {
    if (!token) throw loginErr();
    const j = await (await fetch(AI_URL, { method: 'POST', body: JSON.stringify({ action: 'ping', token }) })).json();
    if (!j.ok) throw new Error(j.error);
    if (j.scriptId && !$('gsId').value) { $('gsId').value = j.scriptId; try { localStorage.setItem('gsId', j.scriptId); } catch (e) {} }
    const old = !j.version || j.version < SCRIPT_NEED;
    if (!old) { // 更新成功：因舊版而失敗的辨識自動重試
      let n = 0;
      for (const d of await DB.all('items')) if (d.kind === 'docscan' && d.status === 'scan-fail' && /Apps Script/.test(d.error || '')) { d.status = 'scan-wait'; await DB.put('items', d); n++; }
      if (n) { status(`已重新辨識 ${n} 批文件`, 2500); refreshDocs(); pumpDocs(); }
    }
    $('aiState').className = old ? 'err' : 'okc';
    $('aiState').textContent = `連線正常：${j.email}，模型 ${j.model}，金鑰${j.keySet ? '已設定' : '尚未設定'}；Apps Script 版本 ${j.version || '舊版'}` + (old ? `，需要 ${SCRIPT_NEED} 以上，請按下方「更新 Apps Script」` : `（App v${APP_VERSION} 需要 ${SCRIPT_NEED} 以上，已符合）`) + '。App 與 Apps Script 是兩個程式，各自編號，版本號不同是正常的。';
  } catch (e) { $('aiState').className = 'err'; $('aiState').textContent = e.message; }
};
function showAiUrl() { $('aiUrl').textContent = AI_URL ? '…' + AI_URL.replace(/\/exec$/, '').slice(-12) + '/exec' : '未設定'; $('aiUrlIn').value = AI_URL; }
showAiUrl();
$('btnAiUrl').onclick = () => {
  const v = $('aiUrlIn').value.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(v)) { status('網址格式應為 https://script.google.com/macros/s/…/exec', 3000); return; }
  AI_URL = v; try { localStorage.setItem('aiUrl', v); } catch (e) {}
  showAiUrl(); status('已更換網址，請按「測試 AI 連線」', 2500);
};
$('btnAiUrlReset').onclick = () => { try { localStorage.removeItem('aiUrl'); } catch (e) {} AI_URL = CFG.APPS_SCRIPT_URL || ''; showAiUrl(); status('已恢復預設網址', 1500); };
$('btnClearImg').onclick = async () => { if (!confirmInline($('btnClearImg'), '確定清除？')) return; await DB.clear('imgs'); refreshLocal(); status('已清除圖片快取', 1500); };
async function refreshLocal() {
  setSyncState();
  const [ps, its, im] = await Promise.all([DB.all('photos'), DB.all('items'), DB.all('imgs').catch(() => [])]);
  const size = [...ps.map(p => p.blob?.size || 0), ...its.map(i => (i.front?.size || 0) + (i.back?.size || 0) + (i.files || []).reduce((a, f) => a + (f.blob?.size || 0), 0))].reduce((a, b) => a + b, 0);
  const imSize = im.reduce((a, r) => a + (r.size || 0), 0);
  $('localState').textContent = `待處理：照片 ${ps.length} 張、項目 ${its.filter(i => i.kind !== 'draft').length} 筆，約 ${(size / 1048576).toFixed(1)} MB（上傳完成後自動清除）。` +
    `資料快取：${D.people.length} 人、${D.cards.length} 張名片、${D.meets.length} 次會面。圖片快取：${im.length} 個檔案、${(imSize / 1048576).toFixed(1)} MB（上限 ${IMG_CACHE_MAX / 1048576} MB，自動清除最久未看的）。` +
    (hasCal() || !token ? '' : ' 尚未允許 Google 日曆權限，會面不會同步到日曆；登出後重新登入並勾選即可。');
}

/* ================= 行事曆 ================= */
// 身份行事曆：App 在使用者 Google 帳號建立的日曆（公務、私人…），加上 Google 主日曆（會面同步在這裡）
// 行事曆清單與標籤存在試算表「行事曆」分頁，各裝置共用；顯示與否、檢視方式存在手機上
const CAL_API = 'https://www.googleapis.com/calendar/v3/calendars/';
const HOLIDAY_CAL = 'zh-tw.taiwan#holiday@group.v.calendar.google.com';
const WD = ['日', '一', '二', '三', '四', '五', '六'];
// Google 日曆的 11 種行程顏色（colorId → 色碼、名稱）
const GCOL = { 1: ['#7986cb', '薰衣草紫'], 2: ['#33b679', '鼠尾草綠'], 3: ['#8e24aa', '葡萄紫'], 4: ['#e67c73', '紅鶴粉'], 5: ['#f6bf26', '香蕉黃'], 6: ['#f4511e', '橘子橙'], 7: ['#039be5', '孔雀藍'], 8: ['#616161', '石墨灰'], 9: ['#3f51b5', '藍莓藍'], 10: ['#0b8043', '羅勒綠'], 11: ['#d50000', '番茄紅'] };
const DEFAULT_BOOKS = [
  { name: '公務', color: '10', labels: [[11, '會議'], [8, '專案－里程碑'], [2, '與承辦討論'], [7, '民眾/跑照/建築師'], [9, '待簽、待討論議題'], [1, '公務備忘'], [3, '休假'], [4, 'K06構想'], [6, '公差外出'], [5, '會面']] },
  { name: '私人', color: '8', labels: [[7, '生活日常'], [3, '每年重要日子'], [11, '重要行程'], [2, '旅行・健行・健身'], [8, '方堅石'], [6, '輕計畫'], [1, '備忘'], [9, '提醒'], [4, '中國禁聞'], [5, 'Bright Orange']] }
];
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const hm = d => pad2(d.getHours()) + ':' + pad2(d.getMinutes());
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const hasBooks = () => tokenScope.includes(SCOPE_APPCAL);
let calSet = { view: 'month', ws: 0, hol: true, bday: true, last: '', book: '', remind: 'default' };
try { Object.assign(calSet, JSON.parse(localStorage.getItem('calSet') || '{}')); } catch (e) {}
const saveCalSet = () => { try { localStorage.setItem('calSet', JSON.stringify(calSet)); } catch (e) {} };
let calVis = {}; try { calVis = JSON.parse(localStorage.getItem('calVis') || '{}'); } catch (e) {}
const visOf = cal => calVis[cal] !== false;
let calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
const deskQ = matchMedia('(min-width: 900px)'), wideQ = matchMedia('(min-width: 1200px)');
let sidePref = null; try { sidePref = localStorage.getItem('sideOpen'); } catch (e) {}
const sideOn = () => deskQ.matches && !$('side').classList.contains('hide') && (sidePref == null ? wideQ.matches : sidePref === '1');
let calFrom = '';
let calSel = today(), calMode = 'month', calCur = null, calEditing = null, calOnlyMeet = false, calLoading = false, calAgain = false, booksBusy = false;
const calData = new Map(); // 'YYYY-MM' → { t, evs, hols, err }
const monthKey = d => ymd(d).slice(0, 7);
const calDrop = () => { calData.clear(); evPool = null; };

// 行事曆清單：試算表的列＋（沒有設定列時）主日曆
function books() {
  const rows = [...(D.books || [])].filter(r => r[2]).sort((a, b) => (+a[5] || 0) - (+b[5] || 0));
  const list = rows.map(r => ({ id: r[0], name: r[1] || '行事曆', cal: r[2], color: String(r[3] || '7'), labels: parseJ(r[4], []), row: r }));
  if (!list.some(b => b.cal === 'primary')) list.push({ id: '', name: 'Google 主日曆', cal: 'primary', color: '7', labels: [], row: null });
  // 還沒授權 App 建立的日曆時，只能讀寫主日曆
  return hasBooks() || !token ? list : list.filter(b => b.cal === 'primary');
}
const bookOf = cal => books().find(b => b.cal === cal) || { name: cal === 'hol' ? '國定假日' : '行事曆', cal, color: '7', labels: [] };
const colorOf = e => (GCOL[e.colorId] || GCOL[bookOf(e.cal).color] || GCOL[7])[0];
const labelOf = e => e.colorId ? (bookOf(e.cal).labels.find(l => String(l[0]) === String(e.colorId)) || [])[1] || '' : '';
// 第一次授權後，在 Google 帳號建立「公務」「私人」兩本日曆
async function ensureBooks() {
  if (booksBusy || !hasBooks() || !ready || !storeOk || !token) return;
  if ((D.books || []).some(r => r[2] && r[2] !== 'primary')) { syncBookNames(); return; }
  try { if (localStorage.getItem('booksMade') === store.owner) return; } catch (e) {}
  booksBusy = true;
  try {
    status('正在建立「公務」「私人」行事曆…');
    const rows = [];
    for (const [i, b] of DEFAULT_BOOKS.entries()) {
      const c = await gfetch(CAL_API.slice(0, -1), { method: 'POST', json: { summary: b.name, timeZone: 'Asia/Taipei', description: '由人脈曆 App 建立' } });
      rows.push([uid('B'), b.name, c.id, b.color, JSON.stringify(b.labels), String(i + 1), nowStr()]);
    }
    rows.push([uid('B'), 'Google 主日曆', 'primary', '7', '[]', '9', nowStr()]);
    const op = { s: '行事曆', t: 'append', rows };
    await applyRemote(op); applyLocal(op); saveCacheSoon();
    try { localStorage.setItem('booksMade', store.owner); } catch (e) {}
    status('已建立行事曆', 2000); calDrop();
    return true;
  } catch (e) { status('建立行事曆失敗：' + e.message, 4000); }
  finally { booksBusy = false; }
}
// 試算表裡的行事曆名稱若和 Google 日曆不同，以試算表為準改 Google 日曆（名稱有變動才檢查）
async function syncBookNames() {
  const bs = books().filter(b => b.cal !== 'primary'), sig = bs.map(b => b.cal + '=' + b.name).join('|');
  try { if (localStorage.getItem('booksName') === sig) return; localStorage.setItem('booksName', sig); } catch (e) { return; }
  try {
    for (const b of bs) { const u = CAL_API + encodeURIComponent(b.cal), c = await gfetch(u); if (c.summary !== b.name) await gfetch(u, { method: 'PATCH', json: { summary: b.name } }); }
  } catch (e) { try { localStorage.removeItem('booksName'); } catch (x) {} }
}
async function saveBook(b, patch) {
  const row = padRow(b.row ? b.row.slice() : [uid('B'), b.name, b.cal, b.color, '[]', '9', ''], SHEETS['行事曆'].length);
  if (patch.name != null) row[1] = patch.name; if (patch.color != null) row[3] = patch.color; if (patch.labels) row[4] = JSON.stringify(patch.labels);
  row[6] = nowStr();
  const op = { s: '行事曆', t: 'upsert', row };
  applyLocal(op); saveCacheSoon();
  await applyRemote(op);
  if (patch.name && b.cal !== 'primary' && patch.name !== b.name) await gfetch(CAL_API + encodeURIComponent(b.cal), { method: 'PATCH', json: { summary: patch.name } }).catch(() => {});
}

// 公務行事曆：依名稱找，改成別的名稱就取 App 建的第一本（順序在前）
const workBook = () => { const bs = books().filter(b => b.cal !== 'primary'); return bs.find(b => b.name === '公務' || b.name === '正工程司') || bs.find(b => b.name !== '私人') || null; };
// 會面同步的行程放在哪本行事曆：設定值，否則「公務」，都沒有就主日曆
function meetCal() {
  const bs = books();
  if (calSet.meet && bs.some(b => b.cal === calSet.meet)) return calSet.meet;
  return (workBook() || bs.find(b => b.cal === 'primary') || bs[0]).cal;
}
function meetColor() { const l = bookOf(meetCal()).labels.find(x => /會面/.test(x[1])); return l ? { colorId: String(l[0]) } : {}; }
// 搬移行程：用 Google 日曆的 move，事件 ID 不變（會面紀錄的連結不會斷）；重複行程整個系列一起搬
async function moveScan(from) {
  const items = []; let pt = '';
  do { const r = await gfetch(CAL_API + encodeURIComponent(from) + '/events?maxResults=2500&showDeleted=false' + (pt ? '&pageToken=' + encodeURIComponent(pt) : '')); items.push(...(r.items || [])); pt = r.nextPageToken || ''; } while (pt);
  const ok = [], skip = [];
  for (const e of items) {
    if (e.status === 'cancelled' || e.recurringEventId) continue; // 重複行程的單次例外會跟著系列搬
    if (e.eventType && !['default', 'outOfOffice', 'focusTime'].includes(e.eventType)) { skip.push([e, e.eventType === 'fromGmail' ? 'Gmail 自動建立' : '特殊類型']); continue; }
    if (e.organizer && !e.organizer.self) { skip.push([e, '別人邀請的']); continue; }
    ok.push(e);
  }
  return { ok, skip };
}
function normEv(e, cal) {
  const allDay = !!e.start?.date;
  const s = allDay ? e.start.date : e.start?.dateTime || '', en = allDay ? e.end?.date || addDays(s, 1) : e.end?.dateTime || s;
  let sd, ed, st = '', et = '';
  if (allDay) { sd = s; ed = addDays(en, -1); if (ed < sd) ed = sd; }
  else { const a = new Date(s), b = new Date(en); sd = ymd(a); st = hm(a); et = hm(b); ed = ymd(new Date(b.getTime() - 60000)); if (ed < sd) ed = sd; }
  return { id: e.id, cal, summary: e.summary || '（無標題）', location: e.location || '', desc: e.description || '', allDay, sd, ed, st, et, colorId: e.colorId || '',
    rec: e.recurringEventId || '', reminders: e.reminders || null, link: e.htmlLink || '', mine: cal !== 'hol' && (!e.organizer || !!e.organizer.self || cal !== 'primary') };
}
async function listEvents(calId, a, b) {
  const items = []; let pt = '';
  do {
    const r = await gfetch(CAL_API + encodeURIComponent(calId) + '/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=' + encodeURIComponent(a.toISOString()) + '&timeMax=' + encodeURIComponent(b.toISOString()) + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''));
    items.push(...(r.items || [])); pt = r.nextPageToken || '';
  } while (pt && items.length < 2500);
  return items.filter(e => e.status !== 'cancelled');
}
// 一個月的範圍：前後各多抓一週，週檢視跨月時也夠用
const monthRange = m => { const a = new Date(m.getFullYear(), m.getMonth(), 1 - 7), b = new Date(m.getFullYear(), m.getMonth() + 1, 8); return [a, b]; };
async function loadMonth(m, force) {
  const key = monthKey(m), hit = calData.get(key), sig = books().map(b => b.cal).join('|') + '|' + calSet.hol;
  if (hit && !force && !hit.err && hit.sig === sig && Date.now() - hit.t < 300000) return hit;
  if (!hit) { const c = await DB.get('cache', 'cal2:' + key).catch(() => null); if (c && c.owner === store.owner) calData.set(key, { t: 0, evs: c.evs, hols: c.hols }); }
  if (!token || !hasCal()) return calData.get(key) || null;
  const [a, b] = monthRange(m);
  const old = calData.get(key);
  const evs = [], errs = [];
  await Promise.all(books().map(async bk => {
    try { evs.push(...(await listEvents(bk.cal, a, b)).map(e => normEv(e, bk.cal))); }
    catch (e) { errs.push(bk.name); evs.push(...(old?.evs || []).filter(x => x.cal === bk.cal)); if (e.login) throw e; }
  }));
  let hols = old?.hols || [];
  if (calSet.hol) try { hols = (await listEvents(HOLIDAY_CAL, a, b)).map(e => normEv(e, 'hol')); } catch (e) {}
  const v = { t: Date.now(), evs, hols, sig, err: errs.length && errs.length === books().length ? '離線' : '' };
  calData.set(key, v);
  if (!errs.length) DB.put('cache', { k: 'cal2:' + key, evs, hols, owner: store.owner, at: Date.now() }).catch(() => {});
  return v;
}
// 某段日期需要的月份資料合併（去除重複）
function evsFor(a, b) {
  const seen = new Set(), evs = [], hols = [];
  const keys = []; for (let d = a.slice(0, 7) + '-01'; d <= b; d = ymd(new Date(+d.slice(0, 4), +d.slice(5, 7), 1))) keys.push(d.slice(0, 7));
  for (const k of keys) {
    const v = calData.get(k); if (!v) continue;
    for (const e of v.evs) { const id = e.cal + '|' + e.id; if (!seen.has(id)) { seen.add(id); evs.push(e); } }
    for (const h of v.hols) { const id = 'h|' + h.id; if (!seen.has(id)) { seen.add(id); hols.push(h); } }
  }
  return { evs, hols };
}
// 會面 ↔ 行程
function meetIndex() { const m = new Map(); for (const r of D.meets) if (r[6]) m.set(String(r[6]).replace(/^ext:/, ''), r); return m; }
const meetDate = r => String(r[1] || '').split(' ')[0];
// 預定會面：還沒寫內容、也還沒結束的會面；已結束卻沒寫內容的列入「待補紀錄」
const meetEmpty = r => !String(r[4] || '').trim() && !String(r[5] || '').trim();
const meetEnd = r => { const [d, t] = String(r[1] || '').split(' '); const a = new Date(`${d}T${t || '09:00'}:00`); return new Date(a.getTime() + (+r[7] || 60) * 60000); };
const isPlanned = r => meetEmpty(r) && meetEnd(r) > new Date();
// 生日：Google 聯絡人的生日、人物頁自填的生日
function bdayMap() {
  const m = new Map(); if (!calSet.bday) return m;
  const add = (md, name) => { if (!md || !name) return; if (!m.has(md)) m.set(md, new Set()); m.get(md).add(name); };
  for (const e of ents.values()) {
    const b = e.contact?.birthdays?.find(x => x.date?.month && x.date?.day)?.date;
    if (b) add(pad2(b.month) + '-' + pad2(b.day), e.name);
    else { const x = String(e.prof?.bday || '').match(/(\d{1,2})\D+(\d{1,2})\D*$/); if (x) add(pad2(x[1]) + '-' + pad2(x[2]), e.name); }
  }
  return m;
}
// 某段期間要畫的項目：行程（附對應會面）、沒有對應行程的會面、假日、生日
function itemsIn(a, b) {
  const { evs, hols } = evsFor(a, b), mi = meetIndex(), bm = bdayMap(), out = [];
  const evIds = new Set(evs.map(e => e.id)), tmp = draftItem();
  if (tmp && tmp.sd <= b && tmp.ed >= a) out.push(tmp);
  for (const e of evs) if (!(tmp?.ev.id && tmp.ev.id === e.id) && visOf(e.cal) && e.sd <= b && e.ed >= a) { const r = mi.get(e.id) || null; if (!calOnlyMeet || r) out.push({ k: 'ev', ev: e, row: r, sd: e.sd, ed: e.ed }); }
  for (const r of D.meets) { const d = meetDate(r); if (d < a || d > b) continue; const id = String(r[6] || '').replace(/^ext:/, ''); if (!id || !evIds.has(id)) out.push({ k: 'mt', ev: null, row: r, sd: d, ed: d }); }
  if (!calOnlyMeet) {
    if (calSet.hol) for (const h of hols) if (h.sd <= b && h.ed >= a) out.push({ k: 'hol', ev: h, row: null, sd: h.sd, ed: h.ed });
    for (let d = a; d <= b; d = addDays(d, 1)) { const ns = bm.get(d.slice(5)); if (ns) out.push({ k: 'bd', ev: null, row: null, sd: d, ed: d, names: [...ns] }); }
  }
  return out;
}
const timeKey = (x, d) => x.k === 'hol' || x.k === 'bd' ? '00:00' : x.ev ? (x.ev.allDay || x.ev.sd < d ? '00:01' : x.ev.st) : (String(x.row[1]).split(' ')[1] || '09:00');
const dayList = (d, items) => items.filter(x => x.sd <= d && x.ed >= d).sort((p, q) => ({ hol: 0, bd: 1 }[p.k] ?? 2) - ({ hol: 0, bd: 1 }[q.k] ?? 2) || timeKey(p, d).localeCompare(timeKey(q, d)));
const itemTitle = x => x.k === 'bd' ? x.names.join('、') + ' 生日' : x.ev ? x.ev.summary.replace(/^會面：/, '') : (x.row[3] || partNames(x.row[0]).join('、') || '會面');
const itemColor = x => x.k === 'hol' ? '#d50000' : x.k === 'bd' ? '#e67c73' : x.ev ? colorOf(x.ev) : 'var(--acc)';
const isSpan = x => x.k === 'hol' || x.k === 'bd' || x.ev?.allDay || x.sd !== x.ed;
function openItem(x) { if (x.k === 'bd' || x.k === 'tmp') return; if (deskQ.matches && !(calSel >= x.sd && calSel <= x.ed)) calSel = x.sd; calCur = { ev: x.ev, rowId: x.row?.[0] || '' }; calMode = 'detail'; renderCal(); scrollTo(0, 0); }

/* ---------- 畫面 ---------- */
function calBackBtn() { if (view === 'cal') { $('btnBackTop').classList.toggle('hide', !calFrom && (calMode === 'month' || deskQ.matches)); $('btnBackTop').textContent = calFrom ? '返回查詢' : '返回'; } }
async function renderCal(force) {
  if (view !== 'cal') return;
  const perm = !token || hasCal();
  $('calNoPerm').classList.toggle('hide', perm);
  $('calBooksAsk').classList.toggle('hide', !token || !hasCal() || hasBooks());
  for (const [id, m] of [['calMain', 'month'], ['calDetail', 'detail'], ['calEdit', 'edit'], ['calSetup', 'set']]) $(id).classList.toggle('hide', m === 'month' ? calMode !== m && !deskQ.matches : calMode !== m);
  calBackBtn(); layout();
  if (calMode === 'detail') renderEvDetail(); else if (calMode === 'set') renderCalSet();
  if (calMode !== 'month' && !deskQ.matches) return;
  ensureBooks().then(made => { if (made && view === 'cal') renderCal(true); });
  drawTodo(); drawCal();
  if (!perm) return;
  if (calLoading) { calAgain = calAgain || force || true; return; }
  calLoading = true; calAgain = false;
  const m = calMonth, months = [m];
  if (calSet.view === 'week') { const [a, b] = weekOf(calSel); for (const d of [a, b]) { const x = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, 1); if (!months.some(y => monthKey(y) === monthKey(x))) months.push(x); } }
  $('calState').textContent = '讀取中…';
  try { for (const x of months) await loadMonth(x, force); $('calState').textContent = months.some(x => calData.get(monthKey(x))?.err) ? '離線，顯示上次的資料' : ''; }
  catch (e) { $('calState').textContent = e.login ? '請重新登入' : '讀不到日曆：' + e.message; }
  finally { calLoading = false; }
  if (view === 'cal' && (calMode === 'month' || deskQ.matches)) { drawCal(); if (m !== calMonth || calAgain) { calAgain = false; renderCal(); } }
}
function drawChips() {
  const box = $('calBooks'); box.textContent = '';
  for (const b of books()) {
    const on = visOf(b.cal);
    const c = el('button', { type: 'button', className: 'bchip', ariaPressed: String(on) }, el('i', { style: `background:${GCOL[b.color]?.[0] || GCOL[7][0]}` }), b.name);
    c.setAttribute('aria-pressed', on);
    c.onclick = () => { calVis[b.cal] = !on; try { localStorage.setItem('calVis', JSON.stringify(calVis)); } catch (e) {} drawCal(); };
    box.append(c);
  }
  const mc = el('button', { type: 'button', className: 'bchip mchip', textContent: '只看會面' });
  mc.setAttribute('aria-pressed', calOnlyMeet);
  mc.onclick = () => { calOnlyMeet = !calOnlyMeet; drawCal(); };
  box.append(mc);
}
function drawCal() {
  drawChips();
  for (const b of document.querySelectorAll('#calViewSw button')) b.setAttribute('aria-pressed', b.dataset.v === calSet.view);
  $('calGrid').classList.toggle('hide', calSet.view !== 'month');
  $('calWeek').classList.toggle('hide', calSet.view !== 'week');
  $('calDayCard').classList.toggle('hide', calSet.view !== 'month');
  if (calSet.view === 'week') drawWeek(); else drawMonth();
}
const gridStart = m => { const s = new Date(m.getFullYear(), m.getMonth(), 1); s.setDate(1 - ((s.getDay() - calSet.ws + 7) % 7)); return s; };
function weekOf(d) { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() - calSet.ws + 7) % 7)); const a = ymd(x); return [a, addDays(a, 6)]; }
function drawMonth() {
  const grid = $('calGrid'), td = today(), mon = calMonth.getMonth(); let LANES = 4;
  $('calTitle').textContent = `${calMonth.getFullYear()} 年 ${mon + 1} 月`;
  grid.textContent = '';
  const head = el('div', { className: 'cwd' });
  for (let i = 0; i < 7; i++) { const w = (i + calSet.ws) % 7; head.append(el('span', { className: w === 0 || w === 6 ? 'we' : '', textContent: WD[w] })); }
  grid.append(head);
  const s0 = ymd(gridStart(calMonth));
  const weeks = (() => { const last = ymd(new Date(calMonth.getFullYear(), mon + 1, 0)); return Math.ceil((dayDiff(s0, last) + 1) / 7); })();
  const items = itemsIn(s0, addDays(s0, weeks * 7 - 1));
  if (deskQ.matches) { LANES = calLanes(weeks); grid.style.setProperty('--ln', LANES); }
  for (let w = 0; w < weeks; w++) {
    const a = addDays(s0, w * 7), b = addDays(a, 6);
    const wk = el('div', { className: 'cweek', role: 'row' });
    const holD = new Set(items.filter(x => x.k === 'hol').flatMap(x => { const o = []; for (let d = x.sd; d <= x.ed; d = addDays(d, 1)) o.push(d); return o; }));
    for (let i = 0; i < 7; i++) {
      const d = addDays(a, i), dt = new Date(d + 'T12:00:00'), n = dayList(d, items).length;
      const cls = ['cdc', dt.getMonth() !== mon && 'out', d === td && 'today', (holD.has(d) || dt.getDay() === 0) && 'red', dt.getDay() === 6 && 'sat'].filter(Boolean).join(' ');
      const c = el('div', { className: cls, role: 'gridcell', tabIndex: 0, ariaLabel: `${dt.getMonth() + 1}月${dt.getDate()}日，${n} 個項目` }, el('span', { className: 'n', textContent: dt.getDate() }));
      c.style.gridColumn = String(i + 1);
      c.setAttribute('aria-selected', d === calSel);
      const pick = () => { if (deskQ.matches) { deskPick(d, dt, mon); return; } if (calSel === d && dt.getMonth() === mon) { calSet.view = 'week'; saveCalSet(); renderCal(); return; } calSel = d; if (dt.getMonth() !== mon) { calMonth = new Date(dt.getFullYear(), dt.getMonth(), 1); renderCal(); } else drawMonth(); };
      c.onclick = pick; c.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } };
      wk.append(c);
    }
    // 分配泳道：跨日、整天的先排，再排單日有時間的
    const inWeek = items.filter(x => x.sd <= b && x.ed >= a).sort((p, q) => (isSpan(q) - isSpan(p)) || p.sd.localeCompare(q.sd) || (dayDiff(q.sd, q.ed) - dayDiff(p.sd, p.ed)) || timeKey(p, p.sd).localeCompare(timeKey(q, q.sd)));
    const lanes = [], hidden = new Array(7).fill(0);
    for (const x of inWeek) {
      const c0 = Math.max(0, dayDiff(a, x.sd)), c1 = Math.min(6, dayDiff(a, x.ed));
      let L = 0; while (L < LANES && lanes[L] && lanes[L].slice(c0, c1 + 1).some(Boolean)) L++;
      if (L >= LANES) { for (let c = c0; c <= c1; c++) hidden[c]++; continue; }
      lanes[L] = lanes[L] || new Array(7).fill(false); for (let c = c0; c <= c1; c++) lanes[L][c] = true;
      const span = isSpan(x), col = itemColor(x);
      const bar = el('div', { className: 'cbar' + (span ? ' solid' : '') + (x.sd < a ? ' cont' : '') + (x.ed > b ? ' more' : '') }, el('span', { className: 't', textContent: itemTitle(x) }));
      const tm = span ? '' : timeKey(x, x.sd); if (tm) bar.append(el('span', { className: 'tm', textContent: tm }));
      bar.title = (tm ? tm + '　' : '') + itemTitle(x);
      bar.onclick = ev => { ev.stopPropagation(); openItem(x); };
      bar.style.gridColumn = `${c0 + 1} / span ${c1 - c0 + 1}`; bar.style.gridRow = String(L + 2);
      bar.style.setProperty('--c', col);
      if (x.row) bar.classList.add('mt'); if (x.k === 'tmp') bar.classList.add('tmp');
      wk.append(bar);
    }
    hidden.forEach((h, c) => { if (h) { const m = el('div', { className: 'cmore', textContent: `+${h}` }), md = addDays(a, c); m.onclick = ev => { ev.stopPropagation(); calSel = md; setSide(true); setSideTab('day'); drawMonth(); }; m.style.gridColumn = String(c + 1); m.style.gridRow = String(LANES + 2); wk.append(m); } });
    grid.append(wk);
  }
  drawDay(items);
}
function itemRow(x, d) {
  const e = x.ev, r = x.row;
  const when = x.k === 'hol' ? '節日' : x.k === 'bd' ? '生日' : e ? (e.allDay ? '全天' : e.sd < d ? '續' : e.st) : (String(r[1]).split(' ')[1] || '');
  const sub = [];
  if (r) { const ns = partNames(r[0]); sub.push(el('span', { className: 'mtag', textContent: isPlanned(r) ? '預定會面' : '會面' }), ns.join('、')); }
  const place = e && x.k === 'ev' ? e.location : r?.[2];
  if (place) sub.push((sub.length ? '・' : '') + place);
  if (e && x.k === 'ev') { const lb = labelOf(e); if (lb) sub.push(sub.length ? '・' : '', el('span', { className: 'htag', textContent: lb })); }
  const it = el('div', { className: 'item ci' + (x.k === 'bd' ? ' bd' : ''), role: 'button', tabIndex: 0 }, el('i', { className: 'cbarv', style: `background:${itemColor(x)}` }), ico(x.k === 'hol' ? 'hol' : x.k === 'bd' ? 'bd' : r ? 'meet' : 'ev', 'type'), el('span', { className: 'when', textContent: when }),
    el('div', {}, el('b', { textContent: itemTitle(x) }), sub.length ? el('div', { className: 'mute' }, ...sub) : null));
  it.onclick = () => openItem(x); it.onkeydown = ev => { if (ev.key === 'Enter') openItem(x); };
  return it;
}
function drawDay(items) {
  const d = calSel, dt = new Date(d + 'T12:00:00');
  $('calDayTitle').textContent = `${dt.getMonth() + 1} 月 ${dt.getDate()} 日（${WD[dt.getDay()]}）`;
  const box = $('calDay'); box.textContent = '';
  const its = dayList(d, items);
  if (!its.length) box.append(el('p', { className: 'mute', textContent: calData.size || !token ? '這天沒有行程。' : '讀取中…' }));
  for (const x of its) box.append(itemRow(x, d));
  drawSide('day');
}
function drawWeek() {
  if (deskQ.matches) { drawTimeWeek(); return; }
  $('calWeek').classList.remove('tg');
  const [a, b] = weekOf(calSel), td = today();
  const da = new Date(a + 'T12:00:00'), db = new Date(b + 'T12:00:00');
  $('calTitle').textContent = da.getMonth() === db.getMonth() ? `${da.getFullYear()} 年 ${da.getMonth() + 1} 月 ${da.getDate()}–${db.getDate()} 日` : `${da.getMonth() + 1}/${da.getDate()} – ${db.getMonth() + 1}/${db.getDate()}`;
  const box = $('calWeek'); box.textContent = '';
  const items = itemsIn(a, b);
  const holD = new Set(items.filter(x => x.k === 'hol').flatMap(x => { const o = []; for (let d = x.sd; d <= x.ed; d = addDays(d, 1)) o.push(d); return o; }));
  for (let i = 0; i < 7; i++) {
    const d = addDays(a, i), dt = new Date(d + 'T12:00:00'), its = dayList(d, items);
    const num = el('button', { type: 'button', className: 'wnum' + ((holD.has(d) || dt.getDay() === 0) ? ' red' : dt.getDay() === 6 ? ' sat' : '') + (d === td ? ' today' : ''), ariaLabel: `${dt.getMonth() + 1}月${dt.getDate()}日，新增行程` },
      el('b', { textContent: dt.getDate() }), el('span', { textContent: '星期' + WD[dt.getDay()] }));
    num.onclick = () => { calSel = d; openEvEdit(null); };
    const list = el('div', { className: 'wlist' });
    for (const x of its) list.append(itemRow(x, d));
    box.append(el('div', { className: 'wrow' + (d === td ? ' now' : '') }, num, list));
  }
}
// 行程詳情：行程本身、對應的會面紀錄、對象上次見面的重點
function renderEvDetail() {
  const box = $('calDetail'); box.textContent = '';
  if (!calCur) { calMode = 'month'; renderCal(); return; }
  const e = calCur.ev, mi = meetIndex();
  const r = (calCur.rowId && D.meets.find(x => x[0] === calCur.rowId)) || (e ? mi.get(e.id) : null) || null;
  if (!e && !r) { calCur = null; calMode = 'month'; renderCal(); return; }
  const appMade = r && r[6] && !isExt(r[6]);
  let when = '';
  if (e) when = e.allDay ? (e.sd === e.ed ? e.sd + '（全天）' : `${e.sd} 至 ${e.ed}（全天）`) : (e.sd === e.ed ? `${e.sd} ${e.st}–${e.et}` : `${e.sd} ${e.st} 至 ${e.ed} ${e.et}`);
  else { const [d, t] = String(r[1]).split(' '); when = `${d} ${t || ''}${r[7] ? `（${r[7]} 分）` : ''}`; }
  const place = e ? e.location : r?.[2];
  const head = el('div', { className: 'evhead' });
  if (e && e.cal !== 'hol') { const lb = labelOf(e); head.append(el('div', { className: 'evbook' }, el('i', { style: `background:${colorOf(e)}` }), bookOf(e.cal).name + (lb ? '・' + lb : ''))); }
  head.append(el('h2', { textContent: e ? e.summary : itemTitle({ row: r }) }), el('div', { className: 'mute', textContent: when }));
  if (place) head.append(el('div', {}, el('a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place), target: '_blank', rel: 'noopener noreferrer', textContent: place })));
  if (e?.rec) head.append(el('div', { className: 'mute', textContent: '重複行程' }));
  box.append(head);
  if (e?.desc && !appMade) box.append(el('div', { className: 'pre', style: 'margin-top:10px', textContent: e.desc }));
  if (e?.cal === 'hol') { box.append(el('p', { className: 'mute', textContent: '國定假日與紀念日（Google 日曆）' })); return; }
  const sec = el('div', { className: 'evsec' }, el('h3', { textContent: r && isPlanned(r) ? '預定會面' : '會面紀錄' }));
  if (r) {
    const keys = [...new Set(D.parts.filter(p => p[0] === r[0]).map(p => pidKey.get(p[1])).filter(Boolean))];
    if (keys.length) {
      const t = el('div', { className: 'tags' });
      for (const k of keys) { const en = ents.get(k); if (!en) continue; const b = el('button', { type: 'button', className: 'tag', textContent: en.name }); b.onclick = () => { if (deskQ.matches) sideShow(k); else openPerson(k, 'cal'); }; t.append(b); }
      sec.append(t);
    }
    const on = meetOrgNames(r[0]); if (on.length) sec.append(el('div', { className: 'htags' }, ...on.map(n => el('span', { className: 'htag', textContent: '#' + n }))));
    if (r[5]) sec.append(el('div', { className: 'f fsum', textContent: '重點摘要' }), el('div', { className: 'pre sum', textContent: r[5] }));
    else if (r[4]) sec.append(el('div', { className: 'f', textContent: '談話內容' }), el('div', { className: 'pre snip', textContent: r[4] }));
    else sec.append(el('p', { className: 'mute', style: 'margin:6px 0 0', textContent: '還沒有寫內容。' }));
    const ob = el('button', { type: 'button', className: 'small', textContent: isPlanned(r) ? '開啟會面（會後補寫）' : meetEmpty(r) ? '補寫會面紀錄' : '開啟會面紀錄' }); ob.onclick = () => editMeeting(r);
    sec.append(el('div', { className: 'row' }, ob));
    const prevs = [];
    for (const k of keys.slice(0, 3)) {
      const en = ents.get(k); if (!en) continue;
      const p = en.meets.filter(m => m[0] !== r[0] && String(m[1]) < String(r[1])).sort((a, b) => String(b[1]).localeCompare(String(a[1])))[0];
      if (p) prevs.push(el('div', { className: 'prev' }, el('b', { textContent: `${en.name}：上次見面 ${meetDate(p)}${p[3] ? '・' + p[3] : ''}` }), el('span', { className: 'snip', textContent: p[5] || p[4] || '（沒有內容）' })));
    }
    if (prevs.length) sec.append(el('div', { className: 'f', textContent: isPlanned(r) ? '會前準備：上次見面' : '上次見面' }), ...prevs);
  } else {
    sec.append(el('p', { className: 'mute', style: 'margin:0', textContent: '這個行程還沒有會面紀錄。' }));
    const wb = el('button', { type: 'button', className: 'small', textContent: '寫會面紀錄' }); wb.onclick = () => meetFromEv(e, wb);
    sec.append(el('div', { className: 'row' }, wb));
  }
  box.append(sec);
  if (e) {
    const acts = el('div', { className: 'row evsec' });
    if (appMade) acts.append(el('p', { className: 'mute', style: 'margin:0;flex-basis:100%', textContent: '這個行程是會面紀錄同步建立的；要改時間、地點請開啟會面紀錄修改，日曆會一起更新。' }));
    else if (e.mine) {
      const eb = el('button', { type: 'button', className: 'ghost small', textContent: '編輯行程' }); eb.onclick = () => openEvEdit(e);
      const db = el('button', { type: 'button', className: 'ghost small', textContent: '刪除' }); db.onclick = () => delEv(e, db, false);
      acts.append(eb, db);
      if (e.rec) { const da = el('button', { type: 'button', className: 'ghost small', textContent: '刪除整個系列' }); da.onclick = () => delEv(e, da, true); acts.append(da); }
    }
    const cp = el('button', { type: 'button', className: 'ghost small', textContent: '複製行程' }); cp.onclick = () => copyEv(e, r, appMade); acts.append(cp);
    if (e.link) acts.append(el('a', { href: e.link, target: '_blank', rel: 'noopener noreferrer', className: 'btn ghost small', textContent: '在 Google 日曆開啟' }));
    box.append(acts);
  }
}
// 從行程寫會面紀錄：帶入時間、地點、主題，並連結這個行程（App 不修改它）
async function meetFromEv(e, btn) {
  const cur = await DB.get('items', NEW_ID).catch(() => null);
  const dirty = cur && (cur.m.topic || cur.m.content.trim() || cur.m.summary.trim() || cur.m.parts.length || cur.files.length);
  if (dirty && !confirmInline(btn, '新增會面表單有未存內容，再按一次覆蓋')) return;
  mDraft = blankDraft();
  applyEv(mDraft.m, { id: e.id, summary: e.summary, location: e.location, start: e.allDay ? e.sd : `${e.sd}T${e.st}:00`, end: e.allDay ? addDays(e.ed, 1) : `${e.ed}T${e.et}:00` });
  await DB.put('items', mDraft);
  try { localStorage.setItem('activeDraft', NEW_ID); } catch (x) {}
  renderDraft(); show('meet');
  status('已帶入行程，選好對象、寫完內容後存檔', 2500);
}
// 會後提醒：14 天內已結束、有對象但還沒寫內容的會面
let todoSkip = []; try { todoSkip = JSON.parse(localStorage.getItem('todoSkip') || '[]'); } catch (e) {}
function drawTodo() {
  const box = $('calTodo'), now = new Date(), lim = addDays(today(), -14);
  const rows = D.meets.filter(r => meetEmpty(r) && meetEnd(r) <= now && meetDate(r) >= lim && !todoSkip.includes(r[0]) && D.parts.some(p => p[0] === r[0]))
    .sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  box.textContent = ''; box.classList.toggle('hide', !rows.length);
  if (!rows.length) return;
  const th = el('h2', { textContent: `待補會面紀錄（${rows.length}）`, style: 'margin:0 0 4px' }); th.onclick = () => box.classList.toggle('open'); box.append(th);
  for (const r of rows.slice(0, 5)) {
    const w = el('button', { type: 'button', className: 'small', textContent: '寫紀錄' }); w.onclick = () => editMeeting(r);
    const k = el('button', { type: 'button', className: 'link', textContent: '不用寫' });
    k.onclick = () => { todoSkip = [...todoSkip, r[0]].slice(-200); try { localStorage.setItem('todoSkip', JSON.stringify(todoSkip)); } catch (e) {} drawTodo(); };
    box.append(el('div', { className: 'item ci', style: 'cursor:default' }, el('div', {}, el('b', { textContent: r[3] || partNames(r[0]).join('、') || '會面' }), el('div', { className: 'mute', textContent: `${String(r[1]).replace(/^\d{4}-/, '').replace('-', '/')}・${partNames(r[0]).join('、')}` })), w, k));
  }
  if (rows.length > 5) box.append(el('p', { className: 'mute', style: 'margin:4px 0 0', textContent: `還有 ${rows.length - 5} 筆，寫完前面的就會出現。` }));
}
/* ---------- 新增、編輯行程 ---------- */
// 會面對象：從聯絡人挑選，或把辨識到的新名字建成只在 App 的人物
let ceParts = [], ceNew = [];
function renderCeParts() {
  const box = $('ceParts'); box.textContent = '';
  for (const p of ceParts) { const x = el('button', { type: 'button', textContent: '✕', ariaLabel: '移除' + p.name }); x.onclick = () => { ceParts = ceParts.filter(q => q.key !== p.key); renderCeParts(); }; box.append(el('span', { className: 'chip' }, p.name, x)); }
  const nb = $('ceNewPpl'); nb.textContent = '';
  for (const n of ceNew) {
    const b = el('button', { type: 'button', className: 'lchip', textContent: `＋ ${n.name}${n.title || n.org ? '（' + [n.org, n.title].filter(Boolean).join(' ') + '）' : ''}・新人物` });
    b.onclick = () => { const key = newAppPerson(n.name, n.org || '', n.title || '', '由行程辨識建立'); const e = ents.get(key); ceParts.push({ key, name: n.name, contact: '', pid: e?.pids?.[0] || key.slice(2) }); ceNew = ceNew.filter(x => x !== n); renderCeParts(); };
    nb.append(b);
  }
}
function cePart(e) { if (e && !ceParts.some(p => p.key === e.key)) ceParts.push({ key: e.key, name: e.name, contact: e.contact?.resourceName || '', pid: e.pids[0] || '' }); $('ceWho').value = ''; $('ceSugg').classList.add('hide'); renderCeParts(); }
$('ceWho').addEventListener('input', () => suggest($('ceWho'), $('ceSugg'), ceParts.map(p => p.key), cePart));
// 存檔後：有對象就建立或更新「預定會面」（連結這個行程，App 不修改行程本身）
async function syncPlannedMeet(ev, cal, e0) {
  const r = e0 ? meetIndex().get(e0.id) : null;
  if (!ceParts.length && !r) return;
  if (r && !ceParts.length) { if (meetEmpty(r) && !D.parts.some(p => p[0] === r[0])) return; }
  const m = r ? meetFromRow(r) : { date: ev.sd, time: '09:00', dur: '60', place: '', topic: '', content: '', summary: '', parts: [], orgs: [], cal: false };
  if (!r || meetEmpty(r)) {
    const mins = ev.allDay ? 60 : Math.max(15, Math.round((new Date(`${ev.ed}T${ev.et}:00`) - new Date(`${ev.sd}T${ev.st}:00`)) / 60000));
    Object.assign(m, { date: ev.sd, time: ev.allDay ? '09:00' : ev.st, place: ev.location || m.place, topic: ev.summary.replace(/^會面：/, ''), dur: String(DUR_OPTS.reduce((a, b) => Math.abs(b - mins) < Math.abs(a - mins) ? b : a, 60)) });
  }
  m.parts = ceParts.slice(); m.ev = ev.id; m.cal = false;
  await queueMeeting(m, [], { edit: !!r, mid: r?.[0] || '' });
}

let ceColor = '';
function ceLabels() {
  const cal = $('ceBook').value, b = bookOf(cal), box = $('ceLabels'); box.textContent = '';
  const opts = [['', '無標籤', GCOL[b.color]?.[0]], ...b.labels.map(l => [String(l[0]), l[1], GCOL[l[0]]?.[0]])];
  if (ceColor && !opts.some(o => o[0] === ceColor)) opts.push([ceColor, GCOL[ceColor]?.[1] || '顏色', GCOL[ceColor]?.[0]]);
  for (const [id, name, col] of opts) {
    const t = el('button', { type: 'button', className: 'lchip' }, el('i', { style: `background:${col || GCOL[7][0]}` }), name);
    t.setAttribute('aria-pressed', ceColor === id);
    t.onclick = () => { ceColor = id; ceLabels(); };
    box.append(t);
  }
}
function openEvEdit(e) {
  if (!token) { status('請先登入', 2000); return; }
  calEditing = e || null;
  const bs = books(), sel = $('ceBook'); sel.textContent = '';
  for (const b of bs) sel.append(el('option', { value: b.cal, textContent: b.name }));
  const pref = calSet.book === 'last' || !calSet.book ? calSet.last : calSet.book;
  sel.value = e ? e.cal : (bs.some(b => b.cal === pref) ? pref : (bs.find(b => b.cal !== 'primary') || bs[0]).cal);
  sel.disabled = !!e?.rec;
  ceColor = e ? String(e.colorId || '') : '';
  const sd = e ? e.sd : calSel, st = e ? e.st : (() => { const n = new Date(); n.setMinutes(0); n.setHours(Math.min(n.getHours() + 1, 22)); return hm(n); })();
  const t1 = (() => { const [h, m] = st.split(':').map(Number); return pad2(Math.min(h + 1, 23)) + ':' + pad2(m); })();
  $('ceHead').textContent = e ? '編輯行程' : '新增行程';
  $('ceTitle').value = e ? e.summary : ''; $('ceAllDay').checked = e ? e.allDay : false;
  $('ceSD').value = sd; $('ceST').value = e && !e.allDay ? e.st : st;
  $('ceED').value = e ? e.ed : sd; $('ceET').value = e && !e.allDay ? e.et : t1;
  $('cePlace').value = e ? e.location : ''; $('ceNote').value = e ? e.desc : '';
  const rm = e?.reminders; $('ceRemind').value = !e ? (calSet.remind || 'default') : !rm || rm.useDefault ? 'default' : (rm.overrides?.[0] ? String(rm.overrides[0].minutes) : 'none');
  if (![...$('ceRemind').options].some(o => o.value === $('ceRemind').value)) $('ceRemind').value = 'default';
  $('ceRepeat').value = ''; $('ceUntil').value = '';
  $('ceRepeat').disabled = !!e?.rec; $('ceRecNote').classList.toggle('hide', !e?.rec);
  $('ceErr').textContent = ''; $('ceScanSt').textContent = ''; $('ceScanPick').textContent = '';
  { const r = e ? meetIndex().get(e.id) : null; ceParts = r ? meetFromRow(r).parts : []; ceNew = []; $('ceWho').value = ''; $('ceSugg').classList.add('hide'); renderCeParts(); }
  $('ceScanBox').classList.toggle('hide', !!e);
  ceLabels(); ceToggle();
  calMode = 'edit'; renderCal(); scrollTo(0, 0);
}
// 複製行程：帶入內容開新表單，存檔才會建立
function copyEv(e, r, appMade) {
  openEvEdit(null); if (calMode !== 'edit') return;
  $('ceHead').textContent = '複製行程'; $('ceScanBox').classList.add('hide');
  if (books().some(b => b.cal === e.cal)) $('ceBook').value = e.cal;
  ceColor = String(e.colorId || ''); $('ceTitle').value = e.summary.replace(/^會面：/, '');
  $('ceAllDay').checked = e.allDay; $('ceSD').value = e.sd; $('ceED').value = e.ed;
  if (!e.allDay) { $('ceST').value = e.st; $('ceET').value = e.et; }
  $('cePlace').value = e.location; $('ceNote').value = appMade ? '' : e.desc;
  if (r) { ceParts = meetFromRow(r).parts; renderCeParts(); }
  ceLabels(); ceToggle(); if (deskQ.matches) drawCal();
  status('已帶入內容，改好日期再存檔', 2500);
}
// 桌機：表單開著時，月曆上先顯示暫定的行程
function draftItem() {
  if (!deskQ.matches || view !== 'cal' || calMode !== 'edit') return null;
  const sd = $('ceSD').value; if (!sd) return null;
  const ad = $('ceAllDay').checked, ed = $('ceED').value >= sd ? $('ceED').value : sd;
  return { k: 'tmp', row: null, sd, ed, ev: { id: calEditing?.id || '', cal: $('ceBook').value, summary: $('ceTitle').value.trim() || '（新行程）', location: $('cePlace').value, desc: '', allDay: ad, sd, ed, st: ad ? '' : $('ceST').value || '09:00', et: ad ? '' : $('ceET').value || '10:00', colorId: ceColor } };
}
{ let t; const f = () => { clearTimeout(t); t = setTimeout(() => { if (draftItem()) drawCal(); }, 120); }; for (const k of ['input', 'change', 'click']) $('calEdit').addEventListener(k, f); }
function ceToggle() {
  const ad = $('ceAllDay').checked;
  for (const x of document.querySelectorAll('#calEdit .ceTime')) x.classList.toggle('hide', ad);
  $('ceUntilRow').classList.toggle('hide', !$('ceRepeat').value);
}
$('ceBook').onchange = () => { ceColor = ''; ceLabels(); };
$('ceAllDay').onchange = ceToggle; $('ceRepeat').onchange = ceToggle;
$('ceSD').addEventListener('change', () => { if (!$('ceED').value || $('ceED').value < $('ceSD').value) $('ceED').value = $('ceSD').value; });
$('ceCancel').onclick = () => { calMode = calEditing ? 'detail' : 'month'; renderCal(); };
$('ceSave').onclick = async () => {
  const err = $('ceErr'), title = $('ceTitle').value.trim(), ad = $('ceAllDay').checked, cal = $('ceBook').value;
  const sd = $('ceSD').value, ed = $('ceED').value || sd, st = $('ceST').value || '09:00', et = $('ceET').value || st;
  err.textContent = '';
  if (!title) { err.textContent = '請填標題'; return; }
  if (!sd) { err.textContent = '請選開始日期'; return; }
  if (ed < sd) { err.textContent = '結束日期不能早於開始日期'; return; }
  if (!ad && `${ed}T${et}` <= `${sd}T${st}`) { err.textContent = '結束時間要晚於開始時間'; return; }
  const e0 = calEditing;
  const body = { summary: title, location: $('cePlace').value.trim(), description: $('ceNote').value, colorId: ceColor || null };
  if (ad) { body.start = { date: sd, dateTime: null, timeZone: null }; body.end = { date: addDays(ed, 1), dateTime: null, timeZone: null }; }
  else { body.start = { dateTime: `${sd}T${st}:00`, timeZone: 'Asia/Taipei', date: null }; body.end = { dateTime: `${ed}T${et}:00`, timeZone: 'Asia/Taipei', date: null }; }
  const rv = $('ceRemind').value;
  body.reminders = rv === 'default' ? { useDefault: true } : { useDefault: false, overrides: rv === 'none' ? [] : [{ method: 'popup', minutes: +rv }] };
  const rep = $('ceRepeat').value;
  if (rep && !e0?.rec) { const u = $('ceUntil').value; body.recurrence = ['RRULE:FREQ=' + rep + (u ? ';UNTIL=' + u.replace(/-/g, '') + 'T155959Z' : '')]; }
  if (!e0) { if (!body.colorId) delete body.colorId; for (const k of ['start', 'end']) for (const f of Object.keys(body[k])) if (body[k][f] === null) delete body[k][f]; }
  const btn = $('ceSave'); btn.disabled = true;
  try {
    let res;
    if (e0) {
      res = await gfetch(CAL_API + encodeURIComponent(e0.cal) + '/events/' + encodeURIComponent(e0.id), { method: 'PATCH', json: body });
      if (cal !== e0.cal) res = await gfetch(CAL_API + encodeURIComponent(e0.cal) + '/events/' + encodeURIComponent(e0.id) + '/move?destination=' + encodeURIComponent(cal), { method: 'POST', json: {} });
    } else res = await gfetch(CAL_API + encodeURIComponent(cal) + '/events', { method: 'POST', json: body });
    calSet.last = cal; saveCalSet();
    try { await syncPlannedMeet(normEv(res, cal), cal, e0); } catch (x) { status('行程已存，但預定會面沒建立：' + x.message, 3500); }
    calDrop(); evCache.clear();
    calSel = sd; calMonth = new Date(+sd.slice(0, 4), +sd.slice(5, 7) - 1, 1);
    await loadMonth(calMonth, true).catch(() => {});
    const fresh = calData.get(monthKey(calMonth))?.evs.find(x => x.id === res.id) || normEv(res, cal);
    calCur = { ev: fresh, rowId: '' }; calMode = 'detail';
    status(e0 ? '已更新行程' : '已新增到「' + bookOf(cal).name + '」', 1800);
    renderCal();
  } catch (x) { err.textContent = x.login ? 'Google 登入已過期，請重新登入後再存檔（表單內容還在）' : '存檔失敗：' + x.message; }
  finally { btn.disabled = false; }
};
async function delEv(e, btn, all) {
  const linked = meetIndex().get(e.id);
  if (!confirmInline(btn, all ? '確定刪除整個系列？' : linked ? (meetEmpty(linked) ? '確定刪除？（預定會面一起刪除）' : '確定刪除？（會面紀錄會保留）') : '確定刪除？')) return;
  btn.disabled = true;
  try {
    await gfetch(CAL_API + encodeURIComponent(e.cal) + '/events/' + encodeURIComponent(all ? e.rec : e.id), { method: 'DELETE' });
    if (linked && meetEmpty(linked) && isExt(linked[6])) await queueOps([{ s: '會面參與者', t: 'deleteWhere', val: linked[0] }, { s: '會面', t: 'deleteWhere', val: linked[0] }]);
    calDrop(); evCache.clear(); calCur = null; calMode = 'month';
    status('已刪除', 1500); renderCal(true);
  } catch (x) { status(x.status === 410 ? '這個行程已經刪除了' : '刪除失敗：' + x.message, 3000); if (x.status === 410) { calDrop(); calMode = 'month'; renderCal(true); } }
  finally { btn.disabled = false; }
}
/* ---------- 行事曆設定 ---------- */
function colorSelect(cur) {
  const s = el('select', { className: 'csel', ariaLabel: '顏色' });
  for (const [id, [hex, name]] of Object.entries(GCOL)) { const o = el('option', { value: id, textContent: '● ' + name }); o.style.color = hex; s.append(o); }
  s.value = String(cur || '7'); s.style.color = GCOL[s.value][0];
  s.onchange = () => { s.style.color = GCOL[s.value][0]; };
  return s;
}
function renderCalSet() {
  const box = $('calSetup'); box.textContent = '';
  const radio = (name, val, txt, cur, on) => { const r = el('input', { type: 'radio', name, value: val, checked: cur === val }); r.onchange = () => on(val); return el('label', { className: 'chk' }, r, txt); };
  box.append(el('h2', { textContent: '行事曆設定' }),
    el('div', { className: 'f', textContent: '預設檢視方式' }),
    el('div', { className: 'row', style: 'margin-top:4px' }, radio('cvw', 'month', '月份', calSet.view, v => { calSet.view = v; saveCalSet(); }), radio('cvw', 'week', '星期', calSet.view, v => { calSet.view = v; saveCalSet(); })),
    el('div', { className: 'f', textContent: '一週的第一天' }),
    el('div', { className: 'row', style: 'margin-top:4px' }, radio('cws', '0', '星期日', String(calSet.ws), v => { calSet.ws = +v; saveCalSet(); }), radio('cws', '1', '星期一', String(calSet.ws), v => { calSet.ws = +v; saveCalSet(); })));
  const chk = (txt, key) => { const c = el('input', { type: 'checkbox', checked: !!calSet[key] }); c.onchange = () => { calSet[key] = c.checked; saveCalSet(); if (key === 'hol') calDrop(); }; return el('label', { className: 'chk' }, c, txt); };
  box.append(el('div', { className: 'f', textContent: '顯示' }), chk('國定假日與紀念日', 'hol'), chk('聯絡人生日（Google 聯絡人、人物頁）', 'bday'));
  const bsel = el('select'); bsel.append(el('option', { value: 'last', textContent: '上次使用的行事曆' })); for (const b of books()) bsel.append(el('option', { value: b.cal, textContent: b.name }));
  bsel.value = calSet.book || 'last'; bsel.onchange = () => { calSet.book = bsel.value; saveCalSet(); };
  const rsel = el('select'); for (const o of $('ceRemind').options) rsel.append(el('option', { value: o.value, textContent: o.textContent }));
  rsel.value = calSet.remind || 'default'; rsel.onchange = () => { calSet.remind = rsel.value; saveCalSet(); };
  box.append(el('div', { className: 'two' }, el('label', { className: 'f' }, '新增行程預設放在', bsel), el('label', { className: 'f' }, '新增行程預設提醒', rsel)));
  const msel = el('select'); for (const b of books()) msel.append(el('option', { value: b.cal, textContent: b.name }));
  msel.value = meetCal(); msel.onchange = () => { calSet.meet = msel.value; saveCalSet(); };
  box.append(el('label', { className: 'f' }, '會面紀錄同步的行程放在', msel));
  // 搬移行程
  if (hasBooks() && books().length > 1) {
    const mv = el('div', { className: 'evsec' }, el('h3', { textContent: '搬移行程' }), el('p', { className: 'mute', style: 'margin:0', textContent: '把一本行事曆的行程整批搬到另一本。事件本身不變（會面紀錄的連結、提醒、重複設定都保留）；別人邀請的、Gmail 自動建立的不能搬，會略過。' }));
    const fs = el('select'), ts = el('select');
    for (const b of books()) { fs.append(el('option', { value: b.cal, textContent: b.name })); ts.append(el('option', { value: b.cal, textContent: b.name })); }
    fs.value = 'primary'; ts.value = (workBook() || books().find(b => b.cal !== 'primary')).cal;
    const go = el('button', { type: 'button', className: 'small', textContent: '檢查要搬的行程' }), out = el('div', { className: 'mute', style: 'margin-top:8px' });
    let plan = null;
    go.onclick = async () => {
      if (fs.value === ts.value) { out.textContent = '來源和目的地是同一本'; return; }
      go.disabled = true;
      try {
        if (!plan) {
          out.textContent = '讀取中…';
          plan = await moveScan(fs.value);
          const rec = plan.ok.filter(e => e.recurrence).length;
          out.textContent = `可以搬 ${plan.ok.length} 筆（其中 ${rec} 個是重複行程系列），略過 ${plan.skip.length} 筆。` + (plan.skip.length ? '略過：' + plan.skip.slice(0, 6).map(([e, w]) => `${e.summary || '（無標題）'}（${w}）`).join('、') + (plan.skip.length > 6 ? '…' : '') : '');
          go.textContent = `確定搬到「${bookOf(ts.value).name}」`;
          if (!plan.ok.length) { plan = null; go.textContent = '檢查要搬的行程'; }
        } else {
          let n = 0; const bad = [];
          for (const e of plan.ok) {
            try { await gfetch(CAL_API + encodeURIComponent(fs.value) + '/events/' + encodeURIComponent(e.id) + '/move?destination=' + encodeURIComponent(ts.value), { method: 'POST', json: {} }); n++; }
            catch (x) { bad.push(`${e.summary || '（無標題）'}：${x.message}`); }
            if ((n + bad.length) % 5 === 0) out.textContent = `搬移中… ${n + bad.length} / ${plan.ok.length}`;
          }
          if (fs.value === 'primary' && calSet.meet !== ts.value && (workBook()?.cal === ts.value)) { calSet.meet = ts.value; saveCalSet(); }
          out.textContent = `完成：搬了 ${n} 筆` + (bad.length ? `，${bad.length} 筆失敗：${bad.slice(0, 5).join('；')}` : '。');
          plan = null; go.textContent = '檢查要搬的行程'; calDrop(); evCache.clear();
        }
      } catch (x) { out.textContent = '失敗：' + x.message; plan = null; go.textContent = '檢查要搬的行程'; }
      finally { go.disabled = false; }
    };
    fs.onchange = ts.onchange = () => { plan = null; go.textContent = '檢查要搬的行程'; out.textContent = ''; };
    mv.append(el('div', { className: 'two' }, el('label', { className: 'f' }, '從', fs), el('label', { className: 'f' }, '搬到', ts)), el('div', { className: 'row' }, go), out);
    box.append(mv);
  }
  if (token && hasCal() && !hasBooks()) box.append(el('p', { className: 'note', textContent: '「公務」「私人」行事曆尚未啟用：回到行事曆按「重新登入」並允許即可。' }));
  for (const b of books()) {
    const sec = el('div', { className: 'evsec' });
    const nm = el('input', { type: 'text', value: b.name, ariaLabel: '行事曆名稱' });
    const col = colorSelect(b.color);
    sec.append(el('h3', { textContent: b.name }), el('div', { className: 'two' }, el('label', { className: 'f', style: 'margin:0' }, '名稱', nm), el('label', { className: 'f', style: 'margin:0' }, '預設顏色', col)));
    sec.append(el('div', { className: 'f', textContent: '標籤（Google 日曆最多 11 種顏色，一個顏色對一個標籤）' }));
    const rows = el('div', { className: 'lrows' });
    const addRow = (c, n) => {
      const r = el('div', { className: 'lrow' }); const s = colorSelect(c); const t = el('input', { type: 'text', value: n || '', placeholder: '標籤名稱' });
      const x = el('button', { type: 'button', className: 'ghost small', textContent: '✕', ariaLabel: '刪除標籤' }); x.onclick = () => r.remove();
      r.append(s, t, x); rows.append(r);
    };
    for (const [c, n] of b.labels) addRow(c, n);
    const add = el('button', { type: 'button', className: 'ghost small', textContent: '＋ 標籤' }); add.onclick = () => addRow(String(Object.keys(GCOL).find(k => ![...rows.querySelectorAll('select')].some(s => s.value === k)) || '1'), '');
    const save = el('button', { type: 'button', className: 'small', textContent: '儲存' });
    const msg = el('span', { className: 'mute' });
    save.onclick = async () => {
      const labels = [...rows.children].map(r => [+r.querySelector('select').value, r.querySelector('input').value.trim()]).filter(l => l[1]);
      const dup = labels.find((l, i) => labels.findIndex(m => m[0] === l[0]) !== i);
      if (dup) { msg.textContent = `「${GCOL[dup[0]][1]}」用了兩次；一個顏色只能對一個標籤`; msg.className = 'err'; return; }
      save.disabled = true; msg.className = 'mute'; msg.textContent = '儲存中…';
      try { await saveBook(b, { name: nm.value.trim() || b.name, color: col.value, labels }); msg.textContent = '已儲存'; renderCalSet(); }
      catch (e) { msg.className = 'err'; msg.textContent = '儲存失敗：' + e.message; }
      finally { save.disabled = false; }
    };
    sec.append(rows, el('div', { className: 'row' }, add, save, msg));
    box.append(sec);
  }
  if (hasBooks()) {
    const nb = el('button', { type: 'button', className: 'ghost small', textContent: '＋ 新增行事曆' });
    nb.onclick = async () => {
      const name = prompt('新行事曆名稱'); if (!name || !name.trim()) return;
      try {
        const c = await gfetch(CAL_API.slice(0, -1), { method: 'POST', json: { summary: name.trim(), timeZone: 'Asia/Taipei', description: '由人脈曆 App 建立' } });
        const op = { s: '行事曆', t: 'append', rows: [[uid('B'), name.trim(), c.id, '7', '[]', String(books().length + 1), nowStr()]] };
        await applyRemote(op); applyLocal(op); saveCacheSoon(); calDrop(); renderCalSet();
      } catch (e) { status('建立失敗：' + e.message, 3000); }
    };
    box.append(el('div', { className: 'row evsec' }, nb));
  }
}
/* ---------- 操作 ---------- */
function calStep(n) {
  calAnim(n);
  if (calSet.view === 'week') { calSel = addDays(calSel, 7 * n); const d = new Date(calSel + 'T12:00:00'); calMonth = new Date(d.getFullYear(), d.getMonth(), 1); }
  else { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + n, 1); calSel = ymd(calMonth); }
  renderCal();
}
$('calPrev').onclick = () => calStep(-1);
$('calNext').onclick = () => calStep(1);
$('calToday').onclick = () => { const d = new Date(); calMonth = new Date(d.getFullYear(), d.getMonth(), 1); calSel = today(); renderCal(); };
$('calAdd').onclick = () => openEvEdit(null);
$('calFab').onclick = () => openEvEdit(null); $('calNew').onclick = () => openEvEdit(null);
$('calSetBtn').onclick = () => { calMode = 'set'; renderCal(); scrollTo(0, 0); };
$('btnCalSet').onclick = () => { calMode = 'set'; show('cal'); };
$('calBooksBtn').onclick = login;
for (const b of document.querySelectorAll('#calViewSw button')) b.onclick = () => { calSet.view = b.dataset.v; saveCalSet(); renderCal(); };
// 在月曆、週列表上左右滑：換月或換週
for (const id of ['calGrid', 'calWeek']) { let x0 = null, y0 = 0; const g = $(id);
  g.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  g.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) calStep(dx < 0 ? 1 : -1); }, { passive: true }); }
// 主分頁左右滑動切換（名片 ↔ 會面 ↔ 行事曆 ↔ 查詢 ↔ 設定）
// 整個畫面（含空白處、標題列、底部分頁列）都可以滑；只有月曆格子、星期列表（換月／換週）、可左右捲動的標籤列、輸入欄位與螢幕最邊緣不算
{ let sx = null, sy = 0, st = 0, dir = 0, sec = null;
  const reset = () => { if (sec) { sec.style.transition = 'transform .18s ease, opacity .18s ease'; sec.style.transform = ''; sec.style.opacity = ''; const x = sec; setTimeout(() => { x.style.transition = ''; }, 200); } sec = null; dir = 0; };
  document.addEventListener('touchstart', e => {
    sx = null; dir = 0;
    if (e.touches.length > 1 || !TABS.includes(view) || (view === 'cal' && calMode !== 'month')) return;
    if (!$('viewer').classList.contains('hide')) return;
    const t = e.touches[0];
    if (t.clientX < 24 || t.clientX > innerWidth - 24) return;
    if (e.target.closest('input,textarea,select,#calGrid,#calWeek,.noswipe,.viewer,.thumbs,pre')) return;
    sx = t.clientX; sy = t.clientY; st = Date.now(); sec = $('v-' + view);
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (sx == null) return;
    const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if (!dir) { if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return; dir = Math.abs(dx) > Math.abs(dy) * 1.5 ? 1 : -1; if (dir < 0) { sx = null; return; } }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const j = TABS.indexOf(view) + (dx < 0 ? 1 : -1), edge = j < 0 || j >= TABS.length;
    sec.style.transform = `translateX(${dx * (edge ? 0.15 : 0.45)}px)`; sec.style.opacity = String(1 - Math.min(Math.abs(dx) / innerWidth, 0.5));
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (sx == null) { reset(); return; }
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    const fast = Date.now() - st < 300 && Math.abs(dx) > 40;
    const ok = dir > 0 && (Math.abs(dx) > innerWidth * 0.25 || fast) && Math.abs(dx) > Math.abs(dy) * 1.5 && !String(getSelection?.() || '');
    const j = TABS.indexOf(view) + (dx < 0 ? 1 : -1);
    if (!ok || j < 0 || j >= TABS.length) { reset(); return; }
    const x = sec; sec = null; x.style.transition = ''; x.style.transform = ''; x.style.opacity = '';
    show(TABS[j]);
  }, { passive: true });
  document.addEventListener('touchcancel', () => { sx = null; reset(); }, { passive: true }); }
/* ---------- 新增行程：拍照或匯入圖片辨識（沿用會面紀錄的文件辨識） ---------- */
async function ceScan(list) {
  const fs = [...(list || [])].slice(0, 8); if (!fs.length) return;
  const st = $('ceScanSt'), pick = $('ceScanPick'); pick.textContent = '';
  if (!AI_URL) { st.textContent = '尚未設定 AI 辨識服務（設定頁）'; return; }
  if (!token) { st.textContent = '請先登入'; return; }
  st.textContent = '辨識中…（約 10–30 秒）';
  try {
    const files = [];
    for (const f of fs) {
      if (/^image\//.test(f.type)) { const p = await loadPhoto(f); files.push({ name: f.name, mediaType: 'image/jpeg', data: p.b64 }); }
      else if (f.type === 'application/pdf') files.push({ name: f.name, mediaType: 'application/pdf', data: await toB64(f) });
    }
    if (!files.length) { st.textContent = '請選圖片或 PDF'; return; }
    const r = await ai('scanDocs', { files, today: today() });
    const ms = (r.meetings || []).filter(m => m.date || m.topic);
    if (!ms.length) { st.textContent = '讀不到日期或主題，請手動填寫'; return; }
    if (ms.length === 1) { ceFill(ms[0]); return; }
    st.textContent = `找到 ${ms.length} 個行程，選一個填入：`;
    for (const m of ms) { const b = el('button', { type: 'button', className: 'lchip', textContent: [m.date, m.time, m.topic].filter(Boolean).join(' ') }); b.onclick = () => ceFill(m); pick.append(b); }
  } catch (e) { st.textContent = e.login ? 'Google 登入已過期，請重新登入' : '辨識失敗：' + e.message; }
}
function ceFill(m) {
  if (m.topic) $('ceTitle').value = m.topic;
  if (m.date) { $('ceSD').value = m.date; $('ceED').value = m.date; }
  if (m.time && /^\d{1,2}:\d{2}/.test(m.time)) {
    $('ceAllDay').checked = false;
    const [h, mi] = m.time.split(':').map(Number), a = new Date(2000, 0, 1, h, mi), b = new Date(a.getTime() + (m.duration_min || 60) * 60000);
    $('ceST').value = hm(a); $('ceET').value = hm(b); if (b.getDate() !== 1 && $('ceSD').value) $('ceED').value = addDays($('ceSD').value, 1);
  } else if (m.date) $('ceAllDay').checked = true;
  if (m.place) $('cePlace').value = m.place;
  for (const p of (m.people || []).filter(p => p.name)) { const k = matchPerson(p.name); if (k !== 'new') cePart(ents.get(k)); else if (!ceNew.some(x => x.name === p.name)) ceNew.push(p); }
  renderCeParts();
  const ppl = (m.people || []).filter(p => p.name).map(p => [p.name, p.title, p.org].filter(Boolean).join(' '));
  const note = [m.summary, ppl.length ? '出席／對象：' + ppl.join('、') : ''].filter(Boolean).join('\n');
  if (note) $('ceNote').value = $('ceNote').value.trim() ? $('ceNote').value + '\n' + note : note;
  // 標題或文件類型有「會」字，且這本行事曆有「會議」或「會面」標籤時，自動選上
  if (!ceColor) { const b = bookOf($('ceBook').value), t = (m.topic || '') + (m.doc_type || ''); const l = b.labels.find(x => /會議/.test(x[1]) && /會議|開會|會勘|研商|說明會/.test(t)) || (ppl.length ? b.labels.find(x => /會面/.test(x[1])) : null); if (l) ceColor = String(l[0]); }
  ceLabels(); ceToggle();
  $('ceScanSt').textContent = '已填入，請核對後存檔' + (m.date ? '' : '（文件上沒有日期）');
  $('ceScanPick').textContent = '';
}
$('ceCam').onchange = e => { ceScan(e.target.files); e.target.value = ''; };
$('cePick').onchange = e => { ceScan(e.target.files); e.target.value = ''; };

/* ================= 介面顏色 ================= */
const THEMES = [
  ['深海藍（預設）', '#173f5f', '#d6782e'], ['青綠（配圖示）', '#2f6f6a', '#c8a27c'], ['莫蘭迪灰綠', '#5f7470', '#b5838d'],
  ['霧藍', '#4a6378', '#c8a27c'], ['酒紅', '#7a3b45', '#c8a27c'], ['石墨', '#3a3f44', '#d6782e'], ['紫灰', '#5e5473', '#a3b18a']
];
let uiTheme = {}; try { uiTheme = JSON.parse(localStorage.getItem('uiTheme') || '{}'); } catch (e) {}
function applyTheme() {
  const r = document.documentElement, t = uiTheme;
  r.classList.remove('dark', 'light'); if (t.mode === 'dark' || t.mode === 'light') r.classList.add(t.mode);
  const dk = t.mode === 'dark' || (t.mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  if (t.brand) r.style.setProperty('--brand', dk ? `color-mix(in srgb, ${t.brand} 70%, #fff)` : t.brand); else r.style.removeProperty('--brand');
  if (t.acc) r.style.setProperty('--acc', t.acc); else r.style.removeProperty('--acc');
  document.querySelector('meta[name=theme-color]').content = t.brand || '#173f5f';
  try { localStorage.setItem('uiTheme', JSON.stringify(t)); } catch (e) {}
  drawThemeUi();
}
function drawThemeUi() {
  const box = $('themeSw'); if (!box) return; box.textContent = '';
  const curB = uiTheme.brand || '#173f5f', curA = uiTheme.acc || '#d6782e';
  for (const [name, b, a] of THEMES) {
    const x = el('button', { type: 'button', className: 'swatch' }, el('i', { style: `--a:${b};--b:${a}` }), name);
    x.setAttribute('aria-pressed', b === curB && a === curA);
    x.onclick = () => { uiTheme.brand = b === '#173f5f' && a === '#d6782e' ? '' : b; uiTheme.acc = b === '#173f5f' && a === '#d6782e' ? '' : a; applyTheme(); };
    box.append(x);
  }
  $('themeBrand').value = curB; $('themeAcc').value = curA;
  for (const r of document.querySelectorAll('input[name=themeMode]')) r.checked = r.value === (uiTheme.mode || 'auto');
}
$('themeBrand').oninput = () => { uiTheme.brand = $('themeBrand').value; applyTheme(); };
$('themeAcc').oninput = () => { uiTheme.acc = $('themeAcc').value; applyTheme(); };
for (const r of document.querySelectorAll('input[name=themeMode]')) r.onchange = () => { uiTheme.mode = r.value === 'auto' ? '' : r.value; applyTheme(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (!uiTheme.mode) applyTheme(); });
applyTheme();

/* ================= 桌機側欄（寬螢幕三欄：選單｜主畫面｜側欄） ================= */
let sideTab = (() => { try { return localStorage.getItem('sideTab') || 'day'; } catch (e) { return 'day'; } })(), sideKey = null, sideQ = '', sideLoading = '';
function setSideTab(t, keep) { sideTab = t; if (!keep) { try { localStorage.setItem('sideTab', t); } catch (e) {} } drawSide(); }
for (const b of document.querySelectorAll('#side [data-st]')) b.onclick = () => { if (b.dataset.st === 'ppl') sideKey = null; setSideTab(b.dataset.st); };
function drawSide(only) {
  if (!sideOn() || !ready || (only && only !== sideTab)) return;
  for (const b of document.querySelectorAll('#side [data-st]')) b.setAttribute('aria-pressed', b.dataset.st === sideTab);
  const box = $('sideBody'); box.textContent = ''; box.className = 'list';
  if (sideTab === 'ppl') sidePpl(box); else if (sideTab === 'meet') sideMeets(box); else sideDay(box);
}
function goCal(fn) { if (view !== 'cal') show('cal'); fn(); }
function sideDay(box) {
  const d = calSel, dt = new Date(d + 'T12:00:00');
  const nav = el('div', { className: 'sideNav' });
  const btn = (t, f, cls) => { const b = el('button', { type: 'button', className: cls || 'ghost', textContent: t }); b.onclick = f; return b; };
  const go = n => { calSel = n ? addDays(calSel, n) : today(); const x = new Date(calSel + 'T12:00:00'); if (view === 'cal' && (calMode === 'month' || deskQ.matches) && monthKey(x) !== monthKey(calMonth)) { calMonth = new Date(x.getFullYear(), x.getMonth(), 1); renderCal(); } else if (view === 'cal') drawCal(); drawSide(); };
  nav.append(btn('‹', () => go(-1)), el('b', { textContent: `${dt.getMonth() + 1} 月 ${dt.getDate()} 日（${WD[dt.getDay()]}）` }), btn('›', () => go(1)), btn('今天', () => go(0)));
  box.append(nav);
  const mk = monthKey(dt);
  if (!calData.has(mk) && token && hasCal() && sideLoading !== mk) { sideLoading = mk; loadMonth(new Date(dt.getFullYear(), dt.getMonth(), 1)).catch(() => {}).finally(() => { sideLoading = ''; drawSide('day'); }); }
  const its = dayList(d, itemsIn(d, d));
  if (!its.length) box.append(el('p', { className: 'mute', textContent: sideLoading === mk ? '讀取中…' : '這天沒有行程。' }));
  for (const x of its) { const r = itemRow(x, d); r.onclick = () => goCal(() => openItem(x)); r.onkeydown = ev => { if (ev.key === 'Enter') r.onclick(); }; box.append(r); }
  box.append(btn('＋ 新增這天的行程', () => goCal(() => openEvEdit(null)), 'sideAdd'));
}
function entLast(e) { return e.meets.reduce((a, m) => (m[1] > a ? m[1] : a), ''); }
function sidePpl(box) {
  if (sideKey && ents.has(sideKey)) { sidePerson(box, ents.get(sideKey)); return; }
  const q = el('input', { type: 'search', placeholder: '找姓名、單位、電話', value: sideQ, className: 'sideQ' });
  const list = el('div', {});
  const fill = () => {
    sideQ = q.value; const s = norm(sideQ), sd = digits(sideQ); list.textContent = '';
    const out = [...ents.values()].filter(e => e.name && (!s || e.text.includes(s) || (sd.length >= 4 && e.phones.some(p => p.includes(sd)))))
      .sort((a, b) => entLast(b).localeCompare(entLast(a)) || b.cards.length - a.cards.length || a.name.localeCompare(b.name, 'zh-Hant')).slice(0, 80);
    if (!out.length) list.append(el('p', { className: 'mute', textContent: '找不到符合的人。' }));
    for (const e of out) { const it = el('div', { className: 'item', role: 'button', tabIndex: 0 }, ico('ppl', 'type'), el('div', {}, el('b', { textContent: e.name }), el('span', { className: 'mute', textContent: e.org })), el('span', { className: 'when', textContent: entLast(e).slice(0, 10) })); it.onclick = () => { sideKey = e.key; drawSide(); }; list.append(it); }
  };
  q.oninput = fill; box.append(q, list); fill();
}
function sidePerson(box, e) {
  const back = el('button', { type: 'button', className: 'ghost', textContent: '‹ 名單' }); back.onclick = () => { sideKey = null; drawSide(); };
  const open = el('button', { type: 'button', textContent: '開啟人物頁' }); open.onclick = () => openPerson(e.key, TABS.includes(view) ? view : 'search');
  box.append(el('div', { className: 'sideNav' }, back, open), el('h3', { className: 'sideName', textContent: e.name }), e.org ? el('div', { className: 'mute', textContent: e.org }) : '');
  const c = [...e.cards].sort((a, b) => String(b[12] || '').localeCompare(String(a[12] || '')))[0];
  const phones = [...new Set([...(e.contact?.phoneNumbers || []).map(p => p.value), ...(c ? String(c[6] || '').split('\n') : [])].map(s => String(s).trim()).filter(Boolean))];
  const mails = [...new Set([...(e.contact?.emailAddresses || []).map(p => p.value), ...(c ? String(c[7] || '').split('\n') : [])].map(s => String(s).trim()).filter(Boolean))];
  for (const p of phones) box.append(el('div', {}, el('a', { href: 'tel:' + p.replace(/[^\d+#,]/g, ''), textContent: '☎ ' + p })));
  for (const m of mails) box.append(el('div', {}, el('a', { href: 'mailto:' + m, textContent: '✉ ' + m })));
  if (c && c[10]) { const img = el('img', { className: 'sideCard', alt: '名片' }); thumb(c[10], img); img.onclick = () => viewFile(c[10], '名片'); box.append(img); }
  const ms = [...e.meets].sort((a, b) => String(b[1]).localeCompare(String(a[1])));
  const now = today(), next = ms.filter(m => String(m[1]).slice(0, 10) >= now).reverse()[0];
  if (next) box.append(el('div', { className: 'f', textContent: '下一次見面' }), meetEl(next));
  const past = ms.filter(m => m !== next).slice(0, 5);
  box.append(el('div', { className: 'f', textContent: past.length ? `會面紀錄（共 ${ms.length} 次，顯示最近 ${past.length} 次）` : '還沒有會面紀錄' }));
  for (const m of past) box.append(meetEl(m));
}
function sideMeets(box) {
  const rows = [...D.meets].sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 30);
  box.append(el('div', { className: 'f', textContent: '最近的會面紀錄' }));
  if (!rows.length) box.append(el('p', { className: 'mute', textContent: '還沒有會面紀錄。' }));
  for (const m of rows) box.append(meetEl(m));
}
/* ================= 桌機版面：側欄開關、右側面板、全版月曆、時間軸週檢視 ================= */
let panWas = false;
function layout() {
  const b = document.body.classList, cal = deskQ.matches && view === 'cal', pan = cal && calMode !== 'month';
  b.toggle('calfull', cal); b.toggle('hasside', sideOn()); b.toggle('panel', pan);
  $('btnSide').setAttribute('aria-pressed', sideOn());
  if (pan && !panWas) { b.add('panin'); setTimeout(() => b.remove('panin'), 320); }
  panWas = pan;
}
function setSide(on) { sidePref = on ? '1' : '0'; try { localStorage.setItem('sideOpen', sidePref); } catch (e) {} layout(); drawSide(); }
$('btnSide').onclick = () => setSide(!sideOn());
const onDesk = () => { layout(); drawSide(); if (view === 'cal') renderCal(); };
deskQ.addEventListener('change', onDesk); wideQ.addEventListener('change', onDesk);
function closePanel() { if (view === 'cal' && calMode !== 'month') { calMode = 'month'; renderCal(); } }
$('calPanX').onclick = closePanel;
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !deskQ.matches || !$('viewer').classList.contains('hide')) return;
  if (calMode === 'edit' && $('ceTitle').value.trim()) return; // 已經在填表單，不要一按就關掉
  closePanel();
});
// 面板裡點參加者：側欄顯示那個人的名片，月曆留在原處
function sideShow(k) { sideKey = k; calMode = 'month'; if (!sideOn()) setSide(true); setSideTab('ppl', true); renderCal(); }
// 換月、換週的滑入動畫
function calAnim(n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const id of ['calGrid', 'calWeek']) { const g = $(id); g.classList.remove('mInL', 'mInR'); void g.offsetWidth; g.classList.add(n > 0 ? 'mInL' : 'mInR'); setTimeout(() => g.classList.remove('mInL', 'mInR'), 260); }
}
// 每週放得下幾列行程（依視窗高度）
let calLn = 0;
function calLanes(weeks) {
  const h = $('calGrid').clientHeight; if (h < 120) return calLn || 4;
  return calLn = Math.max(1, Math.min(14, Math.floor(((h - 24) / weeks - 30 - 16) / 23)));
}
{ let t = 0, last = 0; new ResizeObserver(() => { const h = $('calGrid').clientHeight; if (!deskQ.matches || view !== 'cal' || calSet.view !== 'month' || h < 120 || Math.abs(h - last) < 4) return; last = h; clearTimeout(t); t = setTimeout(drawMonth, 60); }).observe($('calGrid')); }
// 桌機點日期：選取那天；再點一次新增行程；新增表單開著時，改表單日期
function deskPick(d, dt, mon) {
  const again = calSel === d && calMode === 'month'; calSel = d;
  if (calMode === 'edit' && !calEditing) { $('ceSD').value = d; $('ceED').value = d; drawMonth(); return; }
  if (again) { openEvEdit(null); return; }
  if (calMode === 'detail') calMode = 'month';
  if (dt.getMonth() !== mon) { calMonth = new Date(dt.getFullYear(), dt.getMonth(), 1); calAnim(dt < new Date(dt.getFullYear(), mon, 1) ? -1 : 1); }
  if (sideTab === 'day' || sideKey == null) drawSide('day');
  renderCal();
}
const HPX = 48, mins = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
let twKey = '', twTop = 0;
function drawTimeWeek() {
  const [a, b] = weekOf(calSel), td = today(), items = itemsIn(a, b), box = $('calWeek');
  const da = new Date(a + 'T12:00:00'), db = new Date(b + 'T12:00:00');
  $('calTitle').textContent = `${da.getFullYear()} 年 ${da.getMonth() + 1} 月 ${da.getDate()} 日 – ${da.getMonth() === db.getMonth() ? '' : db.getMonth() + 1 + ' 月 '}${db.getDate()} 日`;
  const old = box.querySelector('.tgsc'); if (old && twKey === a) twTop = old.scrollTop;
  box.textContent = ''; box.classList.add('tg');
  const reds = new Set(items.filter(x => x.k === 'hol').flatMap(x => { const o = []; for (let d = x.sd; d <= x.ed; d = addDays(d, 1)) o.push(d); return o; }));
  const head = el('div', { className: 'tghead' }, el('span', {}));
  for (let i = 0; i < 7; i++) {
    const d = addDays(a, i), w = new Date(d + 'T12:00:00').getDay();
    const h = el('button', { type: 'button', className: 'tgd' + (reds.has(d) || w === 0 ? ' red' : w === 6 ? ' sat' : '') + (d === td ? ' today' : '') }, el('span', { textContent: '週' + WD[w] }), el('b', { textContent: +d.slice(8) }));
    h.setAttribute('aria-selected', d === calSel); h.onclick = () => { calSel = d; drawTimeWeek(); }; head.append(h);
  }
  // 整天與跨日：上方的色帶
  const all = el('div', { className: 'tgall' }, el('span', { className: 'tgl', textContent: '全天' })), lanes = [];
  for (const x of items.filter(isSpan).sort((p, q) => p.sd.localeCompare(q.sd) || q.ed.localeCompare(p.ed))) {
    const c0 = Math.max(0, dayDiff(a, x.sd)), c1 = Math.min(6, dayDiff(a, x.ed));
    let L = 0; while (lanes[L]?.slice(c0, c1 + 1).some(Boolean)) L++;
    lanes[L] = lanes[L] || new Array(7).fill(false); for (let c = c0; c <= c1; c++) lanes[L][c] = true;
    const bar = el('div', { className: 'cbar solid' + (x.sd < a ? ' cont' : '') + (x.ed > b ? ' more' : '') + (x.k === 'tmp' ? ' tmp' : ''), title: itemTitle(x) }, el('span', { className: 't', textContent: itemTitle(x) }));
    bar.style.gridColumn = `${c0 + 2} / span ${c1 - c0 + 1}`; bar.style.gridRow = String(L + 1); bar.style.setProperty('--c', itemColor(x));
    bar.onclick = () => openItem(x); all.append(bar);
  }
  // 時間軸
  const sc = el('div', { className: 'tgsc' }), body = el('div', { className: 'tgbody' }); body.style.height = HPX * 24 + 'px';
  const hrs = el('div', { className: 'tghrs' }); for (let h = 1; h < 24; h++) { const n = el('span', { textContent: h }); n.style.top = h * HPX + 'px'; hrs.append(n); }
  body.append(hrs);
  for (let i = 0; i < 7; i++) {
    const d = addDays(a, i), col = el('div', { className: 'tgcol' + (d === td ? ' now' : '') });
    col.onclick = ev => { const m = Math.max(0, Math.min(46, Math.floor((ev.clientY - col.getBoundingClientRect().top) / HPX * 2))); newAt(d, m * 30); };
    const evs = items.filter(x => !isSpan(x) && x.sd === d).map(x => { const s = mins(timeKey(x, d)); const e = x.ev ? mins(x.ev.et) : s + (+x.row[7] || 60); return { x, s, e: Math.max(e, s + 30) }; }).sort((p, q) => p.s - q.s || q.e - p.e);
    // 時間重疊的並排
    let grp = [], end = -1; const flush = () => { const n = Math.max(0, ...grp.map(g => g.c)) + 1; for (const g of grp) g.n = n; grp = []; };
    for (const g of evs) { if (g.s >= end) { flush(); end = -1; } let c = 0; while (grp.some(o => o.c === c && o.e > g.s)) c++; g.c = c; grp.push(g); end = Math.max(end, g.e); } flush();
    for (const g of evs) {
      const place = g.x.ev?.location || g.x.row?.[2] || '';
      const c = el('div', { className: 'tgev' + (g.x.k === 'tmp' ? ' tmp' : ''), title: itemTitle(g.x) }, el('b', { textContent: itemTitle(g.x) }), el('span', { textContent: `${timeKey(g.x, d)}${g.x.ev ? '–' + g.x.ev.et : ''}` }), place ? el('span', { textContent: place }) : null);
      c.style.cssText = `top:${g.s / 60 * HPX}px;height:${(g.e - g.s) / 60 * HPX - 2}px;left:${g.c / g.n * 100}%;width:calc(${100 / g.n}% - 4px)`; c.style.setProperty('--c', itemColor(g.x));
      c.onclick = ev => { ev.stopPropagation(); openItem(g.x); }; col.append(c);
    }
    body.append(col);
  }
  sc.append(body); box.append(head, all, sc);
  if (td >= a && td <= b) { const l = el('div', { className: 'tgnow', id: 'tgNow' }, el('span', {})); body.append(l); nowLine(); }
  if (twKey !== a) { twKey = a; twTop = (td >= a && td <= b ? Math.max(0, Math.min(new Date().getHours() - 2, 8)) : 8) * HPX - 8; }
  sc.scrollTop = twTop; box.style.setProperty('--sbw', sc.offsetWidth - sc.clientWidth + 'px');
  drawSide('day');
}
function nowLine() { const l = $('tgNow'); if (!l) return; const n = new Date(); l.style.top = (n.getHours() + n.getMinutes() / 60) * HPX + 'px'; l.firstChild.textContent = nowHM(); }
setInterval(nowLine, 30000);
function newAt(d, m) {
  calSel = d; openEvEdit(null); if (calMode !== 'edit') return;
  $('ceAllDay').checked = false; $('ceST').value = pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
  const e = Math.min(m + 60, 1439); $('ceET').value = pad2(Math.floor(e / 60)) + ':' + pad2(e % 60); ceToggle();
}

/* ================= 開始 ================= */
async function boot() {
  if (!CLIENT_ID) { show('setup'); return; }
  const s = el('script', { src: 'https://accounts.google.com/gsi/client', async: true }); s.onload = initGis;
  s.onerror = () => { $('err').textContent = '無法載入 Google 登入，請確認網路。'; };
  document.head.append(s);
  // 中斷的辨識、上傳改回待處理
  for (const p of await DB.all('photos')) if (p.status === 'scanning') { p.status = 'pending'; await DB.put('photos', p); }
  for (const i of await DB.all('items')) {
    if (i.status === 'saving') { i.status = 'queued'; await DB.put('items', i); }
    if (i.status === 'scan-run') { i.status = 'scan-wait'; await DB.put('items', i); }
  }
  let ad = NEW_ID; try { ad = localStorage.getItem('activeDraft') || NEW_ID; } catch (e) {}
  await useDraft(ad);
  loadToken();
  if (token || everLoggedIn()) start(); else show('signin');
}
boot();
// 自動更新：有新版時，新的 service worker 接手後重新載入畫面（正在編輯就等回到一般畫面再套用）
const busyNow = () => pEditing || cvEditing || gEditing || ['review', 'meet', 'docs'].includes(view);
function applyUpdate() { if (updReady && !reloading && !busyNow()) { reloading = true; location.reload(); } }
if ('serviceWorker' in navigator) addEventListener('load', async () => {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return;
    updReady = true;
    if (busyNow()) status('已下載新版，編輯完成後會自動套用', 4000); else applyUpdate();
  });
  try { swReg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); swReg.update(); } catch (e) {}
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { swReg?.update().catch(() => {}); applyUpdate(); } });
}
