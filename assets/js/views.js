/* =========================================================
   MessMate — views (pure HTML builders)
   ========================================================= */

/* ---------- shared bits ---------- */
function monthNavHTML() {
  const isNow = UI.month === nowMonth();
  return '' +
    '<div class="month-nav">' +
      '<button class="month-btn" type="button" data-act="month" data-dir="-1" aria-label="আগের মাস">' + ic('chevL') + '</button>' +
      '<button class="month-title" type="button" data-act="month-pick" aria-label="মাস বাছাই করুন">' +
        '<strong>' + monthLabel(UI.month) + '</strong>' +
        '<span>' + (isNow ? 'এই মাস' : 'মাস') + '</span>' +
      '</button>' +
      '<button class="month-btn" type="button" data-act="month" data-dir="1" aria-label="পরের মাস">' + ic('chevR') + '</button>' +
    '</div>';
}

function donutHTML(parts, centerValue, centerLabel) {
  const total = parts.reduce((s, p) => s + Math.max(0, num(p.value)), 0);
  const R = 54, C = 2 * Math.PI * R;
  let acc = 0;
  let rings;
  if (total > 0) {
    rings = parts.filter(p => num(p.value) > 0).map(p => {
      const len = (num(p.value) / total) * C;
      const draw = Math.max(len - 3, 0.8);
      const seg = '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + p.color +
        '" stroke-width="15" stroke-linecap="round" stroke-dasharray="' + draw + ' ' + (C - draw) +
        '" stroke-dashoffset="' + (-acc) + '"/>';
      acc += len;
      return seg;
    }).join('');
  } else {
    rings = '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="15"/>';
  }
  return '' +
    '<div class="donut">' +
      '<svg viewBox="0 0 140 140" width="100%" height="100%" role="img" aria-label="খরচের ভাগ">' + rings + '</svg>' +
      '<div class="donut-center"><strong>' + centerValue + '</strong><span>' + centerLabel + '</span></div>' +
    '</div>';
}

function emptyState(icon, title, text, buttons) {
  return '' +
    '<div class="empty">' +
      '<div class="empty-icon">' + ic(icon) + '</div>' +
      '<h3>' + title + '</h3>' +
      '<p>' + text + '</p>' +
      (buttons || '') +
    '</div>';
}

/* ---------- transaction aggregation ---------- */
function txItems(mk) {
  const m = computeMonth(mk);
  const items = [];
  m.deposits.forEach(d => items.push({
    kind: 'deposit', id: d.id, date: d.date, createdAt: d.createdAt || 0,
    amount: num(d.amount), sign: 1,
    title: 'টাকা জমা',
    sub: [d.method, d.note].filter(Boolean).join(' · ') || 'মেসে জমা',
    icon: 'wallet', tone: 'green'
  }));
  m.expenses.forEach(e => {
    const c = CAT_MAP[e.cat] || CAT_MAP.other;
    items.push({
      kind: 'expense', id: e.id, date: e.date, createdAt: e.createdAt || 0,
      amount: num(e.amount), sign: -1,
      title: c.name,
      sub: e.note || 'খরচ',
      icon: c.icon, tone: 'rose'
    });
  });
  m.meals.forEach(x => {
    const t = mealTotal(x);
    if (t <= 0) return;
    const bits = [];
    if (num(x.b)) bits.push('সকাল ' + fmt(x.b));
    if (num(x.l)) bits.push('দুপুর ' + fmt(x.l));
    if (num(x.d)) bits.push('রাত ' + fmt(x.d));
    if (num(x.g)) bits.push('অতিথি ' + fmt(x.g));
    items.push({
      kind: 'meal', id: x.id, date: x.date, createdAt: x.createdAt || 0,
      amount: t, sign: 0, title: fmt(t) + ' মিল',
      sub: bits.join(' · '), icon: 'bowl', tone: 'blue'
    });
  });
  items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0)));
  return { items, m };
}

function groupByDate(items) {
  const out = [];
  let cur = null;
  items.forEach(it => {
    if (!cur || cur.date !== it.date) { cur = { date: it.date, items: [] }; out.push(cur); }
    cur.items.push(it);
  });
  return out;
}

function entryHTML(it) {
  const amt = it.sign === 0
    ? '<div class="entry-amt">' + fmt(it.amount) + ' মিল</div>'
    : '<div class="entry-amt ' + (it.sign > 0 ? 'pos' : 'neg') + '">' + (it.sign > 0 ? '+' : '−') + fmt(it.amount) + '</div>';
  return '' +
    '<button class="entry" type="button" data-act="edit" data-kind="' + it.kind + '" data-id="' + it.id + '">' +
      '<span class="entry-icon ' + it.tone + '">' + ic(it.icon) + '</span>' +
      '<span class="entry-main">' +
        '<span class="entry-title">' + esc(it.title) + '</span>' +
        '<span class="entry-sub">' + esc(it.sub) + '</span>' +
      '</span>' +
      amt +
    '</button>';
}

