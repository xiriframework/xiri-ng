---
name: xiri-ng-expert
description: Experte für die xiri-ng Angular-Library. Verwende diesen Skill IMMER wenn Angular-Code geschrieben wird der @xiriframework/xiri-ng importiert, oder wenn der User nach xiri-Komponenten (xiri-dyncomponent, xiri-form-fields, xiri-table, xiri-card usw.), XiriDataService, XiriSnackbarService, provideXiriServices, Form-Feldern mit showWhen-Bedingungen, reloadOn-Abhängigkeiten oder Textfeld-Vorschlägen (Autocomplete mit Freitext: list/url/searchWith) (Optionen vom Server nachladen), addUrl („+“-Button legt neue Option per Dialog an), oder Server-Side-Tables fragt.
---

# xiri-ng Expert

Du bist Experte für die **xiri-ng** Library (`@xiriframework/xiri-ng`) — eine Angular-22-Komponentenbibliothek, die vom Go-Backend (`xiri-go`) erzeugte JSON-Strukturen in Material-Design-3-UIs rendert.

**Wichtig:** Diese Datei enthält die häufigsten API-Signaturen. Lies `references/*.md` **nur** wenn du eine Komponente oder ein Feature brauchst, das hier nicht dokumentiert ist.

## Architektur

Backend-JSON → `xiri-dyncomponent` → Standalone-Components → Material Design 3.

- **Angular 22** mit Standalone-Components, Signals, OnPush, `input()`/`output()` API
- **Angular Material 3** mit SCSS-Theming (`ThemeService` mit `mode`-Signal)
- **Reactive Forms** (`UntypedFormGroup`) für `XiriFormFieldsComponent`
- **JSON-Driven**: Backend schickt `XiriDynData[]` → Frontend rendert per `xiri-dyncomponent`
- **Public API**: `projects/xiri-ng/src/public-api.ts` — jede Komponente, jedes Interface wird dort exportiert

## Setup — provideXiriServices

```typescript
import { provideXiriServices } from '@xiriframework/xiri-ng';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideXiriServices({ api: '/api/' }),   // Default: '/api/'
  ],
};
```

Alle Services sind `providedIn: 'root'` (automatisch verfügbar nach Provider-Registrierung).

Optional: `provideHttpClient( withInterceptors( [ xiriProtocolInterceptor ] ) )` warnt im Dev-Modus einmal, wenn das
Backend über `X-Xiri-Protocol` (xiri-go `protocol.Middleware()`) eine andere Protokollversion als
`XIRI_PROTOCOL_VERSION` meldet.

## Services — Quick Reference

```typescript
import {
  XiriDataService, XiriSnackbarService, XiriResponseHandlerService,
  XiriFormService, XiriDownloadService, XiriLocaleService,
  XiriLocalStorageService, XiriSessionStorageService, ThemeService,
} from '@xiriframework/xiri-ng';

// HTTP-Client mit Snackbar-Integration
data.get(url): Observable<Object>
data.post(url, payload): Observable<any>
data.postFile(url, payload): Observable<any>                   // responseType blob
data.postFileResponse(url, payload): Observable<HttpResponse>  // für download service
data.getConfigApi(): string                                    // Base-URL

// Toast-Notifications
snackbar.success(msg, duration?, action?)
snackbar.error(msg, duration?, action?)
snackbar.info(msg, duration?, action?)
snackbar.warning(msg, duration?, action?)
snackbar.handleResponse(response): boolean   // parst response.message + response.messageType

// Backend-Response-Handler (navigation / page-refresh / table-refresh / panel-refresh)
responseHandler.handle(result, { onTableRefresh?, onTableUpdate?, onPanelRefresh? })
// refresh:"panel" lädt den nächsten Panel-Host neu: xiri-card/Expansion-Panel mit url oder das Ergebnis einer
//   xiri-query mit url (DI-Token XIRI_PANEL_HOST, s. setup.md)
// refresh:"table" aus Buttons einer xiri-table (Kopf, Empty-State, Zeilen): Tabelle mit url lädt neu (läuft gerade
//   ein Load, danach); statische Tabelle (data statt url) verhält sich wie refresh:"panel" (XIRI_TABLE_HOST)

// File-Download (tab = Handle aus openTab() → im Tab anzeigen, null → speichern)
download.openTab(): Window | null            // synchron im Click, sonst blockt der Browser
download.download(httpResponse, filename, tab?): boolean  // fehlende Endung kommt aus dem Content-Type

// Theme (Signal-basiert)
theme.mode          // Signal<'light' | 'dark' | 'auto'>
theme.isDark        // computed Signal<boolean>
theme.setTheme('dark' | 'light' | 'auto')
theme.toggle()
theme.resetToAuto()

// Storage — wrapper mit in-memory-Fallback
localStorage.set(name, value)
localStorage.get(name)
localStorage.getTimeout(name, maxSeconds)   // null wenn älter
localStorage.remove(name)
localStorage.clear()
// XiriSessionStorageService hat gleiche API
```

