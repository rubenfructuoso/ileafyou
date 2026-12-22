# CLAUDE.md – i leaf you

Kontext für Claude Code. Erst lesen, dann arbeiten.

## Worum es geht

„i leaf you“ ist eine Pflanzenpflege-App von Rubén Fructuoso, als PWA für iPhone und Android. Der Name spielt mit „I love you“ und „I leave you“. Die App gibt es auf Deutsch, Englisch, Spanisch und Französisch. Früherer Arbeitstitel: Blattwerk. Kernidee: Pflege wird zum Spiel. Wer pünktlich giesst, sammelt Punkte und steigt Levels auf, die Bildmarke (eine Topfpflanze) wächst dabei mit. Wer Pflanzen vernachlässigt, fällt zurück.

Die App bleibt grundsätzlich **kostenlos**. Eine KI-Erkennung als Abo ist eine spätere Option, nicht jetzt.

## Stack und Regeln

- **Vanilla HTML, CSS, JS.** Kein Framework, kein Build-Schritt, keine npm-Abhängigkeiten im Frontend. So bleibt das Projekt ohne Toolchain wartbar.
- **PHP ≥ 8.1** nur für `api/`: Erkennungs-Proxy, Konten, Sync. MariaDB bei Hosttech (Tabellen mit Präfix `ileafyou_`, legt `api/lib.php` selbst an); lokal SQLite über `db_dsn`.
- Daten liegen in IndexedDB (Datenbank `ileafyou`, Store `kv`, Schlüssel `ileafyou.v1`) als JSON-String, ohne das 5-MB-Limit von localStorage. Alte Daten aus `localStorage` (`ileafyou.v1`, `blattwerk.v1`) übernimmt `load()` beim ersten Start; ohne IndexedDB bleibt localStorage als Rückfall. Änderungen am Datenmodell brauchen eine Migration in `normalize()` (läuft beim Laden und beim Import), bestehende Daten dürfen nicht verloren gehen.
- Datensicherung: „Daten sichern“ lädt `ileafyou-JJJJ-MM-TT.json` herunter (`{ app, v, exported, state }`), „Sicherung laden“ ersetzt nach Rückfrage alles auf dem Gerät.
- Geheimnisse (API-Schlüssel) nie ins Frontend und nie ins Repo. Konfiguration: `ileafyou-config.php` über dem Webroot, Vorlage in `api/config.example.php`.
- `VERSION` in `sw.js` setzt der Deploy-Workflow automatisch auf den Commit-Hash. Neue Shell-Dateien in `SHELL` in `sw.js` eintragen.
- Deployment: Push auf `main` lädt per FTPS nach `/ileafyou.rekreativ.ch` (Hosttech `181.hosttech.eu`, Benutzer `rekreativ`, Secret `FTP_PASSWORD`), siehe `.github/workflows/deploy.yml`.
- **Direkt auf `main` arbeiten:** committen und `main` pushen, keine Branches und keine Pull Requests. Jeder Push geht sofort live.
- Kleine, gezielte Änderungen statt Komplett-Umbauten. Rubén bevorzugt iteratives Verfeinern.

## Konten und Sync

