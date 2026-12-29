# Tables — xiri-ng Reference

Zwei Komponenten: `xiri-raw-table` (minimal) und `xiri-table` (voll — Paging, Sort, Search, Inline-Edit, Selection, Server-Side).

## XiriRawTableComponent

### Selector

`xiri-raw-table`

### Inputs

```typescript
@input.required settings: XiriRawTableSettings;

export interface XiriRawTableSettings {
  data: any[];                    // Zeilen
  fields?: XiriTableField[];      // Spalten
  dense?: number;                 // 6-12, CSS-Klasse 'dense-X'
  forceMinWidth?: boolean;
  showHeader?: boolean;           // Default false. Bei true wird die <thead>-Zeile mit
                                  // Spalten-Headern (column.header) gerendert.
}
```

### Outputs

Keine.

Kein Sorting, kein Paging, kein Editing. Nur Daten rendern.

**Header-Zeile standardmäßig aus.** Aufrufer (xiri-card, xiri-dialog) setzen `showHeader` aus dem Backend-Payload (xiri-go: `*Card.WithTableHeader()` bzw. `Dialog.WithTableHeader()`).

## XiriTableComponent

### Selector

`xiri-table`

### Inputs

```typescript
@input.required settings: XiriTableSettings;
@input          filterData: any = undefined;
@input          dyncomponent: TemplateRef<any> = undefined;   // Custom-Cell-Rendering
```

### Outputs

```typescript
@output clickedRow: EventEmitter<any>;   // volles Row-Object
```

### Öffentliche Methoden

```typescript
reload(): void                         // lädt neu (no-op, solange schon geladen wird); statisch: settings.data neu
                                       // einlesen, setzt Auswahl zurück, holt nichts vom Server
refreshTable(): void                   // refresh:'table': url → reload (läuft ein Load → danach), statisch → Panel/Seite
searchDo(text: string): void
selection: SelectionModel<any>         // Checkbox-Selection (wenn options.select)
isAllSelected(): boolean
masterToggle(): void

// Inline-Edit
startInlineEdit(row: any, column: XiriTableField, skipSavingCheck?: boolean): void
cancelInlineEdit(): void
saveInlineEdit(row: any, column: XiriTableField): void
isEditing(row: any, fieldId: string): boolean
isSaving(row: any, fieldId: string): boolean
```

### XiriTableSettings

```typescript
export interface XiriTableSettings {
  url?: string;                       // API-Endpoint (POST mit filterData-payload)
  data?: any[];                       // Alternative zu url — statische Daten
  fields?: XiriTableField[];
  options?: XiriTableOptions;
  hasFilter?: boolean;                // True wenn filterData extern gesetzt
  tree?: XiriTableTreeSettings;       // Opt-in Tree-Modus (s. unten). Auch via options.tree (xiri-go-Output)
}
```

### XiriTableOptions

```typescript
export interface XiriTableOptions {
  reload?: boolean;
  dense?: boolean;
  sort?: boolean = true;
  search?: boolean = true;
  class?: string;

  pagination?: boolean = true;
  itemsPerPage?: number = 50;
  pageSizes?: number[] = [10, 25, 50, 100, 500];  // Auswahl entfällt, wenn alle Zeilen auf die kleinste Größe passen

  select?: boolean;                    // Checkbox für Row-Selection
  selectButtons?: XiriButton[];        // Buttons die auf Selection wirken

  title?: string;
  textNoData?: string = 'no data found';
  emptyState?: XiriTableEmptyState;    // icon, iconColor, title, description, button

  buttons?: XiriButtonlineSettings;    // Action-Buttons über der Tabelle
  clientExport?: boolean;              // CSV-/Excel-Buttons, Datei entsteht im Browser (nur Inline-`data`) — s. u.

  minWidth?: string;
  scrollHeight?: string;

  saveState?: boolean = false;         // Persist in SessionStorage
  saveStateId?: string;

  // Inline-Edit
  saveInput?: string;
  saveInputUrl?: string;
  editUrl?: string;                    // POST-URL für Inline-Edit-Save
  reorderUrl?: string;                 // Drag&Drop-Sortierung: POST {id, before, after} (s. u. „Zeilen umsortieren")

  borders?: boolean;
  bordersHeader?: boolean;
  flat?: boolean = false;              // rahmenlos — s. u. „Rahmenlose Tabelle"
  footer?: boolean;                    // Footer-Row mit count/sum/static

  serverSide?: boolean;                // Paging/Sort/Search serverseitig
}
```

