# Changelog

All notable changes to `@xiriframework/xiri-ng` are documented here.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.11.1]

### Fixed

- **A second form from the server no longer submits the values of the first.** When a form or dialog response replaced the
  fields, `xiri-form` and the dialog kept the old values and validity until the user edited something.
  `xiri-form-fields` now emits `formChange` once per field list.
- **Server-side tables no longer drop search, paging or sorting while a request is running.** They reload once it has
  finished. With `saveState`, the restored page and sorting are now loaded, not just displayed (one extra request).
- **A filter change while an inline edit is being saved no longer blocks further edits.** The save runs to completion and
  the table reloads afterwards.
- **Inline edit: a late options response of the previous cell no longer touches the cell being edited.**
- **Stepper: "Back" during a running check no longer leaves the step locked.** A response whose `step` does not point
  forward shows an error instead of an endless spinner.
- **Query: a filter that becomes valid within 300 ms after the start keeps its result.**
- **Endless spinners** after a failed `xiri-treeselect` request, for a broken image in `xiri-imagetext`, and on a form button
  that was clicked while the form was invalid.
- **Dialog: content of type `component` is removed** when the next response is a form or `done`.
- **Menu button: cancelling a dialog no longer stops the polling** started by another menu item.
- **File field: a file that cannot be read is reported and clears the field** instead of locking the form. New optional
  validation message `fileRead`.
- **Table tree: "expand all" and "collapse all" during a search are no longer persisted**, like single toggles.

### Changed

- **Table tree: a reload keeps what the user expanded or collapsed**, also without `persistStateKey`; before, every reload
  and poll reset it to the default. Only new nodes get the default state. `persistStateKey` is still needed to keep the
  state beyond the lifetime of the table. A reload during a search no longer hides matches.

## [0.11.0]

### Fixed

- **CSV export: a lone `-` (empty date) no longer gets a `'` prefix.** Same rule as xiri-go.
- **`xiri-linechart` uses `color` from its settings** for lines without their own colour (xiri-go `LineChart.Color`);
  it was ignored before.
- **`goto` and `refresh: "page"` keep query and fragment.** The response handler (also the `refresh: "table"` fallback
  without a table), form `goto`, stepper `goto` and the dialog `link` action navigated with `router.navigate( [ url ] )`,
  which encodes `?a=1#x` into the path segment (`/page%3Fa%3D1%23x`). They now use `router.navigateByUrl( url )`.
- **Contrast of `success` and `darkgray` (WCAG AA).** `$color-success` `#2ECC71` → `#1C7D45` (2.1:1 → 5.2:1 on white;
  also the fallback in done, dialog, stat and multi-stat), light `--on-success` `#002110` → `white`, `$color-darkgray`
  `#7F8C8D` → `#6B7778` (3.5:1 → 4.6:1 with white text). Same hue, darker. `$color-green` keeps `#2ECC71`.

### Changed

- **Table chips and the description-list badge use the same status colours as `xiri-status`.** Colour names with a status
  meaning (`red`/`warn`/`error`, `yellow`/`orange`/`warning`, `green`/`success`, `blue`/`info`, the greys/`neutral`) map
  to the status tokens, all others keep their hue. The badge is now a tinted pill instead of coloured text. New names:
  `info`, `warning`, `neutral`. The JSON contract is unchanged.
- **Development dependencies updated** to Angular 22.3.4, Material/CDK 22.3.5, eslint 10.17, vitest 5.1.2, sass 1.109 and
  other minor versions; fixes all `npm audit` findings. Peer dependencies unchanged.
- **Stability policy from 1.0** (README "Stability"). `release.sh` stops when the public API loses lines from
  `api/xiri-ng.d.txt` without a major bump; `npm run api:update` refreshes the file.

### Removed

- **`XiriDataService.postDownload()`** (deprecated): use `postFileResponse()` + `XiriDownloadService.download()`.

### Added

- **`xiri-table`: "Keine Treffer" empty state.** A table that is empty while its search or a filter of the surrounding
  `xiri-query` is active shows "Keine Treffer" with a "Filter zurücksetzen" button (clears search and query filters)
  instead of `emptyState`/`textNoData`. New exports: `XIRI_QUERY_HOST` and `XiriQueryHost`.
- **Forms focus the first invalid field** after a failed submit and after server field errors. Hidden fields are skipped.
- **Dev warning for unknown `data` keys.** In dev mode `xiri-dyncomponent` warns once per type and key when a
  component's `data` contains a key the xiri-go schema does not know (`xiri: stat.data.foo ist unbekannt`).
  Component types without a schema (host-app types) stay silent.

- **Protocol version.** `XIRI_PROTOCOL_VERSION` (1) and the optional `xiriProtocolInterceptor`: with
  `provideHttpClient( withInterceptors( [ xiriProtocolInterceptor ] ) )` it warns once per mismatching value in dev mode
  when the backend reports another version via `X-Xiri-Protocol` (xiri-go `protocol.Middleware()`).

## [0.10.8]

### Changed

- **Paket wird mit `@angular/build:library` gebaut statt mit `ng-packagr`.** Inhalt des Bundles unverändert. Die
  `package.json` des Pakets nennt jetzt zusätzlich `main` und `types`, `tslib` steht nicht mehr unter `dependencies`
  (die Bundles importieren es nicht). Peer-Dependencies unverändert.

### Internal

- Entwicklungs-Abhängigkeiten auf Angular 22.3, vitest 5.1, eslint 10.15, sass 1.108 und weitere Minor-Versionen.

## [0.10.7]

### Fixed

- **Abstand zwischen Tabelle und mitgelieferten `summary`/`components`.** Die Zusatz-Elemente einer Tabellen-Response
  hängen in `<xiri-table>` direkt hinter der Card. Im Grid und bei `flat` ist deren `margin-bottom` 0, ein row-gap wirkt
  dort nicht, sie klebten an der Tabelle. Jetzt bringen sie den Grid-Abstand (`--xiri-grid-row-gap`) als `margin-top`
  selbst mit; ohne Grid verschmilzt er mit dem Card-Margin.

## [0.10.6]

### Fixed

- **Client-Export nach Excel ohne Apostroph.** `toXlsx` stellte Text, der mit `=`, `+`, `-` oder `@` beginnt, ein `'`
  voran, das in Excel sichtbar im Wert stand (`'-12,50`). Eine xlsx-Textzelle ist nie eine Formel, der Schutz entfällt
  dort. Im CSV bleibt er, lässt aber reine Zahlen durch (`-12,50`, `-1.234,56`), wie in xiri-go.

## [0.10.5]

### Added

- **`xiri-chat` zeigt eine Aktivität.** `XiriChatPage.activity?: {text, since?} | null` (xiri-go
  `chat.Page.Activity`) erscheint als Zeile zwischen Verlauf und Eingabe, auch bei readonly: animierte Punkte, der
  Text und bei `since` die sekündlich mitlaufende Dauer („· 0:42“). Startseite, Poll und SSE ersetzen den Stand,
  fehlend oder `null` blendet aus, ältere Seiten ändern nichts. Nur der Text wird vom Screenreader angesagt.
- **`xiri-chat` rendert Markdown-Nachrichten.** Nachrichten mit `format: 'markdown'` (xiri-go `Message.Markdown()`)
  zeigen ihren Text über `xiri-markdown`, alle anderen bleiben Klartext. Nach dem asynchronen Rendern scrollt der Chat
  erneut nach unten, wenn der Nutzer unten war.
- **`xiri-markdown`** (Typ `markdown`): Überschriften, Listen, Tabellen, Code. Rendert mit `marked`, einer neuen
  optionalen peerDependency (lazy geladen). Roh-HTML im Text erscheint als Text, nur ein nacktes `<br>` bricht um; das
  Ergebnis läuft zusätzlich durch Angulars Sanitizer. Fehlt `marked`, erscheint der Text als Klartext und die Konsole
  meldet es, der App-Build bricht nicht. Output `rendered` nach jedem Parsen. Breite Tabellen und Code scrollen im
  Container. Die App-weite `marked`-Instanz bleibt unverändert.
- **`xiri-radarchart`** (Typ `radarchart`) und **`xiri-scatterchart`** (Typ `scatterchart`) auf Basis von `echarts`.
- **`xiri-barchart`: `horizontal`** legt die Balken in den Modi simple und stacked auf die Seite; die Höhe wächst mit
  der Zahl der Balken.
- **Tabellen-Export im Browser:** `options.clientExport: true` gibt Tabellen mit Inline-`data` (ohne `url`) die
  Buttons „CSV“ und „Excel“ rechts neben dem Titel, im Stil der xiri-go-Export-Buttons. Exportiert wird, was der
  Nutzer sieht (gefiltert, sortiert, alle Seiten), ohne Spalten `buttons`/`icon`/`menu`. CSV wie der Go-Export (BOM,
  `;`, Dezimalzeichen nach `LOCALE_ID`), Text immer gequotet und gegen Formeln geschützt, Zahlen bleiben Zahlen.
  Excel braucht die neue optionale peerDependency `write-excel-file`; fehlt sie, meldet es die Snackbar, der App-Build
  bricht nicht. Tabellen mit `url` ignorieren die Option.

## [0.10.4]

### Fixed

- **Ladefehler zeigen die Server-Meldung.** `xiri-query`, `xiri-treeselect` (Baum per `url`) und die Optionen beim
  Inline-Edit (`editableOptionsUrl`) zeigen `error` aus der Antwort (xiri-go `response.NewErrorResponse`) bei jedem
  Status. „Page not found“, „Access denied“, „Optionen konnten nicht geladen werden“ und die anderen festen Texte
  kommen nur noch, wenn der Server keine Meldung schickt.

## [0.10.3]

### Fixed

- **Server-Fehlermeldungen bei jedem Status.** `parseHttpError` (Dialog, Formular, Stepper) zeigt `error` aus der
  Antwort (xiri-go `response.NewErrorResponse`) jetzt auch bei 409, 503 usw.; „Unknown error“ und die anderen festen
  Texte kommen nur noch, wenn der Server keine Meldung schickt. Der Stepper nutzt jetzt dieselbe Funktion.
- **Fehler bei Downloads zeigen die Server-Meldung.** `postFile`/`postFileResponse` lesen einen JSON-Fehler aus dem
  Blob-Body und geben ihn als `err.error` weiter; Button-, Tabellen- und Dialog-Downloads zeigen damit den Text des
  Servers statt „Download Error“/„Unknown Error“. Andere Fehler-Bodies (z. B. HTML eines Proxys) bleiben unverändert.
- **`xiri-button` meldet Fehler per Snackbar.** API-Aufruf, Polling und Download schrieben Fehler bisher nur in die
  Konsole.
- **Kein festes `.csv` mehr am Dateinamen.** Ohne `filename` heißt der Download wie der Button-Text (Tabelle:
  `download`); `XiriDownloadService.download()` ergänzt eine fehlende Endung aus dem `Content-Type` (pdf, csv, xlsx,
  json, zip, png), bei unbekanntem Typ bleibt der Name ohne Endung. Wer CSV als `application/octet-stream` ohne
  `Content-Disposition` schickt, setzt `filename` oder `text/csv`.

## [0.10.2]

### Fixed

- **Buttons sind wieder per Tastatur erreichbar.** Bei `link`/`href` ist nur das umschließende `<a>` ein Tab-Stop,
  der innere Button bekommt immer `tabindex="-1"`; ein `tabIndex` aus dem JSON gilt dort nicht. `type: 'icon'`
  übernimmt `tabIndex` jetzt wie alle anderen Typen. Nur zusammen mit xiri-go ≥ 0.9.2 ausrollen: ältere Versionen
  schicken immer `tabIndex: -1`, damit wären auch Icon-Buttons keine Tab-Stops mehr.

## [0.10.1]

### Added

- **Tabelle: Drop-Request mit `after`.** Nach dem Umsortieren geht `POST {id, before, after}` an `reorderUrl`;
  `after` ist die `id` der Zeile direkt über der Ablagestelle (`null` ganz oben). In einer per Filter-Formular
  gefilterten Liste ist damit auch ein Drop unter die letzte sichtbare Zeile eindeutig. Go:
  `table.ReorderRequest.After` (xiri-go ≥ 0.9.1).

