# Components — xiri-ng Reference

Kompakt-Signaturen aller Komponenten die in `public-api.ts` exportiert werden. Inputs + Outputs mit Typen.

## Form & Dialog

### xiri-form

```typescript
@input.required settings: XiriFormSettings;

interface XiriFormSettings {
  load?: boolean;             // Auto-load url im ngOnInit
  url: string;
  fields?: XiriFormField[];   // Init-Fields wenn load=false
  buttons?: XiriButton[];
  header?: string;
}
```

Outputs: keine.

Fehlerantworten (jeder HTTP-Status; `error` = Server-Meldung, ohne sie ein fester Text wie „Unknown error“) landen als `XiriFormServiceError { error: string; fields?: Record<string, string> }`
im Formular: `fields` (xiri-go `response.NewErrorResponseFromError`, Feld-ID → Meldung) gehen als `serverErrors` an
`xiri-form-fields` und erscheinen als `mat-error` am Feld. `error` steht immer im Banner (`xiri-error`), auch mit
`fields` — sonst bliebe ein Fehler an einem unbekannten oder unsichtbaren Feld unsichtbar. Signals: `fieldErrors()`, `error()`.

### xiri-dialog (via MatDialog)

```typescript
dialog.open(XiriDialogComponent, {
  data: XiriDialogSettings,
});

type XiriDialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

interface XiriDialogSettings {
  url?: string;
  size?: XiriDialogSize | string;                             // Token oder rohes CSS, Default 'md' (600px)
  type: 'form' | 'data' | 'question' | 'waiting' | 'table' | 'component';
  data?: any;
  filter?: any;
}
```

Größen-Tokens (Desktop): `sm`=400px, `md`=600px, `lg`=900px, `xl`=1200px, `full`=95vw (mit `xiri-dialog-full` Panel-Class, hebt MatDialogs `max-width: 80vw` auf). Mobile-Breakpoints (XSmall/Small) ignorieren `size` und nutzen `90vw`. Unbekannte Werte werden als rohes CSS durchgereicht (Backward-Compat). Im Backend bevorzugt typsicher via `dialog.WithSize(dialog.SizeLg)`.

Bei `type: 'table'` wird der Backend-`content` (mit `data` + `fields`) direkt als `XiriRawTableSettings` an die eingebettete `xiri-raw-table` durchgereicht. Optionales `showHeader: true` im content (Backend: `dialog.Dialog.WithTableHeader()`) aktiviert die Spalten-Header-Zeile — Default aus.

Bei `type: 'component'` ist der Backend-`content` das `{type, display, data}`-JSON einer beliebigen `core.Component` (z. B. `expansion`); es wird über den generischen `xiri-dyncomponent` gerendert (Backend: `dialog.NewDialogComponent(header, component)`). Wichtig: `XiriDialogComponent` importiert `XiriDynComponentComponent` **nicht statisch** (das ergäbe einen zirkulären Import `dialog → dyncomponent → button → dialog`, der die Unit-Tests bricht). Stattdessen wird die Komponente per `NgComponentOutlet` + **dynamischem** `import('../dyncomponent/dyncomponent.component')` lazy geladen. Typische Verwendung: read-only Detail-/Info-Ansichten (mehrere aufklappbare Panels via `expansion`) — der Dialog hat i. d. R. nur einen Close-Button, keinen Submit.

Bei `type: 'waiting'` pollt der Dialog eine lang laufende Backend-Aufgabe und öffnet am Ende deren Ergebnis. Der Dialog ist währenddessen nicht schließbar (`disableClose`). Das Poll-Intervall kommt als `checkTime` (ms) aus dem Backend — `dialog.NewDialogWaiting(text, url, header, checkTime, extra, closeText)`; ohne Angabe sind es 2000 ms, und `time` wird als Alt-Feld weiterhin akzeptiert. Gepollt wird per GET auf die mitgegebene URL; sie antwortet mit `NewDialogWaitingNotDone()` (`{done: false}`, weiterpollen), `NewDialogWaitingDone(url, blocked)` (`{done: true, url}`) oder `NewDialogWaitingError(msg)` (`{done: true, error}` — Fehler im Dialog plus Snackbar, Dialog wird wieder schließbar). Schlägt der Poll-Request selbst fehl, wird weitergepollt und das Intervall pro Fehlversuch um 2000 ms bis maximal ~10 s gestreckt.

Bei `done` mit `url` öffnet der Dialog `apiBaseUrl + url` mit `window.open(…, '_blank')` und schließt sich — **jeder Bericht bekommt seinen eigenen Tab**, mehrere Läufe hintereinander überschreiben sich nicht. Ob der Browser den Inhalt inline zeigt oder speichert, entscheidet wie beim Download-Button allein der Content-Type der Antwort. Das `window.open` passiert im Poll-Callback, also **ohne Benutzer-Interaktion** — ein Popup-Blocker greift hier regelmäßig. Dann ersetzt der Dialog seine Buttons durch einen einzelnen „Download"-Button und bleibt offen, der User löst das Öffnen per Klick selbst aus. Der zweite Parameter von `NewDialogWaitingDone` (`blocked`) wird zwar serialisiert, vom Frontend aber nicht ausgewertet.

### xiri-query

```typescript
@input.required settings: XiriQuerySettings;
@input          dyncomponent: TemplateRef<any>;

interface XiriQuerySettings {
  fields?: XiriFormField[];
  dyn?: XiriDynData[];         // Initiale Komponenten (Results)
  url?: string;                // POST-URL bei Filter-Change
  buttonline?: XiriDynData;
  extra?: any;
  saveState?: boolean;
  saveStateId?: string;
  collapsed?: boolean;          // undefined = kein Panel; true/false = Panel zu/auf
  showActiveFilters?: boolean;  // entfernbare Chips der aktiven Filter
  showResultCount?: boolean;
}

@output change: EventEmitter<any>;  // debounced 300ms
```

**Panel-Host für das Ergebnis.** Mit `url` stellt die Query dem Ergebnis-Template per Kind-Injector
`XIRI_PANEL_HOST` bereit: `refresh: 'panel'` aus dem Ergebnis (auch über eine Card ohne `url` oder
`refresh: 'table'` einer statischen Tabelle) führt die Abfrage mit dem aktuellen Filter neu aus. Filterleiste
(`buttonline`) und `dyn` sehen den äußeren Host — die Filterleiste gibt ihre Antwort zusätzlich an das Ergebnis
weiter. Ohne `url` reicht `reloadPanel()` an den äußeren Host bzw. die Seite weiter. Wird der Filter ungültig,
leert die Query das Ergebnis und bricht einen laufenden Load ab.

**Fehler:** Schlägt der Load fehl, zeigt die Query die Server-Meldung (`{"error": "…"}`, jeder Status) statt des
Ergebnisses; nur ohne Meldung kommt ein fester Text („Page not found“, „Access denied“, …). Genauso melden
`treeselect` mit `url` und das Laden der Inline-Edit-Optionen ihre Ladefehler per Snackbar.

**`collapsed` — drei Zustände.** Fehlt das Feld, wird gar kein Expansion-Panel gerendert und der
Filter ist immer offen (Default). `false` rendert das Panel aufgeklappt, `true` eingeklappt.

Klappt der User das Panel selbst um, merkt sich die Komponente das unter
`<saveStateId>:collapsed` im Session-Storage (1 h, dieselbe Frist wie die gespeicherten
Filterwerte) — beim nächsten Laden gewinnt der gemerkte Zustand über den Wert aus den Settings.
Ohne `saveStateId` wird nichts gespeichert. `collapsed` wird deshalb **einmal in `ngOnInit`**
gelesen, nicht laufend aus `settings()`: ein neues Settings-Objekt darf den User-Toggle nicht
wieder wegräumen.