### Rahmenlose Tabelle (`flat`) — Tabelle als Panel- oder Card-Inhalt

Die Tabelle rendert sich in eine eigene `mat-card` mit `mat-elevation-z3` und `margin-bottom:
var(--xiri-spacing-xl)`. Liegt sie in einem Expansion-Panel oder als Sub-Component in einer Card, ist
das ein Rahmen im Rahmen. `options.flat: true` lässt Schatten, Hintergrund, Radius und das Margin weg.
Im Grid (`.xrow` mit Geschwistern bzw. in einem `xiri-dyncomponent`-Grid) liefert der row-gap den Abstand, das
Außen-Margin der Tabelle ist dort 0.
Pendant zu `XiriCardSettings.flat`; Go-Seite `TableBuilder.SetFlat(true)` ab `xiri-go >= 0.3.9`.

Ein Expansion-Panel, das eine flache Card oder eine flache Tabelle enthält, bekommt zusätzlich die
Klasse `flat-content` und halbiert seinen Seitenabstand (24px → 12px) — das passiert automatisch, dafür
ist nichts zu setzen.

```ts
const devices: XiriDynData = {
	type: 'table',
	data: {
		data: rows,
		fields: [ { id: 'name', name: 'Gerät' }, { id: 'imei', name: 'IMEI' } ],
		// search ist default true — für eine nackte Tabelle explizit abschalten
		options: { flat: true, density: 'compact', pagination: false, search: false, sort: true },
	} as XiriTableSettings,
};

const acc: XiriExpansionSettings = {
	multi: false, unload: true,
	panels: [ { title: 'Standort Wien', icon: 'place', description: '3 Geräte', data: [ devices ] } ],
};
```

Anders als bei einer Card braucht die Tabelle **kein** `cols: 12` — `xiri-dyncomponent` gibt Tabellen
schon per Default `xcol` (volle Breite), Cards dagegen `xcol xcol-md-6 xcol-xl-4`.

### Die Header-Leiste erscheint nur mit Inhalt

Der graue Streifen über der Kopfzeile (51px, `--surface-container`, Trennlinie) trägt `title`,
`buttons`, die Suche, den Reload-Button, die Tree-Aktionen (alle aus-/einklappen) und die
„Stand HH:mm"-Anzeige. Ist nichts davon da, wird er gar nicht gerendert.

Praktisch heißt das: eine Tabelle mit Inline-`data` und `search: false` hat keine Header-Leiste (vorher
stand dort ein leerer grauer Balken). Eine Tabelle mit `url` hat nach der ersten Antwort immer eine,
weil `lastUpdated` dann gesetzt ist. `reload: true` bringt bei Inline-`data` nichts — `loadData()`
setzt es dort hart auf `false`, weil es nichts nachzuladen gibt.

### Row-IDs — nicht konvertieren

Row-IDs (`row.id`, und im Tree-Modus `idField`/`parentIdField`) sind **`string | number`** und
werden unverändert durchgereicht: in die Selection-Payload, in Tree-Map-/Set-Lookups, in die
localStorage-Persistenz und in den `{id}`-Platzhalter von `addSubUrl`.

**Niemals `+id`, `Number(id)` oder `parseInt(id)` darauf anwenden.** Das Backend (`xiri-go`)
liefert `int64`-IDs; eine Coercion rundet alles über 2^53 und macht aus einer nicht-numerischen ID
`NaN`. Zum Vergleichen `==` (lose) oder `String(a) === String(b)` verwenden, nicht erst casten.

Der exakte Bereich ist **±(2^53−1)** — IDs gehen als JSON-Zahl über die Leitung, `JSON.parse`
liefert einen double. Die Go-Seite lehnt alles darüber beim Binden ab, statt eine falsche Zeile zu
treffen.

Selection-Buttons (`options.selectButtons`) posten `{ data: (string | number)[] }`; Bulk-Actions
posten `{ ids, mode, count }`.

Beide sind bei leerer Auswahl gesperrt, außerdem bei `disabled: true` und außerhalb von
`[selectMin, selectMax]` (am `XiriButton`, `0`/fehlend = keine Grenze). Gezählt werden bei Selection-Buttons die
ausgewählten Zeilen, bei Bulk-Actions `count` (bei „Alle Ergebnisse“ die ganze Treffermenge). Mit `hint` bleibt der
gesperrte Button hoverbar und erklärt die Sperre. Go: `TableButton.WithSelectCount(2, 2)` / `.WithDisabled(true)`.

