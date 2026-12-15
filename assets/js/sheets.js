/* =========================================================
   MessMate — sheets (modals) + form handlers
   ========================================================= */

let sheetEl = null, sheetBd = null, lastFocus = null;

function openSheet(opts) {
  closeSheet(true);
  lastFocus = document.activeElement;

  sheetBd = document.createElement('div');
  sheetBd.className = 'sheet-backdrop';
  sheetBd.setAttribute('data-act', 'close-sheet');

  sheetEl = document.createElement('div');
  sheetEl.className = 'sheet';
  sheetEl.setAttribute('role', 'dialog');
  sheetEl.setAttribute('aria-modal', 'true');
  sheetEl.setAttribute('aria-label', opts.title || '');
  sheetEl.setAttribute('tabindex', '-1');
  sheetEl.innerHTML =
    '<div class="sheet-grip"></div>' +
    '<div class="sheet-head">' +
      '<div class="sheet-title">' + (opts.title || '') + '</div>' +
      '<button class="sheet-close" type="button" data-act="close-sheet" aria-label="বন্ধ করুন">' + ic('x') + '</button>' +
    '</div>' +
    '<div class="sheet-body">' + (opts.body || '') + '</div>' +
    (opts.foot ? '<div class="sheet-foot">' + opts.foot + '</div>' : '');

  document.body.appendChild(sheetBd);
  document.body.appendChild(sheetEl);
  document.body.style.overflow = 'hidden';

  const f = sheetEl.querySelector('.sheet-body input:not([type=hidden])') || sheetEl;
  if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) {} }, 90);
}

