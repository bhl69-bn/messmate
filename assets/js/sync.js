/* =========================================================
   MessMate — Google Sheet sync, CSV, backup
   ========================================================= */

let syncTimer = null;
let syncing = false;
const SYNC_VERSION = '2.0';

function sheetUrl() { return normalizeSheetUrl(DB.settings.sheetUrl || ''); }

function setSyncBusy(on) {
  const b = $('#syncBtn');
  if (b) b.classList.toggle('is-busy', !!on);
}

function updateSyncDot() {
  const dot = $('#syncDot');
  if (!dot) return;
  let cls = 'off';
  if (sheetUrl()) {
    if (DB.meta.syncStatus === 'err') cls = 'err';
    else if (DB.meta.lastSync) cls = 'ok';
  }
  dot.className = 'sync-dot ' + cls;
}

function scheduleSync() {
  if (!DB.settings.autoSync) return;
  if (!sheetUrl()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => pushNow(true), 2200);
}

/* ---------- raw snapshot (দুই ডিভাইসের মধ্যে বিনিময়ের জন্য) ---------- */
function rawSnapshot() {
  return {
    messName: DB.settings.messName || '',
    userName: DB.settings.userName || '',
    settingsU: num(DB.meta.settingsU),
    members: (DB.members || []).map(m => ({
      id: m.id, name: m.name || '', active: m.active !== false, u: recU(m)
    })),
    deposits: DB.deposits.map(d => ({
      id: d.id, date: d.date, memberId: d.member || '',
      amount: round2(num(d.amount)), method: d.method || '', note: d.note || '', u: recU(d)
    })),
    meals: DB.meals.map(m => ({
      id: m.id, date: m.date, memberId: m.member || '',
      b: num(m.b), l: num(m.l), d: num(m.d), g: num(m.g), u: recU(m)
    })),
    expenses: DB.expenses.map(e => ({
      id: e.id, date: e.date, amount: round2(num(e.amount)),
      cat: e.cat || 'other', note: e.note || '', u: recU(e)
    })),
    months: Object.keys(DB.months || {}).map(mk => {
      const c = DB.months[mk] || {};
      return {
        month: mk,
        mode: c.mode === 'manual' ? 'manual' : 'auto',
        messBazar: num(c.messBazar),
        messMeals: num(c.messMeals),
        rate: num(c.rate),
        u: num(c.u)
      };
    }).filter(m => m.u > 0),
    deleted: (DB.deleted || []).map(t => ({ k: t.k, id: t.id, u: num(t.u) }))
  };
}