### xiri-alert (via MatDialog)

```typescript
dialog.open(XiriAlertComponent, {
  data: { header: string; text: string; icon: string; buttons: XiriButton[] },
});
```

## Cards & Links

### xiri-card

```typescript
@input.required settings: XiriCardSettings;

interface XiriCardSettings {
  url?: string;                    // POST mit null → Load; Antwort {card: …} oder {data: rows}, s. u.
  reload?: boolean;
  data?: any;
  fields?: XiriTableField[];       // Card als Mini-Table
  components?: XiriDynData[];      // Multi-Component-Modus (xcol-Grid mit Sub-Components)
  header?: string;
  headerSub?: string;
  headerIcon?: string;
  headerIconColor?: XiriColor;
  buttonsTop?: XiriButtonlineSettings;
  buttonsBottom?: XiriButtonlineSettings;
  dense?: number;
  forceMinWidth?: boolean;
  showHeader?: boolean;            // Default false. Bei true zeigt die eingebettete
                                   // xiri-raw-table die <thead>-Zeile mit Spalten-Headern.
                                   // Backend setzt es via card.*Card.WithTableHeader().
  collapsible?: boolean;           // Klick irgendwo im Header (Icon, Titel, Leerraum) klappt
                                   // auf/zu, nicht nur der Pfeil-Button. Buttons im Header
                                   // (buttonsTop, Reload) behalten ihre eigene Aktion.
  collapsed?: boolean;             // Startzustand; Änderung von außen setzt den Zustand neu.
  maxHeight?: string;
  padding?: string;                // 'xs'|'sm'|'md'|'lg'|'xl' Token oder CSS-Wert.
                                   // Wirkt nur im Multi-Component-Modus.
                                   // Default 'md'. Auf xs-Viewport (<576px) immer 8px.
  flat?: boolean;                  // Rahmenlos: kein Schatten (auch nicht am Header), kein Hintergrund,
                                   // kein Radius. mat-card-header wird nur gerendert, wenn er Inhalt hat
                                   // (header, headerSub, headerIcon, buttonsTop, collapsible, reload+url).
                                   // Für Cards als Inhalt eines Expansion-Panels/Tabs. Backend: Card.WithFlat(true).
}
```

**Antwort des `url`-Endpoints** (POST, Body `null`), Modus wird an der rohen Antwort entschieden:

- `{ card: { type, header, headerSub, headerIcon, buttonsTop, buttonsBottom, fields, data, components, … } }` —
  komplette Card (so liefert es `Card.DataResponse(ctx)` in xiri-go ab 0.3.10). Header-Felder überlagern
  `settings`; die Inhaltsfelder `fields`, `data`, `dense`, `components`, `showHeader`, `forceMinWidth` kommen
  ausschließlich aus der Antwort. Bei einem Reload bleibt der bisherige Inhalt stehen (kein Skeleton); schlägt der
  Reload fehl, bleiben Titel und Buttons der letzten Antwort, nur der Inhalt zeigt die Fehlermeldung.
- `{ data: rows }` oder `rows` direkt — nur Inhaltszeilen, Header bleibt aus `settings` (Legacy-Form). Was
  innerhalb von `data` steht, wird nie als Card gedeutet.

**Nachladbares Panel (`refresh: "panel"`):** Gibt ein Button oder eine Tabellenaktion in der Card
`{ done: true, refresh: 'panel' }` zurück, lädt die Card ihre `url` erneut. Die Card ist dafür `XIRI_PANEL_HOST`
(siehe setup.md → XiriResponseHandlerService). Typischer Einsatz: Detailseiten mit mehreren Panels
(Versicherung, Leasing, Preise), deren Bearbeiten-Dialog nur das eigene Panel aktualisieren soll.

**Card als Panel-Inhalt (`flat`):** Card ohne `header` mit `flat: true` in `panel.data` legen; Titel und
Buttons gehören dann in den Panel-Header (`XiriExpansionPanelSettings.buttons`, siehe xiri-expansion).
`cols: 12` auf dem `XiriDynData`-Eintrag nicht vergessen — `xiri-dyncomponent` rendert Cards sonst nur
`xcol-md-6 xcol-xl-4` breit.

**Render-Reihenfolge im Card-Body:**

1. Wenn `components` befüllt ist → `<xiri-dyncomponent class="xrow">` (Multi-Component-Modus). Layout pro Sub-Component via `display: 'xcol-…'` auf jedem `XiriDynData`-Eintrag. Card-Header bleibt darüber. Beispiel:
   ```ts
   {
     header: 'Activity', headerIcon: 'show_chart', headerIconColor: 'primary',
     components: [
       { type: 'barchart', mode: 'simple', display: 'xcol-12', data: { /* XiriBarChartSettings */ } },
       { type: 'stat',                    display: 'xcol-6',  data: { value: '18h', label: 'Today',       compact: true } },
       { type: 'stat',                    display: 'xcol-6',  data: { value: '32h', label: 'Last 7 days', compact: true } },
     ],
   }
   ```
2. Sonst wenn `data` + `fields` vorhanden → bestehendes `xiri-raw-table`-Rendering (Mini-Table-Card).
3. Sonst → bestehendes Content-Rendering.

Das **Vorhandensein** von `components` schaltet automatisch in den Multi-Component-Modus — kein eigener `cardType` nötig.

#### `compact?: boolean` auf Sub-Components

Die folgenden Components zeichnen sonst eine eigene `<mat-card>` mit Schatten — in einer `xiri-card` ergibt das einen Card-in-Card-Look. `compact: true` lässt die innere mat-card weg:

| Type | Settings-Interface | Wo |
| --- | --- | --- |
| `stat` | `XiriStatSettings.compact` | jede Stat-Verwendung |
| `barchart` | `XiriBarChartSettings.compact` | jede BarChart-Verwendung |
| `cardlink` | `XiriCardlinkSettings.compact` | jede Cardlink-Verwendung |
| `imagetext` | `XiriImagetextSettings.compact` | jede Imagetext-Verwendung |
| `infopoint` | `XiriInfopointSettings.compact` | jede InfoPoint-Verwendung |
| `links` | `XiriLinksSettings.compact` | jede Links-Verwendung |
| `multiprogress` | `XiriMultiprogressSettings.compact` | jede MultiProgress-Verwendung |

Implementierung pro Component: `[class.compact]` auf dem Host, `:host(.compact)`-Selectoren in SCSS (transparenter Background, kein Schatten, reduziertes Padding).

### xiri-cardlink

```typescript
@input.required settings: XiriCardlinkSettings;

interface XiriCardlinkSettings {
  link: string;
  icon?: string;
  iconSet: string;
  text?: string;
  sub?: string;
  compact?: boolean;        // Skipt eigene mat-card-Hülle (nesting in xiri-card).
}
```

### xiri-links

```typescript
@input.required settings: XiriLinksSettings;

interface XiriLinksSettings {
  data: XiriButton[];
  header?: string;
  headerSub?: string;
  headerIcon?: string;
  headerIconColor?: XiriColor;
  compact?: boolean;        // Skipt eigene mat-card-Hülle (nesting in xiri-card).
}
```

