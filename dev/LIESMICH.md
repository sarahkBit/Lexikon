# Quellcode der App

`../public/index.html` wird aus diesen Dateien gebaut. Nicht von Hand in `public/index.html` ändern.

- `b_core.js` – Datenmodell, Layout (Bücherregal), Speichern, Zusammenführen mit dem Wissen
- `c_view.js` – Zeichnung (SVG), Regalbretter, Kamera, Bedienung
- `d_panel.js` – Seitenleiste, Leseansicht, Notizen, Suche, Menü, Einstellungen, GitHub-Sync, Start
- `style.css` – Aussehen
- `build.py` – baut die App:
  - `python3 build.py` → schlanke App ohne Wissen nach `../public/` (das, was online läuft)
  - `python3 build.py full` → App mit eingebautem Wissen aus `../../Knowledge/wissen.json` nach `out/` (Datei für den Mac, Claude-Link-Version). `out/` wird nicht committet.
- `ghtest.js`, `itest.js`, `rtest.js` – automatische Tests mit Playwright (Pfade in den Skripten ggf. anpassen). `ghtest.js` simuliert die GitHub-API.

Benötigt: Python 3 mit Pillow (für die Icons).
