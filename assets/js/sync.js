/* =========================================================
   MessMate — Google Sheet sync, CSV, backup
   ========================================================= */

let syncTimer = null;
let syncing = false;

function sheetUrl() { return (DB.settings.sheetUrl || '').trim(); }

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
  syncTimer = setTimeout(() => syncNow(true), 2200);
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
    members, deposits, meals, expenses, monthly, manager, daily
  };
}

/* ---------- sync ---------- */
async function syncNow(silent) {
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
    saveDB(true);
    updateSyncDot();
    if (!silent) toast(result.verified ? 'Google Sheet এ সিঙ্ক হয়েছে' : 'শিটে পাঠানো হয়েছে');
    if (UI.view === 'settings') render();
  } catch (err) {
    DB.meta.syncStatus = 'err';
    saveDB(true);
    updateSyncDot();
    if (!silent) toast('সিঙ্ক ব্যর্থ: ' + (err.message || 'নেটওয়ার্ক সমস্যা'), 'err');
    else console.warn('sync failed', err);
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
    return { verified: false };
  }

  let data = null;
  try { data = JSON.parse(text); } catch (e) { data = null; }

  if (data && data.ok === true) return { verified: true, data };
  if (data && data.ok === false) throw new Error(data.error || 'শিট সার্ভার সমস্যা');
  throw new Error('শিট থেকে সঠিক উত্তর আসেনি — ডিপ্লয়মেন্টে access "Anyone" আছে কি না দেখুন');
}

/* ---------- connection test (JSONP first, fetch fallback) ---------- */
function jsonpPing(url, token) {
  return new Promise(function (resolve, reject) {
    const cb = '__mmPing' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const s = document.createElement('script');
    let done = false;
    const timer = setTimeout(function () { finish(new Error('সময় শেষ হয়েছে')); }, 12000);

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
    s.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'action=ping&token=' +
      encodeURIComponent(token || '') + '&callback=' + cb + '&_=' + Date.now();
    document.head.appendChild(s);
  });
}

async function fetchPing(url, token) {
  const sep = url.indexOf('?') >= 0 ? '&' : '?';
  const res = await fetch(url + sep + 'action=ping&token=' + encodeURIComponent(token || ''), {
    method: 'GET', redirect: 'follow'
  });
  return JSON.parse(await res.text());
}

async function testConnection() {
  const url = sheetUrl();
  if (!url) { toast('আগে Google Sheet URL দিন', 'err'); return; }
  setSyncBusy(true);
  try {
    let data;
    try { data = await jsonpPing(url, DB.settings.sheetToken); }
    catch (e) { data = await fetchPing(url, DB.settings.sheetToken); }

    if (data && data.ok) toast('কানেকশন ঠিক আছে');
    else throw new Error((data && data.error) || 'ভুল উত্তর');
  } catch (err) {
    toast('কানেকশন ব্যর্থ: ' + (err.message || 'URL ঠিক আছে কি না দেখুন'), 'err');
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
  DB = defaults();
  DB.settings = keep;
  saveDB();
  closeSheet();
  render();
  toast('সব ডেটা মুছে ফেলা হয়েছে');
}

function loadDemo() {
  const keep = { ...DB.settings };
  DB = defaults();
  DB.settings = keep;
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
  if (meta) meta.setAttribute('content', DB.settings.theme === 'light' ? '#f4f6fb' : '#080c14');
}