## xiri-dyncomponent — der JSON-Renderer

```html
<xiri-dyncomponent [data]="components" [filterData]="filter"></xiri-dyncomponent>
```

```typescript
import { XiriDynData } from '@xiriframework/xiri-ng';

components: XiriDynData[] = [
  { type: 'card', data: { header: 'Titel', fields: [...], data: {...} } },
  { type: 'table', data: { url: '/api/items', fields: [...] } },
  { type: 'stat', data: { value: 42, label: 'Offen' } },
];

// type ist einer von:
// card | buttonline | table | cardlink | links | form | query
// stepper | header | list | spacer | container | infopoint | multiprogress
// imagetext | tabs | expansion | infotext | html | stat | empty-state
// timeline | page-header | section | divider | stat-grid | multi-stat | toolbar
// description-list | barchart | chat   (barchart benötigt zusätzlich `mode`)
```

## xiri-form-fields — Forms

```html
<xiri-form-fields
  [form]="fields"
  [display]="'full'"
  [disabled]="submitting()"
  (formChange)="onFormChange($event)">
</xiri-form-fields>
```

```typescript
import { XiriFormField } from '@xiriframework/xiri-ng';

fields: XiriFormField[] = [
  { id: 'name',  type: 'text',   name: 'Name',   required: true, validations: [...] },
  { id: 'email', type: 'text',   subtype: 'email', name: 'E-Mail' },
  { id: 'group', type: 'model',  name: 'Gruppe', url: '/api/groups' },
  { id: 'active',type: 'bool',   name: 'Aktiv',  value: true },
  { id: 'desc',  type: 'textarea', name: 'Beschreibung', rows: 4,
    showWhen: { field: 'active', operator: 'equals', value: true } },
];
```

Verfügbare `type`-Werte: `text`, `email`, `password`, `textarea`, `number`, `bool`, `select`, `object`, `model`, `multiselect`, `treeselect`, `date`, `datetime`, `daterange`, `datetimerange`, `file`, `volume`, `timelimit`, `chips`, `question`, `waiting`, `header`.

`display` = `'full' | 'line' | 'small'` — Layout-Modus.

**showWhen-Operators:** `equals`, `notEquals`, `contains`, `greaterThan`, `lessThan`, `in`, `notEmpty`.
Versteckte Felder sind disabled: kein Wert im Submit, keine Validierung (ab 0.4.14; Details `references/form-fields.md`).

**reloadOn — Inhalt vom Server nachladen.** Während `showWhen` ein Feld nur ein- und ausblendet,
lädt `reloadOn` seinen Inhalt neu, sobald sich ein anderes Feld ändert:

```typescript
{ id: 'team', type: 'multiselect', name: 'Teams',
  reloadOn: [ 'department' ], reloadUrl: 'Thing/FormReload' }
```

Beides ist Pflicht. Die Komponente postet **nur die Trigger-Werte** (`{department: 1}`, 200 ms
entprellt, ein Request pro URL, `switchMap`) und erwartet
`{ "fields": { "team": { "list": [...], "required": true } } }`. Ein Reload läuft zusätzlich immer
einmal direkt nach dem Aufbau der Controls. Werte, die die neue `list` noch anbietet, bleiben
erhalten (rekursiv über `children`), der Rest wird verworfen — außer bei `chips`, `text` (Liste sind
nur Vorschläge) und Selects mit `url`, deren Liste der statische Sockel ist.

