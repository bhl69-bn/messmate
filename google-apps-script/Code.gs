/**
 * ============================================================
 *  MessMate — Google Sheets backend
 *  Paste this whole file into Extensions → Apps Script,
 *  then Deploy → New deployment → Web app.
 *
 *  Execute as: Me
 *  Who has access: Anyone
 * ============================================================
 */

// Optional shared secret. Leave '' to accept any request.
// If you set it, paste the same value in the app's "সিক্রেট টোকেন" field.
const SYNC_TOKEN = '';

// Or set it securely: Project Settings → Script Properties → SYNC_TOKEN = your-secret
function expectedToken_() {
  return PropertiesService.getScriptProperties().getProperty('SYNC_TOKEN') || SYNC_TOKEN;
}

const SHEETS = {
  Deposits: ['Date', 'Member', 'Amount', 'Method', 'Note'],
  Meals:    ['Date', 'Member', 'Breakfast', 'Lunch', 'Dinner', 'Guest', 'Total'],
  Expenses: ['Date', 'Amount', 'Category', 'Note'],
  Monthly:  ['Month', 'Label', 'Rate Mode', 'Mess Bazar', 'Mess Meals', 'Rate',
             'My Meals', 'Meal Cost', 'Deposit', 'Other Expenses', 'Total Expense', 'Balance'],
  Manager:  ['Month', 'Member', 'Meals', 'Rate', 'Meal Cost', 'Deposit', 'Balance'],
  Members:  ['Name'],
  Daily:    ['Date', 'Breakfast', 'Lunch', 'Dinner', 'Guest', 'Meals', 'Rate',
             'Meal Cost', 'Other', 'Deposit', 'Running Balance'],
  Settings: ['Key', 'Value']
};

/* ------------------------------------------------------------
   GET  → health check / ping
   ------------------------------------------------------------ */
function doGet(e) {
  const p = (e && e.parameter) || {};
  let payload;
  try {
    checkToken_(p.token);
    payload = {
      ok: true,
      app: 'MessMate',
      version: '1.2',
      message: 'MessMate sync endpoint is live.',
      time: new Date().toISOString()
    };
  } catch (err) {
    payload = { ok: false, error: String(err.message || err) };
  }
  return respond_(payload, p.callback);
}

/* ------------------------------------------------------------
   POST → full snapshot sync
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

    counts.deposits = writeSheet_(ss, 'Deposits', SHEETS.Deposits,
      (body.deposits || []).map(function (r) {
        return [r.date || '', r.member || '', num_(r.amount), r.method || '', r.note || ''];
      }));
    formatSheet_(ss, 'Deposits', { money: [3], dates: [1] });

    counts.meals = writeSheet_(ss, 'Meals', SHEETS.Meals,
      (body.meals || []).map(function (r) {
        return [r.date || '', r.member || '', num_(r.breakfast), num_(r.lunch), num_(r.dinner), num_(r.guest), num_(r.total)];
      }));
    formatSheet_(ss, 'Meals', { money: [], dates: [1] });

    counts.expenses = writeSheet_(ss, 'Expenses', SHEETS.Expenses,
      (body.expenses || []).map(function (r) {
        return [r.date || '', num_(r.amount), r.category || '', r.note || ''];
      }));
    formatSheet_(ss, 'Expenses', { money: [2], dates: [1] });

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

    counts.members = writeSheet_(ss, 'Members', SHEETS.Members,
      (body.members || []).map(function (r) { return [r.name || '']; }));

    counts.daily = writeSheet_(ss, 'Daily', SHEETS.Daily,
      (body.daily || []).map(function (r) {
        return [
          r.date || '', num_(r.breakfast), num_(r.lunch), num_(r.dinner), num_(r.guest),
          num_(r.meals), num_(r.rate), num_(r.mealCost), num_(r.other),
          num_(r.deposit), num_(r.balance)
        ];
      }));
    formatSheet_(ss, 'Daily', { money: [7, 8, 9, 10, 11], dates: [1] });

    counts.settings = writeSheet_(ss, 'Settings', SHEETS.Settings, [
      ['Mess Name', body.messName || ''],
      ['Last Sync', new Date().toISOString()],
      ['App', 'MessMate v1']
    ]);

    cleanupDefaultSheet_(ss);

    return json_({
      ok: true,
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

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Optional JSONP wrapper, so the app's "টেস্ট" button works even when the
// browser blocks cross-origin reads (Apps Script redirects the response).
function respond_(obj, callback) {
  const cb = String(callback || '');
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(cb)) {
    return ContentService
      .createTextOutput(cb + '(' + JSON.stringify(obj) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(obj);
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
      .setBackground('#1e3a8a')
      .setFontColor('#ffffff')
      .setVerticalAlignment('middle');

  sh.setFrozenRows(1);
  sh.setRowHeight(1, 30);

  for (let c = 1; c <= headers.length; c++) {
    sh.setColumnWidth(c, c === 1 ? 120 : 132);
  }

  if (rows.length) {
    sh.getRange(2, 1, rows.length, headers.length).setVerticalAlignment('middle');
    sh.getRange(1, 1, rows.length + 1, headers.length).setBorder(true, true, true, true, true, true, '#d7dce5', SpreadsheetApp.BorderStyle.SOLID);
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
      .setFontWeight('bold').setBackground('#1e3a8a').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  });
  cleanupDefaultSheet_(ss);
  SpreadsheetApp.getActiveSpreadsheet().toast('MessMate sheets are ready');
}
