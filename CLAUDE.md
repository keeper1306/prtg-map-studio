# Map Studio for PRTG (formerly PRTG Map Studio) - notes for Claude

Read this file first in every session. It is short on purpose: Claude Code loads it every time.

## The archive: docs/HISTORY.md

`docs/HISTORY.md` (about 190 KB) holds the long notes: what was measured on the real PRTG, and one
section per release since 1.5.x, newest first, each headed with its version, e.g. `(1.15.7, 2026-11-19)`.
It is not loaded automatically. Don't read it whole: search it (`grep -n`) for a version number, an
object type, a function name or a map number, then read only that section.

Search it **before**:
- changing an object type or a function: what was decided for it, measured, and left unchecked;
- trying something on the real PRTG: it may already have been measured (tags, preview endpoint,
  what PRTG does to HTML Before, the hover preview, the new UI);
- proposing an idea: it may have been tried and undone, or rejected by the owner;
- answering when the owner mentions an earlier version, a map number or "what we did with ...".

If this file and the archive disagree, this file wins: the archive keeps old rules as they were.

After every release, add a short section at the top of the archive's release notes (what changed, what
was checked, what was not checked on the real PRTG). Change this file only when a rule, a decision, a
solved problem or the pending list changes.

Claude commits and pushes every new version to GitHub itself (how: sections 3 and 7). The one limit is
on what goes *inside* the files: **this repository is public**, and its ZIP (the update notice's Download)
is what users get, this file included. So never write server addresses, domain names, host names, IP
addresses, people's names, customer names, passwords or tokens into any file here. Write "the owner's lab PRTG", "the lab VM" or
"a shared lab server" instead, and ask the owner when a real value is needed.

The owner is not technical. Explain things in plain words, give step-by-step instructions when they
must do something themselves, and avoid asking them to run git or copy files.

## 1. What it is and what it is for

PRTG Map Studio is a Chrome extension (Manifest V3) that designs PRTG maps and builds PRTG map objects:
tables, gauges, graphs, donuts, sunbursts, status counts, icons, tiles, Industrial (OT) objects, fence,
line, map directory, link styles, plus layouts, backgrounds, banners, frames and connectors. It connects
to a PRTG server the user is signed in to, pushes the design into a map, and can undo a push.

The owner uses it to build impressive maps for demos with PRTG customers. So what matters most is that
maps look good and work on the real PRTG (classic View Map, Map Designer, hover preview), not only in
the builder.

## 2. How the code is organised

```
extension/            the extension itself; no build step, no dependencies
  manifest.json       version number lives here (and only here)
  background.js       opens app.html when the toolbar icon is clicked
  app.html            the whole page and its CSS; loads js/ in number order with defer
  preview-sandbox.html  manifest "sandbox" page: draws PRTG's preview answers (which carry inline scripts)
  js/01-config.js     CFG, the changelog (CFG.changelog), the refresh bar, the update notice (MSUPD)
  js/02-tabs.js       TABS
  js/03-linkstyle.js  connector line looks (LKDEF)
  js/04-page.js       label/button tool, folding sections, preview; DASHAPI/OBJAPI placeholders
  js/05-info.js       the "i" notes
  js/06-dashboard.js  Map designer: canvas, layouts, backgrounds, connectors; fills DASHAPI
  js/07-push.js       connect, push, Undo, existing maps, background picture, feedback; PUSHAPI
  js/08-library.js    "Your objects", install script, ZIP; LIBAPI
  js/09-objects.js    Object builder (no tab since 1.34.0): every object type, looks, packs; fills OBJAPI
  js/10-dashtabs.js   Map / Design / Push tabs
  js/11-start.js      buildPresets(); render();  (must stay last)
  icons/, img/        PNGs
tools/darklook.js     writes the dark look’s colours into app.html from the light list (node tools/darklook.js)
tests/                stand-in PRTG server (mock-prtg.py) + Playwright checks (run-tests.js); not shipped logic
dashboards/mockups/   generator for the three "mockup" dashboard objects (node gen.js <out>)
.github/ISSUE_TEMPLATE/  problem.yml and idea.yml (the in-tool Feedback button fills them)
docs/HISTORY.md       long notes, measurements and release details
```

The js files are plain scripts sharing one global scope (no modules). A top-level function can only be
used after its file has run, so keep the load order. `CFG.version` is read from `manifest.json` at startup.

Two kinds of output, and why both exist:
- **Map items** (labels, frames, banners, lines, backgrounds, connectors) are pushed as PRTG Custom HTML
  items. No install needed, but PRTG strips `<script>` from an item's HTML Before (it shows as text).
- **Object files** (`.htm` in PRTG's `webroot\mapobjects`) get PRTG's tags (`<#...>`, `<@...>`), so they
  show live status and can carry scripts. They must be installed on the PRTG server first.

## 3. Installing and testing on the lab PRTG (VM 102)

The lab VM runs PRTG and Chrome. Paths there:
- Extension folder Chrome loads: `C:\Users\Administrator\Desktop\PRTG Map Studio\extension` (not a git repo).
- PRTG: `C:\Program Files (x86)\PRTG Network Monitor` (`webroot\mapobjects` for object files,
  `webroot\images` for pictures, `Custom Sensors\EXE` and `EXEXML` for test sensors, `lookups` read only).
- Claude Code runs on this VM itself, with a real shell: it can run git and the tests here and copy files
  straight into the extension folder and `webroot\mapobjects`.
- The git clone is `C:\Users\Administrator\Documents\prtg-map-studio`, on `connectors` (brought up to date
  on 2026-11-26). Run `git fetch origin` before starting work; another session may have pushed meanwhile.
- The old `app.js` is still in the extension folder, unused. Ask the owner before deleting it.

**Releasing a change to the extension** (done directly, no pull request, no asking first):
1. Bump `"version"` in `extension/manifest.json` (rules in section 7).
2. Add a changelog entry at the start of `CFG.changelog` in `js/01-config.js`: one string, newest first,
   `'1.15.8: What changed. 1.15.7: ...'`. Apostrophes as `\u2019`; write it with Node or an editor
   (GNU `sed` turns `\u2019` into the real character).
3. Run the tests (below). Commit, push `connectors`, then `git push origin connectors:main`.
4. Copy every changed file into the VM's extension folder and confirm each is byte-identical by hash.
   Then tell the owner: **refreshing the Map Studio tab is all they need**. Only a change to
   `background.js` or to the manifest beyond its version needs a reload in `chrome://extensions`; say so.

**Installing object files**: Map Studio's install script (PowerShell, run as administrator on the PRTG
server) or the ZIP copied by hand into `webroot\mapobjects`. Chrome cannot write into Program Files, which
is why it is a script. New and changed files show in the Map Designer without restarting PRTG.
Claude may write object files into `webroot\mapobjects` directly (owner's rule): never delete or replace
anything PRTG itself put there, keep a copy of a Map Studio file before replacing it, and read every
written file back and compare it byte for byte.

**Tests** (needs Node.js 22+, Python 3, Playwright's Chromium; installed on the VM):
```
cd tests
npm install
npx playwright install chromium
node run-tests.js
```
About 5 seconds; every check must say PASS. Run them after any change to push, Undo, storage, the load
order or the files in `extension/js/`. If a port is taken, an old `mock-prtg.py` is still running.
For changes to object builders, also check that every other object file is byte-identical to the
previous version (how: `docs/HISTORY.md`, 1.15.2 section, "How the files were checked").

**On the real PRTG**: the stand-in server proves nothing about PRTG itself. Say plainly what was not
checked on the real PRTG (classic View Map, Map Designer canvas, hover preview, new UI, public map link).
Throwaway test maps on the lab PRTG: 2231 (default table, four items), 2252 (quotes), 2241 (machine state).
Claude never types the owner's PRTG username, passhash or password; use the tab where they are signed in.

## 4. Technical decisions and why

- **No build step, plain scripts, numbered files.** The owner can't maintain a toolchain; `app.js` was
  split into regions at 1.5.44-1.5.53 without changing a character.
- **Map Studio's page has a dark and a light look** (1.35.0, dark by default, the switch next to Feedback). Every colour in app.html's
  stylesheet is a name in one list (`--bg-`/`--fg-`/`--bd-`/`--sh-` + the colour) with a dark value in the `html[data-theme="dark"]`
  block: a new colour needs both. The canvas (`#dcanvas`) stays light in both: it is the PRTG map (the start card over it is dark since 1.38.1). Since 1.36.0 the page font is
  Roboto Condensed 400 and the Design tiles have coloured pictures (`CI` in 10-dashtabs.js); the canvas keeps Roboto 300.
  Since 1.37.0 the dark values come from a small palette at the top of the dark block (`--ms-text`, `--ms-muted`, `--ms-icon`,
  `--ms-accent`, `--ms-border`, `--ms-disabled` ...), written by `tools/darklook.js`: run it after adding a colour, don't edit the
  block by hand. The dark look fades nothing with opacity (disabled = `--ms-disabled`). Since 1.38.0 the palette has light values
  too, and the page's controls share one look in both (app.html's last section: default, under the mouse, on, disabled, delete).
- **Status colours are always PRTG's own** (up `#B8C419`, warning `#F5C500`, down `#E30613`, unusual
  `#F59C00`, paused `#477EC0`, unknown `#878787`). A look never changes them; only the Colors menu does.
  New objects start in the Corporate blue look.
- **Object files draw something without a script** (status from PRTG's tags, coloured by CSS from a
  class with Map Studio's own `prefix`), because PRTG's designer and hover preview may not run the
  script fully. View Map then refines the drawing with the script.
- **Every line of an object file stays under 900 characters.** A line of ~5000 makes PRTG fill in
  none of the file's tags.
- **Quotes go to PRTG as `&quot;`** (`qfix` in 07-push.js): PRTG turns every raw `"` in HTML Before into `'`.
- **API calls send `X-Requested-With: XMLHttpRequest`**: without it PRTG answers 401. With the browser's sign-in, POSTs also
  need the `anti-csrf-token` header; PRTG 26.4 has the token only on `/welcome.htm` (no longer `/index.htm`) (1.15.9).
- **Files in `webroot\javascript\mapstudio\` are public and cached a day** (no sign-in needed); a map's `maponly.htm` is resent
  on every refresh. Shared object code belongs in the first, not copied into every object file (measured 1.15.9).
- **The hover preview cuts tables to 5 rows** (`count=5`); objects that count sensors fetch the full list
  when inside `.previewloading`. The Gauge fetches every channel when its main channel is not among the 5 (1.32.1).
- **Gauges work only on sensors** (1.8.1): only a sensor has one value against a range. Status counts
  and donuts cover groups and devices.
- **The default table works on probe, group, device and sensor** with CSS only, so it shows in the
  designer too. It is Fixed by default and its height follows the rows; text is never below 12 px.
- **Graphs: one starting point, no template lists** for graphs, gauges, sunbursts, tiles, Industrial:
  the templates only repeated the objects' own choices. The owner wants the tool simple.
- **New versions arrive with a tab refresh**, not a self-reload: an extension that reloads itself never
  came back in testing.
- **Update notice** reads `manifest.json` on `main` from raw.githubusercontent.com and only shows a button
  when the first or middle number goes up.
- **The sync record and push history are keyed by the exact server address.**
- **Line endings are LF**, no `.gitattributes`; git on the VM uses `core.autocrlf=false`, or hashes won't match.

## 5. Problems already solved - don't repeat them

- Two Link style items on one map froze Chrome (observers redrawing each other). Fixed with a `dead`
  flag and ignoring Map Studio's own nodes (1.5.83). Any script that watches `#mapsvg` must do the same.
- PRTG replaces the whole map view about every 30 s, which restarted SMIL animations. One clock on
  `window.top` (`msClock`) keeps them running (1.5.81). Scripts must expect to run again on every refresh.
- PRTG renames `.prtg-plugin` to `.prtg-plugin-initialized`: select `[class*="prtg-plugin"]`.
- PRTG's table cell padding beats the look's rules: the look's padding needs `!important`.
- PRTG's stylesheet already styles classes like `sensg`: put states in Map Studio's own prefixed class.
- The floating bar showed above the Connect window: hidden while `#prtgpop.gate` is open (1.15.5).
- Names froze after "Add to this list": only freeze a name the user really edited (1.5.77).
- Picking the Wall display look (text 18) must scale the object's size too (`lookSet`).
- Writing a file to the VM through the bridge with a reused staged path can write a stale copy:
  stage under a fresh name, then read back and compare.
- PRTG's Map Designer (canvas and hover preview) loads objects through jQuery, whose htmlPrefilter turns `<x ... />` into
  `<x ...></x>` inside scripts too: a comparison like `a<b` followed later by a self-closing SVG tag in a string is read as one
  tag (1.15.8, Industrial lines). PRTG removes a space after `<` when it serves a file, so turn the comparison round (`b>a`).
  Check with `experiments/self-styling/tools/jqsim.js`. In the hover preview PRTG's box is 233 wide and at most 200 high.
- Another session may have released meanwhile (1.15.4 was taken twice): `git fetch` before bumping.
- PRTG's View Map (26.4) loads the map's page again every 30 to 60 s, the new page first, the old one removed a moment later: the
  old page's timers, calls and the buttons of a bar it put on the top page stop working. A new run takes over once the old page
  has no window (`takeOver` in `common/tail.js`, 1.21.0). Anything that runs on after a click must expect this.
- Undone on purpose, don't redo unasked: the Any gauge as default (1.5.111, owner said it "messed up"
  something, never said what - ask first), gauges on probes/groups (1.7.0/1.8.0), forcing the PRTG UI
  colour set, Looks for tiles and traffic lights (mockup rejected), graph toplists (1.8.5).
- Rewriting git history to remove old internal details was offered and declined (it breaks every clone).

## 6. Pending work

**Chrome Web Store (2.0.0, 2026-12-04):** renamed Map Studio for PRTG; store texts in docs/STORE.md, policy in PRIVACY.md. Submitted for review by the owner
on 2026-12-05 (store pictures made from the owner's screenshots, private details blurred; not in the repo). Next, after publishing: ChatGPT's review of 2026-12-04 (docs/HISTORY.md 2.0.0). Store copies update only by a new ZIP upload.

**Owner's second list of 2026-12-01: all done (1.21.0 to 1.25.0).** (Planned in five steps, each its own release tested on the lab PRTG; ask before starting each
of steps 2 to 5). The owner accepted all suggested answers:
1. Done in 1.21.0: the gear bar saves every change for everyone by itself (1 s after the last change), no Save menu, Undo (back
   to when the bar was opened), Public links a switch of its own (since 1.33.1 the checkbox "Show the gear on public links"); visitors of a public link change only their own screen.
   Start over and "Only on this browser" are gone (offer Start over back if the owner misses it).
2. Done in 1.22.0 (1.22.1: the device tree in its own column right of the canvas, Devices button folds it; the owner's choice,
   keeping the tree's format). Map Studio's Design step like the owner's screenshot: tiles for the 15 objects (Fence and Line two tiles), Background and a new
   Native PRTG Objects tile; Frame, Connector and the PRTG Server Objects section removed; the device tree always shown under the
   tiles (search; drag an entry onto an object, or select the object and click the entry); an object's gear on the canvas opens
   the same floating bar as in PRTG, and the left side shows no settings. Decided: Layouts stop drawing frames around cells;
   canvases saved earlier still show and push their old frames and connectors (like Label and Button in 1.17.1). Without the
   Connector, lines between objects are drawn in PRTG's Map Designer and styled by the Link style.
3. Done in 1.23.0. Native PRTG Objects: PRTG's own object files only (not the older Object builder files), in PRTG's categories; they get their
   device from the tree and have only their device and size (no gear).
4. Done in 1.24.0. Link style: text in the middle of each line (No text, Pill, Filled, Text only, as Map Studio's connector labels), each line
   its own text, set by clicking the line with the Link style's bar open. First measure how a PRTG line can be recognised (by the
   two items it joins): today the Link style sees only each line's ends.
5. Done in 1.25.0. Background as an object: invisible on the map like Link style, its bar sets the map's own background in PRTG (colour, the
   looks' backgrounds, a picture; the full picture editor later) through the Map settings form Map Studio uses since 1.5.93. Only
   for someone signed in who may change map settings; not on public links. First measure on a new throwaway map (deleted
   afterwards) whether this works from inside the map and whether PRTG shows a new picture without reloading.

**Owner's list of 2026-12-01: all done (A, B 1.18.1, D 1.19.0, E 1.20.0).** Make every PRTG object work well in PRTG itself; Map Studio waits meanwhile.
- A. Measured (done, 2026-12-01; test map 2292 "Map Studio test - all objects (safe to delete)", all 15 objects; notes in
  `docs/HISTORY.md`, "PRTG objects measured in PRTG"). What fails and why:
  (1) an object newly dropped in PRTG's Map Designer arrives without its scripts (0 scripts in it, `__mst` never set), so it shows
  its no-script stand-in until PRTG draws it again (resize, reload). Objects already on the map run when the designer loads;
  (2) two gears open two bars, and bars near the top cover PRTG's tabs; (3) after switching to the Map Designer tab the open bar
  stays floating over the designer, also after PRTG's refresh: the designer has an element with the same id, so `liveRoot()`
  still finds "its" object; (4) the object list's preview uses what is selected in the device tree (Root by default): Gauge,
  Industrial, Tile and Fence say "Incompatible object type" (Fence also 0x0); Map directory (0 px high) and Shape (4 px) get no
  height there; Graph on a group draws a 65 px strip; Donut, Geo map, Icon, Link style, Status counts, Sunburst, Table are fine;
  (5) PRTG's "Incompatible" text is a plain text node at the top of the object, before our card; (6) gauge looks: Map Studio's
  own `nativeCss` paints the dial card white (`background:#ffffff !important`) unless the gauge's dial background `nbg` is
  'look'; the template's default is not, so every look keeps a white card (Map Studio's builder does the same).
- B. Done in 1.18.1 (all six checked on the lab PRTG): a watcher in every code file starts objects PRTG's Map Designer drops
  without scripts (`data-mst`, `data-mst-src` on each root; `WATCH` in tools/build.js); one bar at a time (`host.__close`); bars
  kept below the map's own area top (`areaTop`); a bar closes when its object is no longer where it was opened (`placeOf`:
  map, designer, preview); PRTG's Incompatible text replaced by our note inside the object (`incompatNote` in tail.js); a size in
  PRTG's preview for every type (`previewTall`); the gauge starts with `nbg:'look'`. Left for later: sample data in the preview
  on a target of the wrong kind (each type's runtime would need it).
- C. (merged into B6.)
- D. Done in 1.19.0: one bar order on every object (Looks, Colors, the object's own menu, Title where there is one; below
  Font, Text, Title, Corners, Fixed | Flexible). Text, Shape, Map directory and Fence carry Map Studio's looks (15 since 1.28.0; `__LOOKS__` from
  types/looks13.json, `common/looks.js`); an object with no look chosen keeps its old colours. Text: kinds in its Text menu, the 12
  old styles gone, Fixed | Flexible = Fit. Map directory: a look writes its colours into the settings, and Map Studio's own
  editor keeps them (`f.colors`, `f.look` in 09). Fence: a look sets only the words' font (colours are the sensor's state), kept by
  Map Studio too. Table: Title after its own menus. Left as they are: Geo map and Link style (no looks in Map Studio).