function dayGroupsHTML(items, m) {
  const groups = groupByDate(items);
  if (!groups.length) return '';
  return groups.map(g => {
    let net = 0;
    g.items.forEach(it => {
      if (it.sign === 1) net += it.amount;
      if (it.sign === -1) net -= it.amount;
    });
    const meals = g.items.filter(i => i.kind === 'meal').reduce((s, i) => s + i.amount, 0);
    net -= meals * (m.rate || 0);
    net = round2(net);
    return '' +
      '<div class="day-group">' +
        '<div class="day-head">' +
          '<b>' + dateLabel(g.date) + '</b>' +
          '<span class="day-total ' + (net > 0 ? 'pos' : net < 0 ? 'neg' : 'muted') + '">' +
            (net > 0 ? '+' : '') + (net === 0 ? '' : money(net)) +
          '</span>' +
        '</div>' +
        g.items.map(entryHTML).join('') +
      '</div>';
  }).join('');
}

/* =========================================================
   HOME
   ========================================================= */
function viewHome() {
  const mk = UI.month;
  const m = computeMonth(mk);
  const { items } = txItems(mk);

  const pct = m.depositTotal > 0 ? Math.min(100, Math.round((m.totalExpense / m.depositTotal) * 100)) : 0;
  const isNeg = m.balance < 0;

  const rmd = (mk === nowMonth()) ? reminders().slice(0, 2) : [];
  const reminderHTML = rmd.length
    ? '<div class="reminder">' +
        '<div class="reminder-head">' + ic('bell') + '<span>মনে করিয়ে দিচ্ছি</span></div>' +
        rmd.map(r =>
          '<div class="reminder-item"><span>' + esc(r.text) + '</span>' +
            '<button class="btn btn-sm" type="button" data-act="' + r.act + '"' +
              (r.type ? ' data-type="' + r.type + '"' : '') + '>' + esc(r.label) + '</button></div>'
        ).join('') +
      '</div>'
    : '';

  const messCta = DB.settings.manager
    ? (function () {
        const c = computeMess(mk);
        return '<div class="manager-cta">' +
          '<span class="stat-icon green">' + ic('users') + '</span>' +
          '<div class="manager-cta-body">' +
            '<div class="lbl">মেস ম্যানেজার</div>' +
            '<div class="hint">' + fmt(c.list.length) + ' জন সদস্য · মোট ' + fmt(c.totalMeals) + ' মিল</div>' +
          '</div>' +
          '<button class="btn btn-sm" type="button" data-act="nav" data-view="manager">খুলুন</button>' +
        '</div>';
      })()
    : '';

  const hero = '' +
    '<section class="hero" aria-label="এই মাসের ব্যালেন্স">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-label">এই মাসের ব্যালেন্স</div>' +
          '<div class="hero-amount"><span class="cur">৳</span>' + fmt(Math.abs(m.balance)) + '</div>' +
          '<div class="hero-status' + (isNeg ? ' neg' : '') + '">' +
            '<span class="pulse"></span>' + (isNeg ? 'আরও দিতে হবে' : 'ফেরত পাবেন') +
          '</div>' +
        '</div>' +
        '<div class="hero-badge">' + ic('wallet') + '</div>' +
      '</div>' +
      '<div class="hero-progress">' +
        '<div class="hero-progress-top"><span>জমার তুলনায় খরচ</span><span>' + dn(pct) + '%</span></div>' +
        '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
      '</div>' +
      '<div class="hero-split">' +
        '<div><span>মোট জমা</span><strong>' + money(m.depositTotal) + '</strong></div>' +
        '<div><span>মোট খরচ</span><strong>' + money(m.totalExpense) + '</strong></div>' +
        '<div><span>মিল রেট</span><strong>' + (m.rate > 0 ? money(m.rate) : '—') + '</strong></div>' +
      '</div>' +
    '</section>';

  const stats = '' +
    '<div class="stat-grid">' +
      '<div class="stat"><span class="stat-icon">' + ic('receipt') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + (m.rate > 0 ? money(m.rate) : '—') + '</div><div class="stat-key">মিল রেট</div></div></div>' +
      '<div class="stat"><span class="stat-icon green">' + ic('bowl') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + fmt(m.myMeals) + '</div><div class="stat-key">আমার মিল</div></div></div>' +
      '<div class="stat"><span class="stat-icon amber">' + ic('chart') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + money(m.mealCost) + '</div><div class="stat-key">মিল খরচ</div></div></div>' +
      '<div class="stat"><span class="stat-icon rose">' + ic('receipt') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + money(m.otherTotal) + '</div><div class="stat-key">অন্যান্য খরচ</div></div></div>' +
    '</div>';

  const rateHint = m.needsRate
    ? '<div class="card card-pad" style="margin-top:12px;border-color:rgba(251,191,36,.35);background:rgba(251,191,36,.07)">' +
        '<div style="display:flex;gap:11px;align-items:flex-start">' +
          '<span class="stat-icon amber" style="flex:none">' + ic('alert') + '</span>' +
          '<div style="flex:1"><div class="bn" style="font-size:13px;font-weight:600">মিল রেট সেট করা হয়নি</div>' +
          '<div class="bn tiny muted" style="margin-top:2px">মিল খরচ হিসাব করতে এই মাসের মিল রেট দিন।</div></div>' +
          '<button class="btn btn-sm" data-act="rate">সেট করুন</button>' +
        '</div></div>'
    : '';

  if (!m.hasData) {
    return '<div class="view">' + monthNavHTML() + hero + stats + rateHint + messCta +
      '<div class="section">' +
        emptyState('sparkle', 'এখনও কোনো হিসাব নেই',
          'প্রথমে এই মাসে মেসে কত টাকা জমা দিয়েছেন সেটা যোগ করুন। তারপর প্রতিদিনের মিল আর খরচ লিখুন — বাকিটা অ্যাপ নিজেই হিসাব করবে।',
          '<button class="btn btn-primary" data-act="add" data-type="deposit">' + ic('plus') + ' টাকা জমা করুন</button>' +
          '<div style="margin-top:10px"><button class="btn btn-ghost btn-sm" data-act="demo">' + ic('sparkle') + ' ডেমো ডেটা দেখুন</button></div>') +
      '</div></div>';
  }

  const donutParts = [
    { value: m.mealCost, color: '#4d8dff', label: 'মিল খরচ' },
    { value: m.otherTotal, color: '#fbbf24', label: 'অন্যান্য খরচ' }
  ];
  if (m.balance > 0) donutParts.push({ value: m.balance, color: '#2fd6a2', label: 'বাকি জমা' });

  const chartCard = '' +
    '<div class="card chart-card">' +
      '<div class="chart-top"><div class="chart-title">খরচের ভাগ</div>' +
        '<div class="chart-total">' + money(m.totalExpense) + '</div></div>' +
      '<div class="donut-wrap">' +
        donutHTML(donutParts, money(m.totalExpense), 'মোট খরচ') +
        '<div class="legend">' +
          donutParts.map(p => '<div class="legend-item"><span class="dot" style="background:' + p.color + '"></span>' +
            '<span class="nm">' + p.label + '</span><span class="vl">' + money(p.value) + '</span></div>').join('') +
        '</div>' +
      '</div>' +
    '</div>';

  const breakdownCard = '' +
    '<div class="card card-pad">' +
      '<div class="chart-top" style="margin-bottom:4px"><div class="chart-title">মাসের হিসাব</div>' +
        '<button class="section-link" type="button" data-act="rate">রেট</button></div>' +
      '<div class="rows">' +
        '<div class="row"><span class="row-label">টাকা জমা</span><span class="row-val pos">' + money(m.depositTotal) + '</span></div>' +
        '<div class="row"><span class="row-label">মিল খরচ <span class="tiny muted">(' + fmt(m.myMeals) + ' × ' + (m.rate ? money(m.rate) : '৳0') + ')</span></span><span class="row-val">' + money(m.mealCost) + '</span></div>' +
        '<div class="row"><span class="row-label">অন্যান্য খরচ</span><span class="row-val">' + money(m.otherTotal) + '</span></div>' +
        '<div class="row"><span class="row-label">মোট খরচ</span><span class="row-val">' + money(m.totalExpense) + '</span></div>' +
        '<div class="row total"><span class="row-label">ব্যালেন্স</span><span class="row-val ' + (m.balance < 0 ? 'neg' : 'pos') + '">' +
          (m.balance < 0 ? '−' : '') + money(Math.abs(m.balance)) + '</span></div>' +
      '</div>' +
    '</div>';

  const recent = items.slice(0, 12);
  const recentHTML = recent.length
    ? '<div class="list">' + dayGroupsHTML(recent, m) + '</div>'
    : emptyState('receipt', 'কোনো এন্ট্রি নেই', 'এই মাসে এখনো কিছু যোগ করা হয়নি।', '');

  return '' +
    '<div class="view">' +
      monthNavHTML() +
      hero + stats + rateHint + reminderHTML +
      '<div class="grid-2" style="margin-top:16px">' + chartCard + breakdownCard + '</div>' +
      messCta +
      '<div class="section">' +
        '<div class="section-head"><div class="section-title">সাম্প্রতিক এন্ট্রি</div>' +
          (items.length > recent.length ? '<button class="section-link" data-act="nav" data-view="expenses">সব দেখুন</button>' : '') +
        '</div>' + recentHTML +
      '</div>' +
    '</div>';
}