Items mit `action: 'dialog'` öffnen `XiriDialogComponent`; das `afterClosed`-Ergebnis läuft wie beim Button
durch `XiriResponseHandlerService` (`goto`, `refresh: 'page' | 'table' | 'panel'`). `refresh: 'panel'` lädt den
umschließenden Panel-Host neu, ohne Host die Seite. Bis 0.6.1 wirkte nur `refresh: 'page'`.

## Buttons

### xiri-button

```typescript
@input.required button: XiriButton;
@input          disabled: boolean = false;
@input          filterData: any = undefined;
@input          url: string = undefined;      // Override button.url

@output result: EventEmitter<XiriButtonResult>;

interface XiriButtonResult {
  button: XiriButton;
  result: any;
  done: boolean;
  loading: boolean;
}
```

**Custom-Payload (`button.data`):** Für `action: 'api'` und `action: 'download'` baut die Button-Komponente den POST-Body als `{ ...filterData, ...button.data }`. `data` ist `Record<string, any>`. Klassisches Beispiel: CSV-Download-Buttons des `xiri-go`-Tabellen-Builders setzen `data: { _csv: true }`, das Backend (`LoadFilterData`) erkennt das Flag und liefert CSV statt Web-JSON. Backend-Setter: `button.WithData(map[string]any{...})` (siehe xiri-go-expert).

**Datei anzeigen statt herunterladen (`target: '_blank'` bei `action: 'download'`):** Normalerweise landet die Antwort im Download-Ordner. Mit `target: '_blank'` öffnet der Button beim Klick einen Tab und zeigt die Datei darin an — der Fall „generiertes PDF ansehen". Gilt für freistehende Buttons, Tabellen-Zellen-Buttons, Bulk-/Selection-Buttons und Dialog-Buttons. Ob inline gerendert wird, entscheidet allein der **Content-Type** der Antwort (`application/pdf`); `Content-Disposition` ist irrelevant, weil der Blob im Frontend entsteht. Ohne Benutzer-Interaktion (`autoLoad: true`) blockt der Browser den Tab — dann wird gespeichert. Backend-Setter: `button.WithTarget("_blank")`, für Tabellen-Buttons `TableButton.WithTarget("_blank")`, für Zellen-Buttons `FieldBuilder.WithButtonTarget(key, "_blank")` (siehe xiri-go-expert).

**Fehler:** Schlägt der Request von `action: 'api'`, `'download'` oder ein Poll fehl, zeigt der Button die Server-Meldung (`{"error": "…"}`, jeder Status) als Snackbar.

**Selbst-pollender Button (`poll` / `pollUrl` / `text`):** Verarbeitet der Button eine Antwort (von `action:'api'` **oder** dem `afterClosed`-Ergebnis eines `action:'dialog'`), die `poll` (ms) enthält, beginnt er selbsttätig, im Intervall `pollUrl` per **GET** abzufragen — bis eine Antwort **ohne** `poll` kommt. Währenddessen ist der Button disabled und zeigt Spinner + Countdown bzw. den optionalen `text` (überschreibt den Countdown, pro Tick aktualisierbar → Fortschritt). Die **finale** Antwort (ohne `poll`) läuft normal durch den `responseHandler` (Snackbar/Refresh/Goto). `pollUrl` ist optional (Fallback: `button.url`); bei Dialog-Buttons Pflicht. Backend: `response.NewReturnPoll(pollUrl, ms).WithText("läuft… 50 %")` (siehe xiri-go-expert).

**Button am Ende/laufend ändern (`button`-Patch):** Jede vom Button verarbeitete Antwort darf ein `button`-Objekt mitschicken (`{ text?, color?, icon?, type?, hint?, disabled? }`), das auf den Button gemergt und angezeigt wird — z. B. am Worker-Ende `text:'Erledigt ✓'`, `color:'success'`, `disabled:true`. Der Override bleibt, bis die Aktion erneut ausgelöst wird (dann Reset). `icon` zeigt nur ein Button vom Typ `icon`/`icontext`/`fab`/`minifab`; bei `raised`/`basic`/`stroked`/`flat` fällt es weg, dann zusätzlich `type:'icontext'` patchen. Backend: `…​.WithButton(response.NewButtonPatch().WithText("Erledigt ✓").WithColor("success").Disable())`.

**Auto-Load (`button.autoLoad`):** Mit `autoLoad: true` löst der Button seine Aktion **einmalig automatisch beim Laden** aus, sobald er nicht mehr disabled ist — d. h. `filterData !== null` **und** nicht via `disabled` gesperrt (in einer `xiri-query` bindet die Query `disabled = !formValid`, also feuert es erst bei gültigem Filter). Typischer Fall: ein Filter mit „Suchen"-Button (`action:'api'`), dessen Ergebnisse ohne initialen Klick erscheinen sollen. Feuert **genau einmal** (One-shot, per `effect` intern); spätere `filterData`-Änderungen lösen kein erneutes Auto-Load aus — dann klickt der Nutzer wie gewohnt. Backend-Setter: `button.WithAutoLoad(true)` (siehe xiri-go-expert). Alternative ohne Button: `XiriQuerySettings.url` setzen → die Query lädt selbst automatisch beim ersten gültigen Filter-Zustand.

JSON-Beispiele:
```json
// läuft (vom Status-Endpoint, vom Button gepollt):
{ "done": true, "poll": 2000, "pollUrl": "/api/worker/status", "text": "läuft… 50 %" }
// fertig (kein poll → Button stoppt, Snackbar + Button-Patch):
{ "done": true, "message": "Worker fertig", "messageType": "success",
  "button": { "text": "Erledigt ✓", "color": "success" } }
```

### xiri-buttonline

```typescript
@input.required settings: XiriButtonlineSettings;
@input          disabled: boolean = false;
@input          filterData: any = undefined;

@output result: EventEmitter<XiriButtonResult>;

interface XiriButtonlineSettings {
  buttons: XiriButton[];
  class: string;         // z.B. 'small'
}
```

### xiri-buttonstyle (interne Hilfskomponente)

```typescript
@input.required button: XiriButton;
@input.required disabled: boolean;
@input          loading: boolean = false;
@input          countdown: number = 0;   // Rest-Sekunden bis zum nächsten Poll-Tick
@input          pollText: string = '';    // Backend-Text während des Pollings (überschreibt Countdown)
```

Gesperrt ist der Button bei `disabled`, `loading` oder `button.disabled`. Ein Capture-Listener am Host stoppt dann
jeden Klick (`preventDefault` + `stopPropagation`), bevor der `(click)` des Verwenders oder ein umschließender
`<a routerLink>` ihn sieht; Verwender brauchen keinen eigenen Disabled-Guard. Mit `hint` setzt buttonstyle
`disabledInteractive`, damit der Tooltip am gesperrten Button erscheint.

### XiriButton