- Eigene Konten mit E-Mail und Passwort (`api/auth.php`), Sitzung als httpOnly-Cookie `ily_session` (1 Jahr, Token gehasht in `sessions`). POSTs brauchen den Header `X-ILY: 1` (CSRF-Schutz), Fehler kommen als Code (`{ error: 'login_bad' }`), die App übersetzt sie mit `err_<code>`.
- Abgemeldet zeigt die App eine **Landingpage** (`landingHtml()` in `account.js`): wachsende Pixelpflanze, kurze Vorstellung aller Funktionen (`LAND_FEATS`, Texte `land_<k>_h`/`land_<k>`, neun Punkte mit Pixel-Symbolen; neue Funktionen dort ergänzen), Registrieren/Anmelden-Formular (`#authBox`), Kontakt. Die Kontaktadresse steht nie als Text im Code (Spamschutz): rückwärts als Zeichencodes in `MAILC`, erst beim Antippen von „E-Mail schreiben“ zusammengesetzt. Webseite ruben.fructuoso.info. Spenden-Link „Mit PayPal spenden“ im Fuss der Landingpage und unter Einstellungen → Unterstützen (`don_*`): Link auf PayPal.me (`DONATE_URL` in `account.js`). Spenden als Knopf (`.donbtn`). Impressum und Datenschutz: eigene Seite `legal.html` (vier Sprachen als Abschnitte `#de-impressum`, `#de-datenschutz`, `#en-privacy` …, Kontakt dort ebenfalls per Zeichencodes), verlinkt im Fuss der Landingpage und unten in den Einstellungen (`legalLinks()`). Bei neuen Diensten oder Daten den Datenschutz-Text in allen vier Sprachen nachführen. Passwort-Zurücksetzen zeigt nur das Formular.
- **Anmeldung ist Pflicht, sobald die Datenbank konfiguriert ist.** Ohne `db_name`/`db_dsn` meldet `auth.php?a=status` `configured:false`, dann läuft die App wie früher nur auf dem Gerät.
- Sync (`api/sync.php`, `js/account.js`): ganzer Zustand als JSON mit Revision. Fotos stehen im Server-Zustand nur als Verweis `ily-photo:<sha256>` und liegen einzeln in `photos`. Speichern markiert „dirty“ und lädt nach 1,5 s hoch; beim Öffnen und bei Rückkehr in die App wird zuerst geholt. Bei Konflikt (409) führt `merge()` zusammen: Pflanzen und Log-Einträge nach `id` vereint, bei gleicher `id` gewinnt die neuere Fassung (`mod`, ms; setzt `stamp()` in `save()` für geänderte Pflanzen und Einträge, `stampReset()` nach Laden/Sync), gelöschte Pflanzen über `state.deleted`. Fehlt ein Foto auf dem Server, behält `unpack()` das lokale. Der Server löscht Fotos beim Speichern nicht mehr (früher hat ein Gerät mit altem Stand so Fotos anderer Geräte gelöscht, 17.11.2026). Import und Zurücksetzen ersetzen den Server-Stand (`replaced()`).
- Offline arbeitet ein angemeldetes Gerät mit dem letzten Stand weiter und synchronisiert später. Abmelden löscht die Daten auf dem Gerät (sie liegen auf dem Server).
- Passwort vergessen: `auth.php?a=forgot` schickt per `mail()` einen Link `?reset=<token>` (1 Stunde gültig). Die Mailtexte stehen in `auth.php` (`RESET_MAIL`), nicht in `i18n.js`.
- Push-Erinnerungen (`api/push.php`, `api/webpush.php`, `api/reminders.php`, `api/cron.php`): Web Push ohne Bibliotheken, VAPID-Schlüssel erzeugt der Server selbst (Tabelle `meta`), Inhalt verschlüsselt (aes128gcm). Abos pro Gerät in `push_subs` mit Zeitzone und Uhrzeit (Standard 18 Uhr, wählbar in den Einstellungen). Ein Cron-Job ruft stündlich `api/cron.php?key=<cron_key>` auf; pro Gerät höchstens eine Nachricht am Tag und nur, wenn etwas fällig ist (`due_in()` rechnet wie `dueOn()` in `app.js`, bei Änderungen beide anpassen). Texte der Benachrichtigungen in `PUSH_TEXT` in `reminders.php`. Abmelden meldet das Gerät von den Erinnerungen ab. Auf dem iPhone nur in der installierten App (ab iOS 16.4). Sind Erinnerungen auf dem Gerät aus (und nicht blockiert), zeigt die Startseite einen dezenten Hinweis mit Uhrzeit-Auswahl (gleich wie `pushHour()` in den Einstellungen) und „Einschalten“ (auf dem iPhone im Browser: „App installieren“); „Später“ blendet ihn 14 Tage aus, nach dem dritten Mal ganz (`pushNudgeHtml()` in `account.js`, localStorage `ileafyou.pushNudge`). Geht ein Abo verloren (Neuinstallation, neues Icon, Browserdaten): Merker `ileafyou.pushOn` pro Gerät; ist die Erlaubnis noch da, abonniert `pushRefresh()` beim Start still neu, sonst erscheint der Hinweis mit „wieder einschalten“ (`nudge_again`), auch wenn er früher weggeklickt wurde. Nach Neuinstallation ohne Erlaubnis muss das Einschalten angetippt werden (Browser-Regel).
- Installations-Hinweis oben (`instHint()`, Element `#instHint` über `#app`, auch auf der Anmeldeseite): nur auf Handys und nicht in der installierten App; Android nur, wenn Chrome die Installation anbietet (`beforeinstallprompt`, Chromes eigenes Banner ist unterdrückt), mit „Installieren“; iPhone mit Kurzanleitung. × blendet ihn pro Gerät aus (localStorage `ileafyou.instHint`). Der Knopf „App installieren“ unten bleibt. Solange er sichtbar ist, entfällt der iPhone-Push-Hinweis.
- Theme-Farbe im hellen Design ist Moos (`#2F5A35`), damit Android die grüne Navigationsleiste mit weissen Buttons zeigt.
- Einstellungen (Zahnrad oben rechts): Konto, Darstellung (pro Gerät in localStorage `ileafyou.theme`, `themeSeg()`, auch auf der Landingpage unter Sprache), Sprache, Garten, Daten, Server-Infos (`api/server.php`, Sicherheitsstand in `PHP_SICHER` nachführen).

