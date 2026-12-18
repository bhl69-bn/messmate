/* =========================================================
   MessMate — core: icons, constants, helpers, store, math
   ========================================================= */

/* ---------- icons (stroke, 24x24) ---------- */
const ICON_PATHS = {
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 13h.01"/>',
  bowl: '<path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M2 19h20"/><path d="M8 7c0-1.4 1-1.9 1-3M12 7c0-1.4 1-1.9 1-3M16 7c0-1.4 1-1.9 1-3"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2Z"/><path d="M9 8h6M9 12h6"/>',
  chart: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l7 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
  upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M4 3h16"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  upRight: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  downLeft: '<path d="M17 7 7 17"/><path d="M16 17H7V8"/>',
  sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 3v18"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M10 21v-3h4v3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><path d="M12 20h.01"/>',
  bus: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M3 10h18"/><path d="M7 20v-4M17 20v-4"/><path d="M7 16h.01M17 16h.01"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M17 9h2a2 2 0 0 1 0 4h-2"/><path d="M4 21h13"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  pill: '<path d="m10.5 20.5-7-7a4.95 4.95 0 0 1 7-7l7 7a4.95 4.95 0 0 1-7 7Z"/><path d="m7 14 7-7"/>',
  bag: '<path d="M6 7h12l1 14H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  sparkle: '<path d="m12 3 1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9Z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M3 21v-5h5"/><path d="M21 3v5h-5"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/>'
};

function ic(name, cls) {
  return '<svg' + (cls ? ' class="' + cls + '"' : '') +
    ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"' +
    ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICON_PATHS[name] || '') + '</svg>';
}

/* ---------- constants ---------- */
const MONTHS_BN = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const MONTHS_SHORT = ['জানু','ফেব','মার্চ','এপ্রি','মে','জুন','জুল','আগ','সেপ','অক্টো','নভে','ডিস'];
const WD_BN = ['রবি','সোম','মঙ্গল','বুধ','বৃহ','শুক্র','শনি'];
const WD_SHORT = ['শনি','রবি','সোম','মঙ্গল','বুধ','বৃহ','শুক্র'];

const CATS = [
  { id: 'rent',      name: 'ঘর ভাড়া',    icon: 'building' },
  { id: 'utility',   name: 'বিদ্যুৎ/পানি', icon: 'bolt' },
  { id: 'internet',  name: 'ইন্টারনেট',   icon: 'wifi' },
  { id: 'transport', name: 'যাতায়াত',     icon: 'bus' },
  { id: 'mobile',    name: 'মোবাইল',      icon: 'phone' },
  { id: 'outside',   name: 'বাইরে খাওয়া', icon: 'coffee' },
  { id: 'study',     name: 'পড়াশোনা',    icon: 'book' },
  { id: 'health',    name: 'ওষুধ',        icon: 'pill' },
  { id: 'shopping',  name: 'শপিং',        icon: 'bag' },
  { id: 'other',     name: 'অন্যান্য',    icon: 'dots' }
];
const CAT_MAP = Object.fromEntries(CATS.map(c => [c.id, c]));

const METHODS = ['ক্যাশ', 'বিকাশ', 'নগদ', 'রকেট', 'ব্যাংক', 'অন্যান্য'];

/* ---------- tiny helpers ---------- */
const $  = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const num = v => {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, ''));
  return isFinite(n) ? n : 0;
};
const round2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

/* ---------- Bangla numerals ---------- */
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function bnNum(v) {
  return String(v == null ? '' : v).replace(/[0-9]/g, d => BN_DIGITS[Number(d)]);
}
function digitsOn() {
  return !!(typeof DB !== 'undefined' && DB && DB.settings && DB.settings.bnDigits);
}
const dn = v => digitsOn() ? bnNum(v) : String(v == null ? '' : v);

/* English digits only — used for CSV and Google Sheet payloads */
function fmtEn(n) {
  const v = round2(num(n));
  return v.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2
  });
}

function fmt(n) {
  const s = fmtEn(n);
  return digitsOn() ? bnNum(s) : s;
}
const money = n => '৳' + fmt(n);

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function iso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const todayISO = () => iso(new Date());
const nowMonth = () => todayISO().slice(0, 7);
const mkOf = dateStr => String(dateStr || '').slice(0, 7);