## [0.10.0]

### Added

- **Chips: Optionen mit String-ID.** Chips zeigen Label und Farbe auch für Optionen mit String-`id`; der „+“-Button
  (`addUrl`) übernimmt angelegte Optionen mit String-ID.
- **Chips: `freeText: false`.** Nur Optionen werden übernommen; anderer Text bleibt im Eingabefeld stehen.
- **Chips: Vorschläge per `url`/`searchWith`** wie beim Textfeld (`XiriSuggestDirective`). Ein Vorschlag wird als
  Freitext-Chip eingefügt, heißt er wie eine Option, als deren ID.
- **Chips: bereits gewählte Chips werden nicht noch einmal vorgeschlagen** (Optionen und Server-Treffer).
- **Tabelle: `selectMin`/`selectMax` an Select-Buttons und Bulk-Actions.** Der Button ist nur aktiv, solange die Anzahl
  passt (Select-Buttons: ausgewählte Zeilen; Bulk-Actions: `bulkCount`, bei „Alle Ergebnisse“ die ganze Treffermenge).
  Mit Hint bleibt der gesperrte Button hoverbar und zeigt den Hint. Go: `TableButton.WithSelectCount`.
- **Tabelle: Zeilen per Drag&Drop umsortieren (`options.reorderUrl`).** Ziehgriff-Spalte vorne; nach dem Drop geht
  `POST {id, before}` an die URL (`before: null` = ans Ende der ganzen Liste), danach lädt die Tabelle immer neu, auch
  nach einem Fehler. Ziehbar nur unsortiert, ohne Suchtext, mit allen Zeilen auf einer Seite, nicht bei `serverSide`,
  Tree-Modus oder statischen Daten; sonst ist der Griff ausgegraut. Mit `reorderUrl` hebt der dritte Klick auf einen
  Spaltenkopf die Sortierung wieder auf. Go: `TableBuilder.SetReorderURL`.

### Changed

- **Chips: Text gleich einem Options-Namen ergibt die Options-ID.** Enter, Komma oder Blur mit exakt dem Namen einer
  Option legten bisher einen Freitext-Chip an.

### Fixed

- **Tabelle: `disabled` sperrt jetzt auch Select-Buttons und Bulk-Actions.** Bisher wurden sie aktiv, sobald Zeilen
  ausgewählt waren. Go: `TableButton.WithDisabled`.
- **Textfeld-Vorschläge: Pfeil-Markierung geht bei späten Server-Treffern nicht mehr verloren.** Bei `list` + `url`
  löschte Material die Markierung, sobald Server-Treffer nach dem Pfeil eintrafen; Enter behielt dann den getippten
  Teiltext. Der Fix sitzt in `XiriSuggestDirective` und gilt für Textfeld, Rows-Textzellen und Chips.
- **Chips: keine Doppel-Chips mehr bei Auswahl aus der Liste.** Klick auf eine Option oder Pfeil + Enter legten
  zusätzlich den getippten Teiltext als Chip an. Nach dem Hinzufügen zeigt die Liste wieder alle Optionen statt der
  Treffer des alten Suchtexts.
- **Deaktivierter Button zeigt seinen Hint:** Ein deaktivierter Button mit `hint` bleibt per Maus und Tastatur
  erreichbar (`disabledInteractive`, `aria-disabled`) und zeigt den Hint als Tooltip. Ohne Hint bleibt er nativ
  `disabled` und außerhalb der Tab-Reihenfolge.
- **Klicks auf deaktivierte Buttons lösen nichts mehr aus:** Ein Klick mitten auf einen deaktivierten Button landete am
  `<xiri-buttonstyle>`-Host und löste dort die Aktion des Verwenders aus. Betroffen waren u. a. Link-Buttons (navigierten
  trotz Sperre), Formular-Buttons während des Ladens (zweiter Request) und Query-Filterbuttons (leerten das Ergebnis).
- **`disabled` am Button wirkt überall:** `WithDisabled(true)` sperrt den Button jetzt auch in Formular, Dialog,
  Stepper, Alert und bei den Tabellen-Buttons `dialog`/`api`/`save`. Bisher wirkte es nur bei eigenständigen Buttons
  (Card, Buttonline, Page). Ein so markierter Button war dort bisher klickbar.
- **Suchfeld (`xiri-search`) im Treeselect ohne Konsolen-Warnung NG01354:** Das Eingabefeld bindet `ngModel` jetzt
  standalone, Angular warnte beim Öffnen der Suche innerhalb eines Formulars.
- **Suchfeld: Fokusrahmen umschließt auch das Schließen-Symbol** (Treeselect, Tabelle, Toolbar), nicht nur die Eingabe.
- **Treeselect: leere Liste klappt nicht mehr auf 0 Höhe zusammen**, der Baum zeigt mindestens eine Zeile.
- **Treeselect in schmalen Spalten:** Die Lupe bleibt neben dem Titel, die Kopfzeile bricht nie um. Geschlossen bricht
  der Titel um, bei offener Suche wird er mit „…“ gekürzt (mindestens 3rem). Umbrochene Einträge ragen nicht mehr in
  die nächste Zeile, überlange Wörter brechen um statt horizontal zu scrollen.

### Documentation

- **Skill-Doku `xiri-ng-expert`:** `form-fields.md` und `SKILL.md` beschreiben Chips mit String-IDs, `freeText: false`
  und Vorschläge per `url`/`searchWith`; `table.md` das Umsortieren per `reorderUrl` und `selectMin`/`selectMax` an
  Select-Buttons und Bulk-Actions; `components.md` und `SKILL.md` den gesperrten Button (Hint als Tooltip, Klicks
  blockiert, `button.disabled` überall wirksam).

## [0.9.1]

### Changed

- **Tabellen-Footer kompakter:** Die Höhe folgt der `density` (compact 36 px, regular 40 px, relaxed 48 px statt fix
  51 px). Die Seitenanzahl-Auswahl erscheint ohne Rahmen als „25 ▾“ (Rahmen nur bei Fokus), das deutsche Label heißt
  „Pro Seite:“ statt „Einträge pro Seite:“, und die Auswahl entfällt, wenn alle Zeilen auf die kleinste Seitengröße
  passen. `.xiritable` schneidet vertikal ab (`overflow-y: hidden`), sonst ragten Materials 48 px-Touch-Targets aus
  der Zeile und jede Tabelle scrollte 4 px.

## [0.9.0]

### ⚠️ Breaking Changes (visuell)

- **Neuer Standard-Look im Stil von Material 3.** Jede Änderung hat ein Token, mit dem eine App den alten Wert
  zurückholt (in `:root` nach dem Theme-Include setzen):
  - **Icon-Buttons flach** statt graue Scheibe mit Schatten — `--xiri-icon-button-background-color: var(--color-gray-100)`,
    `--xiri-icon-button-shadow: var(--mat-app-elevation-shadow-level-2)`.
  - **Karten und Tabellen mit Rand statt Schatten** (neue Klasse `.xiri-surface`, `surface`-Hintergrund), Card- und
    Tabellen-Kopf ohne eigene Füllung — `--xiri-surface-border: transparent`,
    `--xiri-surface-shadow: var(--mat-app-elevation-shadow-level-2)`, `--xiri-surface-background`.
    Die Klassen `mat-elevation-z2`/`z3` an den Lib-Karten entfallen; eigenes CSS, das darauf zielt, greift nicht mehr.
  - **Sidenav:** Gruppen-Schalter sind jetzt `<button mat-list-item>` statt `<mat-list-item>` (CSS auf
    `mat-list-item.parent` greift nicht mehr). Aktiver Eintrag weiter als eckiger Balken über die volle Breite, aber in
    `secondary-container` statt `surface-variant`; Icons in `on-surface-variant` statt `--secondary` —
    `--xiri-sidenav-active-color`, `--xiri-sidenav-icon-color`; als Pille: `--xiri-sidenav-active-radius: var(--xiri-radius-full)`.
  - **Page-Header ohne Primärlinie**, kompakter — `--xiri-page-header-border: 3px solid var(--primary)`.
  - **Tags und Formular-Chips tonal** (getönte Fläche, Theme-Textfarbe) statt gesättigt mit weißem Text.
  - **Charts:** Serien ohne Farbe nehmen reihum `--primary`, `--tertiary`, `--secondary`, `--color-info`, danach
    `FALLBACK_COLORS` (neu: `seriesColor(index)`); `warn`/`success` lesen `--color-warning`/`--color-success`; die
    Schrift ist die der App. **API:** `resolveColor(color)` ohne zweites Argument liefert als Default jetzt
    `seriesColor(0)` (Theme-Primärfarbe) statt fest `#8b5cf6`. `FALLBACK_COLORS` enthält kein Rot, Gelb und Grün mehr
    (5 statt 8 Einträge).
  - **Ohne Token zum Zurückdrehen:** tonale Tags/Chips, der 480-px-Umbruch der
    Description-List und die Wertgröße des Infopoints (`clamp()`); hier hilft nur eigenes CSS.
- **Layout:**
  - Treeselect-/Multiselect-Listen wachsen mit dem Inhalt bis 300 px (`--xiri-treeselect-max-height`) statt fest 300 px.
  - Description-List wird nach eigener Breite (480 px) einspaltig, nicht mehr nach Viewport (768 px).
  - Card-Innenabstand mit Komponenten: ohne `WithPadding()` skaliert er mit der Kartenbreite (8–16 px); ein explizites
    `WithPadding()` gilt jetzt auch auf schmalen Viewports (vorher dort pauschal 8 px).
  - Page- und Section-Header brechen Aktionen bei wenig Platz unter den Titel um.
  - Infopoint-Werte skalieren mit der Spaltenbreite; Stat-Labels zweizeilig mit vollem Text als Tooltip.
- **Barrierefreiheit:** Zugeklappte Sidenav-Gruppen, Sections und Cards sind `inert` (vorher per Tab erreichbar);
  Schalter mit `aria-expanded`/`aria-controls`. Baum-Toggle und „Unter-Eintrag hinzufügen“ sind per Tab erreichbar.

### Fixed

- **Warning hat eine eigene Farbe** statt das Error-Rot: `--color-warning` ist Amber (`#B07700` hell, `#FFC94D` dunkel).
  Callout und Status „warning" sind damit von „error" unterscheidbar.
- **Dark Mode setzt die Container-Farben neu** (`--primary-container`, `--error-container` samt `--on-*`) und definiert
  `--on-success`. Error-Box und Chat-Bubbles blieben vorher hell.
- **Erfolgsfarbe mit dunklem Text:** `--on-success` ist jetzt gesetzt (`#002110` hell, `#003919` dunkel). Buttons,
  Badges, Chips und Infopoints in `success` zeigen dadurch dunklen statt weißen Text (Kontrast vorher 2,1:1). Wer
  `--color-success` auf ein dunkles Grün überschreibt, setzt `--on-success` mit.
- **Auto-Dark-Modus respektiert App-Overrides:** Der Selektor `:root:not(:where(.light-theme))` hat jetzt
  `:root`-Spezifität. Eigene `:root { --… }`-Werte nach dem Theme-Include gelten in „auto" wie in „dark".
- **Snackbar-Texte haben ausreichend Kontrast** (≥ 4,5:1): Success, Error, Info und Warning nutzen dunklere Hintergründe.
- **Mehrzeilige Hinweise unter Formularfeldern werden nicht mehr abgeschnitten.** Die Felder nutzen
  `subscriptSizing="dynamic"`; Felder ohne Hinweis behalten ihre 20 px, die Zeilenabstände bleiben gleich.
- **Datetimerange in schmalen Spalten:** Das Datum behält seine Mindestbreite, Von- und Bis-Zeit brechen als Ganzes um.
- **Kein Pflichtfeld-Fehler beim Laden**, wenn mehrere Formulare auf einer Seite stehen (z. B. Stepper und Query): der
  Autofokus nimmt einem anderen Formular den Fokus nicht mehr weg. Stehen mehrere Formulare auf einer Seite, bekommt
  das zuerst gerenderte den Fokus (vorher das zuletzt gerenderte).
