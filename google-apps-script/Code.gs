/**
 * ============================================================
 *  MessMate — Google Sheets backend (v2.0)
 *  Paste this whole file into Extensions → Apps Script,
 *  then Deploy → New deployment → Web app.
 *
 *  Execute as: Me
 *  Who has access: Anyone
 *
 *  v2.0 adds action=pull (JSONP) so a second device can read the
 *  same data back. Sync tabs carry Id + Updated columns, which
 *  lets the app merge edits from phone and computer.
 * ============================================================
 */

const VERSION = '2.0';

// Optional shared secret. Leave '' to accept any request.
// If you set it, paste the same value in the app's "সিক্রেট টোকেন" field.
const SYNC_TOKEN = '';

// Or set it securely: Project Settings → Script Properties → SYNC_TOKEN = your-secret
function expectedToken_() {
  return PropertiesService.getScriptProperties().getProperty('SYNC_TOKEN') || SYNC_TOKEN;
}

const SHEETS = {
  Deposits: ['Id', 'Date', 'Member', 'Member Id', 'Amount', 'Method', 'Note', 'Updated'],
  Meals:    ['Id', 'Date', 'Member', 'Member Id', 'Breakfast', 'Lunch', 'Dinner', 'Guest', 'Total', 'Updated'],
  Expenses: ['Id', 'Date', 'Amount', 'Category', 'Category Id', 'Note', 'Updated'],
  Members:  ['Id', 'Name', 'Active', 'Updated'],
  Months:   ['Month', 'Mode', 'Mess Bazar', 'Mess Meals', 'Rate', 'Updated'],
  Deleted:  ['Kind', 'Id', 'Updated'],
  Monthly:  ['Month', 'Label', 'Rate Mode', 'Mess Bazar', 'Mess Meals', 'Rate',
             'My Meals', 'Meal Cost', 'Deposit', 'Other Expenses', 'Total Expense', 'Balance'],
  Manager:  ['Month', 'Member', 'Meals', 'Rate', 'Meal Cost', 'Deposit', 'Balance'],
  Daily:    ['Date', 'Breakfast', 'Lunch', 'Dinner', 'Guest', 'Meals', 'Rate',
             'Meal Cost', 'Other', 'Deposit', 'Running Balance'],
  Settings: ['Key', 'Value']
};

/* ------------------------------------------------------------
   GET → ping / pull
   ------------------------------------------------------------ */
function doGet(e) {
  const p = (e && e.parameter) || {};
  let payload;
  try {
    checkToken_(p.token);
    const action = String(p.action || 'ping');

    if (action === 'pull') {
      payload = {
        ok: true,
        app: 'MessMate',
        version: VERSION,
        serverTime: new Date().toISOString(),
        data: pullAll_()
      };
    } else {
      payload = {
        ok: true,
        app: 'MessMate',
        version: VERSION,
        message: 'MessMate sync endpoint is live.',
        time: new Date().toISOString()
      };
    }
  } catch (err) {
    payload = { ok: false, error: String(err.message || err) };
  }
  return respond_(payload, p.callback);
}