/* =========================================================
   MEALS
   ========================================================= */
function calendarHTML(mk) {
  const p = mk.split('-').map(Number);
  const y = p[0], mo = p[1];
  const dim = daysInMonth(mk);
  const offset = (new Date(y, mo - 1, 1).getDay() + 1) % 7;
  const map = {};
  DB.meals.forEach(x => { if (mkOf(x.date) === mk && !x.member) map[x.date] = x; });
  const today = todayISO();

  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<div class="cal-day is-empty"></div>';
  for (let day = 1; day <= dim; day++) {
    const date = mk + '-' + String(day).padStart(2, '0');
    const e = map[date];
    const t = e ? mealTotal(e) : 0;
    const cnt = Math.min(4, Math.round(t));
    cells += '<button type="button" class="cal-day' + (date === today ? ' is-today' : '') + '"' +
      (t > 0 ? ' data-count="' + cnt + '"' : '') +
      ' data-act="add" data-type="meal" data-date="' + date + '"' +
      ' aria-label="' + dateLabel(date) + (t > 0 ? ', ' + fmt(t) + ' মিল' : ', মিল নেই') + '">' +
      '<span>' + dn(day) + '</span>' +
      (t > 0 ? '<span class="mc">' + fmt(t) + ' মিল</span>' : '') +
      '</button>';
  }

  return '' +
    '<div class="cal-head">' + WD_SHORT.map(d => '<span>' + d + '</span>').join('') + '</div>' +
    '<div class="cal-grid">' + cells + '</div>';
}