## Sprachen und Texte

- **Vier Sprachen:** Deutsch, Englisch, Spanisch, Französisch. Alle Texte stehen in `js/i18n.js`, im Code nur über `tr('schlüssel', { variablen })`. Nie Text hart codieren. Neue Schlüssel immer in allen vier Sprachen ergänzen.
- Sprache: beim ersten Start aus der Browsersprache (Fallback Englisch), danach `state.lang`, umschaltbar in den Einstellungen (und auf der Anmeldeseite). Statische Texte im HTML über `data-i18n`, `data-i18n-ph`, `data-i18n-aria`.
- Datumsformate über `locale` je Sprache (de-CH, en-GB, es-ES, fr-CH).
- Deutsch in Schweizer Schreibweise: **ss statt ß**.
- Typografie je Sprache: ’ als Apostroph; Anführungszeichen „ “ (DE), “ ” (EN), « » (ES), « » mit geschütztem Leerzeichen (FR); im Französischen geschütztes Leerzeichen vor : ? !. Im Code bleiben ' und ".
- Ausnahme: Pflanzennamen der Pflegetabelle stehen mit allen vier Sprachen direkt in `js/care.js` (Daten, keine Bedienungstexte).
- Vom Nutzer eingegebene Texte (Pflanzennamen, Orte, Notizen) werden nicht übersetzt.
- Ton: kurz, direkt, freundlich, nicht übererklärend. Buttons sagen, was passiert („Pflanze speichern“, nicht „Absenden“).
- Fehlermeldungen erklären, was los ist und was hilft. Keine Entschuldigungen.

## Corporate Design

**Schriften** (beide SIL Open Font License):
- *Press Start 2P* (Pixel-Schrift, nur 400, `fonts/press-start-2p-latin*.woff2`) für Logo, Titel, Pflanzennamen, Level-Namen; sehr breit, Grössen 12/16 px, Wortmarke 20 px. CC Pixel Arcade gibt es nur über ein Adobe-Webprojekt
- *JetBrains Mono* (Monospace, variabel 100–800, `fonts/jetbrains-mono-latin*.woff2`) für Text und Bedienung, 15 px

**Farben** (Tokens in `css/app.css` unter `:root`, Dunkelmodus inklusive):

| Name | Hell | Rolle |
|---|---|---|
| Moos | `#2F5A35` | Hauptfarbe, Buttons, Fortschritt |
| Trieb | `#9BD25B` | Wachstum, Level-ups, Erfolge |
| Erde | `#3B2A20` | Schrift, ersetzt Schwarz |
| Kalk | `#F2F4EC` | Grund |
| Giesswasser | `#2F7CB0` | alles rund ums Giessen |
| Dünger | `#E0A43A` | alles rund ums Düngen, Herz im Logo |

**Spiel-Icons:** Abzeichen, Serie (Flamme) und „Tag geschafft“ (Medaille) sind 16×16-Pixel-Sprites im 16-Bit-Konsolenstil, definiert als Zeichenraster in `PIX` mit Palette `PIXPAL` in `app.js`, gerendert als SVG mit `crispEdges`. Eigene Motive, keine Figuren oder Gegenstände aus bestehenden Spielen. Neue Sprites im gleichen Raster und mit der gleichen Palette anlegen. Logo, Wachstumsstufen, Pflanzen-Symbole (`KINDS`, wählbar im Formular, wenn kein Foto da ist) und Spiel-Icons teilen Raster und Palette. Die App enthält keine Emojis mehr. Press Start 2P für Titel, JetBrains Mono für Text. Kleine Punkte im gleichen Raster: Wochenvorschau als Pixel-Tropfen (giessen), -Raute (düngen), -X (liegen geblieben); Erledigtes (heute und vergangene Tage) bleibt als hellgrüner Tropfen bzw. Raute stehen (`.ok`), höchstens 6 pro Tag (sonst 5 und „+n“, `dotCap()`); Protokoll-Punkte als Pixel-Raute.

