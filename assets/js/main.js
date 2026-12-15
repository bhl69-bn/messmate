/* =========================================================
   MessMate — event wiring + boot
   ========================================================= */

/* ---------- install as app (phone + PC) ---------- */
let installPrompt = null;

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
});

window.addEventListener('appinstalled', () => {
  installPrompt = null;
  try { toast('অ্যাপ ইনস্টল হয়েছে'); } catch (e) {}
});

function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    navigator.standalone === true;
}

async function installApp() {
  if (isStandalone()) { toast('অ্যাপ ইতিমধ্যে ইনস্টল করা আছে'); return; }
  if (installPrompt) {
    const ev = installPrompt;
    installPrompt = null;
    try {
      ev.prompt();
      const choice = await ev.userChoice;
      if (choice && choice.outcome === 'accepted') toast('অ্যাপ ইনস্টল হচ্ছে…');
      else openInstallHelp();
    } catch (e) {
      openInstallHelp();
    }
    return;
  }
  openInstallHelp();
}

function hasAnyData() {
  return DB.deposits.length + DB.meals.length + DB.expenses.length > 0;
}

function go(view) {
  UI.view = view;
  UI.filter = 'all';
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function updateRatePreview() {
  const f = $('#form-rate');
  if (!f) return;
  const mode = f.querySelector('input[name="mode"]').value;
  let rate = 0;
  if (mode === 'manual') {
    rate = num(f.querySelector('[name="rate"]').value);
  } else {
    const b = num(f.querySelector('[name="messBazar"]').value);
    const m = num(f.querySelector('[name="messMeals"]').value);
    rate = m > 0 ? b / m : 0;
  }
  const el = $('#ratePreview');
  if (el) el.textContent = rate > 0 ? money(rate) : '—';
}

/* ---------- click delegation ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;

  switch (act) {
    case 'close-sheet':
      closeSheet();
      break;

    case 'nav':
      go(t.dataset.view || 'home');
      break;

    case 'month':
      UI.month = addMonths(UI.month, Number(t.dataset.dir) || 1);
      UI.filter = 'all';
      render();
      break;

    case 'month-pick':
      openMonthPicker();
      break;

    case 'year':
      UI.pickerYear = (UI.pickerYear || Number(UI.month.split('-')[0])) + (Number(t.dataset.dir) || 1);
      renderMonthPicker();
      break;

    case 'month-set':
      UI.month = t.dataset.value;
      UI.filter = 'all';
      closeSheet();
      render();
      break;

    case 'add': {
      const type = t.dataset.type;
      const date = t.dataset.date;
      const member = t.dataset.member || '';
      if (type === 'deposit') openDeposit(null, member);
      else if (type === 'meal') openMeal(date || undefined, member);
      else openExpense();
      break;
    }

    case 'edit': {
      const kind = t.dataset.kind, id = t.dataset.id;
      if (kind === 'deposit') openDeposit(id);
      else if (kind === 'meal') openMeal(id);
      else openExpense(id);
      break;
    }

    case 'member':
      openMember(t.dataset.id || '');
      break;

    case 'member-edit': {
      const mem = (DB.members || []).find(m => m.id === t.dataset.id);
      if (mem) openMemberForm(mem);
      break;
    }

    case 'ask-delete-member':
      openDeleteMemberConfirm(t.dataset.id);
      break;

    case 'member-del':
      deleteMember(t.dataset.id);
      break;

    case 'toggle-manager':
      DB.settings.manager = !DB.settings.manager;
      saveDB(true);
      render();
      toast(DB.settings.manager ? 'মেস ম্যানেজার মোড চালু' : 'মেস ম্যানেজার মোড বন্ধ');
      break;

    case 'toggle-digits':
      DB.settings.bnDigits = !DB.settings.bnDigits;
      saveDB(true);
      render();
      toast(DB.settings.bnDigits ? 'বাংলা সংখ্যা চালু' : 'ইংরেজি সংখ্যা চালু');
      break;

    case 'toggle-reminder':
      DB.settings.reminder = !DB.settings.reminder;
      saveDB(true);
      if (DB.settings.reminder && 'Notification' in window && Notification.permission === 'default') {
        try { Notification.requestPermission(); } catch (e) {}
      }
      render();
      toast(DB.settings.reminder ? 'মাসিক রিমাইন্ডার চালু' : 'মাসিক রিমাইন্ডার বন্ধ');
      break;

    case 'ask-delete':
      openDeleteConfirm(t.dataset.kind, t.dataset.id);
      break;

    case 'del':
      deleteItem(t.dataset.kind, t.dataset.id);
      break;

    case 'rate':
      openRate();
      break;

    case 'rate-mode': {
      const val = t.dataset.value;
      const f = t.closest('form');
      if (!f) break;
      f.querySelectorAll('[data-act="rate-mode"]').forEach(x => x.classList.toggle('is-on', x === t));
      const hidden = f.querySelector('input[name="mode"]');
      if (hidden) hidden.value = val;
      const auto = $('#rateAuto'), man = $('#rateManual');
      if (auto) auto.classList.toggle('hidden', val !== 'auto');
      if (man) man.classList.toggle('hidden', val !== 'manual');
      updateRatePreview();
      break;
    }

    case 'pick': {
      const group = t.dataset.pick;
      const scope = t.closest('.sheet') || document;
      scope.querySelectorAll('[data-pick="' + group + '"]').forEach(x => x.classList.toggle('is-on', x === t));
      const hidden = scope.querySelector('input[name="' + group + '"]');
      if (hidden) hidden.value = t.dataset.value;
      break;
    }

    case 'step': {
      const f = t.closest('form');
      if (!f) break;
      const inp = f.querySelector('input[name="' + t.dataset.field + '"]');
      if (!inp) break;
      let v = round2(num(inp.value) + Number(t.dataset.delta || 0));
      v = Math.max(0, Math.min(20, v));
      inp.value = v;
      break;
    }

    case 'filter':
      UI.filter = t.dataset.value;
      render();
      break;

    case 'theme':
      DB.settings.theme = t.dataset.value === 'light' ? 'light' : 'dark';
      saveDB(true);
      applyTheme();
      render();
      break;

    case 'toggle-auto':
      DB.settings.autoSync = !DB.settings.autoSync;
      saveDB(true);
      t.setAttribute('aria-checked', DB.settings.autoSync ? 'true' : 'false');
      toast(DB.settings.autoSync ? 'অটো সিঙ্ক চালু' : 'অটো সিঙ্ক বন্ধ');
      break;

    case 'sync':
      syncNow(false);
      break;

    case 'test':
      testConnection();
      break;

    case 'help':
      openHelp();
      break;

    case 'install':
      installApp();
      break;

    case 'install-help':
      openInstallHelp();
      break;

    case 'sync-help':
      openSyncHelp();
      break;

    case 'export-csv':
      exportCSV();
      break;

    case 'backup':
      exportBackup();
      break;

    case 'restore':
      importBackup();
      break;

    case 'demo':
      if (hasAnyData()) {
        openSheet({
          title: 'ডেমো ডেটা লোড করবেন?',
          body: '<p class="bn" style="color:var(--muted);font-size:13.5px;line-height:1.6">ডেমো দেখানোর জন্য বর্তমান সব হিসাব সরিয়ে তিন মাসের উদাহরণ ডেটা বসানো হবে। চাইলে আগে ব্যাকআপ নিয়ে রাখুন।</p>',
          foot: '<button class="btn btn-ghost" type="button" data-act="close-sheet">বাতিল</button>' +
            '<button class="btn btn-primary" type="button" data-act="demo-confirm">' + ic('sparkle') + ' ডেমো লোড</button>'
        });
      } else {
        loadDemo();
      }
      break;

    case 'demo-confirm':
      loadDemo();
      break;

    case 'clear':
      openClearConfirm();
      break;

    case 'clear-confirm':
      clearAllData();
      break;
  }
});

/* ---------- forms ---------- */
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  const type = f.dataset.form;
  if (type === 'deposit') saveDeposit(fd);
  else if (type === 'meal') saveMeal(fd);
  else if (type === 'expense') saveExpense(fd);
  else if (type === 'rate') saveRate(fd);
  else if (type === 'member') saveMember(fd);
});