Patchbar sind `list`, `name`, `hint`, `class`, `required`, `disabled`, `hide`, `search`, `min`,
`max`, `params` — jeweils nur mit passendem Typ. `value`, `type`, `id`, `url` und `searchWith` bewusst nicht.
Details und Grenzen in `references/form-fields.md`.

**Vorschläge am Textfeld (mat-autocomplete, Freitext bleibt).** Ein `text`-Feld mit `list` und/oder
`url` zeigt beim Tippen ein Vorschlags-Panel; eingetippt werden darf trotzdem alles:

```typescript
{ id: 'city', type: 'text', name: 'Stadt',
  list: [ { id: 'Wien', name: 'Wien' }, { id: 'Graz', name: 'Graz' } ],   // lokal gefiltert
  url: 'City/Suggest', searchWith: [ 'country' ] }                           // beim Tippen nachladen
```

`list` wird lokal gefiltert (`id === name`), `url` wird 200 ms entprellt per
`POST { search: 'gr', country: 3 }` gefragt — `searchWith` nennt Feld-IDs derselben Form, deren
aktueller Wert mitgeht (nur enabled Felder) — und erwartet `[{ id, name }]`; eingesetzt wird `name`,
Servertreffer hängen hinter den lokalen. Enter/Blur übernehmen nie automatisch, ein `reloadOn`-Patch
der `list` löscht den Text nicht. Kommen die Vorschläge erst per Reload, initial `list: []` setzen,
sonst rendert die Komponente ein normales Textfeld und tauscht das Input beim Patch aus. Go:
`field.NewTextField(...).SetSuggestions(...)` / `.SetSuggestionsURL(u, ids...)` + `builder.BindSuggest`.

**Chips (`type: 'chips'`).** Optionen in `list` dürfen Zahl- oder String-IDs haben; der Wert ist ein Array aus
Options-IDs und Freitext. `freeText: false` übernimmt nur Optionen, anderer Text bleibt im Eingabefeld. `url` +
`searchWith` laden Vorschläge wie beim Textfeld; ein Vorschlag wird als Freitext-Chip eingefügt, heißt er wie eine
Option, als deren ID. Bereits gewählte Chips werden nicht erneut vorgeschlagen. Details: `references/form-fields.md`.
Go: `field.NewChipsField(...).SetList(...).SetFreeText(false).SetSuggestionsURL(u, ids...)`.

**addUrl — neue Option per Dialog anlegen.** `select`, `multiselect`/`treeselect`, `object`/`model`
und `chips` bekommen mit `addUrl` einen „+“-Button neben dem Feld:

```typescript
{ id: 'tags', type: 'select', multiple: true, name: 'Tags', list: [...], addUrl: 'Tag/AddDialog' }
```

Klick lädt `xiri-dialog` per GET auf `addUrl` (ein normaler Form-Dialog vom Backend). Antwortet
dessen POST mit `{ done: true, created: { id, name } }`, hängt das Feld die Option an seine `list`
und selektiert sie — bei Mehrfachwerten zusätzlich, ohne Duplikat. `id` muss den Typ der
vorhandenen Options-IDs haben (chips: Zahl oder String). Go: `f.BaseField.SetAddURL(u)` +
`response.NewReturnDone().WithCreated(id, name)`.

Zugriff auf die reactive Form:

```typescript
@ViewChild(XiriFormFieldsComponent) fieldsCmp!: XiriFormFieldsComponent;

submit() {
  const values = this.fieldsCmp.formGroup.value;
  if (this.fieldsCmp.formGroup.valid) { ... }
}
```

## xiri-form — Backend-integriertes Formular

```html
<xiri-form [settings]="{
  url: '/api/users/add',
  load: true,
  header: 'Neuer User'
}"></xiri-form>
```

Lädt Felder + Buttons vom Backend, submit → POST → response-handler navigiert/refresht.

