# Michalis Massage — publish & booking setup (100% free, no subscriptions)

The site is one folder: `index.html` + `assets/`. Bookings are stored in a **Google Sheet**
and a small **Google Apps Script** acts as the "bot" — it saves each booking and instantly
notifies the owner by **email** (and optionally **Telegram**). Everything below is free
forever — no trials, no cards.

---

## A. The booking "memory" + notification bot (≈10 minutes, one time)

1. Go to **sheets.google.com** (logged in as the owner's Google account, ideally) and
   create a blank spreadsheet. Name it `Michalis Massage Bookings`.
2. In the sheet menu: **Extensions → Apps Script**. Delete whatever is in the editor and
   paste the full contents of **`backend/Code.gs`**.
3. In the pasted code, replace `PUT_OWNER_EMAIL_HERE@gmail.com` with the owner's real
   email address. Save (Ctrl+S).
4. Click **Deploy → New deployment → ⚙ gear icon → Web app** and set:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   Click **Deploy**, approve the permissions Google asks for
   (it warns because it's your own unverified script — click *Advanced → Go to … (unsafe)* — this is normal for your own scripts),
   and **copy the Web app URL** (it looks like `https://script.google.com/macros/s/AKfyc.../exec`).
5. Open `index.html` in a text editor (Notepad works), find near the bottom:
   ```js
   BOOKING_ENDPOINT: '',
   ```
   and paste the URL between the quotes:
   ```js
   BOOKING_ENDPOINT: 'https://script.google.com/macros/s/AKfyc.../exec',
   ```

Done. Every booking now appears as a row in the sheet **and** lands in the owner's inbox
within seconds.

> Test it: open `index.html`, make a fake booking, then check the sheet + inbox.

---

## B. Publishing the site for free

Any free static host works. The two easiest:

### Option 1 — Netlify (drag & drop, ~3 minutes)
1. Create a free account at **app.netlify.com**.
2. Go to **Sites → Add new site → Deploy manually** and drag the whole
   `michalis-massage-site` folder onto the page.
3. You get a live URL like `michalis-massage.netlify.app` immediately.
   Rename it under *Site settings → Change site name*.

### Option 2 — GitHub Pages
1. Create a free account at **github.com**, make a new public repository
   (e.g. `michalis-massage`), and upload the folder's contents
   (*Add file → Upload files*).
2. In the repo: **Settings → Pages → Branch: main / root → Save**.
3. Site goes live at `https://<username>.github.io/michalis-massage/`.

To update the site later, just re-upload the edited `index.html`.

*(A custom domain like `michalismassage.com` costs ~€10/year — optional; both hosts
let you attach one for free.)*

---

## C. Optional: instant Telegram message to the owner's phone (free)

Email arrives fast, but Telegram pings like a text message:

1. Owner installs **Telegram**, then messages **@BotFather** → send `/newbot` →
   pick a name → BotFather replies with a **bot token** (`123456:ABC-...`). Copy it.
2. Owner sends any message to **their new bot** (search its name, press Start, say "hi") —
   this is required once so the bot is allowed to message them.
3. In a browser open:
   `https://api.telegram.org/bot<TOKEN>/getUpdates`
   and find `"chat":{"id":123456789` — that number is the **chat id**.
4. Back in the Apps Script editor: **⚙ Project Settings → Script Properties → Add**:
   - `TELEGRAM_BOT_TOKEN` = the token
   - `TELEGRAM_CHAT_ID` = the chat id
5. **Deploy → Manage deployments → ✎ Edit → Version: New version → Deploy**
   (the URL stays the same).

Now every booking also pops up instantly on the owner's phone.

### Easier: let the script find your chat id

Steps 2–4 above are where people slip up. Instead, paste
`backend/TelegramDiagnostic.gs` into the Apps Script project and:

1. Open your bot in Telegram, press **START**, send it "hi".
2. Pick `telegramAutoFixChatId` from the function dropdown → **Run**.
3. Read the **Execution log** — it finds your chat id, saves it, and sends a test
   message. If it arrives, you are done.

### If the bot stays silent

Run `telegramDiag` the same way; it names the exact fault. The three usual causes:

- **The chat id is not the bot token.** A token looks like `123456789:AAE...`;
  a chat id is a plain number like `812345678`. Pasting the token in makes the bot
  message *itself* — Telegram replies "the bot can't send messages to bots".
- **The chat id is not your phone number** either. Telegram issues it separately.
  A phone number gives "chat not found".
- **You must press START on your own bot first.** Telegram forbids a bot from
  messaging someone who has never started it.

Remember: Script Properties are read fresh on every booking, so fixing the chat id
takes effect **immediately** — no redeployment and no change to the website.

---

## How a booking flows

```
Client on the website
      │  picks treatment / day / time / place, enters name & phone
      ▼
Google Apps Script  (free web app, runs on Google's servers)
      ├─► adds a row to the "Bookings" Google Sheet   ← the database
      ├─► emails the owner                            ← always
      └─► Telegram message to the owner's phone       ← if set up (step C)
```

If `BOOKING_ENDPOINT` is left empty, the site falls back to the original behavior:
it copies the booking text and opens the owner's Instagram DM — so the site is never broken.

## Free-tier limits (for peace of mind)

- Google Sheets / Apps Script: free; email quota is ~100/day for a normal Gmail —
  far more than a one-person studio needs.
- Telegram bots: unlimited and free, forever.
- Netlify / GitHub Pages: free for a small static site like this one.