```typescript
interface XiriButton {
  text: string;
  type: string;      // 'raised' | 'flat' | 'fab' | 'icon' | 'stroked' | 'mini-fab' | …
  action: string;    // 'api' | 'dialog' | 'download' | 'link' | 'back' |
                     // 'close' | 'return' | 'menu' | …

  default?: boolean;
  url?: string;
  hide?: boolean;        // Button wird nicht gerendert und feuert auch kein autoLoad
  color?: XiriColor;
  icon?: string;
  iconColor?: XiriColor;
  fontIcon?: string;
  fontSet?: string;
  class?: string;
  hint?: string;
  tabIndex?: number;
  inline?: boolean;
  disabled?: boolean;   // wirkt in allen Renderpfaden; mit hint bleibt der Button hoverbar und zeigt ihn als Tooltip
  autoLoad?: boolean;   // Aktion einmalig automatisch beim Laden auslösen (siehe unten)
  selectMin?: number;   // Tabellen-Selection-Buttons/Bulk-Actions: aktiv nur bei min <= Anzahl <= max (0 = keine Grenze)
  selectMax?: number;

  data?: any;
  target?: string;      // 'link'/'href': Link-Target. 'download': '_blank' = im Tab anzeigen statt speichern
  loading?: boolean;
  filename?: string;   // 'download': ohne → Button-Text, Endung aus dem Content-Type der Antwort

  // Send-Buttons (z.B. in Tables)
  check?: any[];
  send?: any[];

  // action: 'menu'
  menuItems?: {
    action: string;
    url?: string;
    icon?: string;
    color?: string;
    text?: string;
    data?: any;
  }[];
}
```

## Wizard

### xiri-stepper

```typescript
@input.required settings: XiriStepperSettings;

interface XiriStepperSettings {
  url?: string;                   // Default-URL für Steps
  steps: XiriStepperStep[];
}

interface XiriStepperStep {
  url?: string;
  title: string;
  fields: XiriFormField[];
  data?: any;
  extra?: any;
  buttons: XiriButton[];
}
```

### xiri-done

Keine Inputs / Outputs. Zeigt ein Success-Checkmark-Icon.

### xiri-error

```typescript
@input.required text: string;
```

## Headers, Page-Header, Toolbar, Section, Divider

### xiri-header

```typescript
@input.required settings: XiriHeaderSettings;

interface XiriHeaderSettings {
  text: string;
  color: string;
  size: string;   // 'h1' | 'h2' | 'h3' | …
}
```

### xiri-page-header

```typescript
@input.required settings: XiriPageHeaderSettings;

interface XiriPageHeaderSettings {
  title: string;
  subtitle?: string;
  icon?: string;
  iconColor?: string;
  buttons?: XiriButtonlineSettings;
}
```

### xiri-toolbar

```typescript
@input.required settings: XiriToolbarSettings;
@input          filterData: any = undefined;

interface XiriToolbarSettings {
  title?: string;
  icon?: string;
  search?: boolean | { placeholder?: string };
  buttons?: XiriButtonlineSettings;
}

@output searchChanged: EventEmitter<string>;
```

### xiri-section

```typescript
@input.required settings: XiriSectionSettings;
@input          dyncomponent: TemplateRef<any>;

interface XiriSectionSettings {
  title?: string;
  subtitle?: string;
  icon?: string;
  iconColor?: string;
  collapsible?: boolean;
  collapsed?: boolean;
  buttons?: XiriButtonlineSettings;
  components?: XiriDynData[];     // rekursive Nested-Komponenten
}
```

### xiri-divider

```typescript
@input.required settings: XiriDividerSettings;

interface XiriDividerSettings {
  text?: string;
  icon?: string;
  spacing?: 'compact' | 'normal' | 'large';
}
```

## Listen, Infos, Fortschritt

### xiri-list

```typescript
@input.required settings: XiriListSettings;

interface XiriListSettings {
  sections: XiriListSection[];
}

interface XiriListSection {
  name: string;
  data: XiriListItem[];
}

interface XiriListItem {
  name: string;
  info: string;
  icon: string;
  iconSet?: string;
  iconColor: XiriColor;
  url: string;
  hasFavorite?: boolean;
  isFavorite?: boolean;
  favoriteUrl?: string;
  favoriteHint?: string;
}
```

### xiri-infopoint

```typescript
@input.required settings: XiriInfopointSettings;

interface XiriInfopointSettings {
  text: string;
  info: string;
  url?: string;
  urlParams?: object;
  icon: string;
  iconSet?: string;
  iconColor: XiriColor;
  dense?: boolean;
  compact?: boolean;            // Skipt eigene mat-card-Hülle (nesting in xiri-card).
  html?: boolean;               // text/info als HTML rendern (SafeHtml, opt-in).
}
```

### xiri-multiprogress

```typescript
@input.required settings: XiriMultiprogressSettings;

interface XiriMultiprogressSettings {
  data: XiriMultiprogressItem[];
  header?: string;
  headerIcon?: string;
  headerIconColor?: XiriColor;
  show?: number;                // initiale Zahl sichtbarer Items
  compact?: boolean;            // Skipt eigene mat-card-Hülle (nesting in xiri-card).
}

interface XiriMultiprogressItem {
  text: string;
  value: string;
  progress: number;             // 0-100
  color?: XiriColor;
}
```

### xiri-imagetext

```typescript
@input.required settings: XiriImagetextSettings;

interface XiriImagetextSettings {
  url: string;
  info: string;
  header?: string;
  headerSub?: string;
  headerIcon?: string;
  headerIconColor?: XiriColor;
  compact?: boolean;            // Skipt eigene mat-card-Hülle (nesting in xiri-card).
}
```

## Search & Navigation

### xiri-search

```typescript
@input placeholder: string = '';
@input open: boolean = false;
@input reset: number = -1;       // Trigger-Reset bei Änderung
@input escape: boolean = true;
@input focus: number = -1;       // Trigger-Focus bei Änderung
@input text: string = '';

@output changed: EventEmitter<string>;   // debounced 200ms
```

### xiri-sidenav

```typescript
@input settings: XiriSidebarSettings;

interface XiriSidebarSettings {
  prefix: string;                  // Route-Prefix zum Überspringen
  fields: XiriNavigationField[];
}

interface XiriNavigationField {
  name: string;
  link?: string;
  icon: string;
  iconSet?: string;
  extern?: string;
  active?: boolean;
  path?: string;          // Regex-Quelle für Active-Match (jede Ebene)
  regex?: RegExp;         // intern aus path kompiliert
  hide?: boolean;         // Eintrag wird gar nicht gerendert (kein routerLink im DOM)
  menu?: boolean;         // true → aufklappbarer Knoten mit sub
  showSubmenu?: boolean;  // Expand-Zustand, intern aus der Route abgeleitet
  sub?: XiriNavigationField[];
}
```

Ein Feld ist entweder **Link** (`link`), **externer Link** (`extern`) oder **aufklappbares Menü** (`menu: true` + `sub`). Sub-Einträge dürfen ihrerseits `menu: true` mit eigenem `sub` sein → **bis zu 3 Ebenen** (Top → Sub → Sub-Sub); die dritte Ebene sind Blätter (`link`/`extern`). `active`/`showSubmenu` nicht selbst setzen — die Komponente leitet sie aus der aktuellen Route ab und klappt bei einem aktiven (Tief-)Link automatisch **alle Vorfahren** auf. `path` (Regex) hebt eine Section auch bei URL-Varianten (`/x`, `/x/edit/42`) hervor und funktioniert auf jeder Ebene.

### xiri-breadcrumb

```typescript
@input.required settings: XiriBreadcrumbItem[];

interface XiriBreadcrumbItem {
  label: string;
  link?: string;
  icon?: string;
  extern?: boolean;
}
```

## Tabs & Expansion

### xiri-tabs