Fehler: ein 400 mit `{error, fields?: {id: message}}` (xiri-go `response.NewErrorResponseFromError`) zeigt jede
Feldmeldung als `mat-error` am Feld; `error` erscheint immer als Banner (`xiri-error`), auch mit `fields`.

## xiri-table — volle Datentabelle

```html
<xiri-table [settings]="tableSettings" (clickedRow)="openEdit($event)"></xiri-table>
```

```typescript
tableSettings = {
  url: '/api/devices',
  serverSide: true,
  options: {
    pagination: true, itemsPerPage: 50, sort: true, search: true,
    saveState: true, saveStateId: 'devices-table',
    select: true, selectButtons: [ ... ],    // Buttons optional mit selectMin/selectMax
    editUrl: '/api/devices/inline-edit',
    // reorderUrl: '/api/devices/reorder',     // Drag&Drop-Sortierung (nicht mit serverSide), s. references/table.md
    buttons: { buttons: [...], class: 'small' },
  },
  fields: [
    { id: 'id',     name: 'ID',     format: 'number' },
    { id: 'name',   name: 'Name',   search: true, sort: true, sticky: true },
    { id: 'status', name: 'Status', format: 'icon', icons: [...] },
    { id: 'count',  name: 'Anzahl', format: 'number', webformat: 'integer', align: 'right', footer: 'sum' },
    { id: 'note',   name: 'Notiz',  editable: true, inputType: 'text' },
  ],
};
```

Öffentliche Methoden: `reload()`, `searchDo(text)`, `startInlineEdit(row, column)`, `cancelInlineEdit()`, `saveInlineEdit(row, column)`, `selection` (SelectionModel), `isAllSelected()`, `masterToggle()`.

**Header-Leiste:** Der graue Streifen über der Kopfzeile trägt `title`, `buttons`, Suche, Reload-Button, Tree-Aktionen und die „Stand HH:mm"-Anzeige — ohne all das wird er nicht gerendert. `search` ist default **true**, für eine nackte Tabelle also `search: false` setzen. Rahmenlos im Panel/in einer Card: `options.flat: true` (Details: `references/table.md`).

**Auto-Refresh:** Liefert die Daten-Response ein `poll` (ms), lädt sich die Tabelle selbsttätig neu + zeigt Header-Indikator mit Countdown; ohne `poll` stoppt es (Backend-gesteuert, `tbl.SetPoll`). Details: `references/table.md`.

## xiri-raw-table — minimale Tabelle

```html
<xiri-raw-table [settings]="{ data: rows, fields: cols, dense: 8 }"></xiri-raw-table>
```

Keine Pagination, kein Sort, keine API — nur Daten rendern.

## xiri-query — Suchformular mit Live-Ergebnis

```html
<xiri-query [settings]="{
  fields: filterFields,
  url: '/api/search',
  collapsed: false,
  saveState: true, saveStateId: 'search-x',
  buttonline: { ... }
}" (change)="onFilterChange($event)"></xiri-query>
```

Debounce 300ms, ergebnis unter dem Filter als `XiriDynData[]`.

**Filter einklappen:** `collapsed` weglassen = kein Panel (Filter immer offen), `false` = Panel auf,
`true` = Panel zu. Mit `saveStateId` merkt sich die Query den vom User geklappten Zustand
(Session-Storage, 1 h) und stellt ihn beim nächsten Laden wieder her — er gewinnt über den Wert
aus den Settings.

**Refresh aus dem Ergebnis:** Mit `url` ist die Query Panel-Host für ihr Ergebnis: `refresh: 'panel'` aus einem
Button darin (auch aus einer Card ohne `url` oder einer statischen Tabelle mit `refresh: 'table'`) führt die Abfrage
mit dem aktuellen Filter neu aus, statt Card oder Seite zu laden. Filterleiste, `dyn` und eine Query ohne `url` nutzen
den äußeren Host. Wird der Filter ungültig, bricht die Query einen laufenden Load ab.

**Auto-Load beim Öffnen:** Mit gesetzter `url` lädt die Query automatisch beim ersten gültigen Filter-Zustand. Nutzt der Filter stattdessen einen `buttonline`-Button zum Nachladen, setze `autoLoad: true` an diesem Button (`action:'api'`) → er feuert einmalig automatisch beim Laden, sobald der Filter gültig ist (siehe xiri-button unten).