/* ------------------------------------------------------------
   POST → snapshot write (raw sync tabs + readable tabs)
   ------------------------------------------------------------ */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) throw new Error('Empty request body');
    const body = JSON.parse(e.postData.contents);

    checkToken_(body.token);
    if (body.app && body.app !== 'MessMate') throw new Error('Unknown payload format');

    lock.waitLock(30000);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const counts = {};
    const raw = body.data || null;

    if (raw) {
      counts.deposits = writeSheet_(ss, 'Deposits', SHEETS.Deposits,
        (raw.deposits || []).map(function (r) {
          return [
            str_(r.id), date_(r.date), str_(r.memberName || memberLabel_(raw, r.memberId)), str_(r.memberId),
            num_(r.amount), str_(r.method), str_(r.note), iso_(r.u)
          ];
        }));
      formatSheet_(ss, 'Deposits', { money: [5], dates: [2] });

      counts.meals = writeSheet_(ss, 'Meals', SHEETS.Meals,
        (raw.meals || []).map(function (r) {
          return [
            str_(r.id), date_(r.date), str_(r.memberName || memberLabel_(raw, r.memberId)), str_(r.memberId),
            num_(r.b), num_(r.l), num_(r.d), num_(r.g),
            num_(r.b) + num_(r.l) + num_(r.d) + num_(r.g), iso_(r.u)
          ];
        }));
      formatSheet_(ss, 'Meals', { money: [], dates: [2] });

      counts.expenses = writeSheet_(ss, 'Expenses', SHEETS.Expenses,
        (raw.expenses || []).map(function (r) {
          return [
            str_(r.id), date_(r.date), num_(r.amount), categoryLabel_(r.cat), str_(r.cat),
            str_(r.note), iso_(r.u)
          ];
        }));
      formatSheet_(ss, 'Expenses', { money: [3], dates: [2] });

      counts.members = writeSheet_(ss, 'Members', SHEETS.Members,
        (raw.members || []).map(function (r) {
          return [str_(r.id), str_(r.name), r.active === false ? 'No' : 'Yes', iso_(r.u)];
        }));

      counts.months = writeSheet_(ss, 'Months', SHEETS.Months,
        (raw.months || []).map(function (r) {
          return [str_(r.month), str_(r.mode), num_(r.messBazar), num_(r.messMeals), num_(r.rate), iso_(r.u)];
        }));
      formatSheet_(ss, 'Months', { money: [3, 4, 5], dates: [] });

      counts.deleted = writeSheet_(ss, 'Deleted', SHEETS.Deleted,
        (raw.deleted || []).map(function (r) {
          return [str_(r.k), str_(r.id), iso_(r.u)];
        }));
    }

    /* readable / derived tabs (app calculates these) */
    counts.monthly = writeSheet_(ss, 'Monthly', SHEETS.Monthly,
      (body.monthly || []).map(function (r) {
        return [
          r.month || '', r.label || '', r.rateMode || '',
          num_(r.messBazar), num_(r.messMeals), num_(r.rate),
          num_(r.meals), num_(r.mealCost), num_(r.deposit),
          num_(r.other), num_(r.totalExpense), num_(r.balance)
        ];
      }));
    formatSheet_(ss, 'Monthly', { money: [4, 6, 8, 9, 10, 11, 12], dates: [] });

    counts.manager = writeSheet_(ss, 'Manager', SHEETS.Manager,
      (body.manager || []).map(function (r) {
        return [
          r.month || '', r.member || '', num_(r.meals), num_(r.rate),
          num_(r.mealCost), num_(r.deposit), num_(r.balance)
        ];
      }));
    formatSheet_(ss, 'Manager', { money: [4, 5, 6, 7], dates: [] });

    counts.daily = writeSheet_(ss, 'Daily', SHEETS.Daily,
      (body.daily || []).map(function (r) {
        return [
          r.date || '', num_(r.breakfast), num_(r.lunch), num_(r.dinner), num_(r.guest),
          num_(r.meals), num_(r.rate), num_(r.mealCost), num_(r.other),
          num_(r.deposit), num_(r.balance)
        ];
      }));
    formatSheet_(ss, 'Daily', { money: [7, 8, 9, 10, 11], dates: [1] });

    const settingsRows = [
      ['Mess Name', body.messName || ''],
      ['User Name', (raw && raw.userName) || ''],
      ['Settings Updated', iso_(raw && raw.settingsU)],
      ['Last Sync', new Date().toISOString()],
      ['App', 'MessMate v' + VERSION]
    ];
    counts.settings = writeSheet_(ss, 'Settings', SHEETS.Settings, settingsRows);

    cleanupDefaultSheet_(ss);

    return json_({
      ok: true,
      version: VERSION,
      updatedAt: new Date().toISOString(),
      rows: counts,
      spreadsheet: ss.getName()
    });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

/* ------------------------------------------------------------
   pull: read everything back for a second device
   ------------------------------------------------------------ */
function pullAll_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const members = readTable_(ss, 'Members').map(function (r) {
    return { id: str_(r['Id']), name: str_(r['Name']), active: str_(r['Active']) !== 'No', u: ms_(r['Updated']) };
  }).filter(function (r) { return r.id; });

  const deposits = readTable_(ss, 'Deposits').map(function (r) {
    return {
      id: str_(r['Id']), date: date_(r['Date']), memberId: str_(r['Member Id']),
      amount: num_(r['Amount']), method: str_(r['Method']), note: str_(r['Note']), u: ms_(r['Updated'])
    };
  }).filter(function (r) { return r.id; });

  const meals = readTable_(ss, 'Meals').map(function (r) {
    return {
      id: str_(r['Id']), date: date_(r['Date']), memberId: str_(r['Member Id']),
      b: num_(r['Breakfast']), l: num_(r['Lunch']), d: num_(r['Dinner']), g: num_(r['Guest']),
      u: ms_(r['Updated'])
    };
  }).filter(function (r) { return r.id; });

  const expenses = readTable_(ss, 'Expenses').map(function (r) {
    return {
      id: str_(r['Id']), date: date_(r['Date']), amount: num_(r['Amount']),
      cat: str_(r['Category Id']) || 'other', note: str_(r['Note']), u: ms_(r['Updated'])
    };
  }).filter(function (r) { return r.id; });

  const months = readTable_(ss, 'Months').map(function (r) {
    return {
      month: str_(r['Month']), mode: str_(r['Mode']) === 'manual' ? 'manual' : 'auto',
      messBazar: num_(r['Mess Bazar']), messMeals: num_(r['Mess Meals']), rate: num_(r['Rate']),
      u: ms_(r['Updated'])
    };
  }).filter(function (r) { return /^\d{4}-\d{2}$/.test(r.month); });

  const deleted = readTable_(ss, 'Deleted').map(function (r) {
    return { k: str_(r['Kind']), id: str_(r['Id']), u: ms_(r['Updated']) };
  }).filter(function (r) { return r.k && r.id; });

  const settings = {};
  readTable_(ss, 'Settings').forEach(function (r) {
    const k = str_(r['Key']);
    if (k === 'Mess Name') settings.messName = str_(r['Value']);
    if (k === 'User Name') settings.userName = str_(r['Value']);
    if (k === 'Settings Updated') settings.u = ms_(r['Value']);
  });

  return {
    members: members,
    deposits: deposits,
    meals: meals,
    expenses: expenses,
    months: months,
    deleted: deleted,
    settings: settings
  };
}