```typescript
@input.required settings: XiriTabsSettings;
@input          filterData: any;
@input          dyncomponent: TemplateRef<any>;

interface XiriTabsSettings {
  tabs: XiriTabSettings[];
  selectedIndex?: number;
  dynamicHeight?: boolean;
  animationDuration?: string;
  lazy?: boolean;                    // Content erst bei tab-select
  unload?: boolean;                  // Content bei deselect zerstören
  headerPosition?: 'above' | 'below';
  alignTabs?: 'start' | 'center' | 'end';
  stretchTabs?: boolean;
}

interface XiriTabSettings {
  label: string;
  icon?: string;
  disabled?: boolean;
  data: XiriDynData[];
  lazy?: boolean;
  unload?: boolean;
  noPadding?: boolean;               // Default false; entfernt nur das Padding des eigenen Tab-Bodys,
                                     // nicht das umgebender Cards oder verschachtelter Tabs. Für bündige
                                     // Inhalte (Tabellen); Cards brauchen das Padding, sonst schneidet
                                     // der Tab-Body ihre Schatten ab.
}
```

Beispiel — Tabelle bündig im Tab, Formular mit Standard-Padding:

```typescript
tabsSettings: XiriTabsSettings = {
  tabs: [
    { label: 'Positionen', icon: 'table_chart', noPadding: true,
      data: [ { type: 'table', data: { url: 'Orders/Positions', fields: [...] } } ] },
    { label: 'Bearbeiten', icon: 'edit', lazy: true,
      data: [ { type: 'form', data: { fields: [...], buttons: [...] } } ] },
  ]
};
```

### xiri-expansion

```typescript
@input.required settings: XiriExpansionSettings;
@input          filterData: any;
@input          dyncomponent: TemplateRef<any>;

interface XiriExpansionSettings {
  panels: XiriExpansionPanelSettings[];
  multi?: boolean;
  displayMode?: 'default' | 'flat';
  togglePosition?: 'before' | 'after';
  hideToggle?: boolean;
  lazy?: boolean;
  unload?: boolean;
}

interface XiriExpansionPanelSettings {
  title: string;
  description?: string;
  icon?: string;
  disabled?: boolean;                // sperrt nur den Toggle, nicht die Header-Buttons
  expanded?: boolean;
  url?: string;                      // Nachladbares Panel: POST null → {panel: …}, s. u. Shell hat data: []
  data?: XiriDynData[];
  lazy?: boolean;
  unload?: boolean;
  buttons?: XiriButtonlineSettings;  // Aktions-Buttons rechts im Panel-Header (wie section.buttons).
                                     // Klick/Enter/Space auf einem Button toggelt das Panel nicht;
                                     // filterData wird durchgereicht. Sichtbar auch bei geschlossenem
                                     // Panel (autoLoad feuert sofort). Backend: Panel.Buttons(...).
}
```

Enthält ein Panel eine flache Card (`card.flat`) oder eine flache Tabelle (`table.options.flat`),
bekommt das Panel die Klasse `flat-content` und halbiert seinen Seitenabstand (24px → 12px) — die
flache Komponente bringt Rahmen und Innenabstand selbst mit.

**Nachladbares Panel (`url` + `refresh: "panel"`):** Jedes `mat-expansion-panel` trägt die Directive
`xiriExpansionPanel` und ist damit `XIRI_PANEL_HOST` (siehe setup.md). Mit `url` lädt sich das Panel per POST
(Body `null`); die Antwort `{ panel: { title, description?, icon?, buttons?, data } }` (Go:
`Panel.DataResponse(ctx)` ab xiri-go 0.3.10) ersetzt Titel, Beschreibung, Icon, Header-Buttons und Inhalt —
`expanded`, `disabled`, `lazy`, `unload` bleiben aus der Page, ein Reload klappt nichts zu. Gibt ein Header-Button,
ein Button im Inhalt oder eine Tabellenaktion `{ done: true, refresh: 'panel' }` zurück, lädt genau dieses Panel
neu. Eine flache Card ohne `url` im Inhalt reicht an das Panel weiter. Lade-, Fehler- und Puffer-Verhalten wie bei
`xiri-card` (Skeleton nur beim ersten Laden, Inhalt bleibt beim Reload stehen, bei Reload-Fehler bleibt der Header).
Der Inhalt wird mit `ngTemplateOutletInjector` = Element-Injector des Panels gerendert; ohne das fänden Buttons im
Inhalt (eingebettete View) das Panel nicht.

**Panel mit Header-Buttons + rahmenloser Card** (statt Card mit `buttonsTop` im Panel, die doppelten
Titel und Schatten erzeugt):

```ts
const gps: XiriExpansionSettings = {
  multi: true,
  panels: [{
    title: 'GPS-Einbau', icon: 'gps_fixed', expanded: true,
    buttons: { class: 'small', buttons: [
      { text: 'Karte', type: 'icon', icon: 'map', hint: 'Karte', action: 'dialog', url: '/gps/map' },
    ] },
    // cols ist XiriDynData.cols (siehe dyncomponent.md): ohne 12 wäre die Card nur xcol-md-6 xcol-xl-4 breit
    data: [{ type: 'card', cols: 12, data: { flat: true, data: { IMEI: '862272080384789', Eingebaut: 'seit 15.04.2026' } } }],
  }],
};
```

**Tabelle als Panel-Inhalt** (`options.flat`, ein Panel pro Gruppe). `cols` braucht es hier nicht,
Tabellen sind im Dyncomponent ohnehin volle Breite; `search: false` hält auch die Header-Leiste der
Tabelle weg (siehe `table.md`):

```ts
const groups: XiriExpansionSettings = {
  multi: false, displayMode: 'flat', unload: true,   // ein Panel offen, Tabelle bei Close aus dem DOM
  panels: [
    { title: 'Standort Wien', icon: 'place', description: '3 Geräte', expanded: true, data: [ table(wien) ] },
    { title: 'Standort Graz', icon: 'place', description: '2 Geräte', data: [ table(graz) ] },
  ],
};

function table( rows: XiriTableRow[] ): XiriDynData {
  return { type: 'table', data: {
    data: rows,
    fields: [ { id: 'name', name: 'Gerät' }, { id: 'imei', name: 'IMEI' } ],
    options: { flat: true, density: 'compact', pagination: false, search: false, sort: true },
  } as XiriTableSettings };
}
```

## Skeleton & Empty-State

### xiri-skeleton

```typescript
@input type: XiriSkeletonType = 'text';
  // 'text' | 'circle' | 'rect' | 'table-row'

@input width: string = '100%';
@input height: string = '1em';
@input lines: number = 1;
@input columns: number = 4;        // für 'table-row'
@input animate: boolean = true;
@input fill: boolean = false;
```

### xiri-empty-state

```typescript
@input.required settings: XiriEmptyStateSettings;

interface XiriEmptyStateSettings {
  icon?: string;
  iconColor?: XiriColor;
  title?: string;
  description?: string;
  button?: XiriButton;
}

@output buttonResult: EventEmitter<XiriButtonResult>;
```

In einer `xiri-table` (`options.emptyState`, Typ `XiriTableEmptyState` mit demselben `button`) gilt der Button als
Tabellen-Button: `refresh: 'table'` lädt die Tabelle (statisch: Panel bzw. Seite), nicht die Seite.
Ist die Tabelle leer, während ihre Suche oder ein Filter der umschließenden `xiri-query` aktiv ist, zeigt sie statt
`emptyState`/`textNoData` „Keine Treffer“ mit „Filter zurücksetzen“ (leert Suche und Query-Filter).

## Stats & Timeline & Description-List

### xiri-stat