- **Tabellen-Kopfzeile beim Umbruch (mobil) ausgerichtet:** Abstand über `column-gap` und 4 px vertikales Padding
  statt über Paddings/Margins der einzelnen Elemente; der Titel klebt nicht mehr am Rand, Buttons fluchten mit dem Titel.
- **Tabellen-Footer beim Umbruch (mobil):** „Einträge pro Seite“ klebt nicht mehr an der Trennlinie bzw. Summenzeile
  (8 px `margin-block`, einzeilig unverändert). Die Spalte für Select-Buttons erscheint nur noch mit sichtbaren
  `selectButtons`; leer gab sie einen Streifen über dem Paginator.
- **Sidenav auf dem Handy:** Beim Öffnen des Overlay-Drawers wirkte der erste Eintrag mit ausgewählt (Materials
  Fokus-Ebene bei `:focus`). Sie erscheint jetzt nur bei Tastaturfokus (`:focus-visible`).
- **Sidepanel nie breiter als der Viewport** (`maxWidth: 100vw`), auch mit eigener `width`.
- **Abstand Filter → Tabelle:** Folgt `xiri-query` im selben Container noch etwas (z. B. eine Tabelle), bringt sie
  `margin-bottom: var(--xiri-grid-row-gap, 20px)` mit; als letztes Element (eigene Grid-Spalte, Sidepanel, Dialog) keinen.
  Händisch in eine Section oder Spalte gelegte Query + Tabelle klebten vorher aneinander.

## [0.8.0]

### ⚠️ Breaking Changes

- **Vertikale Abstände im Grid: der row-gap liefert den Abstand (Breaking).**
  - page-header, section, table, links, imagetext und cardlink verlieren ihre margin-bottom, wenn sie neben anderen im
    `.xrow` oder in einem `xiri-dyncomponent`-Grid stehen. Backend-Seiten werden kompakter (vorher 44/52/84 px, jetzt
    20 px).
  - Das globale `xiri-dyncomponent { margin-bottom }` aus der Tabellenkomponente entfällt. Es wirkte nur, solange
    irgendwo eine Tabelle lebte. Wer Abstand am Seitenende braucht, setzt ihn in der App.
  - Händische Grids mit genau einem `.xcol` behalten das Margin.
  - Zeilenabstand über `--xiri-grid-row-gap` (Default 20 px).

### Migration

- Die DynPage rendert `<xiri-dyncomponent class="xrow" [data]="…">`. Ohne `class="xrow"` gibt es kein Grid; die
  Komponenten behalten dann ihr Margin, nur das globale Margin am Seitenende fällt weg.
- Hat die App den Abstand am Seitenende vom globalen `xiri-dyncomponent`-Margin bezogen, gehört er jetzt ins
  Seitenlayout der App (z. B. `padding-bottom` am Content-Container).
- Liegt die Breadcrumb als eigenes `.xcol` im selben `.xrow` wie der Inhalt, steht sie 20 px (row-gap) über dem
  Inhalt. Soll es weniger sein, gehört sie außerhalb dieses Grids.

### Documentation

- **README und `xiri-ng-expert`-Skill beschreiben die vertikalen Abstände im Grid** (README „Vertical spacing“,
  `references/dyncomponent.md` „Vertikale Abstände im Grid“, `references/table.md`), und das DynPage-Beispiel rendert
  `xiri-dyncomponent` mit `class="xrow"`.

## [0.7.3]

### Added

- **Komponente `chat`: Messenger-artiger Verlauf mit Eingabe.** Neue Nachrichten unten, eigene rechts mit Status
  (sendet, gesendet, zugestellt, gelesen, fehlgeschlagen mit „Erneut senden“), fremde links mit Name und Avatar oder
  Initialen, Datums-Trenner (Heute/Gestern/Datum), bei Nachrichten vor heute Datum vor der Uhrzeit. Enter sendet,
  Shift+Enter bricht um. Aktualisierung per `poll` (Sekunden, pausiert bei verstecktem Tab) oder `stream` (SSE über
  `EventSource`, Cookie-Auth); Nachrichten werden per `id` zusammengeführt, geänderte Status kommen über den Cursor.
  Hochscrollen lädt ältere Nachrichten (`before`).
  Texte über `chatLabels` in `XiriLanguageDefinition` (de/en eingebaut). Höhe per `height`, Standard `60vh`
  (`100%` füllt einen Container mit fester Höhe). Go-Builder: xiri-go `chat.New`.
- **Feldtyp `rows`: Liste gleich aufgebauter Zeilen in einem Formular.** `fields` beschreibt eine Zeile
  (Unterfelder `text` mit Vorschlägen über `list`, `number`, `bool`, `select`; `hide` für interne IDs), der Wert ist
  ein Array von Objekten. Darstellung als kompakte Tabelle mit Spaltenköpfen, auf schmalen Breiten (auch im Dialog)
  als Karten. Hinzufügen (`addText`, Fokus in die neue Zeile, Enter im letzten Text- oder Zahlenfeld der letzten Zeile),
  Löschen, Verschieben per Ziehgriff und Pfeilen, Kopieren (`copy`), Schalter `sortable`/`addable`/`removable`,
  Spaltenbreite über `cols` der Unterfelder. Validierung je Zelle mit denselben Regeln wie als Einzelfeld (Pflichtzellen
  zeigen ` *` im Spaltenkopf und `aria-required`), `min`/`max` = Zeilenanzahl, `required` = mindestens eine Zeile,
  `unique` markiert doppelte Zeilen. Komplett leere Zeilen gehören nicht zum Wert und lösen keine Fehler aus.
  Server-Fehler `"items.2.label"` (xiri-go `NewRowsField`) erscheinen an der Zelle.
- **`xiri-dialog` zeigt Feldfehler einer 400-Antwort am Feld**, wie `xiri-form` (bisher nur im Banner).
- `XiriValidationMessages`: optionale Texte `minRows`, `maxRows`, `duplicate` (Fallback Deutsch).

### Fixed

- **Sidenav verdeckt nicht mehr den linken Rand des Inhalts**, wenn darin eine Scrollleiste erscheint (Untermenü
  aufgeklappt): `xiri-sidenav` zieht den Content-Rand der umgebenden `mat-sidenav` nach. Die Scrollleiste der
  Sidebar ist schmal und dezent.

## [0.7.2]

### Added

- **`XiriLocaleService.setLocale(code | null)`: Format-Locale getrennt von der Textsprache.** `setLanguage` bestimmt
  die Texte (Validierungsmeldungen, Datepicker- und Paginator-Labels), `setLocale` das Format: `localeString`,
  `formatNumber`, `dateFnsLocale` samt Monatsnamen und dem `DateAdapter` des Datepickers. Der Code kommt aus derselben
  Registry wie `setLanguage`; `null` oder nie gesetzt heißt wie die Sprache, bestehende Apps ändern sich also nicht.
  Gemerkt wird das Locale unter `xiri-locale` im `localStorage`. Demo: Seite „Locale & Sprachen“, Reihe
  „Format-Locale“ unter den Sprach-Buttons.

## [0.7.1]

### Fixed

- **`linkrow`-Zellen behalten ihr Padding.** Die Zelle trägt das Format als Klasse, und `.linkrow { display: table-row }`
  traf dadurch auch das `td`: Icon und Text klebten am Rand, etwa in einer Card. Icon und Text fluchten jetzt mit Icon
  und Titel des Card-Headers.

## [0.7.0]

### Fixed

- **Kopf-Buttons einer Tabelle werten ihre Antwort nur einmal aus.** Ein Button aus `SetButtonsTop` (z. B.
  „Hinzufügen“ mit Dialog) mit `ReturnRefreshTable` lud bisher die ganze Seite und danach noch einmal die Tabelle;
  `refresh: 'page'` und `goto` navigierten doppelt. Die Tabelle stellt sich jetzt als `XIRI_TABLE_HOST` bereit, und
  nur der Button wertet die Antwort aus. Das gilt auch für den Button im Empty-State, der bei `refresh: 'table'` jetzt
  die Tabelle statt der Seite lädt. Ein Button außerhalb einer Tabelle lädt weiterhin die Seite.
  `XiriTableComponent.buttonReturn()` entfällt.
- **`refresh: 'table'` in einer statischen Tabelle lädt Panel oder Seite.** Eine Tabelle mit eingebetteten Daten
  (ohne `url`) kann sich nicht selbst nachladen; Zeilen- und Bulk-Aktionen, Inline-Edit (`WithRefreshTable()`) und
  `saveInput` taten bei `ReturnRefreshTable` deshalb bisher nichts. Jetzt lädt sie wie bei `refresh: 'panel'` den
  nächsten Panel-Host (Card mit `url`, Expansion-Panel, Query mit `url`), ohne einen die Seite. Wer nach einem
  Inline-Edit nur die Zeile aktualisieren will, antwortet mit `WithUpdates`.
- **`refresh: 'table'` während eines laufenden Ladevorgangs wird nachgeholt.** Bisher wurde er verworfen, und die
  Tabelle zeigte die Antwort eines Requests, der vor der Änderung gestartet war.
- **`xiri-query`: Ein ungültig gewordener Filter bricht den laufenden Load ab.** Wurde der Filter ungültig, während
  noch ein Request lief, leerte die Query das Ergebnis, und die späte Antwort setzte es danach wieder – unter einem
  ungültigen Filter. Jetzt wird der Request verworfen und der Ladezustand beendet; ein alter Fehler samt Retry-Button
  verschwindet, und Retry lädt bei ungültigem Filter nicht.
- **Skill-Doku `xiri-ng-expert`:** `table.md` beschreibt `refresh: 'table'` aus Buttons der Tabelle (`refreshTable`,
  statische Tabelle, Nachholen), `components.md` und `SKILL.md` die Query als Panel-Host für ihr Ergebnis,
  `setup.md` `XIRI_TABLE_HOST` und den Kind-Injector am `ngTemplateOutlet`.
- **`XiriTableEmptyState.button`** ergänzt; xiri-go sendet ihn mit `EmptyState.WithButton`, der Typ kannte ihn nicht.
- **Formularfelder mit `hide` werden mitgesendet.** Dialog und Formular verwarfen Felder mit `hide: true` (xiri-go
  `SetHide(true)`) beim Laden. Der Server bekam dann stumm seinen Default, und ein verstecktes Pflichtfeld scheiterte
  mit „missing required“. Jetzt sind sie unsichtbar, ihr Wert geht aber mit, wie xiri-go es beschreibt. `hide` blendet
  auch `info`, `header`, `divider` und `html` aus, und versteckte Header und Divider grenzen keine
  einklappbaren Sektionen ab.
- **Links-Dialog wertet die ganze Antwort aus.** `xiri-links` reagierte nach einem Dialog nur auf einen Seiten-Reload.
  Jetzt läuft das Ergebnis wie beim Button durch `XiriResponseHandlerService`: `goto`, `refresh: 'table'` (lädt die
  Seite neu) und `refresh: 'panel'` (lädt die umschließende Card/Expansion neu) greifen.
- **Skill-Doku `xiri-ng-expert`:** `form-fields.md` beschreibt versteckte Felder (`hide`) und ihre Wirkung auf
  einklappbare Sektionen, `components.md` und `setup.md` die Dialog-Auswertung von `xiri-links`.

### Changed

- **`xiri-query` mit `url` ist Panel-Host für ihr Ergebnis.** `refresh: 'panel'` aus einem Button im Ergebnis (und
  `refresh: 'table'` einer statischen Ergebnistabelle) führt jetzt die Abfrage mit dem aktuellen Filter neu aus,
  statt die umschließende Card oder die Seite zu laden – der Filter bleibt stehen. Card-Kopf und -Inhalt außerhalb
  der Query laden dabei nicht mehr mit; wer das braucht, antwortet mit `refresh: 'page'`. Buttons in der
  Filterleiste und in `dyn` sowie eine Query ohne `url` (Ergebnis kommt vom Button) nutzen wie bisher den äußeren
  Panel-Host.