**Jede auswählbare Zeile braucht eine `id`.** Zeilen ohne `id` (bzw. mit `null`) sind nicht
auswählbar — sie bekommen keine Checkbox und werden von „alle auswählen" übersprungen, genau wie
Zeilen mit `select: false`. Grund: die Payload trägt ausschließlich IDs, eine ID-lose Zeile könnte
also nie Ziel der Aktion sein, würde aber in `count` und in der Bestätigungsabfrage mitzählen.
Wenn eine Tabelle Selection nutzt, muss das Backend also für jede Zeile ein `id`-Feld liefern.

### XiriTableField

```typescript
export interface XiriTableField {
  id: string;
  name: string;
  format?: string;              // 'text' | 'number' | 'html' | 'icon' | 'button' | 'chips' | ...
  search?: boolean;
  sort?: boolean;

  buttons?: XiriButton[];       // Action-Buttons in der Zelle
  icons?: { icon: string; color?: string; hint?: string }[];
                                // format 'icon': row[id] wählt das Icon; row[id + 'Hint'] (xiri-go
                                // WithRowHint) überschreibt ab 0.4.14 den Icon-hint als Tooltip pro Zeile

  display?: string;             // CSS-Klasse auf <td>
  header?: string;              // Custom Header-Text (falls ≠ name)
  sticky?: boolean;

  // Inline-Edit
  inputType?: string;
  inputRequired?: boolean;
  inputLang?: string;
  inputPaste?: boolean;

  // Formatierung
  textPrefix?: string;
  textSuffix?: string;
  width?: string;
  minWidth?: string;

  hide?: boolean;
  headerSpan?: number;          // colspan für Header-Gruppen

  align?: 'left' | 'center' | 'right';
  footer?: 'no' | 'count' | 'sum' | 'static';
  webformat?: string;           // 'integer' | 'float1'-'float4'

  editable?: boolean;
  editableOptions?: { value: string; label: string; color?: string }[];
  editableOptionsUrl?: string;          // GET {url}?id&field — lädt Liste einmalig beim Edit-Start
  editableOptionsSearch?: boolean;      // Suchfeld im Inline-Select (client-seitiges Filtern)
  editableSearchUrl?: string;           // server-seitige Suche: POST {id, field, search} -> [{value,label,color?}]
}
```

### Inline-Edit-Select mit Suche

Inline-Select-Spalten (Einfach-Select **und** Chips) können ein Suchfeld bekommen — über
`ngx-mat-select-search` im Dropdown. Zwei Modi, pro Feld wählbar, kombinierbar mit statischen
`editableOptions`:

- **Client-seitig** — `editableOptionsSearch: true`: filtert die vorhandene Liste (`editableOptions`
  bzw. die per `editableOptionsUrl` geladene) lokal nach Label.
- **Server-seitig** — `editableSearchUrl: '...'`: pro (debounced, 200 ms) Tastendruck POSTet die
  Tabelle `{ id, field, search }` an die URL und rendert das zurückgegebene
  `[{ value, label, color? }]`. Optional `editableOptions` als Initial-Optionen vor dem Tippen.

Der aktuell gewählte Wert (bzw. die gewählten Chips) bleibt im Dropdown stets sichtbar, auch
wenn er nicht im aktiven Suchergebnis enthalten ist. Such-State und -Subscription leben pro
Edit-Vorgang im `XiriTableInlineEditService` (Reset bei Save/Cancel).

### Tree-Modus (Hierarchie mit Einrückung + Expand/Collapse)

Opt-in über `settings.tree` (direkte Angular-Consumer) **oder** `options.tree` (so liefert es
der xiri-go-Builder). Die Zeilen bleiben flach; die Tabelle baut den Baum aus `idField`/
`parentIdField` und rendert Einrückung, Expand/Collapse-Pfeile, Expand-All/Collapse-All,
Child-Count-Badges und optional einen „+ Sub"-Button. Ohne `tree` unverändertes Verhalten.