/* ---------- settings inputs ---------- */
let settingSaveTimer = null;
function flushSettingSave() {
  clearTimeout(settingSaveTimer);
  settingSaveTimer = null;
  saveDB(true);
}

function onSettingChange(e) {
  const t = e.target.closest('[data-set]');
  if (!t) return;
  const k = t.dataset.set;
  const isText = k === 'messName' || k === 'userName' || k === 'sheetUrl' || k === 'sheetToken';
  if (k === 'sheetUrl') {
    DB.settings.sheetUrl = normalizeSheetUrl(t.value);
    DB.meta.lastSync = 0;
    DB.meta.syncStatus = 'idle';
  } else {
    DB.settings[k] = t.value;
  }
  if (isText) {
    clearTimeout(settingSaveTimer);
    settingSaveTimer = setTimeout(() => { settingSaveTimer = null; saveDB(true); }, 400);
  } else {
    saveDB(true);
  }
  if (k === 'messName' || k === 'userName') { DB.meta.settingsU = Date.now(); updateBrand(); }
  if (k === 'sheetUrl' || k === 'sheetToken') updateSyncDot();
}
window.addEventListener('pagehide', () => { if (settingSaveTimer) flushSettingSave(); });
document.addEventListener('input', onSettingChange);
document.addEventListener('change', onSettingChange);