function parseISO(s) {
  const p = String(s).split('-').map(Number);
  return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
}
function monthLabel(mk, forceEn) {
  const p = mk.split('-').map(Number);
  const y = (forceEn || !digitsOn()) ? String(p[0]) : bnNum(p[0]);
  return (MONTHS_BN[p[1] - 1] || '') + ' ' + y;
}
function addMonths(mk, n) {
  const p = mk.split('-').map(Number);
  const d = new Date(p[0], p[1] - 1 + n, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
function daysInMonth(mk) {
  const p = mk.split('-').map(Number);
  return new Date(p[0], p[1], 0).getDate();
}
function dateLabel(s) {
  const d = parseISO(s);
  return dn(d.getDate()) + ' ' + MONTHS_BN[d.getMonth()] + ' · ' + WD_BN[d.getDay()];
}
function dateShort(s) {
  const d = parseISO(s);
  return dn(d.getDate()) + ' ' + MONTHS_BN[d.getMonth()].slice(0, 3);
}
function download(name, text, mime) {
  const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
const sumBy = (arr, fn) => arr.reduce((s, x) => s + num(fn(x)), 0);

/* ---------- store ---------- */
const DB_KEY = 'messmate.db.v1';

function defaults() {
  return {
    v: 3,
    settings: {
      messName: 'আমার মেস',
      userName: '',
      currency: '৳',
      theme: 'dark',
      sheetUrl: '',
      sheetToken: '',
      autoSync: true,
      manager: false,
      bnDigits: false,
      reminder: true
    },
    members: [],
    deposits: [],
    meals: [],
    expenses: [],
    months: {},
    deleted: [],
    meta: { lastSync: 0, lastPull: 0, syncStatus: 'idle', settingsU: 0 }
  };
}

function loadDB() {
  const base = defaults();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(DB_KEY) || 'null'); } catch (e) { saved = null; }
  if (!saved || typeof saved !== 'object') return base;
  return {
    ...base,
    ...saved,
    settings: { ...base.settings, ...(saved.settings || {}) },
    meta: { ...base.meta, ...(saved.meta || {}) },
    members: Array.isArray(saved.members) ? saved.members : [],
    deposits: Array.isArray(saved.deposits) ? saved.deposits : [],
    meals: Array.isArray(saved.meals) ? saved.meals : [],
    expenses: Array.isArray(saved.expenses) ? saved.expenses : [],
    months: saved.months && typeof saved.months === 'object' ? saved.months : {},
    deleted: Array.isArray(saved.deleted) ? saved.deleted : []
  };
}

let DB = loadDB();
let UI = { view: 'home', month: nowMonth(), filter: 'all', pickerYear: null };

function saveDB(skipSync) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); }
  catch (e) { console.warn('save failed', e); }
  if (!skipSync && typeof scheduleSync === 'function') scheduleSync();
}

/* ---------- sync stamps + tombstones ---------- */
const SYNC_KINDS = ['members', 'deposits', 'meals', 'expenses'];

/* প্রতিটি রেকর্ডের সর্বশেষ বদলের সময় (ms) */
function recU(r) {
  return num(r && r.u) || num(r && r.createdAt) || 0;
}

function touch(rec) {
  if (rec) rec.u = Date.now();
  return rec;
}

/* মুছে ফেলার দাগ রাখি — নাহলে অন্য ডিভাইস থেকে ডেটা ফিরে আসবে */
function addTombstone(kind, id) {
  if (!kind || !id) return;
  DB.deleted = (DB.deleted || []).filter(t => !(t.k === kind && t.id === id));
  DB.deleted.push({ k: kind, id: id, u: Date.now() });
}

function dropRecord(kind, id) {
  if (!Array.isArray(DB[kind])) return;
  DB[kind] = DB[kind].filter(x => x.id !== id);
  addTombstone(kind, id);
}

/* ১২০ দিনের পুরোনো দাগ আর দরকার নেই */
function pruneTombstones() {
  const cutoff = Date.now() - 120 * 864e5;
  DB.deleted = (DB.deleted || []).filter(t => num(t.u) >= cutoff);
}