## [0.6.1]

### Fixed

- **Material-Datepicker und -Paginator folgen der xiri-Sprache.** `MatDatepickerIntl` („Open calendar“, „Next month“ …)
  und `MatPaginatorIntl` („Items per page“, „1 – 10 of 50“) blieben englisch. `XiriLocaleService` setzt sie jetzt per
  Sprache; `de` ist eingebaut, eigene Sprachen geben sie über `registerLanguage(code, { …, materialLabels: { datepicker,
  paginator } })` mit (fehlende Keys = Material-Default). Ein App-eigener `MatDatepickerIntl` für Deutsch sollte
  entfernt werden: Seine Texte gelten sonst als Rückfall, und `en` bliebe deutsch.
- **`goto` gewinnt gegen `refresh`.** Eine InlineEdit-Antwort mit `WithRefreshTable()`/`WithRefreshPage()` und
  `WithGoto(url)` lud bisher nur neu, die Navigation ging verloren. `XiriResponseHandlerService` prüft `goto` jetzt
  zuerst.
- **Link-Button mit `target`.** `action: 'link'` ignorierte `target`; mit `'_blank'` öffnet der Link jetzt einen
  neuen Tab statt per Router zu navigieren.
- **Textarea zeigt Präfix und Suffix** (`textPrefix`/`textSuffix`/`iconPrefix`/`iconSuffix`) wie das Textfeld.
  Vorschläge (`list`/`url`) gibt es an der Textarea weiterhin nicht.
- **Datei über `max` bekommt eine Meldung.** Das Datei-Feld verwarf eine zu große Datei bisher stumm. Jetzt zeigt es
  „Datei zu groß, maximal 10 MB“ und sperrt das Formular, bis eine passende Datei gewählt ist. Eigene Sprachen können
  den Text über den neuen, optionalen Key `maxFileSize(size)` in `validationMessages` liefern, sonst gilt der deutsche.
  Auch „Pflichtfeld“ am Datei-Feld folgt jetzt der Sprache statt `required` auszugeben.
- **Datei-Feld: Eine neue Auswahl ersetzt die vorige.** Bisher wurde sie an die schon gelesenen Dateien angehängt,
  eine zweite Auswahl schickte die erste mit, auch ohne `multiple`. Bis alle Dateien gelesen sind, ist das Feld jetzt
  ungültig, vorher ließ sich in diesem Moment die alte oder eine halb gelesene Auswahl absenden.
- **Kein `maxLength` mehr am Datei-Feld.** `max` (Bytes pro Datei) erzeugte zusätzlich einen `maxlength`-Validator
  auf die Anzahl der Dateien.

## [0.6.0]

### Added

- **Tabellen-Menüs: deaktivierte Einträge mit Begründung.** Ein Menüeintrag in den Zeilendaten kann jetzt
  `{ disabled: '<Grund>' }` statt URL oder `false` sein. Er bleibt sichtbar und fokussierbar
  (`disabledInteractive`), zeigt den Grund als Tooltip und löst weder Navigation noch Dialog aus. Backend-Seite:
  `table.AddMenuEntries` in xiri-go. Demo: Tabelle 4 auf der Tables-Seite.
- **`provideXiriServices({ iconFontSet })`, Options-Typ als `XiriServicesConfig` exportiert.** Legt die
  Default-Font-Set-Klasse von `MatIconRegistry` für `<mat-icon>` ohne `fontSet` fest. Der erste Aufruf entscheidet,
  ein weiterer Aufruf (z. B. in einer Lazy Route) überschreibt das Font-Set der App nicht.

### Changed

- **Material Symbols sind jetzt das Standard-Icon-Font-Set.** `provideXiriServices()` registriert
  `material-symbols-outlined` (mit `mat-ligature-font`) als Default. **Verhaltensänderung:** Apps ohne
  Material-Symbols-Font sehen sonst Ligatur-Namen statt Icons; sie setzen `iconFontSet: null`, dann bleibt die
  Erkennung bei Angular Material, oder geben ihr eigenes Font-Set an.
- **Abhängigkeiten auf Angular 22.2.1 aktualisiert** (Entwicklung; die Peer-Dependencies bleiben unverändert).

### Fixed

- **Snackbar: Farben und Icons der Varianten unter Material 22.** Die Varianten nutzen jetzt die
  `--mat-snack-bar-*`-Tokens statt der nicht mehr gelesenen `--mdc-snackbar-*`, die Icons Material-Symbols-Outlined-
  Ligaturen statt des nie geladenen „Material Icons“-Fonts. Screenreader lesen die Ligatur-Namen nicht mehr vor,
  geerbte Textstile (z. B. `letter-spacing`, `text-transform`) zerlegen die Ligatur nicht mehr. Snackbar-Icons
  brauchen den Outlined-Font unabhängig vom gewählten `iconFontSet`.
- **Sidepanel schließt bei URL-Wechsel.** Ein geschlossenes Sidepanel hört nicht mehr auf URL-Änderungen.
- **Sidenav im Overlay-Modus schließt nach Klick auf einen Navigationslink.**
- **Echarts-Host:** keine Initialisierung mehr, wenn die Komponente zerstört wurde, während echarts noch lud.

## [0.5.0]
### Security

- **Dialog: `href`-Buttons folgen nur noch http(s)-, mailto-, tel- und relativen URLs.** Der Dialog setzte
  `window.location.href` ungeprüft, eine `javascript:`-URL aus Datensatzdaten lief damit im Seitenkontext.
  Unsichere URLs werden jetzt ignoriert. Buttons außerhalb von Dialogen waren über `[href]` schon geschützt.
- **`safeHtml` sanitisiert, statt Angulars Sanitizer zu umgehen.** HTML aus Tabellenspalten (Format `html`),
  Description-Lists, Infotexten/Infopoints, Alerts, Layout-`html` und Formular-HTML-Feldern lief über
  `bypassSecurityTrustHtml`. Vom Backend eingebettete Datensatzdaten (z. B. Status oder Adresse) konnten so
  Scripts in der Session jedes Betrachters ausführen (Stored XSS). Formatierung und `class` bleiben erhalten,
  Scripts, Event-Handler und `javascript:`-URLs werden entfernt.
  **Verhaltensänderung:** Angulars Allowlist entfernt auch die Attribute `style`, `id` und `data-*` sowie die
  Elemente `<svg>`, `<iframe>` und `<input>`/`<button>`/`<form>`. Das gilt für Backend-HTML ebenso wie für Apps,
  die die exportierte `safeHtml`-Pipe selbst verwenden. Stattdessen `class` mit globalen Styles nutzen.

### Fixed

- **Formulare: Banner auch bei Feldfehlern.** `xiri-form` zeigt den Gesamttext `error` einer 400-Antwort jetzt
  immer im Banner, auch wenn `fields` mitkommt. Bisher blieb der Banner dann leer, und ein Fehler an einem
  unbekannten oder unsichtbaren Feld war für den Benutzer nirgends zu sehen.

## [0.4.15]
### Added

- **Komponenten-Vertrag exportiert.** `XIRI_COMPONENT_TYPES` (Quelle der Union `XiriDynDataType`) und
  `COMPONENT_CATALOG` mit `XiriCatalogEntry` sind Teil der öffentlichen API; der Katalog ist aus dem
  Demo-Projekt in die Lib gewandert und vollständig `readonly`. Ein Spec prüft Renderer-`@case`, Vertrag
  und Katalog gegeneinander. Gegenstück xiri-go `core.ComponentTypes()`.
- **Textfeld mit Vorschlägen.** Ein `text`-Feld mit `list` und/oder `url` zeigt ein `mat-autocomplete`-Panel:
  `list` wird lokal gefiltert, `url` beim Tippen (200 ms Debounce) per `POST {search, …}` nachgeladen und
  angehängt; `searchWith: string[]` nennt Feld-IDs, deren aktueller Wert (nur enabled Felder) mitgeschickt
  wird. Auswahl übernimmt `name`, eigener Text bleibt erlaubt (Enter/Blur überschreiben nichts); ein
  `reloadOn`-Patch der `list` löscht den Text nicht mehr und erreicht das Panel sofort. Vorschläge, die erst
  per Reload kommen, brauchen initial `list: []`. Ohne `list`/`url` bleibt das Textfeld unverändert. Neue
  `XiriSuggestDirective` (exportiert). Demo: /web/forms. Gegenstück xiri-go `SetSuggestions`/`SetSuggestionsURL`.

### Added

- **Formulare: Server-Feldfehler am Feld.** Antwortet der Server mit 400 und `fields: {id: message}`
  (xiri-go `response.NewErrorResponseFromError`), zeigt `xiri-form` jede Meldung als `mat-error` am
  betroffenen Feld statt als Banner; die nächste Eingabe löscht sie. Neuer Input `serverErrors` an
  `xiri-form-fields`, `XiriFormServiceError.fields` im Service. Demo: Sidebar „Server (DynPage)" → „Form",
  Name „fehler".

## [0.4.14]
### Added

- **Tabellen: Zellobjekte `{d, v}` (`cellObject: 'string' | 'number'` im Feld, der Wert nennt den Typ
  von `v`).** `xiri-table` zeigt `d`, sortiert nach `v` (auch im Tree-Modus), sucht in `d` und entpackt
  Server-Footer; `xiri-raw-table` (Dialog-Tabellen) zeigt `d`. Der
  Inline-Editor (Format `text`) editiert einen Entwurf von `v` mit dem `inputType` des Felds (`date`,
  `datetime-local`, `number`), normalisiert Browserwerte (`""` → `null`, Zahlen, fehlende Sekunden)
  und sendet `v`. Liefert der Server für die editierte Zelle ein Zellobjekt, wird es übernommen; einen nackten Wert
  behält der Client als Anzeige und setzt `v` auf die Eingabe (kein Reload); ohne Antwort für die Zelle zeigt
  sie `v` als Text, URL-Tabellen laden neu. Nicht-Objekte in solchen Spalten werden beim Laden und bei Patches zu
  `{d, v: null}` normalisiert (Konsolenwarnung) und sortieren wie leer. Grundlage für die
  Locale-Datumsformate in xiri-go.
- **Demo „Inline Edit Table“:** editierbare Datumsspalte `Available` als Zellobjekt (`cellObject: 'string'`,
  `inputType: 'date'`), der Mock liefert nach dem Save ein neues `{d, v}`.
- **Tabellen: Row-Hint für Icon-Spalten.** Liefert eine Row den Key `<fieldId>Hint` (xiri-go `WithRowHint`),
  wird er als Tooltip der Icon-Zelle angezeigt und hat Vorrang vor dem statischen Hint aus dem Icon-Set.
  Demo „Tables“, Tabelle 1: Zeile 1 trägt einen `content3Hint`, die übrigen Zeilen zeigen den Icon-Set-Hint.

### Fixed

- **Form: `disabled: true` sperrt das Feld jetzt schon beim Aufbau** — bei allen Feldtypen, auch `text`, `select`,
  `bool` und `timelimit`. Bisher legte `createControl` das Control immer enabled an; nur zusammengesetzte Felder
  sperrten ihre Eingabe visuell, der Wert stand trotzdem im Submit-Body (und xiri-go verwarf ihn stillschweigend).
  Das Feld fällt jetzt aus `formGroup.value` und der Validierung, wie bei Patch und `showWhen`. Braucht xiri-go
  ≥ v0.4.0, damit `disabled` überhaupt exportiert wird.
- **Form: Feldliste ersetzen bei globalem `disabled`** legte enabled Controls in die deaktivierte Gruppe an; die neuen
  Felder waren bedienbar.
- **Form/Dialog/Query/Stepper: Formular nur aus disabled Feldern bleibt absendbar, ohne versteckte Werte.** Angular
  setzt eine FormGroup, deren Controls alle disabled sind, auf `DISABLED` (`valid === false`) und liefert in `value`
  den Rohwert aller Controls. Die Konsumenten werten das jetzt über `formState()` als gültig mit Payload `{}` —
  disabled Controls (auch per `showWhen` versteckte) sind damit nie Teil des Submits. Die Event-Typen
  `XiriQueryFormChangeEvent`/`XiriStepperFormChangeEvent` haben dafür ein optionales `disabled`.
  (`todo/12-disabled-feld-export.md`)