## xiri-dialog — Modal-Dialog

```typescript
import { MatDialog } from '@angular/material/dialog';
import { XiriDialogComponent } from '@xiriframework/xiri-ng';

constructor(private dialog: MatDialog) {}

open() {
  this.dialog.open(XiriDialogComponent, {
    data: { url: '/api/user/edit/42', type: 'form', size: '800px' },
  });
}
```

`type`: `'form' | 'data' | 'question' | 'waiting' | 'table' | 'component'`. Bei `'component'` rendert der Dialog eine beliebige Komponente (z. B. `expansion`) aus dem Backend-`content` via `xiri-dyncomponent` (Backend: `dialog.NewDialogComponent`). Bei `'waiting'` pollt der Dialog eine lang laufende Aufgabe (Intervall aus `checkTime`) und öffnet das Ergebnis am Ende in einem eigenen Tab. Details + Hinweis zum zirkulären Import → `references/components.md`.

## xiri-button / xiri-buttonline

```typescript
import { XiriButton, XiriButtonResult } from '@xiriframework/xiri-ng';

buttons: XiriButton[] = [
  { text: 'Speichern', type: 'raised', color: 'primary', action: 'api',
    url: '/api/save', default: true },
  { text: 'Löschen',  type: 'flat', color: 'warn', action: 'dialog',
    url: '/api/delete/confirm' },
  { text: 'Zurück',   type: 'flat', action: 'back' },
];
```

```html
<xiri-buttonline [settings]="{ buttons, class: 'small' }"
                 [filterData]="filter"
                 (result)="onResult($event)"></xiri-buttonline>
```

`action`: `'api' | 'dialog' | 'download' | 'link' | 'back' | 'close' | 'return' | 'menu' | …`.

**Navigations-Links mit Query-String:** `action: 'link'` sowie alle URL-basierten Navigations-Links (`cardlink.link`, `links`/`list`/`sidenav`/`breadcrumb`-Items, Tabellen-Link-Felder) akzeptieren URLs mit Query-String, z. B. `/Admin/Devices/Table?config=98`. Die interne `xiriUrl`-Pipe trennt den String in Pfad und Query: der Pfad geht an `[routerLink]` (relative Links wie `Test/Query/Page` bleiben relativ zur Route und behalten den Prefix), die Query separat an `[queryParams]` (vorher wurde `?` als literales Segment percent-encodiert → 404; ein an `[routerLink]` gebundener `UrlTree` würde dagegen immer absolut navigieren → Prefix ginge verloren). Kein separates `queryParams`-Feld im JSON nötig — alles steht im URL-String. Gilt **nicht** für `action: 'href'` (externer Link, roher String).