/* অন্য ডিভাইসের স্ন্যাপশট মিলিয়ে নিই (নতুন জিতবে) */
function mergeSnapshot(data) {
  if (!data) return 0;
  let changed = 0;

  (data.deleted || []).forEach(t => {
    if (!t || !t.k || !t.id) return;
    const list = DB[t.k];
    if (Array.isArray(list)) {
      const rec = list.find(x => x.id === t.id);
      if (rec && recU(rec) <= num(t.u)) {
        DB[t.k] = list.filter(x => x.id !== t.id);
        changed++;
      }
    }
    const known = (DB.deleted || []).find(x => x.k === t.k && x.id === t.id);
    if (!known || num(known.u) < num(t.u)) {
      DB.deleted = (DB.deleted || []).filter(x => !(x.k === t.k && x.id === t.id));
      DB.deleted.push({ k: t.k, id: t.id, u: num(t.u) });
    }
  });

  /* মুছে ফেলার দাগ রেকর্ডের চেয়ে নতুন হলে পুরোনো রেকর্ড ফিরিয়ে আনি না */
  const tombU = (kind, id) => {
    const t = (DB.deleted || []).find(x => x.k === kind && x.id === id);
    return t ? num(t.u) : 0;
  };

  SYNC_KINDS.forEach(k => {
    const local = DB[k] || (DB[k] = []);
    const byId = new Map(local.map(r => [r.id, r]));
    (data[k] || []).forEach(r => {
      if (!r || !r.id) return;
      const cur = byId.get(r.id);
      if (!cur) {
        if (tombU(k, r.id) >= recU(r)) return;
        local.push(r);
        byId.set(r.id, r);
        changed++;
      } else if (recU(r) > recU(cur)) {
        Object.assign(cur, r);
        changed++;
      }
    });
  });

  (data.months || []).forEach(m => {
    if (!m || !/^\d{4}-\d{2}$/.test(m.month || '')) return;
    const cur = DB.months[m.month];
    if (!cur) {
      DB.months[m.month] = {
        mode: m.mode === 'manual' ? 'manual' : 'auto',
        messBazar: num(m.messBazar),
        messMeals: num(m.messMeals),
        rate: num(m.rate),
        u: num(m.u)
      };
      changed++;
    } else if (num(m.u) > num(cur.u)) {
      cur.mode = m.mode === 'manual' ? 'manual' : 'auto';
      cur.messBazar = num(m.messBazar);
      cur.messMeals = num(m.messMeals);
      cur.rate = num(m.rate);
      cur.u = num(m.u);
      changed++;
    }
  });

  if (data.settings && num(data.settings.u) > num(DB.meta.settingsU)) {
    if (data.settings.messName) DB.settings.messName = String(data.settings.messName).slice(0, 40);
    if (data.settings.userName != null) DB.settings.userName = String(data.settings.userName).slice(0, 40);
    DB.meta.settingsU = num(data.settings.u);
    changed++;
  }

  return changed;
}

/* ---------- month config + math ---------- */
function monthCfg(mk) {
  if (!DB.months[mk]) DB.months[mk] = { mode: 'auto', messBazar: '', messMeals: '', rate: '' };
  return DB.months[mk];
}

function computeMonth(mk) {
  const cfg = DB.months[mk] || {};
  const deposits = DB.deposits.filter(d => mkOf(d.date) === mk && !d.member);
  const meals    = DB.meals.filter(m => mkOf(m.date) === mk && !m.member);
  const expenses = DB.expenses.filter(e => mkOf(e.date) === mk);

  const myMeals = round2(sumBy(meals, m => num(m.b) + num(m.l) + num(m.d) + num(m.g)));
  const depositTotal = round2(sumBy(deposits, d => d.amount));
  const otherTotal   = round2(sumBy(expenses, e => e.amount));

  const mode = cfg.mode === 'manual' ? 'manual' : 'auto';
  const messBazar = num(cfg.messBazar);
  const messMeals = num(cfg.messMeals);
  const manualRate = num(cfg.rate);

  let rate = 0;
  if (mode === 'manual') rate = manualRate;
  else if (messMeals > 0) rate = messBazar / messMeals;
  rate = round2(rate);

  const mealCost = round2(myMeals * rate);
  const totalExpense = round2(mealCost + otherTotal);
  const balance = round2(depositTotal - totalExpense);

  const mealDays = meals.filter(m => (num(m.b) + num(m.l) + num(m.d) + num(m.g)) > 0).length;
  const avgMeals = mealDays > 0 ? round2(myMeals / mealDays) : 0;

  return {
    mk, mode, rate, messBazar, messMeals, manualRate,
    deposits, meals, expenses,
    myMeals, mealDays, avgMeals,
    depositTotal, otherTotal, mealCost, totalExpense, balance,
    hasData: deposits.length + meals.length + expenses.length > 0,
    needsRate: myMeals > 0 && rate === 0
  };
}