### Changed

- **Tabellen: Paste (`inputPaste`) schreibt nur noch in `format: 'input'`-Spalten.** Bisher wurden auch
  Nachbarspalten anderer Formate überschrieben, was strukturierte Zellen (number, chips, Zellobjekte) zerstörte.
- **Tabellen (Tree): Geschwister sortieren numerisch, wenn beide Werte Zahlen sind** (`9` vor `10`), sonst
  wie bisher per `localeCompare`.
- **Form: per `showWhen` versteckte Felder werden disabled.** Sie fehlen im Submit-Body (`formGroup.value`)
  und zählen nicht für die Validierung, ein verstecktes Pflichtfeld blockiert den Submit also nicht mehr.
  Wird das Feld wieder sichtbar, wird es enabled, außer es ist vom Backend (`disabled`) oder global
  deaktiviert. Eingeklappte Sections gelten nicht als versteckt.

## [0.4.13]
### Fixed

- **Treeselect: Such-Icon in schmalen Dialogen nicht mehr abgeschnitten.** Der Kopf war ein 12-Spalten-`.xrow`,
  dessen elf 24px-Gaps unter ~282px Feldbreite mehr Platz brauchten als vorhanden; alle Spalten kollabierten auf 0
  und die Suche lief rechts über den Rahmen. Der Kopf ist jetzt eine umbrechende Flex-Zeile: Label und Suche
  nebeneinander, solange dem Label 8rem bleiben, sonst rückt die Suche rechtsbündig in eine eigene Zeile. Das
  ersetzt auch das bisherige viewport-basierte Stapeln unter 768px durch ein containerbasiertes.
- **Textarea bricht lange Zeilen um statt horizontal zu scrollen.** Das globale `white-space: pre` auf Textareas
  ist entfernt; es gilt der Browser-Default `pre-wrap`. Explizite Zeilenumbrüche und Tabs bleiben erhalten, der
  Formularwert ändert sich nicht.

## [0.4.12]
### Fixed

- **Tabelle mit `saveState`: der gespeicherte Suchtext filtert nach der Rückkehr wieder.** Bisher zeigte das
  Suchfeld zwar den Text, client-seitig blieben aber alle Zeilen sichtbar (`dataSource.filter` wurde nie gesetzt)
  und server-seitig fehlte `_search` im ersten Request, weil der State erst nach der ersten Antwort restauriert
  wurde. Der Suchtext wird jetzt in `ngOnInit` vor dem ersten Load wiederhergestellt; Sort und Paginator
  weiterhin nach den ersten Daten.

## [0.4.11]
### Changed

- **`refresh: "panel"` ohne umschließende Card lädt die Seite neu statt nur zu warnen.** Liegt der auslösende
  `xiri-button` oder die `xiri-table` in keiner `xiri-card` und keinem Expansion-Panel, schrieben beide bisher
  `console.warn` und die Seite blieb veraltet. Jetzt verhalten sie sich wie eine Card ohne `url`: `refresh: "page"`
  (braucht `onSameUrlNavigation: 'reload'`). Damit kann derselbe Bearbeiten-Dialog auf einer Detailseite im Panel und auf
  einer Übersichtsseite ohne Panel `NewReturnRefreshPanel()` liefern. Upgrade-Hinweis: ein `autoLoad`-Button ohne
  Panel-Host, dessen Aktion `refresh: "panel"` liefert, läuft ab jetzt in dieselbe Endlosschleife wie bei
  `refresh: "page"`. `xiri-links` und der `addUrl`-Dialog der Formularfelder sind unverändert.

### Added

- **`addUrl` an `select`, `multiselect`/`treeselect`, `object`/`model` und `chips`: ein „+“-Button neben dem Feld
  legt eine neue Option per Dialog an.** Klick öffnet `XiriDialogComponent` per GET auf `addUrl`; antwortet der
  POST des Dialogs mit `{ done: true, created: { id, name } }`, hängt das Feld die Option an seine Liste und
  selektiert sie (Mehrfachwerte: zusätzlich, ohne Duplikat). Ergebnisse werden verworfen, wenn das Formular
  inzwischen gewechselt hat oder das Control deaktiviert ist; `created` wird validiert (`id` String oder endliche
  Zahl, `name` String). Go-Seite: `field.BaseField.SetAddURL` + `response.NewReturnDone().WithCreated`.

### Changed

- **Bei `select`-Feldern liegt `field.class` jetzt auf einem Wrapper-`div` um das `mat-form-field`** (Platz
  für den „+“-Button). Eigene Selektoren der Form `mat-form-field.meineKlasse` greifen dort nicht mehr;
  `.meineKlasse mat-form-field` verwenden.

### Fixed

- **Der Dialog lässt sich während der Erfolgsanzeige (`done`) nicht mehr per Escape, Backdrop oder Kreuz
  schließen.** Bisher ging in der Sekunde vor dem automatischen `close(res)` die Antwort verloren.
- **Select mit Server-Suche zeigt eine Option nicht mehr doppelt**, wenn der Server eine bereits in der
  Startliste enthaltene Option erneut liefert.

## [0.4.10]
### Fixed

- **Inline-Edit verwirft bei einer Backend-Ablehnung die Eingabe nicht mehr.** Lehnt der Server den
  Wert einer Zelle mit einem HTTP-Fehler ab (z. B. falsches Format), sprang die Zelle auf den alten
  Wert zurück und die Eingabe war weg. Jetzt bleibt der eingegebene Wert stehen, die Zelle öffnet sich
  wieder im Edit-Modus mit Fokus im Feld, und der Fehlertext erscheint wie bisher als Snackbar. Escape
  stellt weiterhin den ursprünglichen Wert her. Geladene Optionen und per Server-Suche gefundene
  Chip-Optionen bleiben dabei erhalten. Ist der User inzwischen in einer anderen Zelle (Tab, Escape)
  oder hat ein Reload die Zeile ersetzt, gilt weiterhin das alte Verhalten (Wert zurücksetzen).
- **Material-Formularfelder werden im Formular-Grid nicht mehr auf die Zeilenhöhe eines hohen Nachbarn gestreckt.**
  Stand ein Treeselect/Multiselect (300px Liste) in derselben Grid-Zeile, wuchsen `text`, `number`, `password`, `select`,
  `yearmonth` und `textarea` daneben auf dieselbe Höhe, weil Grid-Items standardmäßig strecken und Materials
  `.mat-mdc-text-field-wrapper` mit `flex: auto` mitzieht. `mat-form-field` sitzt jetzt mit `align-self: start` oben in der Zelle;
  Datumsfelder hatten diese Regel bereits einzeln.
### Added

- **`XiriFormField.selectAll` blendet im Multi-Select (`type: 'select'`, `multiple: true`) einen „Alle / Keine“-Toggle ein.**
  Nutzt die Toggle-All-Checkbox von `ngx-mat-select-search` über der Optionsliste; deshalb wird mit `selectAll` immer
  der Zweig mit Suchfeld gerendert, auch bei `search: false`. Der Toggle wirkt auf die aktuell sichtbaren — bei aktiver
  Suche also nur die gefilterten — Optionen, lässt deaktivierte Optionen unangetastet und verschwindet, wenn kein
  Treffer wählbar ist. Go-Seite: `SelectField.SetSelectAll(true)` ab `xiri-go >= 0.3.10`.
- **Nachladbare Panels: `refresh: "panel"` lädt genau eine Card neu.** Gibt ein Button (Api-Aktion,
  Dialog-Ergebnis, letzter Poll-Tick) oder eine Tabellenaktion `{"done": true, "refresh": "panel"}` zurück,
  lädt die nächstgelegene `xiri-card` mit `url` ihre URL erneut — auch aus verschachtelten Komponenten,
  gefunden per DI-Token `XIRI_PANEL_HOST`. Eine Card ohne `url` reicht an die nächste äußere Card weiter
  und fällt ohne solche auf den Page-Reload zurück (wie `refresh: "page"`). Läuft der erste Load noch,
  wird der Reload nachgeholt. Ohne umschließende Card warnen Button und Tabelle in der Konsole.
  Go-Seite: `response.NewReturnRefreshPanel()` ab `xiri-go >= 0.3.10`.
- **`xiri-card` übernimmt aus ihrer `url`-Antwort die komplette Card.** Antwortet der Endpoint mit
  `{"card": {…}}` (so liefert es `Card.DataResponse(ctx)` ab `xiri-go >= 0.3.10`), werden Titel, Untertitel,
  Icon, Buttons, `fields`, `data` und `components` daraus übernommen. Während eines Reloads bleibt der
  bisherige Inhalt stehen; schlägt ein Reload fehl, bleiben Titel und Buttons der letzten Antwort stehen und
  nur der Inhalt zeigt die Fehlermeldung. Antworten mit Inhaltszeilen (`{data: rows}`) verhalten sich wie bisher.
- **Expansion-Panels sind nachladbar und Panel-Host.** `XiriExpansionPanelSettings.url` lädt das Panel per POST
  von dieser URL; die Antwort `{"panel": {…}}` (Go: `Panel.DataResponse(ctx)` ab `xiri-go >= 0.3.10`) ersetzt
  Titel, Beschreibung, Icon, Header-Buttons und Inhalt, `expanded`/`disabled`/`lazy`/`unload` bleiben aus der
  Page. Jedes `mat-expansion-panel` trägt die neue Directive `xiriExpansionPanel` und ist damit `XIRI_PANEL_HOST`:
  `refresh: "panel"` aus einem Header-Button, einem Button im Inhalt oder einer Tabellenaktion lädt genau dieses
  Panel neu — der Fall „Buttons im Panel-Header, flache Card als Inhalt“ funktioniert damit ohne Page-Reload.
  Panel ohne `url` reicht an den äußeren Host weiter oder fällt auf den Page-Reload zurück. Lade-, Fehler- und
  Puffer-Verhalten wie bei der Card (gemeinsame Logik in `createPanelLoader`, jetzt exportiert).

## [0.4.9]
### Added

- **`XiriTableOptions.flat` rendert eine Tabelle rahmenlos.** Kein Schatten, kein Hintergrund, kein
  Radius und kein unteres Außen-Margin — für Tabellen, die als Inhalt in einem Expansion-Panel oder
  in einer Card liegen und bisher als Rahmen im Rahmen erschienen. Pendant zu `XiriCardSettings.flat`.
  Go-Seite: `TableBuilder.SetFlat(true)` ab `xiri-go >= 0.3.9`.
- **Expansion-Panels halbieren ihren Seitenabstand bei flachem Inhalt.** Enthält ein Panel eine Card
  mit `flat: true` oder eine Tabelle mit `options.flat: true`, bekommt das Panel die Klasse
  `flat-content` und links/rechts 12px statt der 24px von Material — die flache Komponente bringt
  Rahmen und Innenabstand schon selbst mit.

### Fixed

- **Kein leerer grauer Streifen mehr über einer Tabelle ohne Header-Inhalt.** Die Header-Leiste
  (51px, `surface-container`, Trennlinie) wurde unbedingt gerendert und stand als leerer Balken da,
  sobald `search: false` gesetzt war und es weder Titel, Buttons, Reload-Button, Tree-Aktionen noch
  eine „Stand HH:mm"-Anzeige gab — also bei jeder Tabelle mit Inline-`data` ohne Suche. Die Leiste
  wird jetzt nur gerendert, wenn sie Inhalt hat.


## [0.4.8]
### Added

- **Expansion-Panels können Buttons im Header tragen.** `XiriExpansionPanelSettings.buttons`
  (eine `XiriButtonlineSettings`, wie bei Section und PageHeader) rendert rechtsbündig eine
  Buttonline im `mat-expansion-panel-header`. Klick, Enter und Space auf einem Button führen nur die
  Button-Aktion aus und klappen das Panel nicht um; `filterData` wird durchgereicht. Bisher brauchte
  man dafür eine eigene Card mit `buttonsTop` im Panel, mit doppeltem Titel und Card-Schatten.
  `disabled` am Panel sperrt weiterhin nur den Toggle, nicht die Buttons.
  Go-Seite: `Panel.Buttons(...)` ab `xiri-go >= 0.3.8`.