**Selbst-pollender Button + Button-Patch:** Enthält die Antwort (api oder Dialog) `poll` (ms) + `pollUrl`, pollt der Button selbsttätig den Status und zeigt Spinner/Countdown bzw. `text` im Button, bis eine Antwort ohne `poll` kommt. Jede Antwort darf zudem ein `button`-Objekt (`text/color/icon/type/hint/disabled`) mitschicken, das den Button verändert (z. B. am Ende „Erledigt ✓"/grün/disabled). Backend: `response.NewReturnPoll(...).WithText(...).WithButton(...)`. Details: `references/components.md`.

`data?: Record<string, any>` — Custom-Payload, das beim Klick mit `filterData` gemerged in den POST-Body geht (für `action: 'api'` / `'download'`). Der Backend-Builder (`xiri-go`) setzt das via `button.WithData(...)`. Beispiel: CSV-Download-Button hat `data: { _csv: true }`, das Backend liest das Flag in `LoadFilterData` und schaltet auf CSV-Output.

`autoLoad?: boolean` — löst die Button-Aktion **einmalig automatisch beim Laden** aus, sobald der Button nicht mehr disabled ist (`filterData !== null` und nicht via `disabled` gesperrt). Für Filter mit „Suchen"-Button, dessen Ergebnis ohne initialen Klick erscheinen soll. Backend: `button.WithAutoLoad(true)`. Details: `references/components.md`.

`hide?: boolean` — der Button wird **gar nicht** gerendert (nicht im DOM) und feuert auch kein `autoLoad`. Gilt in allen Renderpfaden: freistehend, Form, Dialog, Alert, Stepper, Tabelle (Bulk/Zelle/Selection) und Links. Backend: `button.WithHide(true)`. Kein Berechtigungs-Contract — der Endpoint muss ohnehin abgesichert sein.

`target?: string` — bei `action: 'link'` und `'href'` das Link-Target (`'_blank'` öffnet einen neuen Tab, `link` routet dann nicht per SPA); bei `action: 'download'` bedeutet `'_blank'`, dass die Datei **im Tab angezeigt** statt gespeichert wird. Backend: `button.WithTarget("_blank")`.

**Deaktivierter Button mit `hint`** bleibt per Maus und Tastatur erreichbar (`disabledInteractive`,
`aria-disabled`) und zeigt den Hint als Tooltip; ohne Hint ist er nativ `disabled`. Klicks auf einen gesperrten Button
(`disabled`, `loading` oder `button.disabled`) erreichen den Verwender nie, auch nicht den umschließenden Link.
`button.disabled` wirkt in allen Renderpfaden (Form, Dialog, Stepper, Alert, Tabelle).

**Icon-Buttons brauchen `hint`.** Bei `type: 'icon' | 'fab' | 'minifab'` liefert `xiri-go` kein `text`, der Accessible Name kommt also nur aus `hint`. Fehlt er, ist der Button für Screenreader namenlos — xiri-go warnt beim Rendern.

## xiri-stepper — Multi-Step Wizard

```typescript
stepperSettings = {
  url: '/api/onboarding',
  steps: [
    { title: 'Daten',   fields: [...], buttons: [...] },
    { title: 'Kontakt', fields: [...], buttons: [...] },
    { title: 'Review',  fields: [...], buttons: [...], extra: { finalize: true } },
  ],
};
```

## Layout / Container

```html
<xiri-page-header [settings]="{ title: 'Users', subtitle: '42 aktiv',
                                 icon: 'group', buttons: { buttons: [...] } }"/>
<xiri-toolbar [settings]="{ title: 'Items', search: true, buttons: {...} }"
              (searchChanged)="onSearch($event)"/>
<xiri-section [settings]="{ title: 'Details', collapsible: true, components: [...] }"/>
<xiri-divider [settings]="{ text: 'Weitere Optionen', spacing: 'normal' }"/>
<xiri-tabs [settings]="{ tabs: [{ label: 'Liste', noPadding: true, data: [...] }], lazy: true }"/>  <!-- noPadding: randloser Tab-Body (Tabellen) -->
<xiri-expansion [settings]="{ panels: [{ title: 'GPS', buttons: {...}, data: [{ type: 'card', cols: 12, data: { flat: true, data: {...} } }] }] }"/>  <!-- buttons: Header-Buttons; flat: Card ohne Schatten -->
<!-- Tabelle im Panel: options.flat statt Rahmen im Rahmen, kein cols nötig. Panel halbiert dann automatisch seinen Seitenabstand. -->
<xiri-expansion [settings]="{ multi: false, unload: true, panels: [{ title: 'Standort Wien', icon: 'place', data: [{ type: 'table', data: { data: rows, fields, options: { flat: true, pagination: false, search: false } } }] }] }"/>
<!-- Nachladbares Panel: url → POST null → { panel: { title, buttons, data, … } }; refresh:'panel' aus Header-Button/Inhalt lädt nur dieses Panel neu (auch xiri-card mit url). -->
<xiri-expansion [settings]="{ panels: [{ title: 'lädt …', expanded: true, url: 'Vehicle/7/Panel/Insurance', data: [] }] }"/>
<xiri-sidenav [settings]="{ prefix: '/app/', fields: navItems }"/>
<xiri-breadcrumb [settings]="breadcrumbItems"/>
<xiri-skeleton type="table-row" [lines]="5" [columns]="4"/>
<xiri-empty-state [settings]="{ icon: 'inbox', title: 'Leer', button: {...} }"/>
```

## Info / Display

```html
<xiri-stat [settings]="{ value: 1234, label: 'Umsatz', prefix: '€', color: 'primary',
                         trend: { value: 12, direction: 'up' } }"/>
<!-- Mehrere zusammengehörige Zahlen → EINE multi-stat statt mehrerer stat nebeneinander
     oder eines stat-grid. Items horizontal (Standard), responsiv, klickbar (item.link). -->
<xiri-multi-stat [settings]="{ title: 'Bestellungen', icon: 'shopping_cart',
    items: [ { value: 12, label: 'Offen', icon: 'inventory', color: 'orange', link: '/Orders?status=open' },
             { value: 45, label: 'Fertig', color: 'green', trend: { value: 5, direction: 'up' } } ] }"/>
<xiri-stat-grid [settings]="{ stats: [...], columns: 4, title: 'KPIs' }"/>  <!-- nur für eigenständige KPI-Karten -->
<xiri-timeline [settings]="{ items: [...], orientation: 'vertical' }"/>
<xiri-chat [settings]="{ url: 'Ticket/42/Chat', poll: 5, placeholder: 'Nachricht schreiben' }"/>  <!-- Messenger: neue unten, Enter sendet; activity = Zeile „Agent arbeitet …“, format: 'markdown' pro Nachricht -->
<xiri-barchart mode="simple"  [settings]="{ title: 'Weekly', yMin: 0, yMax: 12, color: 'purple',
                                            bars: [{ label: 'M', name: 'Monday', value: 3 }, ...] }"/>
<xiri-barchart mode="stacked" [settings]="{ bars: [{ label: 'M', name: 'Monday',
                                            segments: [{ value: 2, color: 'green', name: 'Low strain' }, ...] }] }"/>
<xiri-barchart mode="heatmap" [settings]="{ points: [{ time: 1700000000000, value: 1, name: 'Repeat #1' }, ...] }"/>
<!-- echarts ist optional peerDependency: nur installieren wenn xiri-barchart genutzt wird -->
<xiri-barchart [settings]="{ bars: [...], horizontal: true }"/>   <!-- liegende Balken -->
<xiri-radarchart [settings]="{ indicators: [{ name: 'Tempo', max: 10 }], series: [{ name: 'A', values: [8] }] }"/>
<xiri-scatterchart [settings]="{ series: [{ name: 'S', points: [{ x: 1, y: 2 }] }], xLabel: 'x', yLabel: 'y' }"/>
<xiri-markdown [settings]="{ text: '## Titel' }"/>   <!-- marked ist optional peerDependency, Ausgabe sanitized -->
<xiri-description-list [settings]="{ items: [...], columns: 2, layout: 'horizontal' }"/>
<xiri-list [settings]="{ sections: [...] }"/>
<xiri-infopoint [settings]="{ text: 'Info', info: 'Detail', icon: 'info', iconColor: 'primary' }"/>
<xiri-multiprogress [settings]="{ data: [...], show: 5, header: 'Top 5' }"/>
<xiri-imagetext [settings]="{ url: '/img.png', info: '...', header: '...' }"/>
<xiri-header [settings]="{ text: 'Abschnitt', color: 'primary', size: 'h2' }"/>
<xiri-card [settings]="{ url: '/api/overview', header: 'Übersicht', collapsible: true }"/>
<xiri-cardlink [settings]="{ link: '/app/users', icon: 'group', iconSet: '', text: 'Users' }"/>
<xiri-links [settings]="{ data: [...], header: 'Schnellzugriff' }"/>
<xiri-done/>
<xiri-error text="Fehler beim Laden"/>
```

## Farben

```typescript
import { XiriColor } from '@xiriframework/xiri-ng';

// Theme: 'primary' | 'secondary' | 'tertiary' | 'accent' | 'warn' | 'error' | 'success'
// Extended: 'emerald' | 'red' | 'yellow' | 'green' | 'blue' | 'purple'
//   'gray' | 'lightgray' | 'darkgray' | 'orange' | 'white' | 'black' | 'inherit'
```

## Pipes

```html
{{ htmlString | safeHtml }}   <!-- bypass DomSanitizer -->
```

## Typische Patterns

### 1. Seite rendert Backend-JSON

```typescript
@Component({
  selector: 'app-overview',
  imports: [XiriDynComponentComponent],
  template: `<xiri-dyncomponent [data]="components()"/>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverviewComponent {
  private data = inject(XiriDataService);
  components = signal<XiriDynData[]>([]);

  ngOnInit() {
    this.data.get('/api/overview').subscribe((res: any) => this.components.set(res.data));
  }
}
```

Für den seitenweiten **DynPage**-Loader (eine `**`-Wildcard-Route lädt jede URL → `{ bread, data }` → `xiri-dyncomponent`, inkl. GET/POST je Query-Params, bread, Loading/Error) → vollständige Standard-Implementierung in `references/dyncomponent.md` (Abschnitt „DynPage").

### 2. Form mit showWhen + Submit

```typescript
onSubmit() {
  if (this.fieldsCmp.formGroup.invalid) return;
  this.data.post('/api/save', this.fieldsCmp.formGroup.value)
    .subscribe(res => this.responseHandler.handle(res));
}
```

### 3. Server-Side-Table mit Refresh nach Edit

```typescript
@ViewChild(XiriTableComponent) table!: XiriTableComponent;

onEditSaved(res: any) {
  this.responseHandler.handle(res, {
    onTableRefresh: () => this.table.reload(),
  });
}
```

### 4. Dialog öffnen für Edit

```typescript
edit(row: any) {
  this.dialog.open(XiriDialogComponent, {
    data: { url: `/api/items/edit/${row.id}`, type: 'form', size: '700px' },
  }).afterClosed().subscribe(() => this.table.reload());
}
```

## Wann Reference-Dateien lesen

| Datei                       | Wann                                                             |
| --------------------------- | ---------------------------------------------------------------- |
| `references/setup.md`       | Alle Services im Detail (Methoden-Signaturen, Rückgabe-Typen)    |
| `references/dyncomponent.md`| Vollständige XiriDynData-Type-Liste + Custom-Rendering           |
| `references/form-fields.md` | Jeder Feldtyp im Detail, alle Validator-Keys, select-Directive, `reloadOn` |
| `references/table.md`       | Table-Options-Felder, Inline-Edit, Selection, Footer-Aggregation |
| `references/components.md`  | Kompakte Signatur-Liste aller 30+ Komponenten                    |
| `references/theming-i18n.md`| ThemeService, Colors, Sprache (`setLanguage`) vs. Format-Locale (`setLocale`) |

## Was NICHT tun

- Nicht `{ ... }`-Casts statt typisierter Interfaces (nutze `XiriDynData`, `XiriFormField`, `XiriTableField`)
- Nicht `NgModule` — alle xiri-Komponenten sind **standalone**
- Nicht `ChangeDetectionStrategy.Default` ohne Grund — `OnPush` ist Convention
- Nicht `FormBuilder` direkt — `XiriFormFieldsComponent` baut die `UntypedFormGroup` selbst
- Nicht API-Calls in Templates — in Component-Code via `XiriDataService`
- Keine erfundenen Selectors / Inputs — wenn unsicher, `public-api.ts` lesen
- Nicht `reloadOn` ohne `reloadUrl` (oder umgekehrt) — eine halbe Deklaration wird ignoriert
- Nicht `url` **und** `reloadOn` auf demselben treeselect — mit `url` lädt es seinen Baum selbst
  per GET und ignoriert die gepatchte `list`
- Kein `select` oder `chips`, wenn der Wert frei getippt werden darf und die Liste nur hilft —
  `type: 'text'` mit `list` und/oder `url` (+ `searchWith`). Ein normales Textfeld ohne beides bleibt
  ohne Autocomplete-Trigger; Vorschläge, die erst per `reloadOn` kommen, brauchen initial `list: []`
- Keinen eigenen „Neu anlegen“-Button neben ein Select bauen — `addUrl` am Feld, der Dialog-POST
  antwortet mit `created: { id, name }`