/* ---------- payload ---------- */
function buildPayload() {
  const months = allMonths();
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

  const deposits = DB.deposits.slice().sort(byDate).map(d => ({
    date: d.date,
    member: d.member ? memberName(d.member) : '',
    amount: round2(num(d.amount)),
    method: d.method || '',
    note: d.note || ''
  }));

  const meals = DB.meals.slice().sort(byDate).map(m => ({
    date: m.date,
    member: m.member ? memberName(m.member) : '',
    breakfast: round2(num(m.b)),
    lunch: round2(num(m.l)),
    dinner: round2(num(m.d)),
    guest: round2(num(m.g)),
    total: mealTotal(m)
  }));

  const expenses = DB.expenses.slice().sort(byDate).map(e => ({
    date: e.date,
    amount: round2(num(e.amount)),
    category: (CAT_MAP[e.cat] || CAT_MAP.other).name,
    note: e.note || ''
  }));

  const members = (DB.members || []).map(m => ({ name: m.name }));

  const monthly = [];
  const daily = [];
  const manager = [];

  months.forEach(mk => {
    const m = computeMonth(mk);
    monthly.push({
      month: mk,
      label: monthLabel(mk, true),
      rateMode: m.mode,
      messBazar: m.messBazar,
      messMeals: m.messMeals,
      rate: m.rate,
      meals: m.myMeals,
      mealCost: m.mealCost,
      deposit: m.depositTotal,
      other: m.otherTotal,
      totalExpense: m.totalExpense,
      balance: m.balance
    });

    const cm = computeMess(mk);
    cm.list.forEach(p => {
      manager.push({
        month: mk,
        member: p.name,
        meals: p.meals,
        rate: cm.rate,
        mealCost: p.mealCost,
        deposit: p.deposit,
        balance: p.balance
      });
    });

    const dim = daysInMonth(mk);
    const mealMap = {}, depMap = {}, expMap = {};
    DB.meals.forEach(x => { if (mkOf(x.date) === mk && !x.member) mealMap[x.date] = x; });
    DB.deposits.forEach(x => { if (mkOf(x.date) === mk && !x.member) depMap[x.date] = (depMap[x.date] || 0) + num(x.amount); });
    DB.expenses.forEach(x => { if (mkOf(x.date) === mk) expMap[x.date] = (expMap[x.date] || 0) + num(x.amount); });

    let run = 0;
    for (let day = 1; day <= dim; day++) {
      const date = mk + '-' + String(day).padStart(2, '0');
      const e = mealMap[date];
      const b = e ? round2(num(e.b)) : 0;
      const l = e ? round2(num(e.l)) : 0;
      const d = e ? round2(num(e.d)) : 0;
      const g = e ? round2(num(e.g)) : 0;
      const dm = round2(b + l + d + g);
      const mealCost = round2(dm * m.rate);
      const other = round2(expMap[date] || 0);
      const deposit = round2(depMap[date] || 0);
      run = round2(run + deposit - mealCost - other);
      daily.push({
        date, breakfast: b, lunch: l, dinner: d, guest: g, meals: dm,
        rate: m.rate, mealCost, other, deposit, balance: run
      });
    }
  });

  return {
    app: 'MessMate',
    version: 2,
    token: DB.settings.sheetToken || '',
    messName: DB.settings.messName || '',
    generatedAt: new Date().toISOString(),
    members, deposits, meals, expenses, monthly, manager, daily,
    data: rawSnapshot()
  };
}

/* ---------- push only (এক দিক: এই ডিভাইস → শিট) ---------- */
async function pushNow(silent) {
  const url = sheetUrl();
  if (!url) {
    if (!silent) toast('আগে সেটিংসে Google Sheet URL দিন', 'err');
    return;
  }
  if (syncing) return;

  syncing = true;
  setSyncBusy(true);
  try {
    const result = await postSnapshot(url, buildPayload());
    DB.meta.lastSync = Date.now();
    DB.meta.syncStatus = 'ok';
    pruneTombstones();
    saveDB(true);
    updateSyncDot();
    if (!silent) toast(result.verified ? 'Google Sheet এ পাঠানো হয়েছে' : 'শিটে পাঠানো হয়েছে — Google Sheet খুলে দেখুন');
    if (UI.view === 'settings') render();
  } catch (err) {
    DB.meta.syncStatus = 'err';
    saveDB(true);
    updateSyncDot();
    if (!silent) toast('সিঙ্ক ব্যর্থ: ' + (err.message || 'নেটওয়ার্ক সমস্যা'), 'err');
    else console.warn('push failed', err);
  } finally {
    syncing = false;
    setSyncBusy(false);
  }
}