```typescript
export interface XiriTableTreeSettings {
  idField: string;                          // Zeilen-Feld mit Knoten-ID
  parentIdField: string;                    // Zeilen-Feld mit Parent-ID; null/undefined/0 → Root
  treeColumn?: string;                      // welche Spalte die Einrückung rendert; Default: erste Spalte
  collapseAllByDefault?: boolean;           // Default: false → Tree startet voll ausgeklappt
  persistStateKey?: string;                 // localStorage-Key (xiri-tree-state-<key>); ohne Key überlebt der Zustand Reloads, aber nicht die Tabelle
  showCounts?: boolean;                     // "(5)" bei collapsed; Default: true
  addSubHandler?: (parentRow: any) => void; // gesetzt → "+ Sub"-Button pro Zeile (Angular-Consumer)
  addSubUrl?: string;                       // gesetzt → "+ Sub"-Button navigiert hierhin ({id}-Platzhalter)
  addSubField?: string;                     // "+" nur bei Zeilen mit truthy row[addSubField] (xiri-go-Pfad)
  addSubWhen?: (row: any) => boolean;       // "+" nur wenn Predicate true (Angular; hat Vorrang vor addSubField)
}
```

Verhalten:
- **Sortierung** anderer Spalten ist im Tree-Modus deaktiviert; Geschwister werden alphabetisch
  nach der Tree-Spalte sortiert.
- **Suche** zeigt jeden Treffer samt komplettem Subtree (Nachfahren) plus den Vorfahren-Pfad
  (Vorfahren gedimmt als Kontext); alles andere ausgeblendet. Die Suche startet voll
  ausgeklappt, Zweige lassen sich aber während der Suche per Pfeil auf-/zuklappen. Reset stellt
  den vorherigen (Vor-Such-)Expand-State wieder her.
- **Multi-Root** unterstützt; fehlende Parents → Root; Zyklen werden abgefangen.
- **„+ Sub"-Button**: erscheint pro Zeile, sobald `addSubHandler` (Angular) bzw. `addSubUrl`
  gesetzt ist. Mit `addSubWhen` (Predicate) oder `addSubField` (Daten-Flag, vom xiri-go-Builder
  via `TreeAddSubWhen` als `_addSub` geliefert) wird pro Zeile gesteuert, wo er erscheint —
  ohne beides auf allen Zeilen.

```typescript
settings: XiriTableSettings = {
  data: regions,                            // flache Zeilen mit id + parentId
  fields: [
    { id: 'id',       name: 'ID',     format: 'id' },   // format 'id' → in Daten, nicht angezeigt
    { id: 'parentId', name: 'Parent', format: 'id' },
    { id: 'name',     name: 'Region' },
  ],
  tree: { idField: 'id', parentIdField: 'parentId', treeColumn: 'name', persistStateKey: 'regions' },
};
```

### Chips-Format (Status-Tags pro Zelle)

`format: 'chips'` rendert pro Zelle ein Array farbiger Pills. Der Cell-Wert ist `Array<{label: string, color?: XiriColor}>`. Single-Value-Spalten liefern ein 1-elementiges Array (z. B. `[{ label: '45%', color: 'red' }]`).

```typescript
fields: [
  { id: 'state',  name: 'State',         format: 'chips' },
  { id: 'metric', name: 'Battery',       format: 'chips' },
  { id: 'tags',   name: 'Tags',          format: 'chips' },
],
data: [
  { id: 1,
    state:  [ { label: 'Attention',     color: 'warn' } ],
    metric: [ { label: '45%',           color: 'red' } ],
    tags:   [ { label: 'Frontend', color: 'primary' },
              { label: 'Angular',  color: 'emerald' } ] },
]
```

CSS-Klasse pro Chip: `.xiri-chip-display.<color>` (z. B. `.xiri-chip-display.red`). Theme-Farben (`primary`/`accent`/`warn`/…) und Extended-Farben (`red`/`green`/`yellow`/`gray`/…) werden vom Theming bereitgestellt.

**Editierbar (Multi-Select-Chips):** zusätzlich `editable: true` + `editableOptions` (oder `editableOptionsUrl`) auf dem Field — der Inline-Editor öffnet einen Multi-Select. Der Cell-Wert beim Edit-Save ist das Array der ausgewählten Labels. Auch hier ist eine Suche möglich (`editableOptionsSearch` bzw. `editableSearchUrl`, siehe oben).