```typescript
@input.required settings: XiriStatSettings;

interface XiriStatSettings {
  value: string | number;
  label: string;
  icon?: string;
  iconColor?: XiriColor;
  trend?: XiriStatTrend;
  prefix?: string;
  suffix?: string;
  color?: XiriColor;
  reference?: string;           // muted Benchmark-/Anker-Zeile neben dem Wert
  link?: string;                // macht den Wert klickbar (routerLink + Query-Params);
                                // v. a. pro Zahl in xiri-multi-stat
  compact?: boolean;            // Skipt eigene mat-card-Hülle, kleinere Schrift —
                                // für Stats die in einer äußeren Card geschachtelt sind
                                // (Card-in-Card-Look vermeiden).
}

interface XiriStatTrend {
  value: number;
  direction: 'up' | 'down' | 'neutral';
}
```

### xiri-multi-stat

**Standard für mehrere zusammengehörige Zahlen.** Nimm **eine** `xiri-multi-stat`
statt mehrerer `xiri-stat` nebeneinander (eigene xcol-Spalten) oder `xiri-stat-grid`
(N Karten), wenn die Zahlen inhaltlich zusammengehören: gemeinsamer Header,
kompakter, responsiv (Items brechen auf schmalen Breiten sauber um, die Trennlinie
am Reihenanfang wird ausgeblendet).

```typescript
@input.required settings: XiriMultiStatSettings;

interface XiriMultiStatSettings {
  items?: XiriStatSettings[];   // je Zahl eine XiriStatSettings (value/label/icon/
                                // color/prefix/suffix/trend/link — link macht sie klickbar)
  title?: string;               // Header-Titel
  icon?: string;                // Header-Icon
  iconColor?: XiriColor;
  verticalItems?: boolean;      // Standard horizontal (Icon links neben Wert/Label);
                                // true = gestapelt (Icon oben)
  url?: string;                 // AJAX: lädt items per POST (Card-Muster),
                                // Header bleibt sofort sichtbar
  reload?: boolean;             // manueller Reload-Button (nur zusammen mit url)
}
```

### xiri-stat-grid

Für mehrere **eigenständige** Stat-Karten. Zusammengehörige Zahlen → `xiri-multi-stat`.

```typescript
@input.required settings: XiriStatGridSettings;

interface XiriStatGridSettings {
  stats: XiriStatSettings[];
  columns?: number;
  title?: string;
}
```

### xiri-timeline

```typescript
@input.required settings: XiriTimelineSettings;

interface XiriTimelineSettings {
  items: XiriTimelineItem[];
  orientation?: 'horizontal' | 'vertical';
}

interface XiriTimelineItem {
  title: string;
  description?: string;
  datetime?: string;
  icon?: string;
  iconColor?: XiriColor;
}
```

### xiri-chat

Messenger-artiger Verlauf: neue Nachrichten unten, Eingabe mit Senden (Enter; Shift+Enter = Umbruch). Eigene
Nachrichten rechts mit Status, fremde links mit Name und Avatar (sonst Initialen), Datums-Trenner; Nachrichten vor
heute zeigen das Kurzdatum der Locale vor der Uhrzeit. Text wird nie als
HTML gerendert; mit `format: 'markdown'` rendert die Nachricht ihren Text über `xiri-markdown` (für
Agent-Antworten, braucht `marked`). Go-Builder: xiri-go `chat.New` (Protokoll dort in `references/components.md`).

```typescript
@input.required settings: XiriChatSettings;

interface XiriChatSettings extends XiriChatPage {
  url: string;          // GET Startseite, ?cursor= (Änderungen), ?before=<id> (ältere); POST {text, clientId} → {message}
  stream?: string;      // SSE per EventSource (Cookie-Auth), ersetzt poll
  poll?: number;        // Sekunden; pausiert bei verstecktem Tab
  placeholder?: string;
  maxLength?: number;
  readonly?: boolean;   // ohne Eingabe
  height?: string;      // Standard '60vh'; '100%' füllt einen Container mit fester Höhe
}

interface XiriChatPage {
  messages?: XiriChatMessage[]; cursor?: string; hasOlder?: boolean;
  activity?: { text: string; since?: number } | null;  // „Agent arbeitet …“; since = Unix-Sekunden
}

interface XiriChatMessage {
  id: string; text: string;
  time: number;         // Unix-Sekunden
  own?: boolean; from?: string; avatar?: string;
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';  // sending/failed nur clientseitig
  clientId?: string;    // ersetzt die optimistische Nachricht
  format?: 'markdown';  // Text als Markdown (Go: Message.Markdown()), sonst Klartext
}
```

Nachrichten werden per `id` zusammengeführt (Upsert); der Cursor muss auch geänderte Nachrichten liefern (Status).
`activity` zeigt zwischen Verlauf und Eingabe (auch bei readonly) eine Zeile mit animierten Punkten, Text und bei
`since` der sekündlich mitlaufenden Dauer (m:ss, ab 1 h h:mm:ss, Uhrversatz → nie negativ). Startseite und jedes
Update ersetzen den Stand, fehlend/`null`/leerer Text blendet aus, ältere Seiten (`?before=`) ignorieren es. Nur der
Text steht in der Live-Region (`role="status"`), Dauer und Punkte sind `aria-hidden`; bei `prefers-reduced-motion`
stehen die Punkte still.
Texte über `chatLabels` in `XiriLanguageDefinition` (de/en eingebaut, fehlende Keys = Deutsch).

### xiri-description-list

```typescript
@input.required settings: XiriDescriptionListSettings;

interface XiriDescriptionListSettings {
  items: XiriDescriptionListItem[];
  columns?: 1 | 2 | 3;
  layout?: 'horizontal' | 'stacked';
}

interface XiriDescriptionListItem {
  label: string;
  value: string;
  icon?: string;
  color?: string;
  type?: 'text' | 'link' | 'html' | 'badge';
}
```

### xiri-barchart

```typescript
@input            mode: XiriBarChartMode = 'simple';   // 'simple' | 'stacked' | 'heatmap'
@input.required   settings: XiriBarChartSettings;

interface XiriBarChartSettings {
  title?: string;
  yMin?: number;
  yMax?: number;
  color?: XiriColor;                  // Default-Farbe (simple/heatmap)
  bars?: XiriBarChartBar[];           // simple + stacked
  points?: XiriBarChartPoint[];       // heatmap
  compact?: boolean;                  // Skipt eigene mat-card-Hülle (nesting in xiri-card).
  showValues?: boolean;               // Wert/Text-Label auf den Balken anzeigen
  labelPosition?: 'top' | 'inside';   // Default 'top' (über), 'inside' (im Balken)
  xLabelRotate?: number;              // X-Achsen-Labels um N Grad drehen (-90..90), 90 = vertikal
  horizontal?: boolean;               // liegende Balken (simple + stacked), Kategorien auf der y-Achse
}

interface XiriBarChartBar {
  label: string;                      // Achsen-Label (kurz)
  value?: number;                     // simple
  segments?: XiriBarChartSegment[];   // stacked
  name?: string;                      // optionaler Tooltip-Name (Vollbezeichnung)
  url?: string;                       // optional: Klick auf den Balken navigiert dorthin
  text?: string;                      // optional: überschreibt das Label (statt value), wenn showValues
}

interface XiriBarChartSegment {
  value: number;
  color?: XiriColor;
  name?: string;                      // Tooltip-Name pro Segment ("Low strain" …)
}

interface XiriBarChartPoint {
  time: number;                       // unix milliseconds
  value: number;
  name?: string;                      // optionaler Tooltip-Name (z. B. "Repeat #3")
  url?: string;                       // optional: Klick auf den Punkt navigiert dorthin
}
```

