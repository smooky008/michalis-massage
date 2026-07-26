/**
 * TELEGRAM SETUP & DIAGNOSTIC
 *
 * Two functions. Run them from the Apps Script editor: pick the name in the
 * dropdown at the top, click ▶ Run, then open "Execution log".
 *
 *   telegramAutoFixChatId()  ← START HERE. Finds your chat id automatically,
 *                              saves it, and sends you a test message.
 *   telegramDiag()           ← Reports what is wrong if anything still fails.
 *
 * BEFORE RUNNING: open your bot in Telegram (@yourbotname), press START,
 * and send it any message such as "hi". Telegram forbids a bot from messaging
 * anyone who has not started it first, and this is also how it learns your id.
 *
 * Neither function ever prints your token.
 *
 * NOTE: Script Properties are read fresh on every booking, so once the chat id
 * is correct it works immediately — no redeployment, no website change.
 */


/**
 * Reads the chat id straight from Telegram and stores it. Run this after
 * pressing START on your bot and sending it a message.
 */
function telegramAutoFixChatId() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('TELEGRAM_BOT_TOKEN');

  if (!token) {
    Logger.log('>> STOP: TELEGRAM_BOT_TOKEN is missing or misspelled.');
    Logger.log('>> Add it under Project Settings → Script Properties, spelled exactly TELEGRAM_BOT_TOKEN.');
    return;
  }

  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates', { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    Logger.log('>> STOP: Telegram rejected the token. Copy it again from @BotFather.');
    Logger.log(res.getContentText());
    return;
  }

  const updates = JSON.parse(res.getContentText()).result || [];
  if (!updates.length) {
    Logger.log('>> No messages found, so Telegram has not told us who you are yet.');
    Logger.log('>> Fix: open your bot in Telegram, press START, send it "hi", then run this again.');
    Logger.log('>> (Telegram also forgets messages older than ~24h — if you sent one yesterday, send a fresh one.)');
    return;
  }

  // Prefer a real person's private chat over groups or the bot itself.
  const chats = [];
  updates.forEach(function (u) {
    const m = u.message || u.edited_message || u.channel_post;
    if (m && m.chat && chats.indexOf(m.chat.id) === -1) chats.push(m.chat.id);
  });

  const people = updates
    .map(function (u) { return u.message || u.edited_message || u.channel_post; })
    .filter(function (m) { return m && m.chat && m.chat.type === 'private' && m.from && !m.from.is_bot; });

  Logger.log('Chats Telegram knows about: ' + chats.join(', '));

  if (!people.length) {
    Logger.log('>> Found chats, but none from a human in a private chat.');
    Logger.log('>> Fix: send the bot a direct message from the phone that should receive bookings.');
    return;
  }

  const chatId = String(people[people.length - 1].chat.id);
  const who = people[people.length - 1].from;

  props.setProperty('TELEGRAM_CHAT_ID', chatId);
  Logger.log('>> Saved TELEGRAM_CHAT_ID = ' + chatId + '  (' + (who.first_name || '') + ' @' + (who.username || 'no-username') + ')');

  const send = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    payload: { chat_id: chatId, text: 'Setup complete. Booking notifications will arrive here.' },
    muteHttpExceptions: true
  });

  if (send.getResponseCode() === 200) {
    Logger.log('>> SUCCESS — check Telegram, the test message has been delivered.');
    Logger.log('>> Nothing else to do. Bookings will now ping this chat.');
  } else {
    Logger.log('>> Saved the id, but the test message failed:');
    Logger.log(send.getContentText());
  }
}


/**
 * Explains what is currently broken, without changing anything.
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

  // The single most common mistake: the token pasted into the chat id field.
  if (chat && chat.indexOf(':') > -1) {
    Logger.log('>> PROBLEM FOUND: TELEGRAM_CHAT_ID contains a ":" — that is a bot TOKEN, not a chat id.');
    Logger.log('>> A chat id is a plain number like 812345678, with no colon and no letters.');
    Logger.log('>> Fix: press START on your bot, send it "hi", then run telegramAutoFixChatId().');
    return;
  }

  const me = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getMe', { muteHttpExceptions: true });
  Logger.log('--- getMe (is the token valid?) ---');
  Logger.log(me.getContentText());
  if (me.getResponseCode() !== 200) {
    Logger.log('>> STOP: the token is wrong. Copy it again from @BotFather (format 123456789:AA...).');
    return;
  }

  if (!chat) {
    Logger.log('>> STOP: TELEGRAM_CHAT_ID is missing. Run telegramAutoFixChatId() to set it.');
    return;
  }

  // Messaging the bot's own id is the symptom of the token-in-chat-id mistake.
  const botId = String(JSON.parse(me.getContentText()).result.id);
  if (chat === botId) {
    Logger.log('>> PROBLEM FOUND: the chat id is the BOT\'s own id, so it is messaging itself.');
    Logger.log('>> Fix: press START on your bot, send it "hi", then run telegramAutoFixChatId().');
    return;
  }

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
  } else if (body.indexOf("can't send messages to bots") > -1) {
    Logger.log('>> PROBLEM: the chat id points at a bot, not at you.');
    Logger.log('>> Fix: press START on your bot, send it "hi", then run telegramAutoFixChatId().');
  } else if (body.indexOf('chat not found') > -1) {
    Logger.log('>> PROBLEM: "chat not found" — the chat id is wrong (a phone number will do this).');
    Logger.log('>> Fix: press START on your bot, send it "hi", then run telegramAutoFixChatId().');
  } else if (body.indexOf("bot can't initiate conversation") > -1 || body.indexOf('blocked') > -1) {
    Logger.log('>> PROBLEM: you have not started the bot (or you blocked it).');
    Logger.log('>> Fix: open the bot in Telegram, press START, send it any message, then run this again.');
  } else {
    Logger.log('>> See the Telegram response above for the reason.');
  }
}