function viewMeals() {
  const mk = UI.month;
  const m = computeMonth(mk);
  const meals = m.meals.slice().sort((a, b) => a.date < b.date ? 1 : -1);

  const summary = '' +
    '<div class="card card-pad">' +
      '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px">' +
        '<div><div class="hero-label muted bn">এই মাসের মোট মিল</div>' +
          '<div style="font-size:34px;font-weight:800;letter-spacing:-.03em;line-height:1.15;margin-top:2px">' +
            fmt(m.myMeals) + '<span class="bn" style="font-size:14px;font-weight:500;color:var(--muted);margin-left:5px">মিল</span></div></div>' +
        '<span class="badge">' + fmt(m.mealDays) + ' দিন</span>' +
      '</div>' +
      '<div class="rows" style="margin-top:10px">' +
        '<div class="row"><span class="row-label">দৈনিক গড়</span><span class="row-val">' + fmt(m.avgMeals) + ' মিল</span></div>' +
        '<div class="row"><span class="row-label">মিল রেট</span><span class="row-val">' + (m.rate ? money(m.rate) : 'সেট করা হয়নি') + '</span></div>' +
        '<div class="row"><span class="row-label">মিল খরচ</span><span class="row-val">' + money(m.mealCost) + '</span></div>' +
      '</div>' +
    '</div>';

  const rows = meals.length
    ? meals.map(x => {
        const t = mealTotal(x);
        const bits = [];
        if (num(x.b)) bits.push('সকাল ' + fmt(x.b));
        if (num(x.l)) bits.push('দুপুর ' + fmt(x.l));
        if (num(x.d)) bits.push('রাত ' + fmt(x.d));
        if (num(x.g)) bits.push('অতিথি ' + fmt(x.g));
        return '' +
          '<button class="entry" type="button" data-act="edit" data-kind="meal" data-id="' + x.id + '">' +
            '<span class="entry-icon green">' + ic('bowl') + '</span>' +
            '<span class="entry-main"><span class="entry-title">' + dateLabel(x.date) + '</span>' +
              '<span class="entry-sub">' + (bits.join(' · ') || '০ মিল') + '</span></span>' +
            '<span class="entry-amt">' + fmt(t) + '</span>' +
          '</button>';
      }).join('')
    : emptyState('bowl', 'এই মাসে মিল নেই', 'ক্যালেন্ডারে যেকোনো দিনে ট্যাপ করে সকাল, দুপুর, রাতের মিল লিখুন।', '');

  return '' +
    '<div class="view">' + monthNavHTML() + summary +
      '<div class="section">' +
        '<div class="section-head"><div class="section-title">মিল ক্যালেন্ডার</div>' +
          '<button class="section-link" data-act="add" data-type="meal">+ মিল যোগ</button></div>' +
        '<div class="card card-pad">' + calendarHTML(mk) + '</div>' +
      '</div>' +
      '<div class="section">' +
        '<div class="section-head"><div class="section-title">দিন অনুযায়ী</div>' +
          '<span class="tiny muted bn">' + fmt(m.myMeals) + ' মিল</span></div>' +
        '<div class="list">' + rows + '</div>' +
      '</div>' +
    '</div>';
}

/* =========================================================
   EXPENSES
   ========================================================= */
