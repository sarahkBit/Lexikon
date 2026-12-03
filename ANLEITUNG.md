# Lernlexikon Pflege – Einrichtung

**So funktioniert es:**
- Die App liegt hier im Repo **Lexikon** (öffentlich) und läuft über GitHub Pages: `https://sarahkbit.github.io/Lexikon/public/`
- Das Wissen und deine Notizen liegen im privaten Repo **Knowledge**:
  - `wissen.json` – die Lexikon-Texte
  - `lexikon-stand.json` – dein Stand mit Notizen und Änderungen. Diese Datei legt die App beim ersten Abgleich selbst an.
- Jede Änderung wird nach ein paar Sekunden ein Commit in Knowledge, zum Beispiel `Sync from iPhone: edited 1.2.3 …`. Einen Server braucht es nicht.

## 1. Token erzeugen (einmal)

GitHub → Profilbild → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**
- Name: `lexikon-sync`, Ablauf z. B. 1 Jahr
- **Repository access → Only select repositories → Knowledge**
- **Permissions → Repository permissions → Contents → Read and write**
- **Generate token**, dann sofort kopieren und im Passwort-Manager speichern. Er beginnt mit `github_pat_` und wird nur einmal angezeigt.

## 2. Pro Gerät einrichten

1. Seite öffnen → oben rechts `⋯` → **⚙ Einstellungen (Sync)**, oder oben auf „☁ Sync einrichten“ tippen.
2. Eintragen:
   - Repo: `sarahkBit/Knowledge` (ist schon vorausgefüllt)
   - Token: den Token aus Schritt 1
   - Gerätename: z. B. `Mac-Sarah` oder `iPhone-Sarah`
   - Commit-Name und E-Mail: optional
3. **Verbindung testen**. Alle Zeilen sollten ✅ zeigen.
4. **Speichern und abgleichen**. Die Bücher erscheinen, oben steht „☁ abgeglichen“.

**iPhone:** In Safari öffnen → Teilen → **Zum Home-Bildschirm**. Die Home-Bildschirm-App hat einen eigenen Speicher, trage den Token dort noch einmal ein.

## Gut zu wissen

- **Reihenfolge beim ersten Mal:** Zuerst das Gerät einrichten, auf dem schon eigene Notizen liegen (alte Version: `⋯` → „Sichern als Datei“, im neuen Link „Gesicherte Datei laden“). Danach das zweite Gerät.
- **Offline** lesen und schreiben geht. Sobald du wieder online bist, wird abgeglichen.
- **Der neueste Stand gewinnt.** Ändere nicht gleichzeitig auf zwei Geräten. Jeder Stand bleibt als Commit in der Git-Historie, nichts geht verloren.
- **Wissen aktualisieren:** Ändert sich `wissen.json` in Knowledge, erscheint das beim nächsten Öffnen. Deine Notizen und eigenen Textänderungen bleiben erhalten.
- **Der Token** liegt nur im Browser des jeweiligen Geräts. Kommt ein Gerät abhanden: Token bei GitHub löschen und einen neuen anlegen.
- **Keine Patientendaten** ins Lexikon schreiben.

## Nicht mehr benötigt

`src/worker.js`, `wrangler.jsonc`, `package.json`, `test_worker.mjs`, `dev.vars.example` gehörten zum Cloudflare-Weg und werden nicht mehr gebraucht. Du kannst sie löschen und den Worker bei Cloudflare entfernen. Das ist aber nicht nötig, sie stören nicht.