**Rendering:** Verwendet **echarts v6**. Die Library deklariert `echarts` als optionale `peerDependency` — Apps installieren `echarts` nur, wenn sie `xiri-barchart` (oder `type: 'barchart'`) verwenden. Der Component lädt echarts lazy via `await import('echarts')` (eigener Bundle-Chunk).

**Tooltip:** Pro Mode eigener Formatter. Wenn `bar.name` / `segment.name` / `point.name` gesetzt sind, erscheinen sie im Tooltip; sonst Fallback auf `label` bzw. echarts-Default. Demo-Pattern: `label: 'M', name: 'Monday'` → X-Achse zeigt "M", Tooltip zeigt "Monday".

**Resize:** intern via `ResizeObserver` — kein manuelles `resize()` nötig.

**Klickbare Balken:** Setzt ein `bar`/`point` ein `url`, wird der Balken klickbar — der Component fängt das `itemClick`-Event des echarts-host ab und navigiert (`Router.navigateByUrl` für interne Routen, `window.open(_, '_blank')` für `http(s)://`). Balken ohne `url` zeigen keinen Pointer-Cursor und reagieren nicht. Bei `stacked` gilt die `url` des Balkens für alle seine Segmente. Backend: `barchart.New(...).Bar("M", 3).Link(xurl.NewUrl("/day/mon"))`.

**Wert-/Text-Labels:** `showValues: true` zeigt pro Balken ein Label (ECharts `series.label`). Default ist der `value`; `bar.text` überschreibt ihn (z. B. "8h"). `labelPosition` steuert oben (`'top'`, Default) vs. innen (`'inside'`, weißer Text). Bei `stacked` wird jedes Segment mit seinem Wert beschriftet (immer innen); `heatmap` ignoriert Labels. Backend: `barchart.New(...).ShowValues().WithLabelPosition(barchart.LabelPositionInside).Bar("M", 3).LabelText("3h")`.

**X-Achsen-Label-Rotation:** `xLabelRotate` dreht die Kategorie-Beschriftung der X-Achse um N Grad (-90..90; `90` = vertikal, `60`/`45` = schräg) — für schmale Bars mit langen Labels. Intern setzt der Component `axisLabel: { rotate: N, interval: 0 }`; das `interval: 0` erzwingt die Anzeige **aller** Labels (ECharts dünnt sonst bei engen Achsen aus). Gilt für `simple` + `stacked` (in `heatmap`-Mode = Zeitachse → ignoriert). Dasselbe Feld existiert auf `XiriLineChartSettings` und `XiriHeatmapSettings` (dort dreht es die Spalten-Labels). Backend: `barchart.New(...).XLabelRotate(60)`.

**Liegende Balken:** `horizontal: true` tauscht die Achsen (gilt für `simple` + `stacked`, `heatmap` ignoriert es). Die erste Kategorie steht oben, Wert-Labels stehen rechts statt oben, die Höhe wächst mit der Zahl der Balken (32px je Balken, mindestens 200px). Gut für lange Beschriftungen oder Ranglisten. Backend: `barchart.New(...).Horizontal()`.

**Im dyncomponent:** `{ type: 'barchart', mode: 'stacked', data: XiriBarChartSettings }`.

### xiri-linechart

```typescript
@input.required settings: XiriLineChartSettings;

interface XiriLineChartSettings {
  title?: string;
  xLabels: string[];
  lines: XiriLineChartLine[];
  yMin?: number;
  yMax?: number;
  smooth?: boolean;          // alle Linien als geglättete Kurve
  compact?: boolean;
  xLabelRotate?: number;     // X-Achsen-Labels um N Grad drehen (-90..90), 90 = vertikal
}

interface XiriLineChartLine {
  name: string;
  values: number[];          // Werte parallel zu xLabels
  color?: XiriColor;
  dashed?: boolean;
  area?: boolean;            // Fläche unter der Linie füllen
}
```

`xLabelRotate` dreht die X-Achsen-Labels (-90..90; `90` = vertikal) und erzwingt die Anzeige aller Labels — siehe X-Achsen-Label-Rotation bei `xiri-barchart`. Backend: `linechart.New(...).XLabelRotate(45)`.

Im dyncomponent: `{ type: 'linechart', data: XiriLineChartSettings }`.

### xiri-piechart

```typescript
@input.required settings: XiriPieChartSettings;

interface XiriPieChartSettings {
  title?: string;
  slices: XiriPieChartSlice[];
  donut?: boolean;             // Ring statt Pie
  nightingale?: boolean;       // Rose-Style: Slice-Radien skalieren mit Wert
  nightingaleType?: 'radius' | 'area';   // Default 'radius'
  compact?: boolean;
}

interface XiriPieChartSlice {
  name: string;
  value: number;
  color?: XiriColor;
}
```

Im dyncomponent: `{ type: 'piechart', data: XiriPieChartSettings }`.

### xiri-radarchart

```typescript
@input.required settings: XiriRadarChartSettings;

interface XiriRadarChartSettings {
  title?: string;
  indicators: XiriRadarChartIndicator[];   // Achsen des Netzes
  series: XiriRadarChartSeries[];
  area?: boolean;                          // Flächen füllen
  compact?: boolean;
}

interface XiriRadarChartIndicator {
  name: string;
  max?: number;                // ohne max skaliert echarts die Achse selbst
}

interface XiriRadarChartSeries {
  name: string;
  values: number[];            // ein Wert je Indikator, gleiche Reihenfolge
  color?: XiriColor;
}
```

Vergleicht mehrere Objekte über mehrere Kriterien (z. B. Produkte nach Preis, Tempo, Qualität). Ab zwei Serien erscheint eine Legende. Backend: `radarchart.New(...).Indicator("Tempo", 10).Series("A", core.ColorBlue, 8, 3)`.

Im dyncomponent: `{ type: 'radarchart', data: XiriRadarChartSettings }`.

### xiri-scatterchart

```typescript
@input.required settings: XiriScatterChartSettings;

interface XiriScatterChartSettings {
  title?: string;
  series: XiriScatterChartSeries[];
  xLabel?: string;             // Achsentitel
  yLabel?: string;
  compact?: boolean;
}

interface XiriScatterChartSeries {
  name: string;
  points: XiriScatterChartPoint[];
  color?: XiriColor;
}

interface XiriScatterChartPoint {
  x: number;
  y: number;
  name?: string;               // erscheint im Tooltip
}
```

Streudiagramm für Zusammenhänge zweier Größen. Beide Achsen skalieren auf den Datenbereich (`scale: true`), nicht ab 0. Backend: `scatterchart.New(...).Axes("Fläche", "Umsatz").Series("Filialen", core.ColorBlue, scatterchart.P(120, 4.2, "Wien"))`.

Im dyncomponent: `{ type: 'scatterchart', data: XiriScatterChartSettings }`.

### xiri-gaugechart

```typescript
@input.required settings: XiriGaugeChartSettings;

interface XiriGaugeChartSettings {
  title?: string;
  value: number;
  min?: number;              // Default 0
  max?: number;              // Default 100
  color?: XiriColor;
  label?: string;            // Einheits-Label unter dem Wert ('%', 'GB', …)
  compact?: boolean;
}
```

Im dyncomponent: `{ type: 'gaugechart', data: XiriGaugeChartSettings }`.

### xiri-heatmap

