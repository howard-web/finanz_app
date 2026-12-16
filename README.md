# Finanzen – Personal Finance & Portfolio

Lokale Web-App für den Überblick über die eigenen Finanzen: mehrere Konten (Giro, Tagesgeld, Darlehen …), Einnahmen und Ausgaben, Umbuchungen, Abos und Daueraufträge, Wertpapierdepot mit aktuellen Kursen, Dividenden und Nettovermögen, alles in Euro. Die Daten liegen in einer SQLite-Datei auf deinem Rechner. Im Browser lässt sie sich als App installieren und öffnet sich dann in einem eigenen Fenster mit Symbol im Dock bzw. Startmenü.

![Version](https://img.shields.io/badge/version-1.0.0-2563eb)
![Lizenz](https://img.shields.io/badge/Lizenz-MIT-16a34a)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2d3748?logo=prisma)
![SQLite](https://img.shields.io/badge/SQLite-lokal-003b57?logo=sqlite)

<p>
  <img src="docs/screenshots/dashboard-hell.jpg" alt="Dashboard im hellen Modus" width="49%">
  <img src="docs/screenshots/dashboard-dunkel.jpg" alt="Dashboard im dunklen Modus" width="49%">
</p>

## Funktionen

**Konten**
- Beliebig viele Konten anlegen: Girokonto, Tagesgeld, Sparkonto, Kreditkarte, Darlehen, Bargeld
- Jedes Konto mit eigenem Startguthaben und Kontostand-Abgleich; Schulden (Darlehen, Kreditkarte) als negativer Stand
- Konten archivieren (bleiben im Vermögen) oder löschen, solange keine Buchungen daran hängen

**Cashflow**
- Einnahmen und Ausgaben mit Konto, Kategorie, Datum, Notiz und Gegenpartei erfassen, bearbeiten und löschen
- **Umbuchungen** zwischen eigenen Konten (z. B. aufs Tagesgeld sparen, Darlehensrate zahlen); sie zählen nicht als Einnahme oder Ausgabe
- Monatsansicht mit Summen für Einnahmen, Ausgaben und Saldo; Filter nach Einnahmen, Ausgaben, Umbuchungen und nach Konto

**Abos & Daueraufträge**
- Wiederkehrende Buchungen: wöchentlich, monatlich, vierteljährlich oder jährlich
- Fällige Termine werden automatisch gebucht, auch rückwirkend und ohne Dubletten
- Auch als wiederkehrende Umbuchung, z. B. Sparplan oder Kreditrate; bestehende Ausgaben-Abos lassen sich umwandeln
- Pausieren, Fortsetzen, Bearbeiten (inkl. Konto), Übersicht der monatlichen Fixkosten

**Portfolio**
- Käufe mit Ticker, Anzahl, Kaufpreis und Kaufdatum erfassen; das Symbol wird bei Yahoo Finance geprüft
- Aktuelle Kurse, Wert, Gewinn/Verlust und Gesamtrendite, umgerechnet in EUR (auch USD, GBp usw.)
- Depotverlauf aus historischen Schlusskursen

**Dividenden**
- Erkennt Ausschüttungen deiner Wertpapiere und schlägt sie vor: brutto und geschätztes Netto
- Buchen mit dem tatsächlich erhaltenen Betrag oder mit einer importierten Gutschrift verknüpfen
- Summen je Jahr und je Wertpapier

**CSV-Import für Kontoauszüge**
- Erkennt die Formate von Sparkasse, ING, DKB, comdirect, Volksbank/Raiffeisenbank und N26; andere Banken lassen sich manuell zuordnen
- Vorschau vor dem Import mit Kategorie-Vorschlägen, die aus früheren Buchungen lernen; Zielkonto wählbar
- Erkennt bereits importierte Zeilen und mögliche Dubletten; jeder Import lässt sich rückgängig machen

**Dashboard**
- Nettovermögen (alle Konten inkl. Schulden + Depotwert), Summe der Kontostände, Einnahmen und Saldo des Monats, Fixkosten
- Ausgaben nach Kategorie und Depotwert-Entwicklung als Diagramm

**Oberfläche**
- Deutsch und Englisch, umschaltbar in der Seitenleiste; Zahlen und Datumsangaben im passenden Format
- Heller und dunkler Modus (folgt auf Wunsch dem Betriebssystem)
- Große, gut lesbare Schrift; funktioniert auch auf schmalen Bildschirmen

<p>
  <img src="docs/screenshots/konten-dunkel.jpg" alt="Konten im dunklen Modus" width="49%">
  <img src="docs/screenshots/portfolio-dunkel.jpg" alt="Portfolio im dunklen Modus" width="49%">
</p>

## Vorstellungsseite

<img src="docs/screenshots/vorstellung.jpg" width="720" alt="Vorstellungsseite „Ein Abend mit dem Kassenbuch“ mit fallenden Münzen auf einem Münzstapel">

„Ein Abend mit dem Kassenbuch“ stellt die App im Stil der Vorstellungsseiten meiner anderen Apps vor: Buchungen fallen als Münzen auf den Stapel, dazu Bildschirmfotos mit Beispieldaten. Bei laufender App unter http://localhost:3000/vorstellung.html erreichbar, in der App über den Link „Was kann die App?“ in der Fußzeile. Quelle: [`public/vorstellung.html`](public/vorstellung.html) (Bilder und Schriften in `public/vorstellung/`); `?ohne-app` blendet die Knöpfe zur App aus.

## Schnellstart

Voraussetzung: [Node.js](https://nodejs.org) **22.12 oder neuer**.

```bash
git clone git@github.com:howard-web/finanz_app.git
cd finanz_app

npm install                    # installiert Abhängigkeiten und erzeugt den Prisma Client
cp .env.example .env           # Konfiguration (Pfad zur Datenbank)
npx prisma migrate deploy      # legt die Datenbank prisma/dev.db an
npm run db:seed                # optional: Beispieldaten laden

npm run dev
```

Danach läuft die App unter **http://localhost:3000**. Du wirst automatisch auf `/de` oder `/en` weitergeleitet, je nach zuletzt gewählter Sprache bzw. Browser-Sprache.

> **Achtung:** `npm run db:seed` löscht alle vorhandenen Daten und ersetzt sie durch Beispieldaten. Nur für einen ersten Eindruck verwenden.

### Als App installieren (für den Alltag)

Für die tägliche Nutzung die App im Produktionsmodus starten – schneller als der Entwicklungsserver und nur auf diesem Rechner erreichbar:

```bash
npm run app                    # baut die App und startet sie auf http://localhost:3000
```

Dann im Browser einmalig als App installieren; sie öffnet sich danach in einem eigenen Fenster mit eigenem Symbol im Dock bzw. Startmenü:

- **Chrome / Edge:** Menü ⋮ → „Streamen, speichern und teilen“ → „Seite als App installieren …“ (oder das Installieren-Symbol rechts in der Adressleiste)
- **Safari (macOS):** Ablage → „Zum Dock hinzufügen …“

Der Server (`npm run app`) muss laufen, solange die App benutzt wird. Nach Code-Änderungen einfach neu starten – `npm run app` baut jedes Mal neu.

### Autostart beim Anmelden (macOS)

Damit die installierte App immer funktioniert, kann macOS den Server beim Anmelden im Hintergrund starten (und nach einem Absturz neu starten). Dafür eine Datei `~/Library/LaunchAgents/de.finanzen.app.plist` anlegen – Pfade anpassen:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>de.finanzen.app</string>
  <key>WorkingDirectory</key><string>/Pfad/zu/finanz_app</string>
  <key>ProgramArguments</key>
  <array>
    <string>/opt/homebrew/bin/node</string>
    <string>node_modules/next/dist/bin/next</string>
    <string>start</string><string>-H</string><string>localhost</string><string>-p</string><string>3000</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict><key>NODE_ENV</key><string>production</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>/Users/DEIN-NAME/Library/Logs/finanzen.log</string>
  <key>StandardErrorPath</key><string>/Users/DEIN-NAME/Library/Logs/finanzen.log</string>
</dict>
</plist>
```

Der Dienst startet den fertigen Build, also vorher einmal `npm run build` ausführen. Steuerung:

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/de.finanzen.app.plist   # einschalten (startet sofort)
launchctl kickstart -k gui/$(id -u)/de.finanzen.app                             # neu starten, z. B. nach npm run build
launchctl bootout gui/$(id -u)/de.finanzen.app                                  # ausschalten (bis zum nächsten bootstrap)
tail -f ~/Library/Logs/finanzen.log                                             # Ausgaben ansehen
```

> **Liegt das Projekt in „Dokumente“, „Schreibtisch“ oder „Downloads“?** Dann blockiert macOS den Zugriff für Hintergrunddienste ohne Rückfrage – der Server hängt still. Abhilfe: Systemeinstellungen → Datenschutz & Sicherheit → Festplattenvollzugriff → „+“ → mit ⌘⇧G den echten Node-Pfad wählen (`readlink -f $(which node)`, z. B. `/opt/homebrew/Cellar/node/<version>/bin/node`). Nach einem Node-Update ändert sich dieser Pfad; dann die Freigabe erneuern. Alternativ das Projekt außerhalb dieser Ordner ablegen.

Solange der Dienst läuft, ist Port 3000 belegt: `npm run app` und `npm run dev` dann auf einem anderen Port starten (`npm run dev -- -p 3002`) oder den Dienst vorher ausschalten.

### Erste Schritte mit eigenen Daten

1. **Konten:** deine Konten anlegen und jeweils den aktuellen Kontostand mit Datum als Startguthaben eintragen (Darlehen mit negativem Betrag), damit das Nettovermögen stimmt.
2. **Portfolio:** Wertpapiere mit Kaufdatum erfassen, z. B. `AAPL`, `SAP.DE` oder `VWCE.DE`. Den Kaufpreis gibst du in der Handelswährung des Tickers an.
3. **Cashflow:** Buchungen und Umbuchungen erfassen oder Kontoauszüge per **CSV-Import** einlesen. Wiederkehrende Posten mit dem Haken „Wiederkehrend“ anlegen.
4. **Dividenden:** Erkannte Ausschüttungen prüfen und buchen.

## Skripte

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver auf Port 3000 |
| `npm run app` | Produktions-Build erstellen und nur lokal starten (Port 3000) – für den Alltag |
| `npm run build` / `npm start` | Produktions-Build erstellen und starten |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Neue Migration nach Schema-Änderung erstellen (`prisma migrate dev`) |
| `npm run db:seed` | Beispieldaten laden (**löscht vorhandene Daten**) |
| `npm run db:studio` | Datenbank im Browser ansehen (Prisma Studio) |

## Daten & Datenschutz

- **Alles bleibt lokal:** Alle Daten liegen in `prisma/dev.db` auf deinem Rechner. Datenbank und `.env` sind von Git ausgeschlossen. Für ein Backup kopierst du einfach `prisma/dev.db`.
- **Yahoo Finance:** Die App fragt dort nur Ticker-Symbole ab (Kurse, Kursverlauf, Dividenden, Wechselkurse), keine persönlichen Daten.
- **CSV-Import:** Die Datei wird im Browser gelesen. An den lokalen Server gehen nur Datum, Betrag, Gegenpartei und Verwendungszweck, keine IBANs oder Kontodaten.
- **Keine Anmeldung:** Die App hat keine Benutzerverwaltung und ist für die Nutzung auf dem eigenen Rechner gedacht. Betreibe sie nicht öffentlich im Internet. `npm run app` startet sie deshalb nur auf `localhost`, also nicht im Heimnetz erreichbar.

## Tech-Stack

- [Next.js 16](https://nextjs.org) (App Router, Server Actions, Cache Components) mit React 19 und TypeScript
- [Tailwind CSS 4](https://tailwindcss.com) mit eigenen Farb-Tokens für Hell/Dunkel, Icons von [Lucide](https://lucide.dev)
- [Prisma 7](https://www.prisma.io) mit SQLite über `better-sqlite3`
- [yahoo-finance2](https://github.com/gadicc/yahoo-finance2) für Kurse, Wechselkurse und Dividenden
- [Recharts](https://recharts.org) für Diagramme, [Zod](https://zod.dev) für die Validierung

## Projektstruktur

```
prisma/
  schema.prisma        Datenmodell
  migrations/          Datenbank-Migrationen
  seed.ts              Beispieldaten
src/
  app/[lang]/          Seiten (je Sprache): Dashboard, Konten, Cashflow, Abos, Portfolio, Dividenden, Import, Einstellungen
  app/manifest.ts      Web-App-Manifest (Name, Fenster, Symbole) für die Installation im Browser
  i18n/                Sprachen: Wörterbücher (de.ts, en.ts), Zugriff für Server und Browser
  proxy.ts             Weiterleitung von Adressen ohne Sprachpräfix
  actions/             Server Actions (Speichern, Löschen, Import …)
  components/          UI-Komponenten, Formulare, Diagramme
  lib/                 Fachlogik: Konten, Umbuchungen, Portfolio, Dividenden, wiederkehrende Buchungen
  lib/market/          Yahoo Finance (Kurse mit Cache) und Wechselkurse
  lib/import/          CSV-Parser, Bank-Erkennung, Kategorie-Regeln
public/icons/          App-Symbole (PNG; Quellen icon.svg, icon-maskable.svg)
public/vorstellung.html  Vorstellungsseite (Bilder und Schriften in public/vorstellung/)
docs/screenshots/      Bilder für diese README
```

## Wie gerechnet wird

<details>
<summary>Details zu Beträgen, Kontostand, Kursen und Import</summary>

- **Sprachen:** Jede Seite gibt es unter `/de/…` und `/en/…`, beide werden vorgerendert. Kategorien werden unter ihrem deutschen Namen gespeichert und nur in der Anzeige übersetzt. Betragseingaben verstehen beide Schreibweisen (`1.234,56` und `1,234.56`). Neue Texte gehören in `src/i18n/dictionaries/de.ts`; die Typprüfung meldet, wenn sie in `en.ts` fehlen.
- **Beträge** werden als ganze Cent gespeichert, Datumswerte als UTC-Mitternacht. So gibt es weder Rundungsfehler noch Verschiebungen durch Zeitzonen oder Sommerzeit.
- **Kontostand je Konto** = Startguthaben (Kontostand am Ende eines Stichtags) + alle Buchungen dieses Kontos *nach* dem Stichtag. Ohne Startguthaben ist es der Saldo aller Buchungen des Kontos. Buchungen am oder vor dem Stichtag zählen weiterhin in den Monatsauswertungen.
- **Nettovermögen** = Summe aller Konten (Schulden negativ, archivierte Konten eingeschlossen) + aktueller Depotwert.
- **Umbuchungen** werden als zwei verknüpfte Buchungen gespeichert: Abgang auf dem einen, Zugang auf dem anderen Konto. Sie verändern beide Kontostände, zählen aber nicht in Einnahmen, Ausgaben, Saldo, Kategorien oder Fixkosten.
- **Wiederkehrende Buchungen** werden beim Seitenaufruf bis einschließlich heute gebucht. Termine werden immer vom Startdatum aus berechnet: Ein Abo am 31. bucht in kürzeren Monaten am Monatsletzten und springt danach wieder auf den 31. Doppelte Buchungen verhindert ein eindeutiger Schlüssel (Regel + Datum). Beim Fortsetzen einer pausierten Regel werden verpasste Termine nicht nachgebucht.
- **Kurse** werden bis zu 6 Stunden zwischengespeichert. Ist Yahoo nicht erreichbar, zeigt die App den letzten bekannten Kurs und markiert ihn als veraltet.
- **Fremdwährungen** werden mit dem aktuellen Wechselkurs in EUR umgerechnet. Kurse in Pence (GBp) werden durch 100 geteilt.
- **Depotverlauf:** historische Schlusskurse × Bestand ab Kaufdatum.
- **Dividenden:** Grundlage sind Ex-Tag und Betrag pro Aktie von Yahoo, gerechnet wird mit dem Bestand vor dem Ex-Tag. Das Netto wird mit einem einstellbaren Steuersatz geschätzt (Standard 26,375 % = Abgeltungsteuer + Soli).
- **CSV-Import:**
  - Eine Zeile gilt als bereits importiert, wenn Datum, Betrag und Text übereinstimmen. Gleiche Zeilen in einer Datei werden durchnummeriert.
  - Als mögliches Duplikat gilt eine manuelle oder Abo-Buchung mit gleichem Betrag innerhalb von ±3 Tagen.

</details>

## Bekannte Einschränkungen

- **Keine Verkäufe:** Die App kennt nur Käufe. Der Bestand ist die Summe der erfassten Käufe.
- **Wechselkurs:** Einstand, Depotverlauf und Dividenden werden mit dem *aktuellen* Wechselkurs umgerechnet. Währungsgewinne oder -verluste seit dem Kauf sind nicht enthalten.
- **Dividenden:** Yahoo liefert den Ex-Tag, nicht den Zahltag. Das Datum der Gutschrift passt du beim Buchen an.
- **Yahoo Finance** hat keine offizielle API. Wenn Yahoo etwas ändert, können Kurse vorübergehend fehlen.
- **Nur Euro:** Euro ist die einzige Basiswährung.

## Lizenz

© 2026 Ralf Völker. Veröffentlicht unter der [MIT-Lizenz](LICENSE): Du darfst den Code frei nutzen, verändern und weitergeben, auch kommerziell, solange der Copyright-Hinweis und der Lizenztext erhalten bleiben. Die Software wird ohne Gewähr bereitgestellt.