- **`XiriCardSettings.flat` rendert eine Card rahmenlos.** Kein Schatten (auch nicht am Header), kein
  Hintergrund, kein Radius; der Header wird nur gerendert, wenn er Inhalt hat (Titel, Untertitel, Icon,
  `buttonsTop`, Collapse oder Reload). Damit lässt sich eine bestehende Card mit `fields`/`data` als
  reiner Inhalt in ein Expansion-Panel legen. Go-Seite: `Card.WithFlat(true)` ab `xiri-go >= 0.3.8`.

### Fixed

- **Kein doppelter Abstand unter Inhalten in Expansion-Panels und Tabs.** `xiri-dyncomponent` trug als
  direktes Kind eines Panel- oder Tab-Bodys sein globales Außen-Margin zusätzlich zum Body-Padding.
  Ebenso verliert eine `xiri-table` als direkte Sub-Component einer Card ihr Außen-Margin, dort liefern
  Grid-Gap und Card-Padding den Abstand. Tiefere Verschachtelungen bleiben unverändert.

### Fixed

- **Tabelle als direkte Sub-Component einer Card hatte 32px zusätzlichen Leerraum am Card-Boden.**
  Das globale Außen-Margin von `xiri-table` (gedacht als Abstand zwischen gestapelten Tabellen auf
  Seitenebene) stapelte sich in `XiriCardSettings.components` auf das Card-Padding. Innerhalb des
  Card-Grids entfällt es jetzt; Abstände liefert dort der Grid-Gap, den Abschluss das Card-Padding.
  Gilt nur für die direkte Verschachtelung Card → Table. Top-Level-Tabellen sowie Tabellen in Tabs,
  Sections oder Containern innerhalb einer Card sind unverändert. Zwei gestapelte Tabellen in einer
  Card haben nun den normalen Grid-Abstand statt zusätzlich 32px.
- **Expansion-Panel- und Tab-Inhalte hatten 32px zusätzlichen Leerraum am unteren Rand.** Das
  globale Außen-Margin des `xiri-dyncomponent`, der den Inhalt rendert, stapelte sich auf das
  Body-Padding, und zwar nur auf Seiten, auf denen irgendwo eine `xiri-table` gerendert war. Direkt im
  Panel- bzw. Tab-Body entfällt es jetzt. Tiefere Verschachtelungen und Top-Level bleiben unverändert.


## [0.4.7]
### Added

- **Tabs können pro Tab ohne Innenabstand gerendert werden.** Jeder Tab-Body bekommt bisher fest
  16px Padding; für randlose Inhalte wie Tabellen, oder wenn die Tabs in einer Card liegen und sich
  die Abstände stapeln, war das nicht abschaltbar. Neu ist das optionale Feld `noPadding` in
  `XiriTabSettings`: es entfernt nur das Padding des eigenen Tab-Bodys, verschachtelte Tabs und
  umgebende Cards bleiben unverändert. Gedacht für bündige Inhalte wie Tabellen; Cards mit Elevation
  brauchen das Padding, weil der Tab-Body ihre Schatten sonst abschneidet. Der Go-Builder erzeugt das
  Feld ab `xiri-go >= v0.3.7` per `Tab.WithNoPadding(true)`.

  Demo: die Navigation-Seite zeigt „Cards (randlos)" (Schatten-Clipping sichtbar) und „Table (randlos)"
  neben den Standard-Tabs.

### Changed

- **Demo-Dev-Server erlaubt den Host `xiridemo.dev.michi.one` über `angular.json`.** Die CLI-Option
  `--allowed-hosts` nimmt in dieser Angular-Version nur den Boolean (alle Hosts); die Host-Liste liegt
  deshalb unter `demo` → `serve.options.allowedHosts`, und `npm start` reicht.


## [0.4.6]
### Changed

- **Collapsible Cards klappen per Klick auf den gesamten Header auf und zu.** Bisher reagierte nur
  der kleine Pfeil-Button rechts; jetzt toggelt jeder Klick auf Icon, Titel, Untertitel oder
  Leerraum im Header. Buttons im Header (Collapse, Reload, `buttonsTop`) behalten ihre eigene
  Aktion und lösen kein zusätzliches Toggle aus. Der Header zeigt bei `collapsible` einen
  Pointer-Cursor; nicht-collapsible Cards bleiben unverändert.
- **Abhängigkeiten aktualisiert.** Angular 22.1.5, CLI/Build 22.1.7, angular-eslint 22.5.0,
  typescript-eslint 8.70.0, eslint 10.10.0, jsdom 30, material-symbols 0.47.1. TypeScript 7 und
  Vitest 5 bleiben ausgespart, Angular 22.1 erlaubt per Peer-Dependency nur TypeScript 6.0 und
  Vitest 4.

## [0.4.5]
### Fixed

- **Automatisch geöffnete Berichte überschreiben sich nicht mehr gegenseitig.** Wenn ein
  Waiting-Dialog fertig war, öffnete er das Ergebnis mit `window.open( url, 'Report' )` — ein
  fester Fenstername, und der navigiert laut Spec ein bereits existierendes Fenster desselben
  Namens neu, statt ein weiteres aufzumachen. Zwei Berichte hintereinander bedeuteten also
  einen Tab, in dem der zweite den ersten ersetzte. Der Auto-Open benutzt jetzt `_blank`, jeder
  Bericht bekommt seinen eigenen Tab. Der Popup-Blocker-Fallback (Button „Download", wenn
  `window.open` `null` liefert) bleibt unverändert.
- **Der Poll-Intervall eines Waiting-Dialogs greift wieder.** `xiri-go` sendet ihn als
  `checkTime`, gelesen wurde aber `time` — der konfigurierte Wert kam nie an und es blieb bei
  den 2000 ms des Defaults. Gelesen wird nun `checkTime`, mit `time` als Fallback für
  bestehende Backends.

## [0.4.4]
### Added

- **Dependent fields show a progress bar while they reload.** Between a trigger change and the
  patch lie 200 ms of debounce plus the roundtrip, and until now nothing said so — the field kept
  showing its old list and stayed operable, so an option picked in that window could be dropped
  again by the pruning that follows. An indeterminate `mat-progress-bar` now sits above the field
  block for the duration. It is set on the trigger change rather than on the request, so the
  debounce window is covered too, and it survives a second trigger change cancelling the first
  request. Filters inherit it, since `xiri-query` renders the same `xiri-form-fields` component.

  Deliberately an indicator and not a lock: `control.disable()` would take the value out of
  `formGroup.value`, which is exactly what `xiri-query` and `xiri-form` read from the `formChange`
  event — a filter saved during the reload window would be missing that field. The bar is absolutely
  positioned, so showing and hiding it does not shift the fields.

### Fixed

- **`control.disable()` now reaches every field type.** Angular routes a disabled control to the
  accessor's `setDisabledState()`, but the composite field types keep their inputs in an inner
  `FormGroup` bound through `formControlName` — disabling the outer control never touched it.
  `XiriFieldMain.setDisabledState()` was an empty body, `volume` and `file` only set a boolean
  nobody read, `treeselect` never bound `disabled` in its template, and `chips` had no notion of
  being disabled at all. All of them stayed fully operable while their control was disabled.
  Fields with an inner group now register it with the base class; `treeselect` and `chips` bind it
  in their templates. `timelimit` was already correct.

  Two sources are now held apart and OR'ed — the declarative one (`field.disabled`, or the
  `disabled` input where a field type has no `field`) and the state of the outer control. That is
  required rather than tidy: Angular calls `setDisabledState(false)` during control setup
  (`callSetDisabledState` defaults to `'always'`), *after* the inputs, so a single flag would let
  the setup wipe a declarative `disabled`. The same applied to `doCheckLogic()`, which wrote the
  new control's state straight onto the field whenever the control instance was replaced — which
  happens routinely, because `track field.id` keeps the child component while a rebuilt form
  creates a fresh control.

  A disabled field also no longer writes its value back out. The render pass triggered by
  disabling reaches `doCheckLogic()` and from there `startChangeValue()`, so every
  `control.disable()` produced one extra `setValue` emission caused by nothing but a state change.

  `chips` additionally guards `add()`, `remove()` and `selected()`: `matChipInputAddOnBlur` would
  otherwise commit pending text on focus loss, an open autocomplete panel could still deliver, and
  Material forwards Delete/Backspace on a focused chip to `remove()` checking only `removable`.
  `file` guards the dialog click (it hangs on the form field, not the input), the `change` handler,
  and the async `FileReader` callback — the latter through a generation counter bumped both on
  locking and on every new selection, so neither a disable/enable in between nor a second, faster
  selection lets a stale read write back. `volume` re-checks in its deferred callback: it schedules
  `onChange` through a timer, and the lock can land in between.

  Unchanged on purpose: a `disabled: true` sent by the backend still does not disable the outer
  control when the form is built, so such a field stays in `formGroup.value`; arriving later
  through a reload patch, it does. And for text, number, textarea, select, multiselect and bool,
  backend `disabled` still has no effect at all, because the form template does not evaluate
  `field.disabled`.

- **A chips field crashed when its form was rebuilt.** `writeValue()` writes a signal, and Angular
  calls it from `setUpControlValueAccessor` — i.e. during template evaluation, where a signal write
  throws NG0600. Rebuilding a form that contained a chips field with the same field id therefore
  aborted change detection. The write is now `untracked`, matching what Angular's own
  `FormControl.setValue` does at the same spot.

### Changed

- **Dependencies bumped inside the existing ranges.** Angular 22.0.7 → 22.1.0, CLI and build →
  22.1.3, Material 22.0.5 → 22.1.1, via `npm update` — `package.json` itself is untouched. That
  clears four high findings in the build toolchain (`undici`, `fast-uri`, `ip-address`, and the
  `esbuild` nesting under `vite`); `npm audit` drops from 11 to 3. The remainder is a single chain
  (`@angular/cli` → `@modelcontextprotocol/sdk` → `@hono/node-server`) with no fix in 22.x. None of
  the findings ever reached the published package — its only dependency is `tslib`, everything else
  is a peer dependency.

### Documentation

- **The shipped `xiri-ng-expert` skill claimed two limitations that this release removes.**
  `references/form-fields.md` stated that `treeselect` and `chips` cannot show themselves as
  disabled, and that there is no loading state during a reload. Both now describe the actual
  behaviour, including why the reload shows a bar rather than locking the fields. The same file now
  documents what `field.disabled` actually does — it was listed in the interface without a word,
  while it has no effect at all on `text`, `number`, `textarea`, `select`, `multiselect` and `bool`.

## [0.4.3]
### Added

- **Query: the collapsed filter panel remembers what the user left open.** `collapsed` set the panel
  state on every load, so a filter opened by hand snapped shut again on the next navigation. The panel
  state is now stored per `saveStateId` (key `<saveStateId>:collapsed`, session storage, same 1 h
  lifetime as the saved filter values) and wins over the value from the backend. Without a
  `saveStateId` nothing is stored and `collapsed` behaves exactly as before; an absent `collapsed`
  still means no panel at all.