/* ---------- mess manager (multi-member) ---------- */
function membersAll() {
  return [{ id: '', name: DB.settings.userName || 'আপনি', me: true }]
    .concat((DB.members || []).map(m => ({ id: m.id, name: m.name, me: false })));
}

function memberName(id) {
  if (!id) return DB.settings.userName || 'আপনি';
  const m = (DB.members || []).find(x => x.id === id);
  return m ? m.name : 'সদস্য';
}

function computeMess(mk) {
  const cfg = DB.months[mk] || {};
  const exp = DB.expenses.filter(e => mkOf(e.date) === mk);
  const other = round2(sumBy(exp, e => e.amount));
  const bazar = num(cfg.messBazar);
  const mode = cfg.mode === 'manual' ? 'manual' : 'auto';

  const list = membersAll().map(p => {
    const mine = x => mkOf(x.date) === mk && (x.member || '') === p.id;
    const meals = round2(sumBy(DB.meals.filter(mine), mealTotal));
    const deposit = round2(sumBy(DB.deposits.filter(mine), d => d.amount));
    return { id: p.id, name: p.name, me: p.me, meals, deposit };
  });

  const totalMeals = round2(sumBy(list, p => p.meals));
  const totalDeposit = round2(sumBy(list, p => p.deposit));

  let rate = 0;
  if (mode === 'manual') rate = num(cfg.rate);
  else if (totalMeals > 0) rate = bazar / totalMeals;
  rate = round2(rate);

  list.forEach(p => {
    p.mealCost = round2(p.meals * rate);
    p.balance = round2(p.deposit - p.mealCost);
    p.due = p.balance < 0;
  });

  const totalMealCost = round2(sumBy(list, p => p.mealCost));
  const totalExpense = round2(totalMealCost + other);

  return {
    mk, list, mode, rate, bazar, other,
    totalMeals, totalDeposit, totalMealCost, totalExpense,
    balance: round2(totalDeposit - totalExpense),
    hasData: totalMeals + totalDeposit + other + bazar > 0
  };
}

/* ---------- reminders ---------- */
function reminders() {
  if (!DB.settings.reminder) return [];
  const out = [];
  const mk = nowMonth();
  const m = computeMonth(mk);
  if (m.depositTotal <= 0) {
    out.push({ text: 'এই মাসে এখনো কোনো জমা যোগ করা হয়নি।', label: 'জমা যোগ করুন', act: 'add', type: 'deposit' });
  }
  if (m.myMeals > 0 && m.rate === 0) {
    out.push({ text: 'মিল রেট সেট না থাকায় মিল খরচ ৳০ দেখাচ্ছে।', label: 'রেট দিন', act: 'rate' });
  }
  if (m.myMeals > 0 && !DB.meals.some(x => x.date === todayISO() && !x.member && mealTotal(x) > 0)) {
    out.push({ text: 'আজকের মিল এখনো লেখা হয়নি।', label: 'মিল লিখুন', act: 'add', type: 'meal' });
  }
  return out;
}

function allMonths() {
  const set = new Set();
  DB.deposits.forEach(d => set.add(mkOf(d.date)));
  DB.meals.forEach(m => set.add(mkOf(m.date)));
  DB.expenses.forEach(e => set.add(mkOf(e.date)));
  Object.keys(DB.months).forEach(k => set.add(k));
  set.add(UI.month);
  return Array.from(set).filter(Boolean).sort();
}

