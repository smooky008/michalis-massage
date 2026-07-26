/**
 * Michalis Massage — booking backend (Google Apps Script)
 *
 * What it does, on every booking sent from the website:
 *   1. Saves the booking as a new row in this Google Sheet  (the "database")
 *   2. Emails the owner automatically                        (free, via Gmail)
 *   3. Optionally sends a Telegram message to the owner's phone (free, instant)
 *
 * Setup steps are in SETUP.md next to this file.
 */

// ── 1. Put the owner's email here (bookings arrive in this inbox) ──
// The live script on Michalis's account has his real address here.
// Keep this file a template — do not commit a real email to a public repo.
const OWNER_EMAIL = 'PUT_OWNER_EMAIL_HERE@gmail.com';

// ── 2. Optional Telegram (leave empty to skip — see SETUP.md step C) ──
// These are read from Script Properties so they never sit in the code:
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    if (!p.service || !p.day || !p.time) {
      return json_({ ok: false, error: 'missing fields' });
    }

    // 1) Save to the sheet
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Bookings');
    if (!sheet) sheet = ss.insertSheet('Bookings');
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Received', 'Name', 'Phone / Contact', 'Service', 'Duration', 'Price', 'Day', 'Date', 'Time', 'Location', 'Status']);
      sheet.getRange(1, 1, 1, 11).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    // leading apostrophe keeps phone numbers like +357... from being parsed as formulas
    const contactTxt = (p.contact || '—').replace(/^([+=])/, "'$1");
    sheet.appendRow([new Date(), p.name || '—', contactTxt, p.service, p.duration || '', p.price || '', p.day, p.date || '', p.time, p.location || '', 'NEW']);

    // 2) Notify the owner
    const msg =
      'New booking request\n\n' +
      '• ' + p.service + ' (' + (p.duration || '') + ', ' + (p.price || '') + ')\n' +
      '• ' + p.day + ' at ' + p.time + '\n' +
      '• ' + (p.location || '') + '\n' +
      '• Name: ' + (p.name || '—') + '\n' +
      '• Contact: ' + (p.contact || '—') + '\n\n' +
      'Open the bookings sheet: ' + ss.getUrl();

    if (OWNER_EMAIL.indexOf('@') > 0 && OWNER_EMAIL.indexOf('PUT_OWNER') === -1) {
      MailApp.sendEmail(OWNER_EMAIL, 'New booking: ' + p.service + ' — ' + p.day + ' ' + p.time, msg);
    }

    // 3) Optional Telegram push
    const props = PropertiesService.getScriptProperties();
    const token = props.getProperty('TELEGRAM_BOT_TOKEN');
    const chat = props.getProperty('TELEGRAM_CHAT_ID');
    if (token && chat) {
      const tg = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
        method: 'post',
        payload: { chat_id: chat, text: msg },
        muteHttpExceptions: true
      });
      // a failed Telegram push must never break the booking, but it should be visible
      // in the Executions log instead of failing silently — see TelegramDiagnostic.gs
      if (tg.getResponseCode() !== 200) {
        Logger.log('Telegram push failed: ' + tg.getContentText());
      }
    }

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

// Lets you check the deployment is alive by opening the web-app URL in a browser
function doGet() {
  return json_({ ok: true, service: 'Michalis Massage booking backend' });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
