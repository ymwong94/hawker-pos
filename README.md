# Hawker POS (wantan mee stall pilot)

Live at https://ymwong94.github.io/hawker-pos/

An offline counter app for one hawker stall: menu with soup/dry and S/M/L, dine in or takeaway,
cash (with change) and "Paid by QR" (stall's own DuitNow QR standee), queue numbers, a kitchen tab,
QR receipts on the customer's phone, a daily sales report with day close, and EN / 中文 / BM screens.

## Files
- `index.html` – the whole app in one file (built; open it in Chrome). Do not edit by hand.
- `src/app.html` – the source. `src/qrcode.min.js` – QR library (qrcode-generator 1.4.4, MIT).
- `build.py` – run `python3 build.py [receipt-base-url]` to rebuild `index.html` after editing `src/app.html`.
- `manifest.webmanifest`, `sw.js`, `icon.svg` – let it install to a tablet home screen and work offline.
- `test-flow.js`, `test-v1-1.js`, `test-reports.js` – automated checks (Node + jsdom): `node test-flow.js index.html`.

## Data
Everything is saved in the browser on the tablet (localStorage): menu, settings, orders (last 90 days), day closes.
Nothing goes to a server. Menu > Backup > Download backup file saves a copy; Restore from a backup file brings it back.
Report has Day, Week and Month views. Daily totals (sales, best sellers, busy hours) are kept in `hpos.daysum`
for good; order details are kept 90 days. Report > Download sales (Excel) saves the day's sales as a CSV file that Excel and Google Sheets open.
Owner PIN starts as 1234; the app asks the owner to set their own PIN the first time the menu is opened.

## Updates
Push to `main`; GitHub Pages republishes. The tablet picks up the new version the next time the app is opened
with internet, and an open app shows "A new version is ready · Reload". Without internet it keeps the saved copy.

## Putting it on the stall tablet
Open the address once in Chrome on the tablet with internet, then ⋮ > Add to Home screen / Install app.
After that it runs offline. The screen is kept awake while the app is open.

## Version history
- 1.2 (2026-12-13): week and month reports (sales, change vs the same days before, best sellers, busy hours,
  sales by day and by weekday, summary download for Excel). Daily totals are kept for good, order details 90 days.
- 1.1 (2026-12-13): set-your-own-PIN prompt, backup file download and restore, daily sales export for Excel,
  update notice, screen kept awake, browser asked to keep the data, category change fix.
- 1.0 (2026-12-13): first version.

## Known gaps (planned next)
Cloud backup/sync, owner view on phone, dynamic DuitNow QR with automatic confirmation (needs a payment
provider account), printer, customer "ready" screen.
