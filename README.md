# Michalis Massage — booking website

Live site: **https://smooky008.github.io/michalis-massage/**

A one-page booking site for a massage therapist in Aradippou, Larnaca (Cyprus).
Clients pick a treatment, day, time and location, and the request is saved and
sent to the owner automatically. Hosting and the backend are free with no
subscriptions.

## How it works

```
Client on the website
      │  picks treatment / day / time / place, enters name & phone
      ▼
Google Apps Script  (free web app, runs on Google's servers)
      ├─► adds a row to the "Bookings" Google Sheet   ← the database
      ├─► emails the owner                            ← always
      └─► Telegram message to the owner's phone       ← optional
```

If the backend URL is ever removed, the site falls back to copying the booking
text and opening the owner's Instagram DM, so it is never broken.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The entire website — HTML, CSS and JS in one self-contained file |
| `assets/photos/` | Images used by the hero and gallery |
| `backend/Code.gs` | The Apps Script backend (template — deploy it on the owner's Google account) |
| `backend/TelegramDiagnostic.gs` | Run once if the Telegram bot stays silent; prints the exact fault |
| `SETUP.md` | Step-by-step setup: bookings sheet, email alerts, Telegram, publishing |

## Editing the site

Everything is in `index.html`. The settings worth knowing sit in the `CONFIG`
block near the bottom:

- `BOOKING_ENDPOINT` — the Apps Script web app URL bookings are sent to
- `START_HOUR` / `END_HOUR` — opening hours (currently 09:00–23:00, every day)
- `SLOT_MINUTES` — spacing between bookable times
- `DAYS_AHEAD` — how far ahead clients can book

Treatments and prices are the `SVCS` list; home-visit areas and their
surcharges are the `AREAS` list.

Commit and push to `main` and GitHub Pages republishes within about a minute.

## Note on the backend URL

Deploying the Apps Script as a **new deployment** creates a *new* URL, which
then has to be pasted into `BOOKING_ENDPOINT` here. To avoid that, redeploy the
existing deployment as a **new version** instead (Deploy → Manage deployments →
✎ → Version: New version) — the URL stays the same and the site needs no change.

Changes to Script Properties (the Telegram token and chat id) take effect
immediately and need no redeployment at all.