/* ---------- full sync (শিট → এই ডিভাইস → শিট) ---------- */
async function syncNow(silent) {
  const url = sheetUrl();
  if (!url) {
    if (!silent) toast('আগে সেটিংসে Google Sheet URL দিন', 'err');
    return;
  }
  if (syncing) return;

  syncing = true;
  setSyncBusy(true);
  let merged = 0;
  let pullOk = false;
  let oldScript = false;
  let pullErr = null;

  try {
    let remote = null;
    try {
      remote = await pullSnapshot(url);
    } catch (e) {
      pullErr = e;
    }

    if (remote && remote.ok) {
      if (!remote.data) {
        oldScript = true;
      } else {
        pullOk = true;
        merged = mergeSnapshot(remote.data);
        pruneTombstones();
        DB.meta.lastPull = Date.now();
        if (merged) saveDB(true);
        if (merged) {
          applyTheme();
          updateBrand();
          render();
        }
      }
    }

    /* এই ডিভাইসের নতুন ডেটাও শিটে তুলে দিই */
    const result = await postSnapshot(url, buildPayload());
    DB.meta.lastSync = Date.now();
    DB.meta.syncStatus = pullOk ? 'ok' : 'warn';
    saveDB(true);
    updateSyncDot();

    if (UI.view === 'settings') render();

    if (!silent) {
      if (oldScript) {
        toast('স্ক্রিপ্ট পুরোনো — নতুন Code.gs দিয়ে আবার Deploy করুন', 'err');
        openSyncHelp();
      } else if (merged) {
        toast('সিঙ্ক হয়েছে · ' + fmt(merged) + 'টি আপডেট এসেছে');
      } else if (!result.verified) {
        toast('শিটে পাঠানো হয়েছে — Google Sheet খুলে দেখুন');
      } else {
        toast('সব ডেটা মিলে গেছে');
      }
    } else if (oldScript) {
      console.warn('Sheet script is older than ' + SYNC_VERSION);
    }
  } catch (err) {
    DB.meta.syncStatus = 'err';
    saveDB(true);
    updateSyncDot();
    if (UI.view === 'settings') render();
    if (!silent) {
      const msg = (err && err.message && err.message !== 'Failed to fetch')
        ? err.message
        : 'নেটওয়ার্ক বা অ্যাক্সেস সমস্যা — সেটিংসে টেস্ট চাপুন';
      toast('সিঙ্ক ব্যর্থ: ' + msg, 'err');
    } else {
      console.warn('sync failed', err);
    }
  } finally {
    syncing = false;
    setSyncBusy(false);
  }
}

async function postSnapshot(url, payload) {
  const body = JSON.stringify(payload);
  const headers = { 'Content-Type': 'text/plain;charset=utf-8' };

  let text = '';
  try {
    const res = await fetch(url, { method: 'POST', headers, body, redirect: 'follow' });
    text = await res.text();
  } catch (err) {
    // ব্রাউজার রেসপন্স পড়তে দিল না (CORS) — তবুও ডেটা পৌঁছে দিই।
    await fetch(url, { method: 'POST', mode: 'no-cors', headers, body });
    // JSONP দিয়ে যাচাই করি ডেটা সত্যিই পৌঁছেছে কি না
    let verified = false;
    try {
      const p = await jsonpPing(url, DB.settings.sheetToken, 7000);
      verified = !!(p && p.ok);
    } catch (e) { verified = false; }
    return { verified };
  }

  let data = null;
  try { data = JSON.parse(text); } catch (e) { data = null; }

  if (data && data.ok === true) return { verified: true, data };
  if (data && data.ok === false) throw new Error(data.error || 'শিট সার্ভার সমস্যা');
  throw new Error('শিট থেকে সঠিক উত্তর আসেনি — Apps Script-এ Access "Anyone" আছে কি না দেখুন');
}