```typescript
@input.required settings: XiriHeatmapSettings;

interface XiriHeatmapSettings {
  title?: string;
  xLabels: string[];
  yLabels: string[];
  cells: XiriHeatmapCell[];        // [{x: number, y: number, value: number}]
  min?: number;
  max?: number;
  colorRange?: [string, string];   // CSS low → high (Default light → purple)
  showValues?: boolean;            // Werte in Zellen anzeigen
  compact?: boolean;
  xLabelRotate?: number;           // X-/Spalten-Labels um N Grad drehen (-90..90), 90 = vertikal
}

interface XiriHeatmapCell { x: number; y: number; value: number; label?: string; }
```

`xLabelRotate` dreht die X-/Spalten-Labels (-90..90; `90` = vertikal) — für lange Spalten-/Bereichsnamen. Backend: `heatmap.New(...).XLabelRotate(45)`.

Im dyncomponent: `{ type: 'heatmap', data: XiriHeatmapSettings }`.

### xiri-calendar

```typescript
@input.required settings: XiriCalendarSettings;

interface XiriCalendarSettings {
  title?: string;
  range: string | [string, string];   // 'YYYY' oder ['YYYY-MM-DD', 'YYYY-MM-DD']
  cells: XiriCalendarCell[];          // [{date: 'YYYY-MM-DD', value: number}]
  min?: number;
  max?: number;
  colorRange?: [string, string];      // Default light-green → dark-green (GitHub-Style)
  cellSize?: number;                  // px (Default 16, compact 12)
  compact?: boolean;
}
```

Im dyncomponent: `{ type: 'calendar', data: XiriCalendarSettings }`.

### xiri-tree

```typescript
@input.required settings: XiriTreeSettings;

interface XiriTreeSettings {
  title?: string;
  root: XiriTreeNode;
  orient?: 'LR' | 'RL' | 'TB' | 'BT';   // Default 'LR'
  layout?: 'orthogonal' | 'radial';      // Default 'orthogonal'
  compact?: boolean;
}

interface XiriTreeNode {
  name: string;
  value?: number;
  children?: XiriTreeNode[];
  collapsed?: boolean;          // initial eingeklappt
}
```

Im dyncomponent: `{ type: 'tree', data: XiriTreeSettings }`.

### xiri-sankey

```typescript
@input.required settings: XiriSankeySettings;

interface XiriSankeySettings {
  title?: string;
  nodes: { name: string; color?: XiriColor }[];
  links: { source: string; target: string; value: number }[];
  orient?: 'horizontal' | 'vertical';   // Default 'horizontal'
  compact?: boolean;
}
```

Im dyncomponent: `{ type: 'sankey', data: XiriSankeySettings }`.

### xiri-gantt

Echarts-Custom-Series-basierter Gantt. Zeiten in unix milliseconds.

```typescript
@input.required settings: XiriGanttSettings;

interface XiriGanttSettings {
  title?: string;
  rows: string[];                       // Y-Achsen-Kategorien (top-down)
  tasks: XiriGanttTask[];
  rangeStart?: number;                  // unix ms (optional X-Achsen-Range)
  rangeEnd?: number;
  compact?: boolean;
}

interface XiriGanttTask {
  row: number;        // Index in rows[]
  name: string;
  start: number;      // unix ms
  end: number;        // unix ms
  color?: XiriColor;
}
```

Im dyncomponent: `{ type: 'gantt', data: XiriGanttSettings }`.

### xiri-markdown

```typescript
@input.required settings: XiriMarkdownSettings;

interface XiriMarkdownSettings {
  text: string;                // Markdown (GitHub-Variante: Tabellen, Listen, Code)
}
```

Rendert Markdown mit `marked`, einer optionalen `peerDependency` wie `echarts`: nur installieren, wenn `xiri-markdown` genutzt wird; sie wird lazy geladen. Roh-HTML im Text erscheint als Text, nur ein nacktes `<br>` (etwa in Tabellenzellen) bricht um; das Ergebnis läuft zusätzlich durch Angulars Sanitizer (kein `safeHtml`), `javascript:`-Links fallen weg. Fehlt `marked`, erscheint der Text als Klartext (plus Konsolenfehler). Output `rendered`: nach jedem Parsen, bevor das HTML im DOM steht. Damit passt es für Text von Nutzern oder einem LLM. Für vertrauenswürdiges HTML gibt es `type: 'html'`. Backend: `markdown.New("## Titel\n\n- Punkt")`.

Im dyncomponent: `{ type: 'markdown', data: XiriMarkdownSettings }`.

### xiri-echarts-host (geteilte Basis)

Internes Plumbing für alle echarts-basierten Charts. Public exportiert, falls eigene Custom-Charts gebaut werden sollen.

```typescript
@input.required option: any;             // Vollständige echarts-Option
@input          compact: boolean = false;
@input          title?: string;
@input          headerIcon?: string;
@input          headerIconColor?: XiriColor;
@input          chartHeight: string = '200px';

@output         itemClick: XiriEchartsClick;   // Klick auf einen Datenpunkt (Balken/Slice/…)

interface XiriEchartsClick {
  componentType: string;   // 'series' bei einem Datenpunkt-Klick
  seriesType: string;
  seriesIndex: number;
  dataIndex: number;       // Index in der Datenreihe → für Lookup in den eigenen Settings
  name: string;
  value: any;
}
```

Übernimmt: Lazy `await import('echarts')`, ResizeObserver, mat-card-Hülle (mit Compact-Modus = flat), Title-Header, Error-Display. Re-render via `effect` auf `option()`. Registriert einen echarts-`click`-Handler und re-emittiert ihn zone-korrekt als `itemClick` (nur `componentType === 'series'`) — jeder Chart entscheidet selbst, was beim Klick passiert (z. B. `xiri-barchart` navigiert über die `url` des getroffenen Balkens).

Eigenes Chart bauen:

```typescript
@Component({
  selector: 'app-my-chart',
  template: `<xiri-echarts-host [option]="option()" [compact]="compact()" [title]="settings().title"/>`,
  imports: [XiriEchartsHostComponent]
})
export class MyChart {
  settings = input.required<MySettings>();
  compact  = computed(() => !!this.settings().compact);
  option   = computed(() => buildMyEchartsOption(this.settings(), this.compact()));
}
```

Helper-Funktionen aus `lib/echarts/`: `resolveColor(token, fallback?)` — XiriColor → **konkreter** CSS-Wert;
`seriesColor(index)` — Farbe der n-ten Serie ohne eigene Farbe; `escapeHtml(s)` — für Tooltip-Strings.

- Serien ohne Farbe nehmen reihum `--primary`, `--tertiary`, `--secondary`, `--color-info`, danach
  `FALLBACK_COLORS` (5 Farben, bewusst ohne Rot/Gelb/Grün — läse sich als Status). Für eigene Charts
  `seriesColor(i)` statt einer festen Palette nehmen.
- `resolveColor(color)` ohne `fallback` liefert bei leerem/unbekanntem Token `seriesColor(0)` (Theme-Primärfarbe,
  bis v0.8 fest `#8b5cf6`). `warn`/`success` lesen `--color-warning`/`--color-success`.
- Die Chart-Schrift ist die der App.

`resolveColor` löst Theme-Tokens (`primary`, `secondary`, `tertiary`, `accent`, `warn`, `error`, `success`, `inherit`)
zur Laufzeit gegen die CSS-Variablen des Documents auf. Das ist Pflicht, weil echarts auf ein **Canvas** zeichnet: dort sind weder `var(--x)` noch `currentColor` gültige Farben — eine Serie bekäme sonst gar keine. Beim Theme-Wechsel lösen die Charts automatisch neu auf; ihre `option`-`computed()` hängt über `resolveColor` an einem Signal, das `XiriThemeService` hochzählt.