function viewExpenses() {
  const mk = UI.month;
  const m = computeMonth(mk);
  let list = m.expenses.slice().sort((a, b) => a.date < b.date ? 1 : -1);

  const usedCats = Array.from(new Set(m.expenses.map(e => e.cat)));
  if (UI.filter !== 'all' && !usedCats.includes(UI.filter)) UI.filter = 'all';
  if (UI.filter !== 'all') list = list.filter(e => e.cat === UI.filter);

  const byCat = {};
  m.expenses.forEach(e => { byCat[e.cat] = (byCat[e.cat] || 0) + num(e.amount); });
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

  const chips = '<div class="chips">' +
    '<button class="chip' + (UI.filter === 'all' ? ' is-on' : '') + '" data-act="filter" data-value="all">সব</button>' +
    usedCats.map(id => {
      const c = CAT_MAP[id] || CAT_MAP.other;
      return '<button class="chip' + (UI.filter === id ? ' is-on' : '') + '" data-act="filter" data-value="' + id + '">' +
        esc(c.name) + ' · ' + money(byCat[id]) + '</button>';
    }).join('') + '</div>';

  const groups = groupByDate(list.map(e => {
    const c = CAT_MAP[e.cat] || CAT_MAP.other;
    return {
      kind: 'expense', id: e.id, date: e.date, createdAt: e.createdAt || 0,
      amount: num(e.amount), sign: -1, title: c.name, sub: e.note || 'খরচ', icon: c.icon, tone: 'rose'
    };
  }));

  const listHTML = list.length
    ? '<div class="list">' + groups.map(g => {
        const tot = sumBy(g.items, i => i.amount);
        return '<div class="day-group"><div class="day-head"><b>' + dateLabel(g.date) + '</b>' +
          '<span class="day-total">' + money(tot) + '</span></div>' +
          g.items.map(entryHTML).join('') + '</div>';
      }).join('') + '</div>'
    : emptyState('bag', 'কোনো খরচ নেই', 'ঘর ভাড়া, ইন্টারনেট, যাতায়াত — যা খরচ করেছেন সেগুলো যোগ করুন।',
        '<button class="btn btn-primary" data-act="add" data-type="expense">' + ic('plus') + ' খরচ যোগ করুন</button>');

  // last 6 months trend
  const months = [];
  for (let i = 5; i >= 0; i--) months.push(addMonths(mk, -i));
  const vals = months.map(k => computeMonth(k).totalExpense);
  const maxV = Math.max.apply(null, vals.concat([1]));

  return '' +
    '<div class="view">' + monthNavHTML() +
      '<div class="card card-pad">' +
        '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px">' +
          '<div><div class="hero-label muted bn">এই মাসের মোট খরচ</div>' +
            '<div style="font-size:32px;font-weight:800;letter-spacing:-.03em;line-height:1.15;margin-top:2px">' + money(m.otherTotal) + '</div></div>' +
          '<span class="badge">' + dn(m.expenses.length) + ' এন্ট্রি</span>' +
        '</div>' +
        (top ? '<div class="row" style="border-bottom:0;padding-bottom:0"><span class="row-label">সবচেয়ে বেশি</span>' +
          '<span class="row-val">' + esc((CAT_MAP[top[0]] || CAT_MAP.other).name) + ' · ' + money(top[1]) + '</span></div>' : '') +
      '</div>' +
      '<div class="section">' +
        '<div class="section-head"><div class="section-title">শেষ ৬ মাসের খরচ</div></div>' +
        '<div class="card card-pad"><div class="mini-bars">' +
          months.map((k, i) => {
            const h = Math.max(3, Math.round((vals[i] / maxV) * 64));
            return '<div class="mini-bar"><div class="bar" style="height:' + h + 'px"></div>' +
              '<span class="cap">' + MONTHS_SHORT[Number(k.split('-')[1]) - 1] + '</span></div>';
          }).join('') +
        '</div></div>' +
      '</div>' +
      '<div class="section">' +
        '<div class="section-head"><div class="section-title">খরচের তালিকা</div>' +
          '<button class="section-link" data-act="add" data-type="expense">+ নতুন</button></div>' +
        chips + listHTML +
      '</div>' +
    '</div>';
}

/* =========================================================
   SETTINGS
   ========================================================= */
function syncState() {
  const url = (DB.settings.sheetUrl || '').trim();
  if (!url) return { cls: 'off', label: 'সেট করা হয়নি', text: 'Google Sheet এর সাথে যুক্ত করা হয়নি' };
  if (DB.meta.lastSync) {
    const d = new Date(DB.meta.lastSync);
    return { cls: 'ok', label: 'সিঙ্কড', text: 'সর্বশেষ সিঙ্ক: ' + d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) };
  }
  return { cls: '', label: 'সংযুক্ত', text: 'এখনও সিঙ্ক করা হয়নি — "সিঙ্ক" চাপুন' };
}