**Pixel-Look der Flächen:** keine runden Ecken (`border-radius:0` global), Ecken in Treppenstufen per `clip-path: var(--pxc)` (Stufengrösse `--u`: 3 px gross, 2 px Knöpfe/Felder, 1,5 px Signets). Giess- und Level-Balken in 10 Blöcken (`mask` mit `repeating-linear-gradient`, Breite in 10-%-Schritten). Neue Flächen in die Liste der `clip-path`-Selektoren am Ende von `app.css` aufnehmen.

**Logo:** Pixel-Topfpflanze (16×16) mit Herz am Topf („love“), daneben die Wortmarke „i leaf you“ in Press Start 2P. Das Logo ist `PLANTS[7]`, gerendert über `logoSvg()`; es bleibt so.

**Spielpflanze:** eigene 8 Wachstumsstufen in `GROW` (16 × 32 Pixel, gleicher Topf mit Herz), eine pro Level, gerendert über `plantSvg(stage)`; sie wächst in die Höhe. Auf der höchsten Stufe kommen als Überraschung drei Blumen mit Gesichtern dazu (`GROW_FLOWERS`, eigene SVG-Gruppen; e = Auge, m = Mund): sie wippen, blinzeln und „singen“ per CSS-Animation (`.flw`, `sway`, `blink`, `sing`; aus bei `prefers-reduced-motion`). In der Level-Übersicht bleibt die letzte Stufe eine Silhouette (`.secret`), bis sie erreicht ist.

**Samen ernten und Gewächshaus:** Ist die Spielpflanze ausgewachsen und das Level Botanik-Legende (`canHarvest()`), bietet die Startseite „Samen ernten“ an (`harvestHtml()`, `harvestSheet()`): Die Pflanze kommt ins Gewächshaus (`game.shelf`, unter der Level-Karte, `shelfHtml()`), eine neue Art wächst ab null mit den Punkten seit dem Ernten (`game.base`, `plantStage()`, gleiche Schwellen wie `LEVELS`). Punkte und Level bleiben. Arten in `SPECIES` (`classic` = `GROW` mit `GROW_FLOWERS`, dazu `SPECIES_GROW`: Säulenkaktus, Sonnenblume, Mandarinen-Bonsai, Prunkwinde); Samen und Keimling sind bei allen `GROW[0]`/`GROW[1]`, ab Stufe 3 eigene Raster, auf Stufe 8 Gesichter (`faces: [x, y, Raster, wippt]`, `.flw.still` wippt nicht). Zur Auswahl stehen Arten, die noch nicht im Gewächshaus sind (ausgewachsen nur als Silhouette), danach alle. Neue Stufe der neuen Pflanze feiert `celebrate('grow')`. Namen in `i18n.js` (`sp`). Neue Arten: Raster in `SPECIES_GROW` ergänzen, Name in `sp` in allen vier Sprachen. Sync: `merge()` nimmt Gewächshaus und aktuelle Pflanze von der Seite mit dem längeren Gewächshaus.

**Kein Beispielgarten mehr** (Entscheid Rubén, 19.11.2026): früher geladene Beispielpflanzen erkennt `isDemo()` und die Startseite bietet einmal „Beispielpflanzen entfernen“ an (`demoHtml()`, „Behalten“ merkt sich localStorage `ileafyou.demoKeep`). Die Namen in `I18N.*.demo` bleiben nur dafür.

## Datenmodell