- **Dependent fields: reload a field's content from the server (`reloadOn`/`reloadUrl`).** Until now
  `showWhen` could only show or hide a field based on another value — its **content** was fixed once
  the form had rendered. A field can now declare `reloadOn: ['status']` plus a `reloadUrl`: whenever
  one of those values changes, the form posts the trigger values to that endpoint and merges the
  returned `{fields: {id: {...}}}` patch. The case this exists for is a select set to "active" and a
  multiselect that must then only offer the entries valid for "active" — a list only the server knows.

  Only the trigger values are sent, not the whole form: an options endpoint has no business receiving
  a password field. Requests are debounced by 200 ms, one per distinct URL, and run through
  `switchMap` so only the newest answer is applied; a failing URL does not suppress the patches of
  the others. Values survive the patch where the new list still offers them (recursively, so a
  treeselect keeps its selected leaves) and are dropped otherwise — except for `chips` and
  server-search selects, whose lists are suggestions rather than a constraint. The patch itself is
  restricted to a typed whitelist, so a malformed response cannot corrupt validators or pruning.

  One reload always runs right after the controls are built. This is required rather than cosmetic:
  `xiri-query` restores saved filter values through `formService.loadState()` *before* the controls
  exist, so the option list shipped with the first render can already be stale.

  Requires a `xiri-go` version that emits `reloadOn`. Both directions stay backward compatible — an
  older backend simply never sends the keys, and a form without `reloadOn` behaves exactly as before.
  Filters inherit the behaviour, since `xiri-query` renders the same `xiri-form-fields` component.

### Fixed

- **A treeselect kept its old selection when its options were replaced.** `ngAfterViewInit` re-applied
  the current value by calling `treeItemSelectionToggle()` for each id, but never cleared the
  `SelectionModel` first. Rebuilding the tree — which happens whenever the bound field object is
  replaced — therefore left the *old* node objects selected alongside the new ones, so the value
  getter returned every kept id twice; the re-toggling also wrote back to the `FormControl`, turning
  a pure re-render into a value change. It now reuses the existing `applyInputSelection()`, which
  clears the selection, resets the node state and suppresses the CVA emit.

- **A stale query response could overwrite a newer one.** `XiriQueryComponent.load()` subscribed to
  every request separately and never cancelled the previous one, so with two loads in flight the
  slower-but-older answer won. Loads now run through a `switchMap`. This was always possible on
  rapid filter changes; dependent fields make it routine, because discarding a filter value that is
  no longer valid triggers a second load by design.

- **A collapsed section did not hide a re-rendered field.** `isInCollapsedSection()` located the
  field via `indexOf`, i.e. by object identity. A field rendered as a copy — which is how patched
  fields reach child components — was not found and became visible. It now matches by `id`.

- **Validation-error lists were tracked by identity.** The `@for` over `field.validations` used
  `track vali`, so rebuilding a field's validators re-created every `mat-error` node and logged
  NG0956. Harmless while validators were built exactly once, but a `required`/`min`/`max` patch
  rebuilds them at runtime. Now tracked by `vali.id`, which is unique per field.

- **`XiriDataServiceConfig` had no default provider.** It was only ever supplied through
  `provideXiriServices()`, so an application that forgot the call crashed with a NullInjector error
  instead of falling back to the documented `/api/` base. It is now `providedIn: 'root'`;
  `provideXiriServices()` still overrides it.

## [0.4.2]
### Fixed

- **Client-side sorting of `chips` columns sorted by chip count.** The cell value of a `chips` column
  is an `Array<{label, color}>`; `sortingDataAccessor` only special-cased `format: 'number'` and
  passed everything else to `MatTableDataSource` untouched. Its comparator coerces the array to
  `"[object Object],[object Object]"`, so what actually got compared was the length of that chain —
  silently, with no error. Chips columns now sort by the first chip's label (empty or missing cell →
  `''`). Only affects columns with sorting enabled: xiri-go sends `sort: false` for `chips` by
  default, columns defined directly in the frontend are sortable by default.

### Documentation

- **The shipped `xiri-ng-expert` skill documented the wrong server-side payload.** `references/table.md`
  showed a nested `{pageIndex, pageSize, sortBy, sortDir, search, filter}` object; the table actually
  posts the pagination params flat alongside the filter fields, `_`-prefixed (`_page`, `_pageSize`,
  `_sort`, `_sortDir`, `_search`) — which is what xiri-go's `LoadPaginationParams()` reads. Anyone
  implementing server-side against the old doc would have found none of the documented keys.
- Chips columns now document their sorting behaviour (xiri-go default `sort: false`, client-side
  sorting by the first chip's label).

## [0.4.1]
Two visible behaviour changes despite the patch bump: dark mode is slightly darker in five derived
values (see below), and `hide: true` on a button now actually hides it — anyone who sent the field
expecting it to be ignored will lose those buttons.

### Fixed

- **Dark mode: ten components fell back to hardcoded light colours.** 22 declarations across
  `breadcrumb`, `timeline`, `table`, `treeselect`, `form-fields`, `echarts-host`, `sidepanel`,
  `query`, `links` and `imagetext` read `--mat-sys-*` — variables the library never writes.
  `theming()` uses `mat.define-theme()` + `all-component-themes()` without `use-system-variables`,
  and that combination emits **no** `--mat-sys-*` at all, so those reads could never resolve and
  the hardcoded light literals (`#555`, `rgba(0,0,0,.6)`, `#fff`) always won. Most visibly the
  breadcrumb rendered dark text on a dark surface. The other 26 component stylesheets already read
  the unprefixed variables that `theming()` does write — this was an inconsistency inside the
  library, not a missing consumer contract.

  The reads now go through a chain — `var(--on-surface-variant, var(--mat-sys-on-surface-variant,
  rgba(0,0,0,.6)))` — so Xiri's own contract wins while a consumer on `mat.theme()` (which the
  docs used to recommend, and which does emit `--mat-sys-*`) keeps working.

- **`--sidenav-background` and `--xiri-shadow-*` stayed light in dark mode.** `material-vars.scss`
  declared its variables on `body`, and a declaration on `body` beats a value merely inherited from
  `<html>` — so every dark override on `:root` / `.dark-theme` lost against it. Now declared on
  `:root`.

- **Chart series coloured `primary`, `secondary`, `tertiary`, `accent`, `error` or `inherit` got no
  colour at all.** `echarts/color.ts` mapped those tokens to the literal strings `var(--mat-sys-…)`
  and `currentColor` and handed them straight to echarts. Two problems at once: the library never
  writes `--mat-sys-*` (see above), and echarts draws on a **canvas**, where neither `var()` nor
  `currentColor` is a valid colour — so even the right variable name would not have worked. The
  tokens now point at the theme variables and are resolved to a concrete value before they reach
  echarts.

  Charts also follow a theme switch now: `resolveColor()` reads an epoch signal that
  `XiriThemeService` bumps, so the `computed()` building a chart option re-evaluates and the chart
  re-renders — without every chart component having to know about the theme.

- **`XiriButton.hide` had no effect anywhere.** The field was part of the contract but never read:
  a backend sending `hide: true` still got its button rendered. The guard sits in
  `xiri-buttonstyle`, the leaf every button ends up in — that covers `xiri-button` as well as
  form, dialog, alert and stepper, which render `XiriButton` through buttonstyle directly. The
  table (bulk actions, cell buttons, selection buttons) and the links component build their own
  markup and carry their own guard. An `autoLoad` button that is hidden no longer fires its action.

- **Eight icon-only buttons had no accessible name.** `matTooltip` contributes
  `aria-describedby`, never a name, so screen readers announced unlabelled buttons and
  `getByRole('button', { name })` could not find them. Affected: both menu triggers (the block
  exists twice, in `button.component.html` and copy-pasted into `table.component.html`), the three
  table selection buttons, the inline-edit confirm button, the list favourite toggle (which now
  also exposes `aria-pressed`) and the chips remove button. Note for icon-type buttons built by
  `xiri-go`: `hint` is the only possible label source, because `Print()` does not emit `text` for
  those types — xiri-go warns when it is missing.

### Added

- **`theming-dark()` — dark mode now ships with the library.** Consumers had to maintain ~30
  variables themselves, in two identical blocks (media query + `.dark-theme`); the demo shrank by
  80 lines. The mixin derives surface, outline, background and container values from the passed
  dark theme, so they follow any palette, and it sets `color-scheme: dark` (previously missing
  entirely, which left native controls and scrollbars light). Values that are not part of M3
  (`--primary-dark`, status colours, shadows, gray scale) are defaults and can be overridden after
  the include. `theming()` keeps its signature — this is purely additive.

  Because the values are derived rather than copied, five of them differ from the literals the demo
  used to hand-maintain: `--surface`, `--background` and `--surface-dim` `#1A1C1E` → `#121416`,
  `--surface-bright` `#393B3E` → `#37393C`, `--on-surface-variant` `#C2C7CF` → `#DEE3EB`. Dark mode
  is therefore slightly darker with a lighter secondary text colour than before.

- **`--secondary-container`, `--on-secondary-container` and the `--surface-container*` family in
  `theming()`** (`-container`, `-low`, `-high`, `-highest`). The first two are needed by the table
  header, `--surface-container` was already read by table and toolbar but never written by
  anything.

- **`--mat-list-active-indicator-shape` is restored inside the dark block.** Angular's
  `all-component-colors()` also emits a handful of non-colour tokens, and this is the one the
  library sets itself — without restoring it, active nav items would have been pill-shaped in dark
  mode and square in light mode after the `body` → `:root` change. It is the only such collision;
  verified against the compiled CSS.

- **`XiriNavigationField.hide`** — leaves a sidebar entry out entirely, on all three levels. It is
  removed structurally, so no `routerLink` is left in the DOM, and a hidden child no longer
  activates or expands its parent. Deliberately not called `access`: client-side filtering is not
  authorization and the backend must gate the routes regardless.

### Documentation

- **`SKILL.md` documents `hide`, `target` on downloads, and the `hint` requirement for icon
  buttons** — the last one matters because `xiri-go` emits no `text` for icon types, so a missing
  `hint` leaves the button nameless for screen readers.

- **`theming-i18n.md` contradicted the implementation in three places** and is rewritten: it
  recommended `mat.theme()` (not the API `theming()` uses), named a `dark` class on `<body>` when
  `XiriThemeService` sets `dark-theme` on `<html>`, and claimed "no hardcoded CSS" while 22
  declarations carried hardcoded fallbacks. It now documents, for the first time, **which CSS
  variables a consumer actually gets** — plus the `mat.theme()` compatibility path.

## [0.4.0]
Minor bump rather than a patch: the `XiriDownloadService.download()` signature changed. Rendered
buttons are unaffected — the change is additive in the JSON (`target: "_blank"`) and only reaches
consumers who call the service directly.

### Added

- **`target: "_blank"` on a download button displays the file in a new tab instead of saving it.**
  The "view the generated PDF" case: the button still POSTs and receives the bytes, but they are
  shown in a tab rather than dropped into the download folder. Works on standalone buttons
  (page, toolbar, buttonline, card, section, …), table cell buttons, table bulk/selection buttons
  and dialog buttons.

  Only the **Content-Type** decides whether the browser renders it (`application/pdf`) — the
  server's `Content-Disposition` has no say, because the frontend builds its own `File` and
  `blob:` URL from the response body and reads the header for the filename only.

  Requires the matching `xiri-go` release for `WithTarget("_blank")`,
  `TableButton.WithTarget()` and `FieldBuilder.WithButtonTarget()`.

  Without a user gesture — an `autoLoad` download button — the browser blocks the tab and the
  file is saved instead. Deliberate: a popup that opens by itself is worse than a download.

### ⚠️ Breaking Changes

- **`XiriDownloadService.download()` third parameter changed from `open: boolean` to
  `tab?: Window | null`.** The old `open: true` could not work: it called `window.open()` from
  inside the HTTP response callback, where the transient user activation is long gone, so
  Firefox and Safari blocked the popup. A tab has to be opened *synchronously in the click* and
  the handle carried through the request — which is what the new parameter is. The boolean was
  never reachable from JSON, so no rendered button ever used it.

### Migration

Pass a tab handle from the new `openTab()` instead of `true`, and `null` instead of `false`:

```diff
- this.downloadService.download( result, filename, false );
+ this.downloadService.download( result, filename, null );
```

```diff
+ // synchronously in the click handler, BEFORE the request
+ const tab = this.downloadService.openTab();
  this.dataService.postFileResponse( url, data ).subscribe( {
-     next: result => this.downloadService.download( result, filename, true ),
+     next:  result => this.downloadService.download( result, filename, tab ),
+     error: err => { tab?.close(); /* … */ },
  } );
```

`openTab()` returns `null` when the popup was blocked; passing that through makes `download()`
save the file, so there is no dead end.

