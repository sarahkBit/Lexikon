# Lernlexikon Pflege – Einrichtung mit zwei GitHub-Repos und Cloudflare

**Das Ziel:** Deine Inhalte liegen in einem **privaten** Repo. Die App liegt in einem **öffentlichen** Repo und enthält selbst keine Inhalte. Ein kleiner Server bei Cloudflare gibt das Wissen nur an dich weiter, wenn du den geheimen Schlüssel hast. Handy und Mac gleichen sich automatisch ab, auch offline.

| Was | Wo | Sichtbar für |
|---|---|---|
| App (Code, keine Inhalte) | Repo **Lexikon** | alle |
| Texte und Wissen (`wissen.json`) | Repo **Knowledge** | nur du |
| Deine Notizen und Änderungen | Cloudflare-Speicher + dein Gerät | nur mit Schlüssel |

Plane etwa 40 Minuten ein und arbeite am Mac. Tippen im Terminal brauchst du nicht (außer optional bei Schritt 4).

---

## Schritt 1 – Repo „Knowledge“ (privat) füllen

1. Öffne dein Repo **Knowledge** auf github.com. Prüfe, dass oben „Private“ steht.
2. **Add file → Upload files**.
3. Ziehe die drei Dateien aus `Knowledge_privat.zip` hinein (vorher entpacken): `wissen.json`, `lexikon.md`, `LIESMICH.md`.
4. Unten **Commit changes**.

## Schritt 2 – Repo „Lexikon“ (öffentlich) füllen

1. Entpacke `Lexikon_oeffentlich.zip`.
2. Öffne dein Repo **Lexikon** → **Add file → Upload files**.
3. Ziehe den **gesamten Inhalt** hinein, also die Ordner `public` und `src` **und** die Dateien daneben. Ziehe die **Ordner** und nicht einzelne Dateien aus den Ordnern, sonst geht die Struktur verloren.
4. **Commit changes**. Danach siehst du im Repo die Ordner `public` und `src`.

In diesem öffentlichen Repo steht **kein** Lexikon-Inhalt. Du kannst das selbst prüfen: Suche im Repo nach einem Wort aus deinem Wissen, es findet nichts.

## Schritt 3 – Lesezugriff auf das private Repo (Token)

Der Server braucht einen Schlüssel, damit er dein privates Repo **lesen** darf. Er kann nichts ändern.

1. GitHub → oben rechts dein Bild → **Settings** → ganz unten links **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Name: `lexikon-lesen`. Ablauf: z. B. 1 Jahr (trage dir den Termin in den Kalender ein, danach neuen Token erzeugen).
3. **Repository access → Only select repositories** → nur **Knowledge** auswählen.
4. **Permissions → Repository permissions → Contents → Read-only**. Sonst nichts.
5. **Generate token**. Kopiere den Token **sofort** (er beginnt mit `github_pat_…`). Du siehst ihn nur einmal. Lege ihn im Passwort-Manager ab.

## Schritt 4 – Cloudflare verbinden

1. dash.cloudflare.com → **Workers & Pages** → **Create** → **Import a repository**.
2. GitHub verbinden und den Zugriff **nur auf das Repo Lexikon** erlauben.
3. Repo **Lexikon** auswählen. Voreinstellungen lassen (Projektname `lernlexikon-pflege`, Build-Befehl leer, Deploy-Befehl `npx wrangler deploy`). **Deploy**.
4. Nach 1 bis 2 Minuten hast du eine Adresse wie `https://lernlexikon-pflege.DEINNAME.workers.dev`. Das ist dein Link.

Die Menünamen bei Cloudflare ändern sich manchmal etwas, der Ablauf bleibt gleich. Falls der Deploy wegen des Speichers (KV) scheitert, siehe ganz unten.

## Schritt 5 – Drei geheime Werte eintragen

Cloudflare → dein Worker → **Settings → Variables and Secrets → Add**. Jeweils Typ **Secret**:

| Name | Wert |
|---|---|
| `SYNC_KEY` | dein Sync-Schlüssel: ein langes Zufallspasswort (mind. 32 Zeichen) aus dem Passwort-Manager. Alternativ im Terminal: `openssl rand -base64 32` |
| `GITHUB_TOKEN` | der Token aus Schritt 3 |
| `WISSEN_REPO` | `DEINNAME/Knowledge` (dein GitHub-Name, ein Schrägstrich, der Name des privaten Repos, genau so geschrieben) |

Danach **Deploy** bestätigen. Den `SYNC_KEY` brauchst du auf jedem Gerät, bewahre ihn gut auf.

## Schritt 6 – Geräte verbinden

**Zuerst das Gerät mit deinen bisherigen Notizen** (falls du welche hast, siehe „Alte Notizen übernehmen“). Danach das zweite.