**Sortierung:** xiri-go liefert für `ChipsField` per Default `sort: false` — der Header ist nicht klickbar, Opt-in per `.WithSort(true)`. Direkt im Frontend definierte Felder sind wie alle anderen per Default sortierbar. Client-seitig wird nach dem Label des **ersten** Chips sortiert (leere Zelle → `''`). Server-Side sortiert die Applikation selbst per SQL — für aggregierte Chips-Spalten existiert dort meist keine gleichnamige Spalte, dann `sort: false` lassen.

**Backend-Pendant in xiri-go:** `b.ChipsField(id, name, accessor)` wo `accessor func(T) []table.Chip` (siehe `xiri-go-expert references/table-builder.md`).

## Server-Side-Pagination — Flow

Wenn `options.serverSide: true`, postet die Tabelle bei jeder Änderung (Sort/Filter/Page) an `settings.url`. Die Pagination-Parameter liegen **flach** neben den Filter-Feldern (nicht verschachtelt) und sind mit `_` geprefixt; `_sort`/`_sortDir` fehlen, solange keine Spalte aktiv sortiert ist, `_search` fehlt bei leerer Suche:

```json
{
  "_page": 0,
  "_pageSize": 50,
  "_sort": "name",
  "_sortDir": "asc",
  "_search": "foo",
  "irgendeinFilterFeld": "wert"
}
```

xiri-go liest genau diese Keys per `table.LoadPaginationParams()` und entfernt sie aus den Filter-Daten.

Erwartete Response:

```typescript
{
  data: any[];
  total: number;
}
```

## Beispiel — voll konfigurierte Tabelle

```typescript
tableSettings: XiriTableSettings = {
  url: '/api/devices',
  options: {
    serverSide: true,
    pagination: true,
    itemsPerPage: 50,
    sort: true,
    search: true,
    saveState: true,
    saveStateId: 'devices-table',
    select: true,
    selectButtons: [
      { text: 'Löschen', type: 'raised', color: 'warn',
        action: 'api', url: '/api/devices/bulk-delete' },
    ],
    editUrl: '/api/devices/inline-edit',
    footer: true,
    buttons: {
      class: 'small',
      buttons: [
        { text: 'Neu', type: 'raised', color: 'primary',
          action: 'dialog', url: '/api/devices/add' },
      ],
    },
  },
  fields: [
    { id: 'id',     name: 'ID',     format: 'number', sticky: true, width: '80px' },
    { id: 'name',   name: 'Name',   search: true, sort: true },
    { id: 'status', name: 'Status', format: 'icon',
      icons: [
        { icon: 'check_circle', color: 'success', hint: 'Aktiv' },
        { icon: 'cancel',       color: 'warn',    hint: 'Inaktiv' },
      ]},
    // Row mit { status: 0, statusHint: 'Aktiv seit 08:12' } zeigt den Row-Hint statt 'Aktiv'
    { id: 'count',  name: 'Anzahl', format: 'number',
      webformat: 'integer', align: 'right', footer: 'sum' },
    { id: 'note',   name: 'Notiz', editable: true, inputType: 'text' },
    { id: 'actions', name: '', format: 'button',
      buttons: [
        { text: '', type: 'icon', icon: 'edit',
          action: 'dialog', url: '/api/devices/edit' },
        { text: '', type: 'icon', icon: 'delete', color: 'warn',
          action: 'dialog', url: '/api/devices/delete' },
      ]},
  ],
};
```

## Export im Browser (`options.clientExport`)

Tabellen mit Inline-`data` (ohne `url`) bekommen mit `clientExport: true` die Buttons „CSV" und „Excel" im Header, rechts neben dem Titel als runde Icon-Buttons (`csv`, `explicit`) wie die Export-Buttons von xiri-go.
Exportiert wird, was der Nutzer sieht: gefiltert, sortiert, alle Seiten; Spalten `buttons`, `icon`, `menu` fallen weg,
`number`-Zellen gehen als Rohzahl hinaus. CSV wie der Go-Export (BOM, `;`, Dezimalzeichen nach `LOCALE_ID`), Text
immer gequotet und mit `'` gegen Formeln geschützt, reine Zahlen wie `-12,50` ohne. Im Excel gibt es keinen
`'`-Präfix, eine Textzelle ist dort nie eine Formel. Excel braucht die optionale peerDependency `write-excel-file`
(lazy geladen); fehlt sie, meldet die Snackbar das. Dateiname: `options.title` bzw. `tabelle`. Tabellen mit `url`
ignorieren die Option, dort exportiert der Server (xiri-go `SetCsv`/`SetExcel`).