```js
state = {
  plants: [{
    id, name, species, siteId,           // siteId verweist auf state.sites
    location,                            // Raum oder Platz, "Raum, Detail"; Raum = Teil vor dem Komma
    family?,                             // Pflanzenfamilie aus der Foto-Erkennung (z. B. 'Araceae'), für Pflegetipps
    outdoor?, minT?, winter?, inNow?, coldAck?, coldSeason?, // draussen: verträgt Kälte bis °C, Winter inside|cool|cover|hardy|annual, im Winterquartier, Warnung für Datum erledigt, einjährig geerntet (Saison Juli–Juni, keine Frostwarnungen mehr)
    icon,                                // Pixel-Symbol, falls kein Foto: generic, monstera, herb, lemon, orchid, pothos, aloe, cactus
    waterEvery, feedEvery,               // Tage, 0 = keine Erinnerung
    winterFeed?,                         // Düngen Oktober–Februar: 'rest' (Pause) | 'half' (sparsam: halbe Dosis, mind. alle 28 Tage) | 'normal'; Vorschlag: Winterblüher (WINTER_BLOOM in care.js) 'half', sonst 'rest'
    mistEvery,                           // besprühen alle n Tage, nur Oktober–März und nicht draussen, 0 = nie; Vorschlag mistFor() in care.js, normalize() ergänzt ihn
    repotYears,                          // Topf alle n Jahre im Frühling prüfen, 0 = keine Erinnerung; Vorschlag repotFor() in care.js, normalize() ergänzt ihn
    pauseUntil?,                         // 'YYYY-MM-DD', letzter Tag einer Pause: keine Giess-/Düngerinnerung, keine Abzüge, am Tag danach fällig (dueOn() und due_in())
    notes, photo,                        // photo: JPEG als data-URL, max. 640 px
    created,                             // ISO-Datum
    log: [{ id, type, date, note, xp, bonus?, for?, days?, img?, how? }]   // how bei repot: ['pot'|'soil', 'roots', 'trim']
  }],
  lang,                                  // 'de' | 'en' | 'es' | 'fr'
  sites: [{ id, name, geo? }],           // Orte: Zuhause, Büro, Atelier …; mindestens einer; geo { lat, lon, name } für den Wetterbericht (auf 0,01° gerundet)
  site,                                  // aktiver Ort-Filter, null = alle Orte
  deleted: [{ id, at }],                 // gelöschte Pflanzen, damit der Sync sie nicht zurückholt (max. 300)
  game: { xp, level, streak, best, lastCheck, dayDone, badges: [], vacation?: { until },
          kind?, base?, stage?, shelf?: [{ kind, at }] }   // Spielpflanze nach «Samen ernten»: Art, Punkte beim Ernten, gefeierte Stufe, Gewächshaus
}
```

Die Vorschau „Nächste Tage“ zeigt 28 Tage voraus und 14 zurück (`WEEK_DAYS`, `WEEK_PAST`), sieben sichtbar, startet bei heute. Künftige Tage rechnen Wiederholungen voraus (`dayItems()`), vergangene zeigen Erledigtes aus dem Protokoll und Liegengebliebenes (`pastDay()`). Heute ist flächig in Moos markiert (`.wd.now`, im Dunkelmodus hellgrün), ohne das Wort „Heute“. Kleine Icons sind immer freigestellt (nie mit Kästchen dahinter); auf der grünen Fläche bekommen die Punkte eine 1-px-Kontur entlang der Pixelform (`drop-shadow`). Die Tage sind nicht antippbar (keine Detail-Liste mehr), Fälliges steht in „Deine Pflanzen“.

Einen eigenen Bereich „Heute dran“ gibt es nicht mehr: Fälliges steht oben in „Deine Pflanzen“ (sortiert nach Giessen oder Düngen), mit Pixel-Knöpfen `actsHtml()`: Haken blau (giessen) bzw. gelb (düngen) = erledigt, gefüllt = heute erledigt (nochmals tippen = rückgängig, `unlogToday()`), Kalender mit „+1“ (`LATER`) = um einen Tag verschieben, jedes weitere Antippen am selben Tag +1 (`snoozeOne()`: erhöht `days` des heutigen `check`-Eintrags; der Knopf bleibt sichtbar, solange heute verschoben wurde). Ist nichts fällig, steht „Alles versorgt. Als Nächstes …“ über der Liste. Filter „Heute fällig:“ über der Liste (`dueChipsHtml()`, `dueFilter`): Chips Giessen/Düngen/Besprühen mit Anzahl, nur wenn etwas fällig ist; ein Tipp zeigt nur diese Pflanzen, nochmals alle. Der Hinweis „Heute besprühen: …“ setzt den Filter Besprühen. In „Nur Bilder“ ersetzen die Knöpfe die Signets.