function viewSettings() {
  const mk = UI.month;
  const m = computeMonth(mk);
  const st = syncState();

  const profile = '' +
    '<div class="setting-group">' +
      '<div class="section-head"><div class="section-title">আপনার তথ্য</div></div>' +
      '<div class="card card-pad">' +
        '<div class="field"><label class="label" for="setMessName">মেসের নাম</label>' +
          '<input class="input" id="setMessName" data-set="messName" value="' + esc(DB.settings.messName) + '" placeholder="যেমন: শহীদ মিনার মেস" maxlength="40" /></div>' +
        '<div class="field"><label class="label" for="setUserName">আপনার নাম</label>' +
          '<input class="input" id="setUserName" data-set="userName" value="' + esc(DB.settings.userName) + '" placeholder="আপনার নাম" maxlength="40" /></div>' +
      '</div>' +
    '</div>';

  const sheetCard = '' +
    '<div class="setting-group">' +
      '<div class="section-head"><div class="section-title">গুগল শিট সিঙ্ক</div>' +
        '<span class="badge ' + st.cls + '">' + st.label + '</span></div>' +
      '<div class="card card-pad">' +
        '<div class="tiny muted bn" style="margin-bottom:12px">' + esc(st.text) + '</div>' +
        '<div class="field"><label class="label" for="setSheetUrl">ওয়েব অ্যাপ URL</label>' +
          '<input class="input" id="setSheetUrl" data-set="sheetUrl" value="' + esc(DB.settings.sheetUrl) + '" placeholder="https://script.google.com/macros/s/…/exec" inputmode="url" spellcheck="false" autocapitalize="off" /></div>' +
        '<div class="field"><label class="label" for="setToken">সিক্রেট টোকেন <span class="muted">(ঐচ্ছিক)</span></label>' +
          '<input class="input" id="setToken" data-set="sheetToken" value="' + esc(DB.settings.sheetToken) + '" placeholder="ঐচ্ছিক — শিটে একই টোকেন দিলে আরও নিরাপদ" spellcheck="false" autocapitalize="off" /></div>' +
        '<div class="setting-row" style="padding:14px 0 0;border:0">' +
          '<div><div class="lbl">অটো সিঙ্ক</div><div class="hint">ডেটা বদলালেই শিটে পাঠাবে</div></div>' +
          '<button class="toggle" type="button" role="switch" aria-checked="' + (DB.settings.autoSync ? 'true' : 'false') + '" data-act="toggle-auto" aria-label="অটো সিঙ্ক"></button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
          '<button class="btn btn-sm" type="button" data-act="test" style="flex:1">' + ic('link') + ' টেস্ট</button>' +
          '<button class="btn btn-sm btn-primary" type="button" data-act="sync" style="flex:1">' + ic('sync') + ' সিঙ্ক করুন</button>' +
        '</div>' +
        '<button class="btn btn-sm btn-ghost btn-block" type="button" data-act="help" style="margin-top:8px">' + ic('info') + ' কীভাবে সেট করবেন?</button>' +
      '</div>' +
    '</div>';

  const rateCard = '' +
    '<div class="setting-group">' +
      '<div class="section-head"><div class="section-title">মিল রেট · ' + monthLabel(mk) + '</div></div>' +
      '<div class="card card-pad">' +
        '<div class="kv">' +
          '<dt>মিল রেট</dt><dd>' + (m.rate ? money(m.rate) : 'সেট করা হয়নি') + '</dd>' +
          '<dt>মোড</dt><dd>' + (m.mode === 'manual' ? 'ম্যানুয়াল' : 'অটো') + '</dd>' +
          '<dt>মেসের মোট বাজার</dt><dd>' + (m.messBazar ? money(m.messBazar) : '—') + '</dd>' +
          '<dt>মেসের মোট মিল</dt><dd>' + (m.messMeals ? fmt(m.messMeals) : '—') + '</dd>' +
          '<dt>আমার মিল</dt><dd>' + fmt(m.myMeals) + '</dd>' +
          '<dt>মিল খরচ</dt><dd>' + money(m.mealCost) + '</dd>' +
        '</div>' +
        '<button class="btn btn-block btn-sm" type="button" data-act="rate" style="margin-top:14px">' + ic('edit') + ' রেট সেট করুন</button>' +
      '</div>' +
    '</div>';

  const appearance = '' +
    '<div class="setting-group">' +
      '<div class="section-head"><div class="section-title">অ্যাপিয়ারেন্স</div></div>' +
      '<div class="card card-pad">' +
        '<div class="seg" role="group" aria-label="থিম">' +
          '<button type="button" class="' + (DB.settings.theme === 'dark' ? 'is-on' : '') + '" data-act="theme" data-value="dark">ডার্ক</button>' +
          '<button type="button" class="' + (DB.settings.theme === 'light' ? 'is-on' : '') + '" data-act="theme" data-value="light">লাইট</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const dataCard = '' +
    '<div class="setting-group">' +
      '<div class="section-head"><div class="section-title">ডেটা</div></div>' +
      '<div class="card">' +
        '<button class="setting-row" type="button" data-act="export-csv" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;text-align:left">' +
          '<span style="display:flex;align-items:center;gap:11px"><span class="stat-icon">' + ic('download') + '</span>' +
            '<span><span class="lbl" style="display:block">CSV এক্সপোর্ট</span><span class="hint">Excel / Google Sheets এ খুলুন</span></span></span>' +
          '<span class="chev muted">' + ic('chevR') + '</span>' +
        '</button>' +
        '<button class="setting-row" type="button" data-act="backup" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;text-align:left">' +
          '<span style="display:flex;align-items:center;gap:11px"><span class="stat-icon">' + ic('download') + '</span>' +
            '<span><span class="lbl" style="display:block">ব্যাকআপ ডাউনলোড</span><span class="hint">সব ডেটা JSON ফাইলে</span></span></span>' +
          '<span class="chev muted">' + ic('chevR') + '</span>' +
        '</button>' +
        '<button class="setting-row" type="button" data-act="restore" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;text-align:left">' +
          '<span style="display:flex;align-items:center;gap:11px"><span class="stat-icon">' + ic('upload') + '</span>' +
            '<span><span class="lbl" style="display:block">ব্যাকআপ রিস্টোর</span><span class="hint">JSON ফাইল থেকে ফিরিয়ে আনুন</span></span></span>' +
          '<span class="chev muted">' + ic('chevR') + '</span>' +
        '</button>' +
        '<button class="setting-row" type="button" data-act="demo" style="width:100%;background:none;border-left:0;border-right:0;border-top:0;text-align:left">' +
          '<span style="display:flex;align-items:center;gap:11px"><span class="stat-icon amber">' + ic('sparkle') + '</span>' +
            '<span><span class="lbl" style="display:block">ডেমো ডেটা</span><span class="hint">উদাহরণ দিয়ে অ্যাপ দেখুন</span></span></span>' +
          '<span class="chev muted">' + ic('chevR') + '</span>' +
        '</button>' +
        '<button class="setting-row" type="button" data-act="clear" style="width:100%;background:none;border:0;text-align:left">' +
          '<span style="display:flex;align-items:center;gap:11px"><span class="stat-icon rose">' + ic('trash') + '</span>' +
            '<span><span class="lbl" style="display:block;color:var(--danger)">সব ডেটা মুছুন</span><span class="hint">ফোনের সব হিসাব মুছে যাবে</span></span></span>' +
          '<span class="chev muted">' + ic('chevR') + '</span>' +
        '</button>' +
      '</div>' +
    '</div>';

  const about = '' +
    '<div class="setting-group">' +
      '<div class="card card-pad center">' +
        '<div class="brand-mark" style="margin:0 auto 10px">' + ic('bowl') + '</div>' +
        '<div class="bn" style="font-weight:600">MessMate</div>' +
        '<div class="tiny muted bn" style="margin-top:3px">মেস লাইফের সব হিসাব এক জায়গায় · v1.3</div>' +
        '<div class="tiny muted bn" style="margin-top:8px">ডেটা আপনার ফোনেই থাকে। Google Sheet যুক্ত করলে সেখানেও কপি হয়।</div>' +
      '</div>' +
    '</div>';

  const tools = '' +
    '<div class="setting-group">' +
      '<div class="section-head"><div class="section-title">মেস ও রিমাইন্ডার</div></div>' +
      '<div class="card">' +
        toggleRowHTML('মেস ম্যানেজার মোড', 'সদস্যদের মিল, জমা ও ব্যালেন্স দেখুন', 'toggle-manager', DB.settings.manager) +
        toggleRowHTML('বাংলা সংখ্যা', '১২৩৪ এর মতো বাংলা অঙ্কে দেখাবে', 'toggle-digits', DB.settings.bnDigits) +
        toggleRowHTML('মাসিক রিমাইন্ডার', 'জমা বা মিল বাকি থাকলে মনে করিয়ে দেবে', 'toggle-reminder', DB.settings.reminder) +
        (DB.settings.manager
          ? '<button class="setting-row" type="button" data-act="nav" data-view="manager" style="width:100%;background:none;border:0;text-align:left">' +
              '<span style="display:flex;align-items:center;gap:11px"><span class="stat-icon green">' + ic('users') + '</span>' +
                '<span><span class="lbl" style="display:block">মেস ম্যানেজার ভিউ</span><span class="hint">সদস্যদের পূর্ণ হিসাব দেখুন</span></span></span>' +
              '<span class="chev muted">' + ic('chevR') + '</span>' +
            '</button>'
          : '') +
      '</div>' +
    '</div>';

  return '<div class="view">' + monthNavHTML() + profile + tools + sheetCard + rateCard + appearance + dataCard + about + '</div>';
}