### Fixed

- **Blob URLs of files displayed in a tab are released again.** The old `open` path never called
  `URL.revokeObjectURL()`, so every opened file leaked until the page reloaded. Now revoked 60s
  after the tab was navigated — long enough to load, short enough not to accumulate. The download
  path already revoked after 2s.
- **No more `.csv` appended to the filename when a file is displayed in a tab.** A download button
  without an explicit `filename` fell back to `<text>.csv`, so a PDF opened as `Report.csv` and
  the viewer offered that name on save.

### Documentation

- **`xiri-ng-expert` skill**: `XiriDownloadService` in `setup.md` rewritten for `openTab()` plus
  the new `download()` signature, with both the save and the display-in-tab example; `target` on
  `action: 'download'` documented in `components.md` and the service line in `SKILL.md` updated.

## [0.3.2]
### Fixed

- **Dialogs no longer have a 6px horizontal scrollbar.** `.dialog-header` had no horizontal
  padding, so the close icon-button sat flush against the dialog edge. Material renders a 48px
  wide, absolutely positioned `.mat-mdc-button-touch-target` centred on that button — at density
  `-1` the button is only 36px wide, so the touch target overhung the edge by 6px. Since Material
  sets `overflow-y: auto` on `.mat-mdc-dialog-surface` (which makes `overflow-x` compute to
  `auto`), the surface became a horizontal scroll container and scrolled by exactly those 6px.
  This affected **every** dialog, at every viewport width, regardless of content — the 0.3.1
  grid-blowout fix addressed a different mechanism inside `mat-dialog-content` and could not
  catch it.

  The header now carries `padding-right: var(--xiri-spacing-lg)`, the same 24px
  `mat-dialog-actions` already uses. Side effect: the close button is now indented as far as the
  title, which Material already inset by 24px via `[mat-dialog-title]` — the header was visually
  asymmetric before.

- **A too-wide `xiri-raw-table` scrolls in itself instead of dragging its container along.** A
  serial number, hash, JSON blob or URL with no break opportunity forces its column to the token's
  full width and pushed the table past its container — in a 600px table dialog that meant a
  horizontal scrollbar on `mat-dialog-content`, and in a card it widened the card. `.table-out` now
  sets `overflow-x: auto`, which is what `.xiritable` in the full table component has had all
  along. Measured on a 420px viewport: an 822px raw table of telemetry keys overflows its 382px
  container by 440px, and that overflow now stays inside `.table-out` — `mat-dialog-content` went
  from 473px of scroll to 0.

  Cells deliberately do **not** get `overflow-wrap: anywhere`. It would keep the table inside its
  container rather than scrolling, but `anywhere` also lowers `min-content`, so it breaks *ordinary*
  words as soon as a column is merely tight — trying it on the full table turned the inline-edit
  demo into `1,299.|00`, `Comput|ers`, `Disconti|nued`. Both table components now agree on this,
  and both keep the opt-in `.canbreak` class (`word-break: break-all`) for cases that want the hard
  break.

- **Selected table row ids are no longer coerced to `number`.** `getSelectionIDs` applied a unary
  plus to each selected row's `id`, so a non-numeric id (`'abc'`) became `NaN` in the request body
  and an id above 2⁵³ would have been rounded. Ids now pass through verbatim as `string | number`
  for bulk actions, selection dialogs, the API action and the CSV download.

  Note this fixes the *frontend* side only. `xiri-go`'s selection endpoint accepts numbers and
  decimal numeric strings within ±(2⁵³−1); a genuinely non-numeric id is still skipped there. The
  change means the backend now receives what was selected instead of `NaN`, not that arbitrary
  string ids became supported end to end.

- **Rows without an `id` can no longer be selected.** Every selection payload carries ids only, so
  such a row could never be acted on — it used to be sent as `NaN`. Dropping it from the payload
  alone would have been worse in a different way: `bulkCount()` and the destructive-action
  confirmation still counted it, so „archive 2 entries?" could post a single id, and a selection
  made up entirely of id-less rows would post an empty list while passing the `isEmpty()` guard.
  The new `isSelectable(row)` gate (`select !== false` **and** an `id` that is neither `undefined`
  nor `null`) governs `isAllSelected`, `masterToggle`, `toggleRow` and the row checkbox alike, so
  count and ids can no longer disagree.

### Changed

- **`xiri-treeselect` ids are typed `string | number` (`XiriTreeselectId`) instead of `number`.**
  The component never converted the values — only the types claimed `number[]`, which forced casts
  like `id as unknown as number` on consumers and hid the fact that string keys already worked.
  Type-only change, no runtime behaviour differs. `writeValue`, the `value` getter/setter and
  `MatFormFieldControl<…>` widen accordingly; `number[]` stays assignable, so existing consumers
  keep compiling. The component is reached through `xiri-form-fields` (JSON-driven) rather than
  imported directly, so this is not a public-API break.

  Background: ids come from `xiri-go`, whose form-field layer moved from `int32` to `int64` in the
  same release cycle. Ids travel as JSON numbers, so the exact range is ±(2⁵³−1).

### Documentation

- **`xiri-ng-expert` skill: the id contract is documented.** `references/table.md` and
  `references/form-fields.md` now state that row ids and option ids are `string | number`, are
  passed through untouched, and must never be run through `+id` / `Number(id)` / `parseInt(id)` —
  that rounds anything above 2⁵³ and turns a non-numeric id into `NaN`.

### Internal

- **`release.sh` runs `npm test` and `npm run typecheck` before bumping the version.** Neither the
  release script nor CI ran the suite, so a red test could be tagged and published. Both now run
  *before* `npm run version`, so a failure leaves no version commit behind. The new `typecheck`
  script (`tsc -p projects/xiri-ng/tsconfig.spec.json --noEmit`) exists because `ng test` builds
  through esbuild and strips types without checking them — a spec that pins a type contract rather
  than runtime behaviour would otherwise pass no matter what the types say.

## [0.3.1]
### Fixed

- **Form dialogs no longer show a horizontal scrollbar from grid blowout.** `.xrow` used
  `grid-template-columns: repeat(12, 1fr)`; `1fr` has an implicit `minmax(auto, 1fr)`, so a
  multi-column field whose `min-content` width exceeded the fixed dialog width inflated its track
  and widened the whole row. The row now uses `repeat(12, minmax(0, 1fr))`. Date fields
  additionally switched from a fixed `min-width` to `min(<value>, 100%)`, keeping their minimum
  width while the grid cell is wide enough and clamping to the cell otherwise.

  Note: this addressed blowout *inside* `mat-dialog-content`. A separate 6px scrollbar caused by
  the dialog header's close button affected every dialog and is fixed in Unreleased.

- **`container` components render their children again.** The `@case ('container')` renderer passed
  `obj.data` (`{ components: [...] }`) straight into the nested `<xiri-dyncomponent [data]>` input,
  which expects an array — `dataInt()` wrapped the object into a single-element array with no
  `type` and the renderer printed `unknown type` instead of the children. It now unwraps
  `.components`, matching how Card and Section already did it, and maps `class=row` to `xrow` for
  grid consistency.

### Documentation

- **`xiri-ng-expert` skill: `container` takes `{ components: XiriDynData[] }`,** not a bare array.

## [0.3.0]
First release with **breaking changes** since the 0.2 series: the locale services are consolidated into `XiriLocaleService` and languages are now client-extensible. Also includes the additive enhancements previously collected under "Unreleased".

### ⚠️ Breaking Changes

- **`XiriDateService` and `XiriNumberService` removed** — fully merged into `XiriLocaleService`. All methods (`setTimezone`, `unixToLocal`, `unixToStringDateTime`/`Date`/`DateYear`, `dateToUnix`, `formatNumber`) now live there.
- **`setLocale()` removed** (on both former services). The Material datepicker locale is derived automatically from the active language — control it via `XiriLocaleService.setLanguage()`.
- **peerDependency `ngx-mat-select-search` raised to `^9.0.0`** (was `^8.0.6`). Consumers must upgrade to 9.x (requires `@angular/material` ≥ 17 — satisfied on Angular 22).
- **Behavioral changes**: English validation dates now use `en-GB` (D/M/Y instead of M/D/Y, consistent with the datepicker); client-side formatted table numbers follow the frontend language (previously fixed to `de-DE`).

### Migration

**1. Switch service imports** — `XiriDateService` / `XiriNumberService` → `XiriLocaleService` (method names are unchanged):

```diff
- import { XiriDateService, XiriNumberService } from '@xiriframework/xiri-ng';
- private date = inject(XiriDateService);
- private number = inject(XiriNumberService);
+ import { XiriLocaleService } from '@xiriframework/xiri-ng';
+ private locale = inject(XiriLocaleService);

- this.date.unixToLocal(unix);        this.number.formatNumber(v, 'float2');
+ this.locale.unixToLocal(unix);      this.locale.formatNumber(v, 'float2');
```

**2. Replace `setLocale()` calls with `setLanguage()`** (datepicker locale + number/date formats follow automatically):

```diff
- this.date.setLocale('de-DE', de);
- this.number.setLocale('de-DE');
+ this.locale.setLanguage('de');   // 'de' | 'en' built in
```

**3. Update `ngx-mat-select-search`:**

```bash
npm install ngx-mat-select-search@^9
```

**4. (optional) Additional languages** are now registered by you at runtime:

```typescript
import { fr } from 'date-fns/locale/fr';
locale.registerLanguage('fr', { localeString: 'fr-FR', dateFnsLocale: fr, validationMessages: { /* 14 keys */ } });
locale.setLanguage('fr');
```

### Added

- **Progress component**: determinate "current of total" plus an indeterminate mode.
- **Sidepanel**: service-driven side panel as a dialog alternative — ESC closes, ARIA dialog role, focus trap, and focus return to the triggering element.
- **Bulletchart component**: compact gauge alternative (bar + target `markLine`, value and target labels).
- **Layout `cols`**: declarative column model (directive + mapper), usable in `dyncomponent` and `form-fields` (`display`/`class` as overrides).
- **Grid container queries**: opt-in `.xrow-cq` in addition to the media-query grid.
- **Table density API**: unified `compact` / `regular` / `relaxed` (numeric `dense` value as an alias); numeric columns right-aligned with `tabular-nums`, `format` class on cells.
- **radio field type** for small option sets (incl. `aria-labelledby`).
- **Internationalization**: `XiriLocaleService` (languages `de`/`en`, Material datepicker locale) + localized validation messages.
- **Client-extensible languages**: `XiriLocaleService.registerLanguage(code, def)` allows arbitrary languages (locale string + optional date-fns locale + validation messages); `setLanguage()` and the `XiriLanguage` type are widened to arbitrary codes. New public types `XiriLanguageDefinition`, `XiriValidationMessages`.
- **Accessibility**: `forced-colors` support (high-contrast mode), WCAG-compliant `line-height` defaults for body text/headings, dialog icon buttons.
- **Piechart**: hint when there are more than 4 segments.

### Changed

- **Locale services consolidated**: `XiriDateService` + `XiriNumberService` merged into `XiriLocaleService` (a single i18n/context service, analogous to Go's `uicontext`) — see Breaking Changes.
- **Honest UI states** for Query / Table / Stat — clear empty, loading, and error states instead of silent emptiness.
- **Dependencies**: `ngx-mat-select-search` raised to 9.0.0 (requires `@angular/material` ≥ 17, satisfied on Angular 22); Angular to 22.0.7 / CDK+Material 22.0.4→22.0.5, eslint 10.7.0.

### Fixed

- **Date month names**: `unixToString*` now follow the active language (previously always English, since formatted without a locale).
- **Charts**: clipped or missing axis labels.
- **Bulletchart**: value and target labels were not displayed (chart was unreadable without numbers).
- **Grid**: `$size` was not interpolated in the `@container` condition.
- **Table**: density class is derived reactively from the settings (live switching works).
- **Form-fields**: radio hint renders as a block below the group (no more overlap).

[Unreleased]: https://github.com/xiriframework/xiri-ng/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/xiriframework/xiri-ng/compare/v0.2.49...v0.3.0