## Zeilen umsortieren (`options.reorderUrl`)

Mit `reorderUrl` bekommt die Tabelle vorne eine Ziehgriff-Spalte (`drag_indicator`). Nach dem Drop geht
`POST reorderUrl { id, before, after }` an den Server: `before` ist die `id` der Zeile, vor der die gezogene jetzt
steht (`null` ganz unten), `after` die der Zeile direkt darüber (`null` ganz oben). Danach lädt die Tabelle immer neu, auch nach einem Fehler (dann mit
Snackbar), und zeigt so die Reihenfolge, die die App gespeichert hat. Drop an der alten Stelle schickt nichts.

- Ziehbar nur, wenn die Anzeige die Reihenfolge aller Zeilen ist: keine Spaltensortierung, kein Suchtext, alle Zeilen
  auf einer Seite; nicht bei `serverSide`, Tree-Modus oder statischen `data`. Sonst ist der Griff ausgegraut. Mit
  `reorderUrl` hebt der dritte Klick auf einen Spaltenkopf die Sortierung wieder auf.
- Ein Filter-Formular sperrt nicht. Es zählen nur die sichtbaren Zeilen: unter die letzte abgelegt, ist `before`
  `null`, und `after` sagt, wohin die Zeile gehört (nicht ans Ende der ganzen Liste). `after` ab 0.10.1.
- Jede Zeile braucht eine `id`. Während des Ziehens pausiert ein laufender Poll.
- Lange Listen: `pagination: false` oder eine große `itemsPerPage`.
- Go: `TableBuilder.SetReorderURL(u)`, im Handler `c.Bind(&table.ReorderRequest{})`. Ab xiri-ng 0.10.0.

## `refresh: 'table'` aus Buttons der Tabelle

Kopf-Buttons (`options.buttons`), der Empty-State-Button und die Zeilen-, Bulk-, Inline-Edit- und `saveInput`-Aktionen
werten ihre Antwort genau einmal aus. Die Tabelle stellt sich dafür als `XIRI_TABLE_HOST` bereit (`refreshTable`,
`onTableUpdate`), siehe setup.md; einen `(result)`-Handler braucht es nicht.

- Tabelle mit `url`: neu laden. Läuft gerade ein Load, wird der Reload danach nachgeholt (der laufende Request kann
  vor der Änderung gestartet sein); ein Filterwechsel-Load bedient ihn mit.
- Statische Tabelle (`data` statt `url`): kann sich nicht selbst nachladen → wie `refresh: 'panel'`, also Card oder
  Expansion-Panel mit `url`, Query-Ergebnis mit `url`, sonst die Seite. Für „nur die Zeile ändern“ nach Inline-Edit
  ist `updates` (xiri-go `WithUpdates`) der Weg.
- `table: 'update'` (`id`, `field`, `content`) patcht eine Zelle, auch aus einem Kopf-Button.

## Reload nach Edit (Button außerhalb der Tabelle)

```typescript
@ViewChild(XiriTableComponent) table!: XiriTableComponent;

onButtonResult(res: XiriButtonResult) {
  this.responseHandler.handle(res.result, {
    onTableRefresh: () => this.table.reload(),
    onTableUpdate: (id, field, content) => { /* optimistic UI */ },
  });
}
```

## Auto-Refresh / Polling (`poll`)

Enthält die Tabellen-Daten-Response ein Feld `poll` (Intervall in ms), lädt sich die
Tabelle **selbsttätig** nach diesem Intervall neu (`reload()`) und zeigt im Header
„Auto-Refresh aktiv · nächste in Xs" mit Sekunden-Countdown. Sobald eine Response **kein**
`poll` mehr enthält, stoppt das Polling und der Indikator verschwindet. Gedacht für
laufende Background-Worker — der Zeilenstatus steht in den normalen Spalten.

```json
{ "data": [...], "fields": [...], "poll": 2000 }
```

Rein Backend-gesteuert (xiri-go: `tbl.SetPoll(2000)`); im Frontend ist nichts zu
konfigurieren. Timer werden bei Destroy, Filterwechsel, Fehler und vor jedem Laden sauber
aufgeräumt. Nicht zu verwechseln mit `options.reload` (manueller Reload-Button).