/* ---------- URL helpers ---------- */
function normalizeSheetUrl(u) {
  let s = String(u == null ? '' : u).trim();
  s = s.replace(/^["'<]+|["'>]+$/g, '');
  s = s.replace(/[\u200B-\u200D\uFEFF]/g, '');
  const m = s.match(/^(https:\/\/script\.google\.com(?:\/a\/[^/]+)?\/macros\/s\/[A-Za-z0-9_-]+\/)(exec|dev)(?:[?#].*)?$/);
  if (m) return m[1] + m[2];
  return s;
}

function checkSheetUrl(url) {
  if (/\/dev\/?$/.test(url)) {
    throw new Error('/dev লিংক কাজ করবে না — /exec লিংক দিন');
  }
  if (!/^https:\/\/script\.google\.com(?:\/a\/[^/]+)?\/macros\/s\/[^/]+\/exec$/.test(url)) {
    throw new Error('URL-টা ঠিক দেখাচ্ছে না — …/macros/s/…/exec ফরম্যাটে দিন');
  }
}

/* ---------- data transfer ---------- */
/* Apps Script CORS হেডার দেয় না, তাই পড়ার পথ JSONP */
function jsonpCall(src, timeoutMs) {
  return new Promise(function (resolve, reject) {
    const cb = '__mmCb' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const s = document.createElement('script');
    let done = false;
    const timer = setTimeout(function () { finish(new Error('সময় শেষ হয়েছে')); }, timeoutMs || 10000);

    function finish(err, data) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { delete window[cb]; } catch (e) { window[cb] = undefined; }
      if (s.parentNode) s.parentNode.removeChild(s);
      if (err) reject(err); else resolve(data);
    }

    window[cb] = function (data) { finish(null, data); };
    s.onerror = function () { finish(new Error('স্ক্রিপ্ট লোড হয়নি')); };
    s.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + cb;
    document.head.appendChild(s);
  });
}

async function fetchJSON(url, timeoutMs) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || 15000) : null;
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
    return JSON.parse(await res.text());
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function pullSnapshot(url) {
  const sep = url.indexOf('?') >= 0 ? '&' : '?';
  const q = sep + 'action=pull&token=' + encodeURIComponent(DB.settings.sheetToken || '') + '&_=' + Date.now();
  return jsonpCall(url + q, 20000).catch(() => fetchJSON(url + q, 20000));
}

function jsonpPing(url, token, timeoutMs) {
  const sep = url.indexOf('?') >= 0 ? '&' : '?';
  return jsonpCall(url + sep + 'action=ping&token=' + encodeURIComponent(token || '') + '&_=' + Date.now(), timeoutMs || 10000);
}

async function fetchPing(url, token, timeoutMs) {
  const sep = url.indexOf('?') >= 0 ? '&' : '?';
  return fetchJSON(url + sep + 'action=ping&token=' + encodeURIComponent(token || ''), timeoutMs || 10000);
}

async function probeReachable(url) {
  try {
    await fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'action=ping&probe=' + Date.now(), {
      method: 'GET', mode: 'no-cors', cache: 'no-store'
    });
    return true;
  } catch (e) { return false; }
}

async function testConnection() {
  const url = normalizeSheetUrl(sheetUrl());
  if (!url) { toast('আগে Google Sheet URL দিন', 'err'); return; }

  if (url !== DB.settings.sheetUrl) {
    DB.settings.sheetUrl = url;
    saveDB(true);
  }

  setSyncBusy(true);
  try {
    checkSheetUrl(url);

    let data = null;
    try {
      data = await jsonpPing(url, DB.settings.sheetToken, 9000);
    } catch (e) {
      data = await fetchPing(url, DB.settings.sheetToken, 9000);
    }

    if (data && data.ok) {
      DB.meta.syncStatus = 'ok';
      saveDB(true);
      updateSyncDot();
      if (UI.view === 'settings') render();
      if (!data.version || data.version !== SYNC_VERSION) {
        toast('কানেকশন আছে, তবে স্ক্রিপ্ট পুরোনো — নতুন Code.gs দিয়ে আবার Deploy করুন', 'err');
      } else {
        toast('কানেকশন ঠিক আছে');
        if (typeof closeSheet === 'function' && document.querySelector('.sheet-title') &&
            document.querySelector('.sheet-title').textContent.indexOf('টেস্ট ব্যর্থ') === 0) closeSheet();
      }
    } else {
      throw new Error((data && data.error) || 'ভুল উত্তর');
    }
  } catch (err) {
    const reachable = await probeReachable(url);
    const msg = reachable
      ? 'স্ক্রিপ্টে পৌঁছানো যাচ্ছে, কিন্তু উত্তর পড়া যাচ্ছে না — Apps Script → Deploy → Access: Anyone করে নতুন version দিন'
      : 'স্ক্রিপ্টে পৌঁছানো যাচ্ছে না — লিংক আর ইন্টারনেট দেখুন';
    toast('কানেকশন ব্যর্থ: ' + (err.message && err.message !== 'Failed to fetch' ? err.message : msg), 'err');
    openSyncHelp();
  } finally {
    setSyncBusy(false);
  }
}

/* ---------- export ---------- */
function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportCSV() {
  const rows = [['ধরন', 'তারিখ', 'টাকা', 'বিবরণ', 'নোট', 'সদস্য']];

  DB.deposits.forEach(d => rows.push(['জমা', d.date, round2(num(d.amount)), d.method || '', d.note || '', d.member ? memberName(d.member) : '']));
  DB.expenses.forEach(e => rows.push(['খরচ', e.date, round2(num(e.amount)), (CAT_MAP[e.cat] || CAT_MAP.other).name, e.note || '', '']));
  DB.meals.forEach(m => rows.push([
    'মিল', m.date, mealTotal(m),
    'সকাল ' + fmtEn(m.b) + ' / দুপুর ' + fmtEn(m.l) + ' / রাত ' + fmtEn(m.d) + ' / অতিথি ' + fmtEn(m.g), '',
    m.member ? memberName(m.member) : ''
  ]));

  const head = rows.shift();
  rows.sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
  const csv = '\uFEFF' + [head].concat(rows).map(r => r.map(csvCell).join(',')).join('\r\n');
  download('messmate-' + todayISO() + '.csv', csv, 'text/csv;charset=utf-8');
  toast('CSV ডাউনলোড হয়েছে');
}

function exportBackup() {
  download('messmate-backup-' + todayISO() + '.json', JSON.stringify(DB, null, 2), 'application/json');
  toast('ব্যাকআপ ডাউনলোড হয়েছে');
}

function importBackup() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'application/json,.json';
  inp.onchange = () => {
    const file = inp.files && inp.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== 'object' || (!Array.isArray(data.deposits) && !Array.isArray(data.meals) && !Array.isArray(data.expenses))) {
          throw new Error('ফাইলটি MessMate ব্যাকআপ নয়');
        }
        const base = defaults();
        DB = {
          ...base, ...data,
          settings: { ...base.settings, ...(data.settings || {}) },
          meta: { ...base.meta, ...(data.meta || {}) },
          members: Array.isArray(data.members) ? data.members : [],
          deposits: Array.isArray(data.deposits) ? data.deposits : [],
          meals: Array.isArray(data.meals) ? data.meals : [],
          expenses: Array.isArray(data.expenses) ? data.expenses : [],
          months: data.months && typeof data.months === 'object' ? data.months : {}
        };
        saveDB();
        applyTheme();
        render();
        toast('ব্যাকআপ রিস্টোর হয়েছে');
      } catch (err) {
        toast('রিস্টোর ব্যর্থ: ' + err.message, 'err');
      }
    };
    reader.readAsText(file);
  };
  inp.click();
}