„Deine Pflanzen“ (`plantListHtml()`): Ansicht „Kacheln“, „Liste“ (kleines Bild, Name, Art, nächstes Giessen) oder „Nur Bilder“ (dichtes Raster ohne Text, roter Rand = Giessen fällig), umschaltbar über Pixel-Symbole (`VIEW_ICON`), pro Gerät in localStorage `ileafyou.view`; Suchfeld `#plantQ` filtert beim Tippen nach Name, Art, Raum, Ort und Familie (ohne Akzente), ersetzt nur `#plantList`, damit der Fokus bleibt.

Signets (`signsHtml()`, Pixel-Raster 9 × 9 in `SIGN`) in allen drei Ansichten und bei den Pflegetipps: drinnen/draussen (`placeOf()`: `in` Haus = Zimmerpflanze, `inout` Haus mit Sonne = im Sommer draussen bzw. Winterquartier, `out` Baum = bleibt draussen; aus `p.winter` bei Pflanzen draussen, sonst `coldFor()`), Licht und Wasser als Skala in drei Stufen (`meter()`: drei 5 × 5-Pixel-Sonnen bzw. -Tropfen, nicht erreichte grau; `LIGHT_LV` shade/partial 1, bright 2, sun 3; `WATER_LV` dry 1, moderate/orchid 2, moist 3) aus `careRule()`. Bedeutung als `title`/`aria-label` (`sg_*`, `sl_*`, `sw_*`) und als aufklappbare Legende „Was bedeuten die Zeichen?“ unter der Suche (`legendHtml()`, `lg_*`).

Orte filtern „Nächste Tage“ und die Pflanzenliste. Punkte, Levels, Serie und der Bonus „Tag geschafft“ gelten über alle Orte gemeinsam. Bei „Alle Orte“ ist die Pflanzenliste nach Ort gruppiert. Ein Ort lässt sich nur löschen, wenn er leer ist. Alte Daten ohne `sites` migriert `migrateSites()` auf „Zuhause“.

Log-Typen: `water`, `feed`, `mist`, `repot` (mit `how`), `note`, `photo` (mit `img`), `check` (Später/Erde feucht, mit `for` und `days`; `for: 'repot'` = Topf geprüft, passt noch; der Text wird beim Anzeigen übersetzt, nicht gespeichert).

Besprühen: `dueOn(p, 'mist')` nur in der Heizperiode Oktober bis März (`isHeating()`), zählt jede Saison ab 1. Oktober neu (`heatStart()`), nicht bei Pflanzen draussen (ausser im Winterquartier); gleich in `due_in()`. Knopf mit Sprühflasche (`MISTER`, hellblau) in `actsHtml()`, Sprühpunkte (`.dots i.m`) in der Wochenvorschau, „Heute besprühen: …“ statt „Alles versorgt.“ über der Pflanzenliste, wenn sonst nichts fällig ist (`mist_now`), Zeile „Besprühen“ in der Detailansicht (`mistRhythm()`, ohne „seit n Tagen“) und „Luftfeuchtigkeit“ in den Pflegetipps (`mist_yes`/`mist_no`/`mist_gen`). +2, keine Abzüge, zählt nicht zu „Tag geschafft“, keine eigene Push-Nachricht: kommt nur mit, wenn ohnehin etwas fällig ist.

Umtopfen: keine Tageszählung, sondern „Topf prüfen“ im Frühling (März bis Mai), wenn das letzte Umtopfen oder „passt noch“ `repotYears` Jahre her ist (`repotYear()`/`repotDue()` in `app.js`, gleich `repot_due()` in `reminders.php`; fällt der Termin bis Ende August, gilt schon dieser Frühling). Dann Hinweis auf der Startseite (`repotHtml()`), Topf-Knopf (`POT`) bei der Pflanze (nicht in „Nur Bilder“) und in der Detailansicht öffnet `repotSheet()`: Grösserer Topf oder Frische Erde (schliessen sich aus), Wurzeln gekürzt, Pflanze zurückgeschnitten → `repot` +5; „Passt noch“ → `check` +2, nächsten Frühling wieder. Keine Abzüge, zählt nicht zu „Tag geschafft“. Woran man es erkennt und wie (`rp_signs`, `rp_how`, `rp_cactus`, `rp_orchid`) steht in den Pflegetipps. Push: einmal pro Frühling und Gerät eine Sammelmeldung (`PUSH_TEXT.repot`, Merker `rp:<id>` in `meta`).

## Pflegevorschläge