/* live rate preview inside the rate form */
document.addEventListener('input', e => {
  if (e.target.closest('#form-rate')) updateRatePreview();
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
});

/* ---------- shell buttons ---------- */
function bindShell() {
  $$('.tab').forEach(tab => {
    tab.addEventListener('click', () => go(tab.dataset.nav));
  });

  const fab = $('#fab');
  if (fab) fab.addEventListener('click', () => {
    fab.classList.add('is-open');
    openAddMenu();
    setTimeout(() => fab.classList.remove('is-open'), 260);
  });

  const themeBtn = $('#themeBtn');
  if (themeBtn) themeBtn.addEventListener('click', () => {
    DB.settings.theme = DB.settings.theme === 'light' ? 'dark' : 'light';
    saveDB(true);
    applyTheme();
    render();
  });

  const syncBtn = $('#syncBtn');
  if (syncBtn) syncBtn.addEventListener('click', () => {
    if (!sheetUrl()) { go('settings'); toast('আগে Google Sheet URL দিন', 'err'); return; }
    syncNow(false);
  });

  const topbar = $('.topbar');
  const onScroll = () => {
    if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 6);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------- boot ---------- */
function maybeNotify() {
  if (!DB.settings.reminder) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const KEY = 'messmate.lastNotify';
  if (localStorage.getItem(KEY) === todayISO()) return;
  const list = reminders();
  if (!list.length) return;

  const title = 'MessMate · ' + monthLabel(nowMonth());
  const opts = { body: list[0].text, icon: 'assets/icon-192.png', badge: 'assets/icon-192.png', tag: 'messmate-reminder' };

  (async () => {
    try {
      const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null;
      if (reg && reg.showNotification) await reg.showNotification(title, opts);
      else new Notification(title, opts);
      localStorage.setItem(KEY, todayISO());
    } catch (e) {}
  })();
}

function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('theme') === 'light' || q.get('theme') === 'dark') DB.settings.theme = q.get('theme');
  if (!hasAnyData() && q.get('demo') === '1') {
    seedDemo();
    UI.month = addMonths(nowMonth(), -1);
  }
  if (q.get('manager') === '1') DB.settings.manager = true;
  if (q.get('bn') === '1') DB.settings.bnDigits = true;
  const qm = q.get('month');
  if (/^\d{4}-\d{2}$/.test(qm || '')) UI.month = qm;
  const qv = q.get('view');
  if (['home', 'meals', 'expenses', 'manager', 'settings'].includes(qv || '')) UI.view = qv;
  applyTheme();
  render();
  bindShell();
  updateSyncDot();
  maybeNotify();

  /* হোম স্ক্রিন / ডেস্কটপ শর্টকাট */
  const qa = q.get('add');
  if (qa === 'meal') openMeal();
  else if (qa === 'expense') openExpense();
  else if (qa === 'deposit') openDeposit();

  /* ব্রাউজার যেন ডেটা মুছে না ফেলে */
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  /* অন্য ডিভাইসের ডেটা নামিয়ে আনি */
  if (DB.settings.autoSync && sheetUrl()) {
    setTimeout(() => syncNow(true), 900);
    window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (!DB.settings.autoSync || !sheetUrl() || syncing) return;
      if (document.querySelector('.sheet')) return;
      syncNow(true);
    }, 120000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!DB.settings.autoSync || !sheetUrl() || syncing) return;
    if (document.querySelector('.sheet')) return;
    if (Date.now() - num(DB.meta.lastPull) < 20000) return;
    syncNow(true);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