function closeSheet(silent) {
  if (!sheetEl && !sheetBd) return;
  if (sheetEl) sheetEl.remove();
  if (sheetBd) sheetBd.remove();
  sheetEl = null; sheetBd = null;
  document.body.style.overflow = '';
  if (!silent && lastFocus && lastFocus.focus) {
    try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
}

/* ---------- toast ---------- */
function toast(msg, type) {
  const root = $('#toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'err' ? 'err' : 'ok');
  el.innerHTML = ic(type === 'err' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
  root.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, 2800);
}

/* ---------- small form parts ---------- */
function chipsHTML(name, options, selected) {
  return '<div class="chips chips-wrap">' + options.map(o =>
    '<button type="button" class="chip' + (o === selected ? ' is-on' : '') + '" data-act="pick" data-pick="' +
    name + '" data-value="' + esc(o) + '">' + esc(o) + '</button>').join('') +
    '</div><input type="hidden" name="' + name + '" value="' + esc(selected) + '">';
}

function catGridHTML(selected) {
  return '<div class="cat-grid">' + CATS.map(c =>
    '<button type="button" class="cat' + (c.id === selected ? ' is-on' : '') + '" data-act="pick" data-pick="cat" data-value="' + c.id + '">' +
      ic(c.icon) + '<span>' + esc(c.name) + '</span>' +
    '</button>').join('') +
    '</div><input type="hidden" name="cat" value="' + selected + '">';
}

function defaultDate() {
  return UI.month === nowMonth() ? todayISO() : UI.month + '-01';
}

/* =========================================================
   ADD MENU
   ========================================================= */
function openAddMenu() {
  openSheet({
    title: 'নতুন এন্ট্রি',
    body: '' +
      '<div class="add-menu">' +
        '<button class="add-item" type="button" data-act="add" data-type="deposit">' +
          '<span class="ai green">' + ic('wallet') + '</span>' +
          '<span><span class="t">টাকা জমা</span><span class="s">মেসে কত টাকা দিলেন</span></span>' +
          '<span class="chev">' + ic('chevR') + '</span>' +
        '</button>' +
        '<button class="add-item" type="button" data-act="add" data-type="meal">' +
          '<span class="ai blue">' + ic('bowl') + '</span>' +
          '<span><span class="t">মিল এন্ট্রি</span><span class="s">সকাল, দুপুর, রাতের মিল</span></span>' +
          '<span class="chev">' + ic('chevR') + '</span>' +
        '</button>' +
        '<button class="add-item" type="button" data-act="add" data-type="expense">' +
          '<span class="ai rose">' + ic('bag') + '</span>' +
          '<span><span class="t">খরচ</span><span class="s">ভাড়া, ইন্টারনেট, যাতায়াত…</span></span>' +
          '<span class="chev">' + ic('chevR') + '</span>' +
        '</button>' +
        (DB.settings.manager
          ? '<button class="add-item" type="button" data-act="member" data-id="new">' +
              '<span class="ai blue">' + ic('users') + '</span>' +
              '<span><span class="t">মেস সদস্য</span><span class="s">সদস্য যোগ বা সম্পাদনা</span></span>' +
              '<span class="chev">' + ic('chevR') + '</span>' +
            '</button>'
          : '') +
      '</div>'
  });
}

/* =========================================================
   MESS MEMBERS
   ========================================================= */
function openMember(id) {
  if (id === 'new') { openMemberForm(null); return; }
  if (!id) { openMemberSummary(''); return; }
  const mem = (DB.members || []).find(m => m.id === id);
  if (mem) openMemberSummary(id);
}

function openMemberSummary(id) {
  const mk = UI.month;
  const c = computeMess(mk);
  const row = c.list.find(p => p.id === id) ||
    { name: memberName(id), meals: 0, deposit: 0, mealCost: 0, balance: 0 };
  const isMe = !id;

  const body = '' +
    '<div class="card card-pad" style="box-shadow:none;margin-bottom:14px">' +
      '<div class="rows">' +
        '<div class="row"><span class="row-label">মিল</span><span class="row-val">' + fmt(row.meals) + '</span></div>' +
        '<div class="row"><span class="row-label">জমা</span><span class="row-val pos">' + money(row.deposit) + '</span></div>' +
        '<div class="row"><span class="row-label">মিল খরচ</span><span class="row-val">' + money(row.mealCost) + '</span></div>' +
        '<div class="row total"><span class="row-label">ব্যালেন্স</span>' +
          '<span class="row-val ' + (row.balance < 0 ? 'neg' : 'pos') + '">' +
          (row.balance < 0 ? '−' : '') + money(Math.abs(row.balance)) + '</span></div>' +
      '</div>' +
    '</div>' +
    '<div class="tiny muted bn" style="margin-bottom:14px">' + (isMe ? 'আপনার নিজের হিসাব' : 'সদস্যের হিসাব') +
      ' · ' + monthLabel(mk) + '</div>' +
    '<div style="display:flex;gap:8px">' +
      '<button class="btn btn-sm" type="button" data-act="add" data-type="deposit" data-member="' + esc(id) + '" style="flex:1">' +
        ic('wallet') + ' জমা</button>' +
      '<button class="btn btn-sm" type="button" data-act="add" data-type="meal" data-member="' + esc(id) + '" style="flex:1">' +
        ic('bowl') + ' মিল</button>' +
    '</div>';

  const foot = isMe
    ? '<button class="btn btn-ghost" type="button" data-act="close-sheet">বন্ধ করুন</button>'
    : '<button class="btn btn-danger" type="button" data-act="ask-delete-member" data-id="' + id + '">' + ic('trash') + '</button>' +
      '<button class="btn btn-primary" type="button" data-act="member-edit" data-id="' + id + '">' + ic('edit') + ' নাম বদলান</button>';

  openSheet({ title: esc(row.name), body, foot });
}

function openMemberForm(mem) {
  openSheet({
    title: mem ? 'সদস্যের নাম' : 'নতুন সদস্য',
    body: '' +
      '<form id="form-member" data-form="member" autocomplete="off">' +
        '<input type="hidden" name="id" value="' + (mem ? mem.id : '') + '">' +
        '<div class="field"><label class="label" for="member-name">সদস্যের নাম</label>' +
          '<input class="input" id="member-name" name="name" maxlength="30" required value="' + esc(mem ? mem.name : '') + '" placeholder="যেমন: রাকিব" /></div>' +
        '<div class="tiny muted bn" style="margin-top:10px">নাম দিলেই এই সদস্যের মিল ও জমা আলাদা করে রাখতে পারবেন।</div>' +
      '</form>',
    foot: '<button class="btn btn-ghost" type="button" data-act="close-sheet">বাতিল</button>' +
      '<button class="btn btn-primary" type="submit" form="form-member">' + ic('check') + ' সেভ করুন</button>'
  });
}

function saveMember(fd) {
  const id = fd.get('id');
  const name = (fd.get('name') || '').trim();
  if (!name) { toast('সদস্যের নাম দিন', 'err'); return; }
  if (id) {
    const mem = DB.members.find(m => m.id === id);
    if (mem) { mem.name = name; touch(mem); }
  } else {
    DB.members.push({ id: uid(), name: name, active: true, u: Date.now() });
  }
  saveDB(); closeSheet(); render();
  toast(id ? 'নাম আপডেট হয়েছে' : 'সদস্য যোগ হয়েছে');
}

function openDeleteMemberConfirm(id) {
  const mem = (DB.members || []).find(m => m.id === id);
  if (!mem) return;
  openSheet({
    title: 'সদস্য মুছবেন?',
    body: '<p class="bn" style="color:var(--muted);font-size:13.5px;line-height:1.6">' +
      esc(mem.name) + ' এর নাম, মিল আর জমার সব এন্ট্রি মুছে যাবে। আগে ব্যাকআপ নিয়ে রাখতে পারেন।</p>',
    foot: '<button class="btn btn-ghost" type="button" data-act="close-sheet">বাতিল</button>' +
      '<button class="btn btn-danger" type="button" data-act="member-del" data-id="' + id + '">' + ic('trash') + ' মুছে ফেলুন</button>'
  });
}

function deleteMember(id) {
  DB.members = (DB.members || []).filter(m => m.id !== id);
  addTombstone('members', id);
  DB.deposits.filter(d => (d.member || '') === id).forEach(d => { addTombstone('deposits', d.id); });
  DB.meals.filter(m => (m.member || '') === id).forEach(m => { addTombstone('meals', m.id); });
  DB.deposits = DB.deposits.filter(d => (d.member || '') !== id);
  DB.meals = DB.meals.filter(m => (m.member || '') !== id);
  saveDB(); closeSheet(); render();
  toast('সদস্য মুছে ফেলা হয়েছে');
}

/* =========================================================
   DEPOSIT
   ========================================================= */
function openDeposit(id, memberId) {
  const d = id ? DB.deposits.find(x => x.id === id) : null;
  const member = d ? (d.member || '') : (memberId || '');
  const date = d ? d.date : defaultDate();
  const method = d ? (d.method || 'ক্যাশ') : 'বিকাশ';
  const title = d ? 'জমা সম্পাদনা' : (member ? memberName(member) + ' · জমা' : 'টাকা জমা');

  openSheet({
    title: title,
    body: '' +
      '<form id="form-deposit" data-form="deposit" autocomplete="off">' +
        '<input type="hidden" name="id" value="' + (d ? d.id : '') + '">' +
        '<input type="hidden" name="member" value="' + esc(member) + '">' +
        '<div class="amount-field"><span class="cur">৳</span>' +
          '<input name="amount" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0" value="' + (d ? d.amount : '') + '" required /></div>' +
        '<div class="field"><label class="label" for="dep-date">তারিখ</label>' +
          '<input class="input" id="dep-date" type="date" name="date" value="' + date + '" required /></div>' +
        '<div class="field"><span class="label">মাধ্যম</span>' + chipsHTML('method', METHODS, method) + '</div>' +
        '<div class="field"><label class="label" for="dep-note">নোট</label>' +
          '<input class="input" id="dep-note" name="note" maxlength="60" value="' + esc(d ? d.note : '') + '" placeholder="যেমন: মাসের শুরুতে" /></div>' +
      '</form>',
    foot: (d ? '<button class="btn btn-danger" type="button" data-act="ask-delete" data-kind="deposit" data-id="' + d.id + '">' + ic('trash') + ' মুছুন</button>' : '') +
      '<button class="btn btn-primary" type="submit" form="form-deposit">' + ic('check') + ' সেভ করুন</button>'
  });
}

function saveDeposit(fd) {
  const id = fd.get('id');
  const member = fd.get('member') || '';
  const amount = round2(num(fd.get('amount')));
  if (amount <= 0) { toast('সঠিক টাকার পরিমাণ দিন', 'err'); return; }
  const date = fd.get('date') || todayISO();
  const data = {
    date, amount,
    method: fd.get('method') || 'ক্যাশ',
    note: (fd.get('note') || '').trim()
  };
  if (member) data.member = member; else delete data.member;
  if (id) {
    const d = DB.deposits.find(x => x.id === id);
    if (d) { Object.assign(d, data); touch(d); }
  } else {
    DB.deposits.push({ id: uid(), createdAt: Date.now(), u: Date.now(), ...data });
  }
  UI.month = mkOf(date);
  saveDB(); closeSheet(); render();
  toast(id ? 'জমা আপডেট হয়েছে' : 'জমা যোগ হয়েছে');
}

/* =========================================================
   MEAL
   ========================================================= */
function stepperRow(name, label, sub, value) {
  return '' +
    '<div class="stepper-row">' +
      '<span class="nm">' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
      '<div class="stepper">' +
        '<button class="step-btn" type="button" data-act="step" data-field="' + name + '" data-delta="-1" aria-label="কমান">−</button>' +
        '<input class="step-val" type="number" min="0" max="20" step="0.5" inputmode="decimal" name="' + name + '" value="' + value + '" aria-label="' + label + '" />' +
        '<button class="step-btn" type="button" data-act="step" data-field="' + name + '" data-delta="1" aria-label="বাড়ান">+</button>' +
      '</div>' +
    '</div>';
}

function openMeal(target, memberId) {
  let entry = null;
  let date = defaultDate();
  const member = memberId || '';

  if (target && /^\d{4}-\d{2}-\d{2}$/.test(target)) {
    date = target;
    entry = DB.meals.find(m => m.date === target && (m.member || '') === member) || null;
  } else if (target) {
    entry = DB.meals.find(m => m.id === target) || null;
    if (entry) date = entry.date;
  }
  if (entry) date = entry.date;
  const mem = entry ? (entry.member || '') : member;

  const v = k => entry ? num(entry[k]) : (k === 'g' ? 0 : 1);

  openSheet({
    title: entry ? 'মিল সম্পাদনা' : (mem ? memberName(mem) + ' · মিল' : 'মিল এন্ট্রি'),
    body: '' +
      '<form id="form-meal" data-form="meal">' +
        '<input type="hidden" name="id" value="' + (entry ? entry.id : '') + '">' +
        '<input type="hidden" name="member" value="' + esc(mem) + '">' +
        '<div class="field"><label class="label" for="meal-date">তারিখ</label>' +
          '<input class="input" id="meal-date" type="date" name="date" value="' + date + '" required /></div>' +
        '<div class="field"><span class="label">কত মিল?</span>' +
          stepperRow('b', 'সকাল', 'breakfast', v('b')) +
          stepperRow('l', 'দুপুর', 'lunch', v('l')) +
          stepperRow('d', 'রাত', 'dinner', v('d')) +
          stepperRow('g', 'অতিথি', 'guest meal', v('g')) +
        '</div>' +
        '<div class="tiny muted bn" style="margin-top:10px">অর্ধেক মিল হলে ০.৫ লিখতে পারবেন।</div>' +
      '</form>',
    foot: (entry ? '<button class="btn btn-danger" type="button" data-act="ask-delete" data-kind="meal" data-id="' + entry.id + '">' + ic('trash') + ' মুছুন</button>' : '') +
      '<button class="btn btn-primary" type="submit" form="form-meal">' + ic('check') + ' সেভ করুন</button>'
  });
}

function saveMeal(fd) {
  const id = fd.get('id');
  const member = fd.get('member') || '';
  const date = fd.get('date') || todayISO();
  const b = num(fd.get('b')), l = num(fd.get('l')), d = num(fd.get('d')), g = num(fd.get('g'));
  const total = round2(b + l + d + g);
  const sameSlot = x => (x.member || '') === member;

  let entry = id ? DB.meals.find(x => x.id === id) : DB.meals.find(x => x.date === date && sameSlot(x));

  if (total <= 0) {
    if (entry) { dropRecord('meals', entry.id); saveDB(); closeSheet(); render(); toast('মিল মুছে ফেলা হয়েছে'); }
    else toast('অন্তত একটি মিল দিন', 'err');
    return;
  }
  if (entry) {
    Object.assign(entry, { date, b, l, d, g });
    touch(entry);
  } else {
    const row = { id: uid(), date, b, l, d, g, createdAt: Date.now(), u: Date.now() };
    if (member) row.member = member;
    DB.meals.push(row);
  }
  UI.month = mkOf(date);
  saveDB(); closeSheet(); render();
  toast(entry ? 'মিল আপডেট হয়েছে' : 'মিল যোগ হয়েছে');
}

/* =========================================================
   EXPENSE
   ========================================================= */
function openExpense(id) {
  const e = id ? DB.expenses.find(x => x.id === id) : null;
  const date = e ? e.date : defaultDate();
  const cat = e ? e.cat : 'other';

  openSheet({
    title: e ? 'খরচ সম্পাদনা' : 'খরচ যোগ',
    body: '' +
      '<form id="form-expense" data-form="expense" autocomplete="off">' +
        '<input type="hidden" name="id" value="' + (e ? e.id : '') + '">' +
        '<div class="amount-field"><span class="cur">৳</span>' +
          '<input name="amount" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0" value="' + (e ? e.amount : '') + '" required /></div>' +
        '<div class="field"><label class="label" for="exp-date">তারিখ</label>' +
          '<input class="input" id="exp-date" type="date" name="date" value="' + date + '" required /></div>' +
        '<div class="field"><span class="label">ক্যাটাগরি</span>' + catGridHTML(cat) + '</div>' +
        '<div class="field"><label class="label" for="exp-note">নোট</label>' +
          '<input class="input" id="exp-note" name="note" maxlength="60" value="' + esc(e ? e.note : '') + '" placeholder="যেমন: ৫০০ টাকা রিচার্জ" /></div>' +
      '</form>',
    foot: (e ? '<button class="btn btn-danger" type="button" data-act="ask-delete" data-kind="expense" data-id="' + e.id + '">' + ic('trash') + ' মুছুন</button>' : '') +
      '<button class="btn btn-primary" type="submit" form="form-expense">' + ic('check') + ' সেভ করুন</button>'
  });
}

function saveExpense(fd) {
  const id = fd.get('id');
  const amount = round2(num(fd.get('amount')));
  if (amount <= 0) { toast('সঠিক টাকার পরিমাণ দিন', 'err'); return; }
  const date = fd.get('date') || todayISO();
  const data = {
    date, amount,
    cat: fd.get('cat') || 'other',
    note: (fd.get('note') || '').trim()
  };
  if (id) {
    const e = DB.expenses.find(x => x.id === id);
    if (e) { Object.assign(e, data); touch(e); }
  } else {
    DB.expenses.push({ id: uid(), createdAt: Date.now(), u: Date.now(), ...data });
  }
  UI.month = mkOf(date);
  saveDB(); closeSheet(); render();
  toast(id ? 'খরচ আপডেট হয়েছে' : 'খরচ যোগ হয়েছে');
}

/* =========================================================
   DELETE CONFIRM
   ========================================================= */
function openDeleteConfirm(kind, id) {
  const label = kind === 'deposit' ? 'জমা' : kind === 'meal' ? 'মিল' : 'খরচ';
  openSheet({
    title: 'মুছে ফেলবেন?',
    body: '<p class="bn" style="color:var(--muted);font-size:13.5px;line-height:1.6">এই ' + label +
      ' এন্ট্রিটি স্থায়ীভাবে মুছে যাবে। চাইলে পরে আবার যোগ করতে পারবেন।</p>',
    foot: '<button class="btn btn-ghost" type="button" data-act="close-sheet">বাতিল</button>' +
      '<button class="btn btn-danger" type="button" data-act="del" data-kind="' + kind + '" data-id="' + id + '">' + ic('trash') + ' মুছে ফেলুন</button>'
  });
}

function deleteItem(kind, id) {
  if (kind === 'deposit') dropRecord('deposits', id);
  else if (kind === 'meal') dropRecord('meals', id);
  else dropRecord('expenses', id);
  saveDB(); closeSheet(); render();
  toast('মুছে ফেলা হয়েছে');
}

/* =========================================================
   MONTH PICKER
   ========================================================= */
function openMonthPicker() {
  const cur = UI.month.split('-').map(Number);
  UI.pickerYear = UI.pickerYear || cur[0];
  renderMonthPicker();
}

function renderMonthPicker() {
  const y = UI.pickerYear;
  const sel = UI.month;
  const months = MONTHS_BN.map((name, i) => {
    const mk = y + '-' + String(i + 1).padStart(2, '0');
    return '<button type="button" class="chip' + (mk === sel ? ' is-on' : '') + '" data-act="month-set" data-value="' + mk +
      '" style="justify-content:center;padding:12px 8px;text-align:center">' + name + '</button>';
  }).join('');

  const body = '' +
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">' +
      '<button class="month-btn" type="button" data-act="year" data-dir="-1" aria-label="আগের বছর">' + ic('chevL') + '</button>' +
      '<strong style="font-size:19px;font-weight:700">' + dn(y) + '</strong>' +
      '<button class="month-btn" type="button" data-act="year" data-dir="1" aria-label="পরের বছর">' + ic('chevR') + '</button>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">' + months + '</div>';

  openSheet({ title: 'মাস বাছাই', body });
}

/* =========================================================
   RATE
   ========================================================= */
function openRate() {
  const mk = UI.month;
  const cfg = DB.months[mk] || { mode: 'auto', messBazar: '', messMeals: '', rate: '' };
  const mode = cfg.mode === 'manual' ? 'manual' : 'auto';
  const m = computeMonth(mk);

  const body = '' +
    '<form id="form-rate" data-form="rate">' +
      '<div class="field"><span class="label">রেট কীভাবে বের হবে?</span>' +
        '<div class="seg" role="group">' +
          '<button type="button" class="' + (mode === 'auto' ? 'is-on' : '') + '" data-act="rate-mode" data-value="auto">অটো</button>' +
          '<button type="button" class="' + (mode === 'manual' ? 'is-on' : '') + '" data-act="rate-mode" data-value="manual">ম্যানুয়াল</button>' +
        '</div>' +
        '<input type="hidden" name="mode" value="' + mode + '">' +
      '</div>' +
      '<div id="rateAuto" class="' + (mode === 'auto' ? '' : 'hidden') + '">' +
        '<div class="field"><label class="label" for="rate-bazar">মেসের মোট বাজার (৳)</label>' +
          '<input class="input" id="rate-bazar" type="number" inputmode="decimal" min="0" step="0.01" name="messBazar" value="' + (cfg.messBazar || '') + '" placeholder="যেমন: 18500" /></div>' +
        '<div class="field"><label class="label" for="rate-meals">মেসের মোট মিল</label>' +
          '<input class="input" id="rate-meals" type="number" inputmode="decimal" min="0" step="0.5" name="messMeals" value="' + (cfg.messMeals || '') + '" placeholder="যেমন: 950" /></div>' +
      '</div>' +
      '<div id="rateManual" class="' + (mode === 'manual' ? '' : 'hidden') + '">' +
        '<div class="field"><label class="label" for="rate-value">মিল রেট (৳)</label>' +
          '<input class="input" id="rate-value" type="number" inputmode="decimal" min="0" step="0.01" name="rate" value="' + (cfg.rate || '') + '" placeholder="যেমন: 42.5" /></div>' +
      '</div>' +
      (DB.settings.manager
        ? '<div class="tiny muted bn" style="margin-top:10px">ম্যানেজার মোডে অটো রেট = মেসের বাজার ÷ সব সদস্যের মোট মিল।</div>'
        : '') +
      '<div class="card card-pad" style="margin-top:16px;box-shadow:none">' +
        '<div class="row" style="border:0;padding:0"><span class="row-label">এই মাসে আপনার মিল</span><span class="row-val">' + fmt(m.myMeals) + '</span></div>' +
        '<div class="row" style="border:0;padding:8px 0 0"><span class="row-label">রেট দাঁড়াবে</span>' +
          '<span class="row-val" id="ratePreview">' + (m.rate ? money(m.rate) : '—') + '</span></div>' +
      '</div>' +
    '</form>';

  openSheet({
    title: 'মিল রেট · ' + monthLabel(mk),
    body,
    foot: '<button class="btn btn-ghost" type="button" data-act="close-sheet">বাতিল</button>' +
      '<button class="btn btn-primary" type="submit" form="form-rate">' + ic('check') + ' সেভ করুন</button>'
  });
}

function saveRate(fd) {
  const mk = UI.month;
  const mode = fd.get('mode') === 'manual' ? 'manual' : 'auto';
  const cfg = monthCfg(mk);
  cfg.mode = mode;
  if (mode === 'auto') {
    cfg.messBazar = round2(num(fd.get('messBazar')));
    cfg.messMeals = round2(num(fd.get('messMeals')));
  } else {
    cfg.rate = round2(num(fd.get('rate')));
  }
  cfg.u = Date.now();
  saveDB(); closeSheet(); render();
  toast('মিল রেট সেভ হয়েছে');
}

/* =========================================================
   HELP / CLEAR
   ========================================================= */
function openHelp() {
  openSheet({
    title: 'Google Sheet সেটআপ',
    body: '' +
      '<ol class="steps-list" style="padding:0;margin:0">' +
        '<li><b>sheet.google.com</b> এ গিয়ে একটা নতুন স্প্রেডশিট খুলুন।</li>' +
        '<li>মেনু থেকে <b>Extensions → Apps Script</b> খুলুন।</li>' +
        '<li>প্রজেক্টে থাকা কোড মুছে, <code>google-apps-script/Code.gs</code> ফাইলের পুরো কোড পেস্ট করুন।</li>' +
        '<li><b>Deploy → New deployment</b> → type <b>Web app</b> নির্বাচন করুন।</li>' +
        '<li>Execute as: <b>Me</b>, Who has access: <b>Anyone</b> — তারপর Deploy দিন।</li>' +
        '<li>যে <b>Web app URL</b> পাবেন সেটা কপি করে এখানে পেস্ট করুন, তারপর <b>টেস্ট</b> চাপুন।</li>' +
      '</ol>' +
      '<div class="card card-pad" style="margin-top:16px;box-shadow:none">' +
        '<div class="tiny muted bn">কোডে চাইলে একটা সিক্রেট টোকেন বসাতে পারবেন। অ্যাপের টোকেন ঘরে আর স্ক্রিপ্টের <code>SYNC_TOKEN</code> এ একই মান দিলে শুধু আপনার অ্যাপই শিটে লিখতে পারবে।</div>' +
      '</div>' +
      '<div class="tiny muted bn" style="margin-top:12px">নেটলিফাই/হোস্টিংয়ে টেস্ট ফেল করলে <button class="btn btn-sm btn-ghost" type="button" data-act="sync-help" style="padding:0 6px">সমাধান দেখুন</button></div>' +
      '<button class="btn btn-primary btn-block" type="button" data-act="close-sheet" style="margin-top:16px">বুঝেছি</button>'
  });
}

function openSyncHelp() {
  openSheet({
    title: 'টেস্ট ব্যর্থ — কী করবেন',
    body: '' +
      '<ol class="steps-list" style="padding:0;margin:0">' +
        '<li><b>Apps Script → Deploy → Manage deployments</b> → পেন্সিল (✏️) আইকনে ক্লিক করুন।</li>' +
        '<li><b>Version: New version</b> সিলেক্ট করুন। কোড বদলানোর পরে পুরোনো version চলতে থাকে — এটাই সবচেয়ে সাধারণ কারণ।</li>' +
        '<li><b>Who has access: Anyone</b> রাখুন — <i>Anyone with Google account</i> নয়। তারপর <b>Deploy</b>।</li>' +
        '<li>URL শেষে <b>/exec</b> আছে কি না দেখুন। <b>/dev</b> লিংক কাজ করবে না।</li>' +
        '<li>ব্রাউজারের <b>incognito</b> ট্যাবে ওই URL খুলুন। <code>{"ok":true,...}</code> দেখালে সব ঠিক; লগইন পেজ এলে access ভুল।</li>' +
        '<li>Brave / uBlock / AdGuard থাকলে <b>script.google.com</b> allow করুন — এরা JSONP ব্লক করে।</li>' +
        '<li>Netlify-তে নতুন করে deploy করলে <b>Ctrl+Shift+R</b> দিয়ে হার্ড রিফ্রেশ করুন, যাতে পুরোনো কোড ক্যাশে না থাকে।</li>' +
      '</ol>' +
      '<div class="card card-pad" style="margin-top:16px;box-shadow:none">' +
        '<div class="tiny muted bn">লোকাল <code>file://</code>-এ টেস্ট পাস করলেও হোস্টিংয়ে ফেল হতে পারে — Apps Script ব্রাউজারে CORS হেডার দেয় না, তাই অ্যাপ JSONP দিয়ে যাচাই করে। দুটোই ফেল করলে উপরের ধাপগুলোর কোনো একটা মিসিং।</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-top:16px">' +
        '<button class="btn btn-ghost" type="button" data-act="close-sheet" style="flex:1">বন্ধ</button>' +
        '<button class="btn btn-primary" type="button" data-act="test" style="flex:1">আবার টেস্ট</button>' +
      '</div>'
  });
}

function openInstallHelp() {
  openSheet({
    title: 'ফোনে ও কম্পিউটারে অ্যাপ',
    body: '' +
      (isStandalone()
        ? '<div class="card card-pad" style="margin-bottom:14px;box-shadow:none">' +
            '<div class="bn" style="font-size:13.5px;font-weight:600;color:var(--accent)">অ্যাপ ইনস্টল করা আছে</div>' +
            '<div class="bn tiny muted" style="margin-top:3px">আপনি এখন অ্যাপের মতোই ব্যবহার করছেন।</div>' +
          '</div>'
        : '') +
      '<div class="bn" style="font-size:13px;color:var(--muted);line-height:1.6;margin-bottom:14px">' +
        'MessMate যেকোনো ফোন বা কম্পিউটারে আলাদা অ্যাপের মতো ইনস্টল করা যায় — ব্রাউজারের অ্যাড্রেস বার ছাড়াই খুলবে, হোম স্ক্রিনে আইকন থাকবে।</div>' +
      '<div class="install-list">' +
        '<div class="install-item"><span class="stat-icon">' + ic('phone') + '</span><div><div class="lbl">Android (Chrome)</div>' +
          '<div class="hint">উপরে ডান দিকের ⋮ মেনু → <b>Install app</b> বা <b>Add to Home screen</b></div></div></div>' +
        '<div class="install-item"><span class="stat-icon">' + ic('phone') + '</span><div><div class="lbl">iPhone / iPad (Safari)</div>' +
          '<div class="hint">নিচের Share (⬆️) বাটন → <b>Add to Home Screen</b></div></div></div>' +
        '<div class="install-item"><span class="stat-icon">' + ic('building') + '</span><div><div class="lbl">Windows / Mac (Chrome, Edge)</div>' +
          '<div class="hint">অ্যাড্রেস বারের ডান পাশে <b>Install</b> আইকনে ক্লিক করুন, নয়তো মেনু → <b>Install MessMate</b></div></div></div>' +
      '</div>' +
      '<div class="card card-pad" style="margin-top:14px;box-shadow:none">' +
        '<div class="tiny muted bn">ইনস্টল করা অ্যাপেও ডেটা একই থাকে। ফোন আর কম্পিউটারে একই Google Sheet URL দিলে দুই জায়গায় একই হিসাব সিঙ্ক হবে।</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-top:16px">' +
        '<button class="btn btn-ghost" type="button" data-act="close-sheet" style="flex:1">বন্ধ</button>' +
        (isStandalone() ? '' : '<button class="btn btn-primary" type="button" data-act="install" style="flex:1">' + ic('download') + ' ইনস্টল</button>') +
      '</div>'
  });
}

function openClearConfirm() {
  openSheet({
    title: 'সব ডেটা মুছবেন?',
    body: '<p class="bn" style="color:var(--muted);font-size:13.5px;line-height:1.6">ফোনে থাকা সব জমা, মিল আর খরচ মুছে যাবে। আগে ব্যাকআপ নিয়ে রাখুন। Google Sheet এ থাকা ডেটা মুছবে না।</p>',
    foot: '<button class="btn btn-ghost" type="button" data-act="close-sheet">বাতিল</button>' +
      '<button class="btn btn-danger" type="button" data-act="clear-confirm">' + ic('trash') + ' সব মুছুন</button>'
  });
}