`js/care.js` enthält `CARE`: rund 100 gängige Zimmer-, Balkonpflanzen und Kräuter mit wissenschaftlichem Namen, Namen in vier Sprachen, Giess- und Düngeintervall, Pixel-Symbol und Synonymen. Gratis, offline, ohne API. Beim Tippen in Name oder Art schlägt das Formular passende Pflanzen vor; ein Tipp füllt Art, Intervalle und Symbol. Nach der Foto-Erkennung sucht `careFor()` zuerst die Art, dann die Gattung, dann eine andere Art derselben Gattung, und übernimmt die Werte automatisch. Ohne Treffer zeigt die Detailansicht allgemeine Tipps nach Pflanzenfamilie (`CARE_FAMILY`, Familie kommt aus der Erkennung und steht in `plant.family`). Fehlt die Familie, schlägt `lookupFamily()` sie bei GBIF nach (`api.gbif.org/v1/species/match`, frei, ohne Schlüssel; es geht nur der botanische Name raus). In den Feldern „Art“ und „Name“ (dort nur, solange keine Art eingetragen ist, und nur bei Treffern sichtbar) sucht `dbSearch()` beim Tippen parallel bei GBIF (`gbifSearch()`, `/v1/species/search`, Pflanzen, Backbone; Synonyme werden auf den gültigen Namen umgeschrieben) und Wikidata (`wikiSearch()`, Labels und Aliasse, also viele Volksnamen; botanischer Name aus P225, Pflanze und Familie per GBIF-Match geprüft); ein Treffer setzt Art und Familie und übernimmt Werte aus `CARE`, falls vorhanden. Bis dahin oder ohne Art gelten Grundregeln (`CARE_GENERAL`), so hat jede Pflanze Tipps. Jede Zeile hat ausserdem Standort (`sun`, `bright`, `partial`, `shade`), Giessart (`dry`, `moderate`, `moist`, `orchid`) und Düngerart (`green`, `bloom`, `cactus`, `citrus`, `orchid`, `herb`, `veg`); die Texte dazu (`light_*`, `wat_*`, `fert_*`) stehen in `i18n.js` und erscheinen als „Pflegetipps“ in der Detailansicht (`careHtml()`). Besprühen: `MIST` (tropische Arten, alle 3 Tage) und `MIST_NEVER` (plus Kakteen und Sukkulenten: Tipp „nicht besprühen“) in `care.js`, `mistFor()`/`mistNever()`. Umtopf-Rhythmus: `repotFor()` in `care.js` (Schnellwüchsige `REPOT_FAST` 1 Jahr, `REPOT_SLOW`, Kakteen und Sukkulenten 3, Einjährige `REPOT_NEVER` und Gemüse 0, sonst 2), im Formular änderbar. Neue Pflanzen einfach als Zeile in `CARE` ergänzen; Volks- und Mundartnamen (z. B. „Ohrwaschelkaktus“) als Synonyme, sie werden lokal gefunden und als Name übernommen.

## Pflanzen draussen

`js/outdoor.js`: Pflanzen mit „Steht draussen“ haben `minT` (verträgt Kälte bis °C) und `winter` (`inside` Zimmerpflanze, `cool` hell und kühl überwintern, `cover` draussen mit Schutz, `hardy` winterhart, `annual` einjährig). Vorschläge aus `COLD`/`COLD_FAMILY` in `care.js`, im Formular änderbar. Wetter: Open-Meteo (frei, ohne Schlüssel, nur für nicht-kommerzielle Nutzung gratis), Tiefstwerte der nächsten Nächte für den Wetter-Standort des Orts, 3 Stunden zwischengespeichert. Erst direkt aus dem Browser, bei Fehler über den eigenen Server (`api/weather.php`, nur angemeldet); scheitert beides, zeigt `wxHtml()` den Grund pro Quelle und „Nochmals versuchen“. Die Startseite zeigt unter „Draussen“ pro Ort die Wetterlage (`wxHtml()`: Standort, aktuelle Temperatur, Tiefstwerte der nächsten 7 Nächte, zu kalte Nächte blau, Stand und Quelle, „Ort ändern“), darunter Warnungen für die nächsten 4 Nächte (reinholen, schützen, ernten) und im Frühling „darf wieder raus“; „Reingeholt“/„Rausgestellt“ setzt `inNow`. Die Push-Erinnerung um 18 Uhr enthält Frostwarnungen für heute Nacht (`cold_alerts()` in `reminders.php`, Texte in `COLD_TEXT`), auch an Tagen ohne fällige Pflege. Einjährige: „Geerntet“ setzt `coldSeason`, dann keine Frostwarnungen mehr bis zur nächsten Saison; die Pflanze bleibt mit ihren Giess-Erinnerungen.