function mealTotal(m) {
  return round2(num(m.b) + num(m.l) + num(m.d) + num(m.g));
}

/* ---------- demo data ---------- */
function seedDemo() {
  const now = new Date();
  const cats = ['rent', 'utility', 'internet', 'transport', 'outside', 'study', 'mobile', 'shopping'];
  const methods = ['বিকাশ', 'ক্যাশ', 'নগদ'];

  const memberNames = ['রাকিব', 'সাব্বির', 'তানভীর', 'মেহেদী', 'আরিফ', 'নাসিম', 'ফাহিম', 'শাকিব'];
  DB.members = memberNames.map((name, i) => ({ id: 'dm' + (i + 1), name, active: true }));

  for (let back = 2; back >= 0; back--) {
    const base = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const mk = base.getFullYear() + '-' + String(base.getMonth() + 1).padStart(2, '0');
    const dim = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const lastDay = back === 0 ? now.getDate() : dim;

    DB.months[mk] = {
      mode: 'auto',
      messBazar: 16500 + Math.round(Math.random() * 5000),
      messMeals: 880 + Math.round(Math.random() * 260),
      rate: '',
      u: Date.now() - back * 8e7
    };

    DB.deposits.push(
      { id: uid(), date: mk + '-02', amount: 3000, method: 'বিকাশ', note: 'মাসের শুরুতে', createdAt: Date.now() - back * 9e7 },
      { id: uid(), date: mk + '-' + String(Math.min(16, lastDay)).padStart(2, '0'), amount: 2000, method: 'ক্যাশ', note: 'মাঝামাঝি', createdAt: Date.now() - back * 8e7 }
    );

    for (let day = 1; day <= lastDay; day++) {
      const date = mk + '-' + String(day).padStart(2, '0');
      const dow = new Date(base.getFullYear(), base.getMonth(), day).getDay();
      if (dow === 5 && day % 3 === 0) continue;
      const b = Math.random() > 0.12 ? 1 : 0;
      const l = Math.random() > 0.06 ? 1 : 0;
      const d = Math.random() > 0.1 ? 1 : 0;
      const g = Math.random() > 0.9 ? 1 : 0;
      if (b + l + d + g === 0) continue;
      DB.meals.push({ id: uid(), date, b, l, d, g, createdAt: Date.now() - back * 8e7 + day * 6e5 });
    }

    const nExp = 4 + Math.round(Math.random() * 3);
    for (let i = 0; i < nExp; i++) {
      const day = 2 + Math.round(Math.random() * Math.max(1, lastDay - 3));
      const cat = cats[Math.floor(Math.random() * cats.length)];
      const amt = cat === 'rent' ? 2500 : cat === 'internet' ? 300 : 120 + Math.round(Math.random() * 500);
      DB.expenses.push({
        id: uid(), date: mk + '-' + String(day).padStart(2, '0'),
        amount: amt, cat, note: '', createdAt: Date.now() - back * 7e7 + i * 1e5
      });
    }

    /* মেস-ম্যানেজার ডেমো: অন্য সদস্যদের মিল ও জমা */
    DB.members.forEach((mem, mi) => {
      const depDay = String(2 + (mi % 4)).padStart(2, '0');
      DB.deposits.push({
        id: uid(), date: mk + '-' + depDay, member: mem.id,
        amount: 2500 + mi * 250, method: 'ক্যাশ', note: '',
        createdAt: Date.now() - back * 9e7 + mi * 1e4
      });
      for (let day = 1; day <= lastDay; day++) {
        if ((day + mi * 3) % 13 === 0) continue;
        const date = mk + '-' + String(day).padStart(2, '0');
        DB.meals.push({
          id: uid(), date, member: mem.id,
          b: 1, l: 1, d: (day + mi) % 9 === 0 ? 0 : 1, g: 0,
          createdAt: Date.now() - back * 8e7 + day * 6e5 + mi * 1e3
        });
      }
    });
  }
  if (DB.settings.messName === 'আমার মেস') DB.settings.messName = 'শহীদ মিনার মেস';
  saveDB();
}