- **Mac:** Link in Safari oder Chrome öffnen → oben rechts `⋯` → **☁ Abgleich einrichten** → Schlüssel einfügen → **Speichern und abgleichen**. Die Bücher erscheinen im Regal.
- **iPhone:** Link in Safari öffnen, Schlüssel genauso eintragen. Dann **Teilen → Zum Home-Bildschirm**. Die App vom Home-Bildschirm hat auf dem iPhone einen **eigenen Speicher**. Öffne sie einmal und trage den Schlüssel dort noch einmal ein.

Oben steht dann **☁ abgeglichen**. **Test:** Notiz am Handy schreiben, kurz warten, am Mac neu laden.

## Alte Notizen übernehmen

Hast du in einer früheren Version (Claude-Link oder HTML-Datei) eigene Notizen oder Änderungen gemacht:
1. Dort `⋯` → **Sichern als Datei (JSON)**.
2. Im neuen Link zuerst den Schlüssel eintragen (Schritt 6), dann `⋯` → **Gesicherte Datei laden …**. Ab da gehören sie dem neuen Server.

Hast du nichts Eigenes eingetragen, überspringst du das.

---

## Gut zu wissen

- **Offline:** Ohne Netz kannst du lesen und schreiben. Sobald du online bist, gleicht sich alles ab. Das Wissen wird auf dem Gerät zwischengespeichert.
- **Der letzte Stand gewinnt.** Ändere nicht gleichzeitig auf zwei Geräten. Warte auf „☁ abgeglichen“, bevor du wechselst. Eine überschriebene Fassung bleibt auf dem Gerät (`⋯` → „Überschriebene Fassung sichern“).
- **Sicherungen:** Der Server legt stündlich eine Kopie deiner Notizen ab (60 Tage). Zusätzlich ab und zu `⋯` → „Sichern als Datei“.
- **Wissen aktualisieren:** Ändert sich `wissen.json` im Repo Knowledge, holt sich die App den neuen Stand beim nächsten Öffnen (der Server merkt sich ihn bis zu 1 Minute). Deine Notizen und eigenen Textänderungen bleiben dabei erhalten.
- **App aktualisieren:** Im Repo Lexikon den Ordner `public` ersetzen (Add file → Upload files). Cloudflare veröffentlicht automatisch.
- **Keine Patientendaten** ins Lexikon schreiben.
- **Kosten:** Der kostenlose Tarif von GitHub und Cloudflare reicht dafür.
- **Wer den Link kennt,** sieht nur eine leere App. Ohne Schlüssel bekommt er weder Wissen noch Notizen. Noch mehr Schutz wäre „Cloudflare Access“ (E-Mail-Code vor der Seite), das lässt sich später nachrüsten.

## Wenn etwas nicht klappt

Unter `⋯` steht in der Statuszeile, was fehlt.
- **„Schlüssel fehlt oder falsch“:** Schlüssel neu eintragen, achte auf Leerzeichen am Anfang oder Ende.
- **„WISSEN_REPO und GITHUB_TOKEN fehlen“:** Schritt 5 prüfen (Namen genau so, Typ Secret, danach Deploy).
- **„wissen.json oder Repo nicht gefunden“:** `WISSEN_REPO` falsch geschrieben, die Datei fehlt im Repo, oder der Token hat keinen Zugriff auf das Repo Knowledge.
- **„Token ungültig oder ohne Leserecht“:** Token abgelaufen oder ohne „Contents: Read-only“. Neu erzeugen und bei Cloudflare ersetzen.
- **„Abgleich gestört“:** Du bist offline oder der Server ist nicht erreichbar. Es geht nichts verloren, die Änderungen werden später übertragen.
- **Deploy schlägt fehl:** Im Worker unter **Deployments** das Protokoll öffnen und mir die Fehlermeldung schicken.

## Wenn der Speicher fehlt

Normalerweise legt Cloudflare den Speicher selbst an. Falls nicht:
1. Cloudflare → **Storage & databases → KV → Create** (Name z. B. `lexikon`). Die angezeigte **ID** kopieren.
2. In GitHub im Repo Lexikon die Datei `wrangler.jsonc` öffnen (Stift-Symbol) und diese Zeile ändern: `"kv_namespaces": [{ "binding": "LEX", "id": "HIER-DIE-ID" }],`
3. Commit. Cloudflare veröffentlicht neu.

## Nur für Neugierige

- `test_worker.mjs`: testet den Server ohne Cloudflare (`node test_worker.mjs`).
- `ALLOWED_ORIGINS` in `wrangler.jsonc`: nur nötig, wenn die App woanders liegt als der Server.