Diagnose Push: `cron.php` schreibt `cron_last` und pro Abo das letzte Ergebnis (`ps:<id>` in `meta`); die Einstellungen zeigen das unter „Erinnerungen“ (`push.php?a=status`).

## Spielregeln

- Pünktlich giessen/düngen +10, verspätet +5, zu früh +2, ohne Rhythmus +3
- Umtopfen +5, Foto +3, Notiz +2, Erde geprüft +2, Topf geprüft („passt noch“) +2, Besprühen +2; Umtopfen und Besprühen haben keine Abzüge
- Pro Pflanze und Typ nur einmal pro Tag Punkte
- Alle fälligen Aufgaben eines Tages erledigt: +15 Bonus („Tag geschafft“)
- Düngen im Winter (Oktober bis Februar) nach `winterFeed` der Pflanze: Pause, sparsam (halbe Dosis, Rhythmus verdoppelt, mindestens alle 28 Tage, `winterFeedEvery()`) oder normal (im Formular wählbar, Winterblüher wie Orchideen standardmässig sparsam); draussen und im Winterquartier nie (`feedRest()` in `app.js`, gleich in `due_in()`). Nach einer Winterpause zählt die Düngerinnerung ab 1. März. Im kühlen Winterquartier (`winter: 'cool'`, `inNow`) halbiert sich der Giessrhythmus.
- `dailyCheck()` wertet vergangene Tage aus: pro überfälliger Aufgabe und Tag −5, Serie zurück auf 0. Im Ferienmodus keine Abzüge, Serie bleibt stehen.
- Levels ab 0, 50, 150, 300, 500, 800, 1200, 1800 Punkten. Namen je Sprache in `i18n.js` (`lv`), z. B. Samenkorn/Seed/Semilla/Graine bis Botanik-Legende/Botany legend/Leyenda botánica/Légende botanique
- 10 Abzeichen in `BADGES`, Texte in `i18n.js` (`b`), einmal freigeschaltet bleiben sie

## Stand

Fertig: vier Sprachen, Pflanzen erfassen und bearbeiten, Fälligkeiten, Fälliges in der Pflanzenliste, Wochenvorschau, Protokoll, Foto-Tagebuch, Später-Funktion, mehrere Orte mit Räume-Filter, Ferienmodus, Levels, Serie, Abzeichen, Pflegevorschläge (`js/care.js`), Datensicherung (Export/Import), Speicher in IndexedDB, Schriften selbst gehostet (`fonts/`), PWA (installierbar, offline, Button „App installieren“ mit Anleitung fürs iPhone), Erkennungs-Proxy, Konten mit Login, Sync zwischen Geräten, Einstellungen, Pflegetipps, Push-Erinnerungen, Pflanzen draussen mit Frostwarnungen, Pflanzenliste mit Suche und Ansichten Kacheln/Liste/Nur Bilder.

Push über Google (Android, Chrome) im Einsatz geprüft; Apple (iPhone) und Mozilla noch ungetestet. Open-Meteo und GBIF sind nur mit simulierten Antworten getestet.

## Nächste Schritte (Vorschläge, nicht beschlossen)

1. **Familie:** Pflanzen oder Orte mit anderen Konten teilen.
2. **Mehr Pflanzen** in `CARE` (`js/care.js`), je nachdem, was Nutzer erfassen.

## Build-Varianten

`<body data-build="pwa">` auf dem eigenen Server: Erkennung und Service Worker aktiv. Der Claude-Prototyp nutzt `data-build="artifact"` und blendet beides aus.

## Offene Fragen

- Markenrecht: Vor dem öffentlichen Start prüfen, ob „i leaf you“ als Name und Domain frei ist.


## Arbeits-Log

- Nach jeder abgeschlossenen Arbeit einen Eintrag fürs Arbeits-Log schreiben (mit Aufwand in 15-Minuten-Schritten): Skill `arbeits-log` (`.claude/skills/arbeits-log/SKILL.md`). Projekt-Slug steht in `.worklog/PROJECT`. Commit und Push genügen, das CMS holt den Eintrag ab.