function clearAllData() {
  const keep = { ...DB.settings };
  const old = { members: DB.members, deposits: DB.deposits, meals: DB.meals, expenses: DB.expenses };
  const oldMeta = { ...DB.meta };
  DB = defaults();
  DB.settings = keep;
  DB.meta = { ...oldMeta, settingsU: Date.now() };
  SYNC_KINDS.forEach(k => (old[k] || []).forEach(r => addTombstone(k, r.id)));
  saveDB();
  closeSheet();
  render();
  toast('সব ডেটা মুছে ফেলা হয়েছে');
}

function loadDemo() {
  const keep = { ...DB.settings };
  const old = { members: DB.members, deposits: DB.deposits, meals: DB.meals, expenses: DB.expenses };
  DB = defaults();
  DB.settings = keep;
  SYNC_KINDS.forEach(k => (old[k] || []).forEach(r => addTombstone(k, r.id)));
  seedDemo();
  closeSheet();
  UI.month = addMonths(nowMonth(), -1);
  UI.view = 'home';
  render();
  toast('ডেমো ডেটা লোড হয়েছে');
}

function applyTheme() {
  document.documentElement.dataset.theme = DB.settings.theme === 'light' ? 'light' : 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', DB.settings.theme === 'light' ? '#faf7f3' : '#0e0c0a');
}