/* ------------------------------------------------------------
   helpers
   ------------------------------------------------------------ */
function checkToken_(token) {
  const expected = expectedToken_();
  if (expected && String(token || '') !== String(expected)) {
    throw new Error('Invalid sync token');
  }
}

function num_(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

function str_(v) {
  return String(v == null ? '' : v).trim();
}

function date_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  const s = str_(v).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

function ms_(v) {
  if (v instanceof Date) return v.getTime();
  const n = Number(v);
  if (isFinite(n) && n > 100000000000) return n;
  const t = Date.parse(str_(v));
  return isFinite(t) ? t : 0;
}

function iso_(v) {
  const n = ms_(v);
  return n > 0 ? new Date(n).toISOString() : '';
}

function memberLabel_(raw, memberId) {
  if (!memberId) return '';
  const list = raw.members || [];
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === memberId) return str_(list[i].name);
  }
  return '';
}

function categoryLabel_(id) {
  const map = {
    rent: 'ঘর ভাড়া', utility: 'বিদ্যুৎ/পানি', internet: 'ইন্টারনেট',
    transport: 'যাতায়াত', mobile: 'মোবাইল', outside: 'বাইরে খাওয়া',
    study: 'পড়াশোনা', health: 'ওষুধ', shopping: 'শপিং', other: 'অন্যান্য'
  };
  return map[id] || 'অন্যান্য';
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// JSONP wrapper: Apps Script responses can't be read cross-origin,
// so the app fetches ping/pull through a callback script tag.
function respond_(obj, callback) {
  const cb = String(callback || '');
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(cb)) {
    return ContentService
      .createTextOutput(cb + '(' + JSON.stringify(obj) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(obj);
}

function readTable_(ss, name) {
  const sh = ss.getSheetByName(name);
  if (!sh) return [];
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];

  const head = values[0].map(function (h) { return str_(h); });
  const out = [];
  for (let r = 1; r < values.length; r++) {
    const row = {};
    let empty = true;
    for (let c = 0; c < head.length; c++) {
      if (!head[c]) continue;
      row[head[c]] = values[r][c];
      if (values[r][c] !== '' && values[r][c] !== null) empty = false;
    }
    if (!empty) out.push(row);
  }
  return out;
}

function writeSheet_(ss, name, headers, rows) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);

  sh.clear();

  sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (rows.length) {
    sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }

  const head = sh.getRange(1, 1, 1, headers.length);
  head.setFontWeight('bold')
      .setBackground('#d1470c')
      .setFontColor('#ffffff')
      .setVerticalAlignment('middle');

  sh.setFrozenRows(1);
  sh.setRowHeight(1, 30);

  for (let c = 1; c <= headers.length; c++) {
    sh.setColumnWidth(c, c === 1 ? 150 : 132);
  }

  if (rows.length) {
    sh.getRange(2, 1, rows.length, headers.length).setVerticalAlignment('middle');
    sh.getRange(1, 1, rows.length + 1, headers.length).setBorder(true, true, true, true, true, true, '#e7d9cf', SpreadsheetApp.BorderStyle.SOLID);
  }

  return rows.length;
}

function formatSheet_(ss, name, opts) {
  const sh = ss.getSheetByName(name);
  if (!sh) return;
  const last = sh.getLastRow();
  if (last < 2) return;

  const moneyFmt = '#,##0.00';
  const dateFmt = 'yyyy-mm-dd';

  (opts.money || []).forEach(function (col) {
    sh.getRange(2, col, last - 1, 1).setNumberFormat(moneyFmt);
  });
  (opts.dates || []).forEach(function (col) {
    sh.getRange(2, col, last - 1, 1).setNumberFormat(dateFmt);
  });
}

function cleanupDefaultSheet_(ss) {
  const def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) {
    ss.deleteSheet(def);
  }
}

/* ------------------------------------------------------------
   Optional: run once from the editor to create empty tabs
   ------------------------------------------------------------ */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.clear();
    sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
    sh.getRange(1, 1, 1, SHEETS[name].length)
      .setFontWeight('bold').setBackground('#d1470c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  });
  cleanupDefaultSheet_(ss);
  SpreadsheetApp.getActiveSpreadsheet().toast('MessMate sheets are ready (v' + VERSION + ')');
}
