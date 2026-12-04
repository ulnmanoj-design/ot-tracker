# Manoj Work & OT Tracker Pro
Offline-first PWA (plain HTML/CSS/JS, no libraries, no paid services). Currency: LKR.

## Files
`index.html`, `css/style.css`, `js/calc.js` (pay logic), `js/app.js` (UI), `manifest.json`, `service-worker.js`, `icons/`, `tests/calc.test.js`.

## Rules implemented
- OT rate = Basic ÷ 240 × 1.5 (Rs. 31,000 → **Rs. 193.75/h**). All values editable in Settings.
- Mon–Fri OT after 5:30 PM; Saturday OT after 1:30 PM; both counted from the *scheduled finish*, never from total hours. Arriving late does not create OT; arriving after finish counts OT only from arrival.
- Sunday: every worked hour × 2.0 × OT rate (4 h → 8 OT-equivalent hours = Rs. 1,550).
- Overnight sessions are assigned to the clock-in date. No lunch deduction.
- Clock-in is blocked if already clocked in; a session open >16 h shows a "Missing clock-out" banner to fix; manual records can't overlap or exceed 24 h.
- Data lives in browser `localStorage` (key `mwot.v1`); only raw clock times are stored, so changing settings never loses records.

## Run / test
```
node tests/calc.test.js        # calculation tests
python3 -m http.server 8080    # then open http://localhost:8080
```
(Service workers need http://localhost or https, not file://.)

## GitHub Pages
1. Create a repo, upload all files (index.html at the repo root).
2. Settings → Pages → Source: *Deploy from branch* → `main` / `(root)` → Save.
3. Open `https://<user>.github.io/<repo>/`. When you change files, bump `C='mwot-v1'` in `service-worker.js`.

## Android install
1. Open the GitHub Pages URL in **Chrome**. Wait for it to load once (this caches it for offline use).
2. Menu ⋮ → **Install app** / **Add to Home screen** → Install.
3. Launch from the home screen; it works offline.

## Reports & backup
Reports tab: CSV (opens in Excel/Sheets), PDF (print dialog → *Save as PDF*), JSON backup/restore (restore merges by record ID). Back up regularly: clearing browser data erases local records.
