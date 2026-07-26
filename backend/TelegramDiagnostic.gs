/**
 * TELEGRAM DIAGNOSTIC — run this once to find out why the bot is silent.
 *
 * HOW TO USE (in Michalis's Apps Script project):
 *   1. Click the + next to "Files" → Script → name it "TelegramDiagnostic"
 *      (or just paste this at the bottom of Code.gs)
 *   2. In the function dropdown at the top, choose  telegramDiag
 *   3. Click ▶ Run
 *   4. Open "Execution log" and read the output — it says exactly what's wrong.
 *
 * Nothing here is secret-revealing: it prints the TOKEN LENGTH, never the token.
 */
function telegramDiag() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('TELEGRAM_BOT_TOKEN');
  const chat = props.getProperty('TELEGRAM_CHAT_ID');

  Logger.log('Script Property keys found: [' + props.getKeys().join(', ') + ']');
  Logger.log('TELEGRAM_BOT_TOKEN: ' + (token ? 'present, ' + token.length + ' chars' : '*** MISSING ***'));
  Logger.log('TELEGRAM_CHAT_ID  : ' + (chat || '*** MISSING ***'));

  if (!token) {
    Logger.log('>> STOP: the token property is missing or the name is misspelled.');
    Logger.log('>> It must be exactly TELEGRAM_BOT_TOKEN (capitals, underscores, no spaces).');
    return;
  }

  // 1. Is the token valid?
  const me = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getMe', { muteHttpExceptions: true });
  Logger.log('--- getMe (is the token valid?) ---');
  Logger.log(me.getContentText());
  if (me.getResponseCode() !== 200) {
    Logger.log('>> STOP: the token is wrong. Copy it again from @BotFather (format 123456789:AA...).');
    return;
  }

  if (!chat) {
    Logger.log('>> STOP: TELEGRAM_CHAT_ID is missing or misspelled.');
    return;
  }

  // 2. Can the bot actually message that chat?
  const send = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    payload: { chat_id: chat, text: 'Test from the Michalis Massage booking bot. If you can read this, notifications work.' },
    muteHttpExceptions: true
  });
  Logger.log('--- sendMessage (can it reach you?) ---');
  Logger.log(send.getContentText());

  const body = send.getContentText();
  if (send.getResponseCode() === 200) {
    Logger.log('>> SUCCESS: check your Telegram, the message has been delivered.');
  } else if (body.indexOf('chat not found') > -1) {
    Logger.log('>> PROBLEM: "chat not found" — the chat id is wrong.');
    Logger.log('>> A Telegram chat id is NOT your phone number. It is a 9-10 digit number Telegram gives you.');
    Logger.log('>> Fix: open your bot in Telegram, press START and send it "hi", then visit');
    Logger.log('>>      https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates');
    Logger.log('>>      and copy the number from  "chat":{"id":XXXXXXXXX');
  } else if (body.indexOf("bot can't initiate conversation") > -1 || body.indexOf('blocked') > -1) {
    Logger.log('>> PROBLEM: you have not started the bot (or blocked it).');
    Logger.log('>> Fix: open the bot in Telegram, press START, send it any message, then run this again.');
  } else {
    Logger.log('>> See the Telegram response above for the reason.');
  }
}
