# Hawker POS, version 1 (wantan mee stall pilot)

An offline counter app for one hawker stall: menu with soup/dry and S/M/L, dine in or takeaway,
cash (with change) and "Paid by QR" (stall's own DuitNow QR standee), queue numbers, a kitchen tab,
QR receipts on the customer's phone, a daily sales report with day close, and EN / 中文 / BM screens.

## Files
- `index.html` – the whole app in one file (built; open it in Chrome). Do not edit by hand.
- `src/app.html` – the source. `src/qrcode.min.js` – QR library (qrcode-generator 1.4.4, MIT).
- `build.py` – run `python3 build.py [receipt-base-url]` to rebuild `index.html` after editing `src/app.html`.
- `manifest.webmanifest`, `sw.js`, `icon.svg` – let it install to a tablet home screen and work offline when hosted.

## Data
Everything is saved in the browser on the device (localStorage): menu, settings, orders (last 90 days), day closes.
Nothing goes to a server yet. Use Menu > Backup > Copy backup to keep a copy.
Owner PIN starts as 1234 (Menu tab, Void order).

## Putting it on the stall tablet
Host the folder on any static HTTPS host (for example GitHub Pages or Netlify), open it once in Chrome on
the tablet with internet, then "Add to Home screen". After that it runs offline.
Set Menu > Settings > Receipt link address to the hosted address so customers' phones can open receipts.

## Known gaps (planned next)
Cloud backup/sync, owner view on phone, dynamic DuitNow QR with automatic confirmation (needs a payment
provider account), printer, customer "ready" screen, Excel export.