/* =========================================================
   MESS MANAGER
   ========================================================= */
function toggleRowHTML(title, hint, act, on) {
  return '<div class="setting-row">' +
    '<div><div class="lbl">' + title + '</div><div class="hint">' + hint + '</div></div>' +
    '<button class="toggle" type="button" role="switch" aria-checked="' + (on ? 'true' : 'false') +
      '" data-act="' + act + '" aria-label="' + title + '"></button>' +
    '</div>';
}

function viewManager() {
  const mk = UI.month;
  const c = computeMess(mk);
  const isNeg = c.balance < 0;

  const hero = '' +
    '<section class="hero" aria-label="মেসের ব্যালেন্স">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-label">মেসের মোট ব্যালেন্স</div>' +
          '<div class="hero-amount"><span class="cur">৳</span>' + fmt(Math.abs(c.balance)) + '</div>' +
          '<div class="hero-status' + (isNeg ? ' neg' : '') + '">' +
            '<span class="pulse"></span>' + (isNeg ? 'ঘাটতি আছে' : c.balance > 0 ? 'উদ্বৃত্ত আছে' : 'হিসাব সমান') +
          '</div>' +
        '</div>' +
        '<div class="hero-badge">' + ic('building') + '</div>' +
      '</div>' +
      '<div class="hero-split">' +
        '<div><span>মোট জমা</span><strong>' + money(c.totalDeposit) + '</strong></div>' +
        '<div><span>মোট খরচ</span><strong>' + money(c.totalExpense) + '</strong></div>' +
        '<div><span>মিল রেট</span><strong>' + (c.rate > 0 ? money(c.rate) : '—') + '</strong></div>' +
      '</div>' +
    '</section>';

  const stats = '' +
    '<div class="stat-grid">' +
      '<div class="stat"><span class="stat-icon">' + ic('bowl') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + fmt(c.totalMeals) + '</div><div class="stat-key">মোট মিল</div></div></div>' +
      '<div class="stat"><span class="stat-icon green">' + ic('receipt') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + (c.rate > 0 ? money(c.rate) : '—') + '</div><div class="stat-key">মিল রেট</div></div></div>' +
      '<div class="stat"><span class="stat-icon amber">' + ic('bag') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + money(c.bazar) + '</div><div class="stat-key">মেসের বাজার</div></div></div>' +
      '<div class="stat"><span class="stat-icon rose">' + ic('users') + '</span><div class="stat-body">' +
        '<div class="stat-val">' + fmt(c.list.length) + '</div><div class="stat-key">সদস্য</div></div></div>' +
    '</div>';

  const rateHint = (c.rate === 0 && c.totalMeals > 0)
    ? '<div class="card card-pad" style="margin-top:12px;border-color:rgba(251,191,36,.35);background:rgba(251,191,36,.07)">' +
        '<div style="display:flex;gap:11px;align-items:flex-start">' +
          '<span class="stat-icon amber" style="flex:none">' + ic('alert') + '</span>' +
          '<div style="flex:1"><div class="bn" style="font-size:13px;font-weight:600">মেসের বাজার দেওয়া হয়নি</div>' +
          '<div class="bn tiny muted" style="margin-top:2px">মোট বাজার দিলে রেট নিজেই বের হবে (বাজার ÷ মোট মিল)।</div></div>' +
          '<button class="btn btn-sm" data-act="rate">সেট করুন</button>' +
        '</div></div>'
    : '';

  const rows = c.list.map(p => {
    const sign = p.balance < 0 ? '−' : p.balance > 0 ? '+' : '';
    return '' +
      '<button class="entry" type="button" data-act="member" data-id="' + p.id + '">' +
        '<span class="entry-icon init' + (p.me ? ' green' : '') + '">' + esc((p.name || '?').trim().charAt(0)) + '</span>' +
        '<span class="entry-main">' +
          '<span class="entry-title">' + esc(p.name) + (p.me ? ' <span class="tiny muted bn">(আপনি)</span>' : '') + '</span>' +
          '<span class="entry-sub">' + fmt(p.meals) + ' মিল · জমা ' + money(p.deposit) + '</span>' +
        '</span>' +
        '<span class="entry-amt ' + (p.balance < 0 ? 'neg' : p.balance > 0 ? 'pos' : '') + '">' + sign + money(Math.abs(p.balance)) + '</span>' +
      '</button>';
  }).join('');

  const memberList = '<div class="list">' + rows + '</div>';

  const noMembers = (DB.members || []).length ? '' :
    '<div class="card card-pad center" style="margin-top:10px">' +
      '<div class="bn" style="font-size:13.5px;font-weight:600">এখনো কোনো সদস্য নেই</div>' +
      '<div class="bn tiny muted" style="margin-top:3px;max-width:300px;margin-inline:auto">মেসের সদস্য যোগ করলে তাঁদের মিল, জমা আর ব্যালেন্স আলাদা করে দেখতে পাবেন।</div>' +
      '<button class="btn btn-sm btn-primary" type="button" data-act="member" data-id="new" style="margin-top:12px">' +
        ic('plus') + ' সদস্য যোগ করুন</button>' +
    '</div>';

  return '' +
    '<div class="view">' + monthNavHTML() + hero + stats + rateHint +
      '<div class="section">' +
        '<div class="section-head"><div class="section-title">সদস্যদের হিসাব</div>' +
          '<button class="section-link" data-act="member" data-id="new">+ সদস্য</button></div>' +
        memberList + noMembers +
      '</div>' +
      '<div class="section">' +
        '<div class="section-head"><div class="section-title">মেসের খরচ</div>' +
          '<button class="section-link" data-act="nav" data-view="expenses">খরচ দেখুন</button></div>' +
        '<div class="card card-pad"><div class="rows">' +
          '<div class="row"><span class="row-label">মেসের বাজার</span><span class="row-val">' + money(c.bazar) + '</span></div>' +
          '<div class="row"><span class="row-label">অন্যান্য খরচ</span><span class="row-val">' + money(c.other) + '</span></div>' +
          '<div class="row total"><span class="row-label">মোট খরচ</span><span class="row-val">' + money(c.totalExpense) + '</span></div>' +
        '</div>' +
        '<button class="btn btn-block btn-sm" type="button" data-act="rate" style="margin-top:12px">' + ic('edit') + ' মিল রেট সেট করুন</button>' +
        '</div>' +
      '</div>' +
    '</div>';
}

/* =========================================================
   RENDER
   ========================================================= */
function updateBrand() {
  const b = $('#brandName'), s = $('#brandSub');
  if (b) b.textContent = DB.settings.messName || 'MessMate';
  if (s) s.textContent = DB.settings.userName ? DB.settings.userName : 'মেসের হিসাব';
  document.title = (DB.settings.messName || 'MessMate') + ' — মেসের হিসাব';
}

function render() {
  const app = $('#app');
  if (!app) return;
  const map = { home: viewHome, meals: viewMeals, expenses: viewExpenses, manager: viewManager, settings: viewSettings };
  app.innerHTML = (map[UI.view] || viewHome)();
  $$('.tab').forEach(t => t.classList.toggle('is-on', t.dataset.nav === UI.view));
  updateBrand();
  document.documentElement.dataset.theme = DB.settings.theme === 'light' ? 'light' : 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', DB.settings.theme === 'light' ? '#f4f6fb' : '#080c14');
  updateSyncDot();
}