- E. Done in 1.20.0: the gear shows in PRTG's Map Designer (not in its preview). Measured before: moving an item sends only
  `top,left`; the Properties panel's Save sends every field, HTML Before included, from the copy it read when the item was selected.
  So after Save for everyone in the designer, `designerPanel` (save.js) writes the new HTML Before into `#prob_htmlbefore` when
  the panel shows that item (matched by `prob_top`/`prob_left`); checked: the panel's Save then keeps the look. PRTG lays
  `.map_object_overlay` (z-index 99999) over every designer item, so the gear is at z-index 100000. No size outline there.
  Left: someone else with the same item selected in another browser can still overwrite it (last save wins).

**Done in 1.16.0: one object per type** (approved 2026-12-01). The PRTG objects (`map-studio-object-<type>.htm`, sources in
`experiments/self-styling/`, copied into `extension/templates/` by `tools/build.js`, which must be run again after changing the
shared code or a builder) are added in the Map designer, styled with their own bar docked in the side panel, published with
their look in HTML Before (`mst-cfg`); Review warns about a look saved with the gear; Setup (Map step) says what is installed and
makes one install script. Owner's decisions: last save wins, with that warning; PRTG's own rights decide who may Save for
everyone; frames hold items only when asked. Left out on purpose: the device gauge, PRTG's own picture graph, icons and
classic sunburst, the Geo map's legend size (the owner confirmed on 2026-12-03: these are PRTG's own, in Native PRTG Objects).
Since 1.34.0 the camera is a Tile kind (only that: the owner did not want a Camera tile of its own, removed in 1.36.2; not
Industrial either), and the Object builder tab is gone (its code stays:
OBJAPI and LIBAPI are used elsewhere). Details: `docs/HISTORY.md`, "One object per type" and the phases before it.
Since 1.17.0 Text and Shape are such objects too (no PRTG data, no target); since 1.17.1 they replace the pasted-HTML Label,
Button, Banner and Shape tiles (their code stays for older canvases). Since 1.33.0 a Text's words can be typed on the PRTG map too
(double-click, View Map only; through its bar), and a Shape added in Map Studio starts as the left arrow (the file's own default stays
the rounded rectangle, so shapes already on maps do not change). Since 1.18.0 the fence/line and map directory files have a
gear too (same file names; their settings stay in `msf-cfg`/`msd-cfg`, the shared code's `CFGCLS`; built by `tools/own.js`).
Not objects: Frame (could be, like Text), Connector (PRTG's own link). Background is an object since 1.25.0 (it changes the map
setting itself).
Ideas left for later (from the owner's ChatGPT review, `gui-review-2026-11-30` on the Desktop): an edit mode showing every gear
on the PRTG map, a visible way to the Link style, one screen without steps. Ask before starting.
Done in 1.40.0 (owner's ideas of 2026-12-03): the user button in the header, the bell for updates, and the GIF object (its own tile;
a web address, or a file of at most 150 KB kept in the map item's settings). Not yet checked on the real PRTG: `docs/HISTORY.md` 1.40.0.

Agreed order of the OT plan (ask before starting each):
1. Done in 1.41.0: "Last updated" on Tile and Industrial objects (a checkbox in the gear).
2. OT symbols for the Status icon (PLC, RTU, HMI, SCADA server, industrial switch, gateway, robot, CNC,
   cabinet, firewall, engineering workstation; own drawings).
3. Pipe flow direction on Line, instrument symbols on Process value. (Geo map markers: not doable.)

Pictures from `webroot\images` with a server-side script ("option B"): PRTG serves files from
`webroot\images` (seen at `/images/<file>`) but not from `webroot\mapobjects`. Today a map background
picture is uploaded through PRTG's own Map settings (1.5.93). Parked by the owner on 2026-11-26 ("not
needed now"): the Map settings upload is enough. Don't start it unasked.

Self-styling objects (sources in `experiments/self-styling/`, see its README; copied into `extension/templates/` since phase 2): table, graph, gauge,
donut, status counts, tile, Industrial, icon, sunburst, Geo map, Link style (invisible on the map; outline and gear under the
mouse; its picture only in the Map Designer). A gear opens a floating bar on the map; the look is saved in the item's
HTML Before (`editmapobject`) or in this browser; public links get the gear only if allowed; an 8-handle outline resizes the
item. The new types carry Map Studio's own builder code (copied from 09-objects.js at build time, checked byte for byte), so
`tools/build.js` must be run again after a change to those builders. All eleven checked on the lab PRTG (map 2254, notes in
`docs/HISTORY.md`, "Self-styling test objects" and "Self-styling Geo map and Link style"); not checked: public links on the
real PRTG, the new UI. Since 1.20.0 the gear also shows in PRTG's Map Designer (see E above). Still open: moving the item. Each item keys its CSS on its own id (`scopeCss` in `common/kit.js`), so two copies of one
file on a map keep their own looks.

**Owner’s dark-look review (2026-12-03)**, three releases agreed (`docs/HISTORY.md` 1.37.0); ask before each of 2 and 3:
1. Done in 1.37.0: contrast and palette (`--ms-*`), no purple-blue, nothing faded, header "PRTG Map" over a cyan "Studio".
2. Done in 1.38.0: one button look, the 1-2-3 steps as plain tabs, the zoom bar with - and +, calmer greens, Connect's contrast.
3. Spacing and text sizes on a 4 px grid: dropped by the owner ("Forget about step 3", 2026-12-03). Don’t start it unasked.
   Done instead in 1.38.1: the "Start your map" card is dark in the dark look (only the canvas itself stays light).
   1.39.0: the Map step like the owner’s mockup; the "Map designer" title row is hidden (`#mDash` stays for the code).

**UI reviews of 2026-12-02** (ChatGPT's second review and Claude's, `docs/HISTORY.md` 1.30.0): three releases, all done (1.30.0,
1.31.0, 1.31.1 typing in a Text object, 1.32.0). Owner's answers: a template usually goes to a new map but must be possible on the open map; Load keeps the canvas
objects; the owner does not use the Object builder (its tab removed in 1.34.0); objects waiting for a sensor show sample data,
not a "Choose a sensor" card. Instead of invented sample data, 1.32.0 starts sensor objects on a stand-in that has a reading
(measured: the empty ones were a stand-in with no reading). Later: measure why objects on a loaded map show empty. The Gauge
blank on Core Health was the 5-row preview missing the main channel (fixed 1.32.1). Left as they are: the Table bar's first level, Public links.

Offered, no answer yet:
- From the dashboard mockups review (2026-12-01, `docs/HISTORY.md` 1.26.0): (the dashed limit line on Graph and a search over the Design tiles done in 1.41.0) a chart of several
  sensors on one time axis; maybe later a machine state
  timeline and bars inside table cells; a look matching the mockups. Advised against: event list, phone alarm cards, header pickers.
  Done from that list: the tile grid in Status counts (1.26.0, the owner's choice: in Status counts, not a new object), the Tile
  target line and top-N Graph bars (1.27.0), the mockups' looks Dashboard light and Dashboard dark (1.28.0). Correction: a chart of
  several sensors exists (Graph "All in one chart"); missing there only two units in one chart and a forecast.
- Templates for scenarios (1.29.0, in the Layouts panel; owner's request): six done (NOC wallboard, Network sunburst, Server and
  virtualization, Data center environment, Process overview (OT), Andon board). Agreed: a second round from the remaining mockups
  later; ask before starting it.
- Refuse http:// connections except localhost, drop `http://*/*` from the manifest (needs a reload),
  decide about the camera tile's http:// address.
- Build the six "PRTG update test maps" in PRTG and record a "before" list of files with hashes.
- Machine state in the floating bar; a fault channel on other symbols.
- The bar covering the preview at 1280 x 720 ("not now").
- GitHub Releases with a ZIP (would also count downloads).
- Group status colours on Map directory wall buttons; "add the directory to all maps".
- Brand `.htm` files not yet in the builder (Radial gauge, Section backdrop, Text box, Weather widget;
  the NetFlow, SNMP Trap and Syslog ones hold placeholder credentials and are not ready). Not in the repo.

Known issue (left on purpose): connecting to the same PRTG through two addresses (classic and new UI)
makes Map Studio see two servers; Review shows pushed items as new and Undo is not offered.

## 7. Working rules

- Work on the `connectors` branch. Release by pushing `connectors`, then `git push origin connectors:main`.
  Never merge into an old local `main`. GitHub prints "Bypassed rule violations ... must be made through a
  pull request" for `main`: expected.
- Commit as keeper1306 (`keeper1306@users.noreply.github.com`). End every commit message with
  `Co-Authored-By: Claude <model actually running> <noreply@anthropic.com>`.
- Version numbers: the **last** part for a fix or small touch; the **middle** part (new line at `.0`) for
  something new the owner would tell people about, which is also what makes the update notice appear;
  **2.0** is kept for the first public release.
- Don't guess: check, or say "I have not verified this". Ask for access instead of working around it.
- Measure cost, not only speed (API calls per refresh, file size).
- Ask for every permission the session needs at the start, in one go (folders on the VM, GitHub,
  the browser tab signed in to the lab PRTG), then say in one line what was granted.
- Keep changes small and byte-identical elsewhere: when one object type changes, the other object files
  must not.

## 8. Open questions for the owner

Answered: Claude Code runs on VM 102 itself (section 3); the self-styling sources are in
`experiments/self-styling/`; Chrome loads the extension unpacked from the Desktop folder (checked in
Chrome's profile, 2026-11-26); pictures "option B" is parked (section 6); `CONTRIBUTING.md`'s pull request
rules are for outside contributors only, and this project's own releases stay direct (2026-11-26).
For demos the owner picked all four groups as equally important: tables; gauges and graphs (with donuts
and sunbursts); tiles and status counts; Industrial (OT). No order among them, and no maps named yet.

None open right now. Add new questions here.
