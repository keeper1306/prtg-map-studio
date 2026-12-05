# PRTG Map Studio - archive of session notes

This is the archive. The rules and current state are in `CLAUDE.md` at the root of the repository; when
they disagree, `CLAUDE.md` wins. Everything below is the old `CLAUDE.md` as it was at 1.15.7, kept
unchanged: its "Rules" and "Start of every session" sections may be out of date. Search this file for a
version, object type, function or map number and read only that section. New release notes go right
below this paragraph, newest first.

---

# PRTG Map Studio – notes for Claude

A browser extension (Manifest V3) that builds and pushes PRTG map objects and dashboards.
Last updated at version 1.15.7 (2026-11-19). **Read "Start of every session" first.**

The owner is not technical. Explain things in plain words and give step-by-step instructions
when they need to do something themselves.

## Where things live

- GitHub: `keeper1306/prtg-map-studio`. Work on the `connectors` branch, then fast-forward
  `main` to it with `git push origin connectors:main`. Never merge into an old local `main`.
- GitHub is the master copy. Sessions without a shell on the VM (the bridge only reads and writes files) work in their own
  clone of GitHub and write releases straight into the extension folder below.
- Repo on the VM: `C:\Users\Administrator\Documents\prtg-map-studio`. **Stale - do not copy from it.** Found 2026-11-12: its
  git stopped at 1.5.53 (`54bf5cb`, 3 Nov), 72 commits behind; later sessions committed elsewhere and dropped a few files in by
  hand, so its working tree is a mix (13 files at 1.5.53, including `app.html`; 9 newer files missing). Nothing in it exists only
  there (every file checked against GitHub's history; `tests\package-lock.json` is npm's, untracked). To use it again:
  `git fetch origin`, `git checkout connectors`, `git reset --hard origin/connectors`. The owner chose not to bother; nothing loads it.
- Extension folder the browser runs: `C:\Users\Administrator\Desktop\PRTG Map Studio\extension`.
  It is not a git repo. Normally `app.html`, `manifest.json` and the files in `js\` change there. Its code was hash-checked
  identical to GitHub on 2026-11-12; its four `icons\` and two `img\` PNGs differ in bytes but are pixel-identical (re-encoded).
  It still holds the old, unused `app.js` until the owner agrees to delete it.
- The tool always runs as a chrome-extension page (`background.js` opens `app.html`, which is the
  only thing that loads the scripts). The comment at the top of `js/01-config.js` about being
  "loaded into a PRTG tab" is outdated.
- PRTG install folder (Claude may add object files to `webroot\mapobjects`, see rule 8): `C:\Program Files (x86)\PRTG Network Monitor`
  (`webroot`, `themes`, `frontend`, `Custom Sensors`, `lookups`, ...).

## Code layout (app.js was split at 1.5.44 to 1.5.53)

The code is in `extension/js/`, one region per file, loaded by `app.html` with `defer` in the
order of the numbers (no modules, no build step). Plain scripts share one global scope, so the
regions still talk through the same names (`CFG`, `DASHAPI`, `window.PUSHAPI`, ...), page events
and element ids as before. Keep the order: a top-level function is only usable after its file ran.

| File | Region | What it is |
|---|---|---|
| `01-config.js` | (timer stopper) + `config` | `CFG`, the changelog |
| `02-tabs.js` | `tabs` | `TABS` |
| `03-linkstyle.js` | `linkstyle` | Connector line looks, `LKDEF` |
| `04-page.js` | `page` | label and button tool, folding sections, preview; `DASHAPI`/`OBJAPI` placeholders, `SECAPI`, `PMRES` |
| `05-info.js` | `info` | the "i" notes, `INFOAPI` |
| `06-dashboard.js` | `dashboard` | Map designer; fills `DASHAPI`, `PMSSETS` |
| `07-push.js` | `push` | connect, push, Undo, existing maps; `PUSHAPI`, `EXAPI`, `PRTGSTATE` |
| `08-library.js` | `library` | Your objects, install script; `LIBAPI` |
| `09-objects.js` | `objects` | Object builder; fills `OBJAPI` |
| `10-dashtabs.js` | `dashtabs` | Map / Design / Push tabs |
| `11-start.js` | (none) | `buildPresets(); render();` (must stay last) |

Each region was moved without changing a character. Joined in load order, the files equal the
1.5.43 `app.js` apart from the ten new changelog entries and the two `linkstyle` marker lines.
How it was done, stage by stage:

- Stage 1 (1.5.44): timer stopper + `config` → `js/01-config.js`. Done; the owner said to go on.
- Stage 2 (1.5.45): `tabs` → `js/02-tabs.js` (it starts with the blank line that followed
  config). Done; the owner said to go on.
- Stage 3 (1.5.46): `dashtabs` → `js/10-dashtabs.js` and the last two lines → `js/11-start.js`
  (no final line break, as before). Both load after `app.js`. Done; the owner said to go on.
- Stage 4 (1.5.47): the unnamed link-style block → `js/03-linkstyle.js`, now wrapped in
  `@region: linkstyle` / `@endregion: linkstyle` (the only added lines). Done; the owner said to
  go on. All 116 line-look drawings were checked identical to 1.5.46.
- Stage 5 (1.5.48): `page` → `js/04-page.js`. Done; the owner said to go on. The code built
  for every label and button preset (65 outputs) was checked identical to 1.5.47.
- Stage 6 (1.5.49): `info` → `js/05-info.js`. Done; the owner said to go on. The 25 notes
  icons, their texts and a hover were checked identical to 1.5.48.
- Stage 7 (1.5.50): `objects` → `js/09-objects.js` (it starts with the two blank lines that
  followed library), loaded straight after `app.js`. Done; the owner said to go on. The
  object file of each of the 10 object types (default settings) was checked identical to 1.5.49.
- Stage 8 (1.5.51): `library` → `js/08-library.js`, loaded straight after `app.js`. Done; the
  owner said to go on. Save/load (with the 60-file limit), parseHead, the install script and the
  zip's size were checked identical to 1.5.50.
- Stage 9 (1.5.52): `push` → `js/07-push.js`, loaded straight after `app.js`. Done; the owner
  said to go on.
- Stage 10 (1.5.53): what was left of `app.js` (dashboard) renamed to `js/06-dashboard.js`;
  `app.js` is gone. Done; waiting for the owner's test.
- Regions were only taken from the front or the back of what was left, so the order never changed.
- Checks at every stage: (1) join the files in `app.html`'s order and compare with the previous
  version: only the new changelog entry may differ; (2) `tests/run-tests.js`; (3) the list of
  window names the page creates (102 at 1.5.43) and `CFG` must be unchanged; plus a comparison
  with the previous version of the region that moved (looks, presets, notes, object files,
  library).
- Not verified on the real PRTG: every stage was only run against the stand-in server; the owner
  tests each version by hand.

## Rules

1. Don't guess. Check, or say "I have not verified this".
2. Ask for access instead of working around it.
3. Never type the owner's PRTG username, passhash or password.
4. After every change, update both GitHub and the VM extension folder:
   - Bump `"version"` in `extension/manifest.json`. Which part (the owner set this rule on 2026-11-12, after asking what
     1.5.104 meant): the **last** part for a fix or a small touch; the **middle** part, starting a new line at `.0`, for
     something new the owner would tell someone about (a new object type, a new way of working) - this is what the project did
     at 1.1.0 "new Link style object" and 1.2.0 "lines are now connectors", and then stopped doing, which is how the 1.5 line
     came to hold 105 entries including the Industrial object, packs, the background picture editor and the `app.js` split;
     **2.0** is saved for the first public release. Nothing technical forces this: Chrome allows up to 65535 per part.
   - Add a changelog entry at the start of `CFG.changelog` in `extension/js/01-config.js`
     (it was in `app.js` before 1.5.44). It is one
     string, newest first, in the form `'1.5.41: What changed. 1.5.40: ...'`. Write apostrophes
     as `\u2019`, like the existing entries do (GNU `sed` turns `\u2019` into a real \u2019 character,
     so add the entry with Node or an editor, and check it). (`CFG.version` in the config says `1.4.2`, but
     line ~98 of `js/01-config.js` replaces it with the manifest's version at startup, so only the
     manifest needs bumping.)
   - Commit, push `connectors`, then push `connectors:main`. The owner wants this done directly,
     without pull requests or asking first. GitHub prints "Bypassed rule violations ... Changes
     must be made through a pull request" for `main`; that is expected.
   - Write every changed file (`manifest.json`, `app.html`, `background.js`, `js\*.js`) from the session's own GitHub clone into
     the extension folder, read each back and confirm it is byte-identical by hash. Then tell the owner it is ready: **a refresh of
     the Map Studio tab is all they need** (see 1.6.1). Only a change to `background.js` or to the manifest beyond its version
     needs a real reload (`chrome://extensions`, the reload arrow) - say so when that happens. The owner hates manual steps:
     don't ask them to run git or copy anything.
   - Only for a session with a real shell on the VM, and only after the Documents repo has been reset to `origin/connectors`
     (it is stale, see "Where things live"): this copies and hash-checks in one go and prints
     SAME or DIFFERENT for each file (every line must say SAME):
     ```powershell
     $src = "C:\Users\Administrator\Documents\prtg-map-studio\extension"
     $dst = "C:\Users\Administrator\Desktop\PRTG Map Studio\extension"
     New-Item -ItemType Directory -Force "$dst\js" | Out-Null
     Copy-Item "$src\manifest.json", "$src\app.html" $dst
     Copy-Item "$src\js\*.js" "$dst\js\"
     Get-ChildItem $src -Recurse -File -Include *.js, *.html, *.json | ForEach-Object {
       $rel = $_.FullName.Substring($src.Length)
       $a = (Get-FileHash $_.FullName).Hash
       $b = (Get-FileHash ($dst + $rel) -ErrorAction SilentlyContinue).Hash
       "{0}  {1}" -f $(if ($a -eq $b) { 'SAME     ' } else { 'DIFFERENT' }), $rel
     }
     ```
     The old `app.js` in the VM folder is no longer loaded by anything. Ask the owner before
     deleting it.
5. Commit as keeper1306 (`keeper1306@users.noreply.github.com`). End every commit message with:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (use the model actually running).
   Add a `Claude-Session: <link>` line only when the session has a claude.ai/code link.
6. Measure cost, not only speed.
7. Report what wasn't verified on the real PRTG.
8. Claude may write files straight into PRTG's install folder (the owner changed this rule on 2026-11-03),
   normally only `webroot\mapobjects` for object files. Never delete or replace anything PRTG itself put
   there. Before replacing a file Map Studio made, keep a copy of the old one. Check every file written by
   reading it back and comparing it byte for byte.
9. This repository is public, and its ZIP (the update notice's Download) is what users get, this file included. Never write
   server addresses, domain names, machine names or IP addresses of the owner's or Paessler's systems, people's names,
   passwords or tokens into any file here. Write "the owner's lab PRTG", "the lab VM" or "a shared lab server" instead, and
   ask the owner when the real value is needed (the owner's rule, 1.15.4).

Line endings: every text file in the repo is LF and there is no `.gitattributes`. Git on the VM
was installed with "Checkout as-is, commit as-is" (`core.autocrlf=false`). Keep it that way, or the
hashes against GitHub won't match.

## Tests

`tests/` has a stand-in PRTG server and automated push and Undo checks (see `tests/README.md`).
Run them after any change to push, Undo or storage code, and after any change to the load order
or the files in `extension/js/`. They need Node.js, Python and Playwright's Chromium; they are not part of the extension.
Installed on the VM (2026-11-03, owner approved): Node.js 26.13.0 LTS and Python 3.15.2 (for all
users, on PATH), Playwright 1.63.0 in `tests\node_modules`, its Chromium in
`%LOCALAPPDATA%\ms-playwright`. A shell opened before that install may need Node's folder
(`C:\Program Files\nodejs`) added to PATH. Ask before installing anything else.
A full run takes about 5 seconds (16 seconds the very first time).

## Known issues (not bugs to fix while doing other work)

- The sync record and push history are keyed by the exact server address. Connecting to the same
  PRTG through two addresses (for example the classic address and the new UI at `localhost:1616`)
  makes Map Studio treat them as two servers: Review shows already-pushed items as new, and Undo
  is not offered. Confirmed on the real PRTG at 1.5.43. Workaround: always use the same address.
  The owner chose to leave this until after `app.js` is split (the split is now done, at 1.5.53).

## What PRTG renders server-side, measured (2026-11-12, before 1.6.0)

Measured on the real PRTG (26.3.124.1728, the owner's lab VM) with four throwaway probe files in
`mapobjects` (`map-studio-zz-probe-a/b/c/d.htm`, category "Map Studio Tests"), read through
`/controls/mapobjectpreview.htm` against probe `1` and sensor `2106`, and through map 2231's own
four items (probe, group, device, sensor) in classic View Map and the Map Designer canvas.

**The preview endpoint.** `_Prtg.Maps.js` calls `/controls/mapobjectpreview.htm` with
`id` (the map), `count=5`, `dependency_` (the object to render against), `width`, `height`,
`selected=`, `mapelements=,*<filename>*`, `maptitles=,*<title>*`. This is the same request the
object list's hover preview makes, so anything that renders here renders in the hover preview.
New files in `mapobjects` appear in the designer's list without restarting PRTG, and an edited file is
used at once too (corrected at 1.7.0: the "looked cached" seen first was a CSS mistake in the probe itself;
overwriting `map-studio-zz-test.htm` showed the new content on the very next load, five times).

**A complete custom dial renders with no script at all, on all four object types, in all three
views** (mapobjectpreview/hover, Map Designer canvas, classic View Map). Confirmed with both a CSS
`conic-gradient` dial and a hand-built SVG one, needle placed by `rotate(calc(...))`. The way in is
that PRTG substitutes a tag *inside a `style` attribute*, so a tag can set a CSS custom property
that `calc()` then uses. PRTG's own `trafficlight.htm` is the model: script-free SVG, works on a
sensor and on a container, branches server-side. `object_circle1.htm` shows one object may declare
`objecttype="sensor,probenode,group,device"`, and `<@width>`/`<@height>` are usable in styles.

What the tags return (`id="<@objectid>"` on each):

| Tag | Sensor | Probe / group / device |
|---|---|---|
| `objectproperty name="Name"` | the name | the name |
| `objectproperty type="nodename"` | `sensor` | `probenode` |
| `<#if value="@nodename" is="sensor" then=... else=... varexpand="value">` | branches | branches |
| `objectstatus name="type"` | the sensor type | `Probe` / `Group` / `Device` |
| `objectstatus name="status"` | `Up` | `Up` |
| `objectstatus name="lastvalue"` | `0.23 Mbit/s` | empty |
| `objectstatus name="uptime"` | `99.3139%` | empty |
| `objectproperty name="priority" show="number"` | `3` | `3` |
| `sensor type="colorclassofstate"` | `sensg` | `hasred hasnopartialred hasnoack hasyellow hasnoorange hasnoblack hasblue hasgreen` |
| `sensor type="colorclassofstate" mode="short"` | `sensg` | `down` |
| `mapobject showfor="previewonly" content="..."` | shows in the preview only | the same |

**There is no raw number.** `show="raw"`, `mode="raw"` and `show="number"` on
`objectstatus name="lastvalue"` are all ignored and still give the formatted `0.23 Mbit/s`, which
cannot feed `calc()`. `lastvalueraw` and `lastvalue_` are "Not found". Containers expose no sensor
counts (`upsens`, `downsens`, `totalsens`, `warnsens`, `pausedsens` are all "(Property not found)"),
so a script-free share-up is not available either. A needle can therefore sit at a **status**
position everywhere, but only script can move it to an exact channel value.

**Two notes in this file were wrong** and are corrected here: `<#sensor type="colorclassofstate">`
does **not** abort on a non-sensor in this version (the 1.5.96 section says it does) - it returns
the aggregate `has...` class list above; and nothing in the value/status probe aborted on a
container at all, unknown properties degrading to "(Property not found)". `<#checkobjecttype>`
still aborts the whole item on a type it does not list.

Watch out: PRTG's own stylesheet already styles class names like `sensg` (it adds a tick glyph), so
a Map Studio object must put the state into its **own** prefixed class, via `prefix="..."`.

## Start of every session: ask for all access first (owner's standing request, 2026-11-13)

The owner wants every permission asked for **right away, in one go, at the start**, not in the middle of the work. Before anything else:
1. Folders on the VM, in one `device_request_folder_access` call (the bridge is the owner's lab VM: pick it from the bridge's
   list of connected computers, and ask the owner if more than one is listed):
   `C:\Users\Administrator\Desktop` (includes `PRTG Map Studio\extension` and the map folders),
   `C:\Program Files (x86)\PRTG Network Monitor\webroot` (for `mapobjects` and `images`),
   `C:\Program Files (x86)\PRTG Network Monitor\Custom Sensors\EXE` (test script sensors),
   `C:\Program Files (x86)\PRTG Network Monitor\Custom Sensors\EXEXML` (the 1.12.0 OT test sensors, EXE/Script Advanced),
   `C:\Program Files (x86)\PRTG Network Monitor\lookups` (PRTG's state words; read only).
   (`Documents\prtg-map-studio` is the stale repo: not needed.)
2. GitHub: `add_repo` keeper1306/prtg-map-studio with push access, clone it, work on `connectors`.
3. Chrome (Claude in Chrome) on the owner's lab PRTG, and the built-in browser if that is what the session offers. Its address is not
   written in this public file: take it from the tab where the owner is already signed in to PRTG, or ask the owner. Claude never
   types credentials. Open a tab and check the session is signed in.
Then say in one line what was granted, and start.

## Next job (not started): the rest of the OT plan

The owner asked to continue with 1.12.0 (done, below), then put the Map directory (1.13.0, done, below) first. What is left of the agreed order, ask before starting each:
1. "Last updated" time for other objects (tiles, process value, lamps): the 1.12.0 badge (`<#objectstatus name="lastcheck">`,
   see below) can be reused.
2. OT symbols for the Status icon (PLC, RTU, HMI, SCADA server, industrial switch, gateway, robot, CNC, cabinet, firewall,
   engineering workstation; own drawings).
3. Pipe flow direction on Line, instrument symbols on Process value. Geo map markers: not doable (PRTG draws them).
Also offered, not done: machine state in the floating bar (only the side panel has it), and showing a fault channel on other symbols.

## Fewer redraws (2.0.2, 2026-12-05)

Measured on the stand-in (a timing script, not in the repo): one look change redrew the canvas 23 times (renderAll -> dashrender ->
pvSync -> changed -> DASHAPI.rerender -> renderAll, once per preview answer), a template 45, a layout 19; on screen in 0.06-0.13 s.
Now `DASHAPI.rerender` and the dashrender -> pvSync listener each run once per frame (rAF, or 100 ms when hidden): look 11-13, layout
13-15 and 0.06 s (was 0.13), template 31-33. Still left: previews arriving one after another each cause one redraw; the preview key
holds the object size, so a layout that resizes objects asks PRTG again for each (the likely cost on the real PRTG, not measured
there). Tests 58 PASS.

## Fixes from ChatGPT's review (2.0.1, 2026-12-05)

Owner agreed to Claude's reading of the review (docs/HISTORY.md 2.0.0): Review (07-push.js `reviewNotes`) warns when the map has a
Background object (it changes the map only through its gear in PRTG) and lists objects still on a stand-in sensor (row label
"sample: no sensor chosen", was "preview default"); a template slot clicked in the Layouts panel closes the panel (`railClose`) so the
device tree is free, with a toast saying to click the sensor; CFG.version outside the extension (the web copy) falls back to the
changelog's newest version instead of the old fixed 1.5.36. Not done: the "sample" tag on the canvas object itself, and measuring
the look/layout speed (5 s reported, with automation overhead) - next. Tests 58 PASS. Not checked on the real PRTG. The store has
2.0.0 under review; 2.0.1 is on GitHub and the Desktop, its store ZIP waits until 2.0.0 is approved.

## First public version: Map Studio for PRTG (2.0.0, 2026-12-04)

Owner: publish it on the Chrome Web Store; picked the name "Map Studio for PRTG" from a mockup of three (a name starting with
PRTG could read as Paessler's own). Changed: the name (manifest, action title, page title, header "Map Studio" over a cyan "for
PRTG", update text, feedback text, install script comment), the manifest description, version 2.0.0. New: PRIVACY.md (the store's
privacy policy URL) and docs/STORE.md (store texts, permission and remote-code answers). Checked before: no eval or new Function
anywhere in the extension; host permissions are already optional (asked per server at connect). Left as it is: the sandbox CSP
allows PRTG's own scripts in preview-sandbox.html (explained in STORE.md). Tests 58 PASS. ChatGPT's engineering review of the web
copy (speed of looks and layouts, Unbound template slots, Review and the map background, panel over the tree) left for after
publishing (owner, at 84% of the weekly use).

## Design search, Updated badge, Graph limit line (1.41.0, 2026-12-03)

Owner: "Proceed with 2, 3 and 4" (search among the Design tiles; step 1 of the OT plan, the "Last updated" badge; the dashed limit
line on Graph from the mockups review).
- Search: `ADDSEARCH` in 10-dashtabs.js, a box over the tiles with a keyword list per tile (`KW`); headings with no tile left hide;
  "Nothing matches" offers Native PRTG Objects. Esc clears.
- Badge: `lu` setting on Tile and Industrial (`luDraw` in types/tile/extra.js and the new types/ind/extra.js). The tile file now
  always carries a hidden `.tlu-lc` with PRTG's `<#objectstatus name="lastcheck">`; Industrial reads its existing `.eqs-lc`.
  The text in PRTG's [...] ("17 s ago") is shown; the full date is the title. Not on camera tiles or the equipment kind.
- Limit line: Graph settings `limV`, `limL`, `limC` (down or warning colour), drawn in `graphRuntime` (09-objects.js, copied into
  the graph file); the y range includes the limit.
- Checked: tests (58 PASS; the badge check runs the tile's own code on a stand-in item), compare.js all identical, only the graph,
  ind and tile files and templates/index.js changed. Not checked on the real PRTG: none of the three (badge text from a real
  lastcheck, the limit line in View Map, Map Designer and the hover preview).

## GIF object, bell, user button (1.40.0, 2026-12-03)

Owner: "Do the bell, user button, gif object" (from CLAUDE.md's ideas for later). Owner's answers for the GIF: both sources (a web
address and a file kept in the map), and its own tile.

- GIF object (`types/gif`, written by hand like Text and Shape; `map-studio-object-gif.htm`, code `ms-gif-<hash>.js`; no target;
  tile in "Text and shapes"). Bar: Looks (a look puts it on its card), Colors (background, border), Picture (where it comes from:
  web address, or a file; Fit: whole picture, fill the box, stretch; room round it; a description shown under the mouse); Corners.
  A file is read in the bar (GIF, PNG, JPEG, WebP, at most 150 KB) and kept as a data: address in the settings (`data`), which
  HTML Before already stores in lines of 200, so no line is long. `clean()` only keeps a `data:image/(gif|png|jpeg|webp);base64`
  value; a web address gets https:// unless it starts with http(s):// or / (a picture in `webrootimages` is `/images/<name>`).
  Without a picture, or when it does not load, it shows a picture sign with "GIF" and what to do.
- Bell (`#updbtn`, now a round button with a bell, always shown except for a Chrome Web Store copy): it opens the update window;
  a cyan dot and a short ring when a new first or middle number is out (`.has`, set in `MSUPD.paint`). The "Update available" pill
  is gone; the version number still opens the window.
- User button (`#userbtn`, `#usermenu`, end of 07-push.js): initials of the PRTG username typed at Connect, a status dot (as the
  connection row's), the name; its menu shows the server, maps, object files, PRTG version, and Refresh / Switch server /
  Disconnect (it presses the connection row's own buttons), or Connect / Sign in again. The connection row stays as it was.
- Every other object file and code file is byte-identical (compared with the folder before the build).

Checked: 56 tests (2 new; the counts of tiles and objects in four older ones went up by one); pictures of the header menu and the GIF
bar. Not checked on the real PRTG: the GIF object in View Map, the Map Designer and the hover preview; how PRTG copes with a 150 KB
HTML Before (sent on every refresh, saved by editmapobject); a GIF from a web address on a public map link.

## The Publish step says what happened (1.39.2, 2026-12-03)

Owner: the card always read "Publishing to <map>" (present continuous), and the success message was only seen after scrolling
(it was in the band at the top of the panel and under Undo at the bottom). The owner confirmed 1.39.1's long Review list works.

- The card (`#pushto`) reads "Publish to", then "Publishing to", "Published to" (green), "Up to date", "Not finished on" (red),
  "Undone on".
- New `#pushresult` in `#pushfoot`, right above the Publish button (the sticky foot): progress ("Adding 3 of 11"), then what
  was done. While the Publish step is open the band at the top and `#pushmsg` stay empty (one message in one place); on another
  step the band still shows it. `#pushstatus` gets the same text as before (the tests read it).
- It goes with Review, another map, a template, leaving the step, or (after a publish that worked) a change on the canvas.
- The Review list is hidden once a publish or Undo starts to finish: it spoke in the future tense.
- Found on the way: the sticky foot stopped 40 px above the panel's bottom (`#panel`'s padding), so the list showed through under
  it, and its empty box cut the list when the button was hidden. In the Publish step the padding is on the pane instead.
- Found on the way: a failed publish marked the canvas "Published to PRTG", and Undo left it so. Both now show the draft chip
  (`DASHAPI.markDraft`).
- Wording: "push" in these messages is now "publish".

Checked: 54 tests (4 new); pictures of both looks at 1600 x 820 and 1280 x 720. Not checked on the real PRTG (what is sent to
PRTG did not change).

## Review list scrolls by itself (1.39.1, 2026-12-03)

Owner: the Review list (a template with 11 items) pushed everything below it out of sight. `#pushlist` now has
`max-height:min(55vh,480px)` and its own scroll (`overscroll-behavior:contain`); the column names (`th`) stay on top
(sticky). Checked: 50 tests. Not checked with a long list in a picture, nor on the real PRTG (nothing that goes into PRTG changed).

## The Map step like the owner's mockup (1.39.0, 2026-12-03)

Owner asked whether the "MAP DESIGNER" title should stay (it had been in their pasted review as "simplify the left sidebar heading",
which Claude had not answered) and sent a mockup of step 1. Advice given: remove it, the header already names the page and it cost
a row. Done (a section "1.39.0: the Map step like the owner's mockup" at the end of app.html's stylesheet, both looks):
- The title row (`#modebar>.tabs`, the `#mDash` button) is hidden, not removed: the code and the tests use `#mDash`.
- The connection row (`#prtgbar`) is a card (border, 8 px corners, `--ms-btn`).
- Section names (the folding `.advbar` of each step, e.g. MAP) are plain `--ms-muted` capitals without the band and without the
  cyan when open; this is on every step, for one look.
- Objects box: the "all installed" line has a green check-circle picture (CSS mask, `--ms-ok`) instead of the ✓ in the text
  (07-push.js); "Each object" is a framed row with a turning arrow; "Check again" and "Download ZIP" (was "Or download a ZIP to copy
  by hand"; its tip says where the files go) are two framed buttons with pictures.
- Open | New: the open one cyan with white text (as in the mockup; replaces 1.38.0's dark "on" look there). Load is a main (cyan)
  button; "Open a copy file" and "Delete this map" (red) have pictures and no underline; a thin line above Next.
Checked: 50 tests (new: the title hidden, the card, Download ZIP and its picture, Load's class, the delete picture); pictures of both
looks. Not checked on the real PRTG (nothing that goes into PRTG changed).

## Canvas centred (1.38.2, 2026-12-03)

Owner: the start card and the zoom bar were not centred on the canvas. The canvas (`#dwrap`) sat at the left of `#dscroll`, while
the card (absolute, 50 % of `#dscroll`) and the zoom bar (margin auto in the stage) are centred on the whole space. Fix:
`#dwrap{margin:0 auto}`; when the canvas is wider than the space the margins are 0, so scrolling and zooming around the pointer
are as before. Checked: 49 tests, a picture at 1900 x 950. Not checked on the real PRTG (nothing that goes into PRTG changed).

## Dark start card (1.38.1, 2026-12-03)

Owner (with a mockup): "Forget about step 3" (release 3 of the dark-look review, spacing and text sizes, is dropped), and the
"Start your map" card over the empty canvas should be dark like the theme, with the mockup's pictures.

- `tools/darklook.js` now keeps only `#dcanvas` on the light colours (before: `#dcanvas` and `#dempty`), so the card takes the
  dark look's values; a short dark-only section at the end of app.html's stylesheet: card `--ms-btn` with `--ms-border`, the three
  choices on `--ms-soft2` with a 1 px cyan-to-violet edge (a gradient border: two backgrounds, padding-box and border-box), light
  text, `--ms-accent` pictures; under the mouse `--ms-btnhover` and a stronger edge. The light look keeps its light card.
- Pictures (both looks, 32 px): four equal rounded squares (template), a cube with three gradient faces (object; the only coloured
  one, `svg.de-cube`, gradients `decT`/`decL`/`decR`), the folded map as before, slightly redrawn.

Checked: 49 tests (new: the card's colours in both looks and the pictures); pictures of both looks. Not checked on the real PRTG
(nothing that goes into PRTG changed).

## Dark look review, release 2: buttons, steps, zoom bar, calmer greens (1.38.0, 2026-12-03)

Owner: "Do step 2, these greens are also horrible" (a screenshot of the Map step: the green "all installed" box and the green
"Connected" band, bright green on dark green).

What changed:
- The palette (`--ms-*`) has light values too, written by `tools/darklook.js` into a `:root` block before the dark one (and back
  to light on the canvas); new names `track`, `hoverfg`, `dangertint`, `ok`, `oktint`, `okborder`, `thumb`, `primary`,
  `primaryhover`. So the new rules below style both looks, each in its own colours.
- Greens: every green tint of the light list becomes `--ms-oktint` (#172a2c) in the dark look, green borders `--ms-okborder`, green
  text `--ms-ok` (#86cfa0, 9:1). PRTG's status colours and the connection dot are not tints and keep their green.
- One look for controls (a section at the end of app.html's stylesheet, "1.38.0: one look for the page's controls"): `.ico` 32 px
  (`.md` 34, `.sm` 28), corners 6 px, icons 18 px with 1.75 strokes; states default (`--ms-icon` on `--ms-btn`), under the mouse
  (`--ms-hoverfg` on `--ms-btnhover`), on (`aria-pressed`/`aria-expanded`/`.on`: `--ms-accent` on `--ms-btnon`), disabled
  (`--ms-disabled`, no fill, opacity 1), delete to confirm (`#deleteMapBtn.armed`, `#dclean.armed`: `--ms-danger` on
  `--ms-dangertint`). The same states on the side bar (`#drail .drb`), the item's floating bar (`#dfbar .fb`), the device tree's
  arrows and icons, `.btn.ghost`, Open | New (`.mmbtn`). Main `.btn` buttons stay cyan with white text (#007DB8, 4.6:1).
- Connect (`.lgbtn`): #007DB8 instead of #00AEEF (white on #00AEEF was 2.6:1), corners 6 px; in both looks.
- The steps (`#dtabs`): "1 Map", "2 Design", "3 Publish" in one line each, 13 px; the open one `--ms-accent` with a 2 px cyan
  underline, done ones `--ms-icon`, the others `--ms-muted`, disabled `--ms-disabled`. The circles and the green of finished steps
  are gone. The count on Design (items on the canvas) is a plain "(2)" instead of a filled badge. The step logic is unchanged.
- Zoom bar: `-` (`#dzminus`), slider, `+` (`#dzplus`), a thin line, the number. 44 px high, corners 22 px, at least 320 px wide;
  track 6 px, cyan up to the zoom and `--ms-track` after; knob 16 px white with a cyan edge; tabular numbers. `-` and `+` go to
  the next round ten (68 to 70, 60); a double-click on the number puts 100 % back (`zoomMid(1)`, the same as typing 100); typing a
  number, the arrows, the wheel and the slider are unchanged (06-dashboard.js, after the slider's keydown). The two dots are gone.

Checked: 48 tests (new: the tabs without circles and the open one cyan, 32 px buttons with 18 px icons, - and + by tens and the
double-click, the success band's calm colours, Connect's colour; the 1.37.0 test now waits for the buttons' 0.12 s colour fade).
The contrast scan of every visible text (Map, Design, Publish, Feedback) in the dark look: all at 4.5:1 or more. Pictures of both
looks. Not checked on the real PRTG (nothing that goes into PRTG changed).

## Dark look review, release 1: contrast, palette, header (1.37.0, 2026-12-03)

The owner brought a review of the dark look (contrast, purple toolbar accents, spacing and type, zoom bar, the 1-2-3 steps) with a
suggested palette, and asked what Claude thought. Agreed plan, three releases: 1 colours, contrast and header (this one); 2 button
looks, the 1-2-3 steps as plain numbered tabs, the zoom bar; 3 spacing and text sizes. Owner: "Yes, start release 1".

Measured before: 8 text colours of the dark look were below WCAG AA (4.5:1) on its panels, the worst about 2.8:1 (hints, disabled
labels). The "purple" was not a purple: it was Map Studio's navy `--blue` (#050F34) lightened by the 1.35.0 colour maths to
#617ff0, used for headings and the round toolbar buttons (`.ico`); the light blue tints had become royal blue (#13xx5b) and the
light red tints purple (red mixed over navy).

What changed (dark look only, apart from the header):
- The dark block starts with a small palette, `--ms-text` #f1f5f9, `--ms-text2` #b0bece, `--ms-muted` #8b9bb0, `--ms-icon`
  #cbd5e1, `--ms-accent` #22c5ea, `--ms-border` #334155, `--ms-disabled` #536174 and a few more (button states for release 2,
  header, soft bands, cyan tints); every grey text, icon and border of the dark look points at one of them. The block is written by
  `tools/darklook.js` (new in the repository; it was a scratch script in 1.35.0), which reads the light list and rewrites only the
  block between "dark: begin" and "dark: end". Running it twice changes nothing (checked).
- Grey text by its light-look lightness: dark text to `--ms-text`, mid greys to `--ms-text2` and `--ms-muted`, the palest
  (used only for disabled things) to `--ms-disabled`. The navy headings and toolbar icons to `--ms-icon`; cyan text and the cyan
  and strong blue borders to `--ms-accent`. Blue tints to slate (`--ms-soft`, `--ms-soft2`), cyan tints to `--ms-cyantint`,
  warm tints mixed over a neutral base (no purple). Status colours (red, amber, green) only lighter; reds to at least 71 % lightness.
- The small purple "MS" tags (Map Studio's own objects in lists) keep their purple: they mark something. Their bold label text in the
  dark look is a lighter purple (#a78bfa).
- Nothing faded with opacity in the dark look: disabled buttons (`.btn`, `.ico` and five more) are opacity 1, `--ms-disabled`
  text, no fill; switched-off groups (`.offgroup`, `.objlist.off`, `.bgesec.bgeoff`, ...) use `filter:grayscale(.8)
  brightness(.78)` instead. The light look keeps its own opacity rules.
- Header (both looks; it is navy in both): the owner's logo at 40 px, "PRTG Map" (13 px, white) over "Studio" (23 px, cyan:
  `--fg-cyan2`, #00AEEF light, #22C5EA dark), the version small and grey after "Studio" (still opens the changes window), the
  tagline after a thin line. The header is 6 px lower than before.

Checked: 47 tests (new: the palette, the header, a disabled button without fading, the canvas keeping its light colours). A scan of
every visible text on the Map, Design and Publish steps and the Feedback window in the dark look: all at 4.5:1 or more except the
green "done" step numbers (white on green, 3.5:1), which release 2 replaces. Light look: every screen pixel-identical to 1.36.2
with the header hidden (only the animated connection dot differs). Not checked on the real PRTG (nothing that goes into PRTG changed).
Left for release 2: the Connect button (white on bright cyan, also in the light look).

## No separate Camera tile (1.36.2, 2026-12-03)

The owner: "wasn't the camera a tile option? I don't want it as a separate object", and asked whether Industrial would suit it better.
Answered: it stays a kind of the Tile (one sensor as a card in its state colour, which is what the camera is; Industrial draws a
process), and only the Design step's Camera tile (1.34.0, a shortcut adding a Tile set to Camera) is removed, with the owner's yes.
`10-dashtabs.js`: the button, its place in Live data, both icons and its name are gone; `addItem` (06) is back to what it was before
1.34.0 (no `tpl:tile:camera`). The Tile object files are unchanged. Checked: 46 tests (the tiles without Camera; a Tile switched to
Camera in its bar saves `kind:'camera'` and shows the address and its warning).

## The logo in the header (1.36.1, 2026-12-03)

The owner sent a logo (a folded map with three joined points inside cyan corner marks, and the words PRTG Map Studio below, on navy)
for "the top app icon". The header already has the name in words, so only the drawing is used: cut from the owner's picture
(the corner marks plus a margin, 890 px square), made smaller in halves to 96 px (`img/logo.png`, 16 KB) and shown at 34 px with
rounded corners before the name (`header .applogo`). The header is navy in both looks, so one picture serves both.
Not changed: the Chrome toolbar icon (`icons/`; changing it needs a reload in chrome://extensions).

## Coloured tile pictures and Roboto Condensed (1.36.0, 2026-12-03)

Step 3 of the dark mockup plan (the owner: "do the dark and light thing, then the icons").
- **The Design tiles' pictures**: `CI` in `10-dashtabs.js`, Map Studio's own drawings (viewBox 32, class `ci`, 24 px), one per tile:
  Table (blue grid with a header), Graph (green line over its area), Gauge (green, yellow, red arc and a needle in the text colour),
  Donut and Sunburst (PRTG's status colours), Status counts (four squares), Tile, Icon (green check), Industrial (factory), Geo map
  (red pin on a map), Fence (dashed green outline), Line (blue curve), Camera, Text (cyan T), Shape (purple arrow), Link style
  (joined dots), Map directory (yellow folder with a tree), Background (picture), Native PRTG Objects (a stack of discs). A tile
  without one keeps its line icon (`IC`). The same pictures in both looks.
- **Font**: Roboto Condensed (Google Fonts, the same link as Roboto, so it needs internet like Roboto always did; not bundled) for the
  whole page, regular weight (400; Roboto was 300, which is too thin when condensed, more so on navy). **`#dcanvas` keeps Roboto 300**:
  objects on the canvas inherit the page font, and must look as in PRTG.
- **The pinned tiles**: `#dpane-add > .secfs:first-child` stays put while the settings under it scroll (sticky). With the larger
  tiles (about 513 px high, was 454) it covered the Background panel in a short window (the test's 800 px: Remove could not be clicked).
  Below 960 px of window height it now scrolls with the rest (`@media (max-height:960px)`).

Checked: 46 tests (new: all 19 tiles have their picture, the page font is Roboto Condensed and the canvas font Roboto); screenshots
in both looks at 1390 x 800 and 1600 x 1000, a close-up of the tiles at double resolution. Not checked: the real PRTG (nothing there
changes), a computer without internet (both fonts then fall back to Arial, as Roboto did before).

## Dark look and the light/dark switch (1.35.0, 2026-12-03)

The owner showed a dark mockup of Map Studio (navy panels, cyan accents, white canvas, colourful tile icons) and asked for it with a
light/dark switch, dark being the new look. Planned in three steps; this release has the first two (the icons and font come next).
- **Step 1, the colours in one list** (own commit, no visible change): every colour written in app.html's stylesheet (652 of them,
  252 different) became a named colour in one `:root` list near the top, named by use and value: `--bg-` backgrounds, `--fg-` text
  and icons, `--bd-` borders and outlines, `--sh-` shadows, then the colour (and opacity), e.g. `--bg-ffffff`, `--fg-6c7183`,
  `--sh-0f172a-20`. The same colour can then be dark as a background and light as text. The older names (`--cyan`, `--g20`, `--ink` ...)
  got the same split (`--bd-g20:var(--g20)`). Checked: screenshots of nine screens at two sizes were pixel for pixel the same as before
  (only inside the canvas, where objects load at slightly different moments from run to run, a few pixels differ, as they do
  between two runs of the old version); 44 tests.
- **Step 2, the dark values**: one block `html[data-theme="dark"]{...}` (between `/* dark: begin */` and `/* dark: end */`) gives each
  name its dark value: white cards and grey wells become navy surfaces (#0b1730 to #13213f), dark text light, grey text a lighter grey,
  coloured text (red, green, amber, cyan) lighter, light tints a touch of their hue on navy, borders a navy line, shadows darker.
  Buttons in strong colours and white text on them stay. `color-scheme:dark` for the browser's own controls and scroll bars.
  **The canvas stays light**: it stands for the PRTG map, so a second block gives `#dcanvas` and the start card `#dempty` the light
  values again (the objects on it were never themed: they carry their own colours). The objects' floating bars stay white (their own
  CSS, in the object files, as on the PRTG map).
- **The switch**: `MSTHEME` at the top of `01-config.js` (the first script, before the page is shown) sets `data-theme` on `<html>`:
  dark unless `localStorage.ms_theme` is 'light'. The button `#themebtn` next to Feedback shows a sun in the dark look ("Switch to the
  light look") and a moon in the light one.
- When a colour is added to app.html's stylesheet from now on, add it to the list and give it a dark value too. Colours set by the
  scripts (inline styles) are not in the list; the ones seen (the update bar, the objects, the canvas) look right in both.

Checked: 45 tests (new: starts dark, the switch flips it and back and is remembered, the canvas stays white in both); screenshots in
the dark look of the Map, Design and Publish steps, the objects' bar, Native PRTG Objects, Background, Layouts, Review, Connect, an
"i" note, a message and the Feedback window; the light look the same as before except the new button. Not checked: the real PRTG
(nothing there changes), every message and dialog in the dark look (some rarely shown ones may still have light colours from the scripts).

## Camera as a Tile kind, no Object builder tab (1.34.0, 2026-12-03)

The owner: "Get rid of the advanced object builder tab ... We're sticking to the pre-built objects". Asked which of the four things
the PRTG objects had left out were worth keeping (device gauge, PRTG's picture graph, classic sunburst and icons, camera tile),
the owner kept only the camera ("a gauge for anything but a sensor is stupid"; the others are PRTG's own objects, in Native PRTG
Objects) and asked where it belongs: a kind of the Tile, as in the Object builder, plus a tile of its own.
- **The Object builder tab is gone** (`#mObj` and its CSS in app.html; the Native PRTG Objects note no longer mentions it). Only
  the tab: `09-objects.js` still runs (OBJAPI and LIBAPI are used by the Map designer, the install script and the ZIP), opens its
  tab at startup as before and leaves it for the Map designer; `OBJAPI.leave` no longer needs the button.
- **Camera in the Tile object**: `types/tile/type.js` gains the kind `camera` and its settings (`camUrl` 300, `camMode` snap|stream,
  `camSec` 1-3600, `camFit` cover|contain, `camRec`, `camClock`, `camGray`, `camLabel` 60; defaults snap, 5 s, cover, REC and clock on).
  The Tile menu's Kind pictures now include Camera, with the fields and both notes of the Object builder's side panel (the address
  is readable by everyone who can see the map; put it on the camera's sensor). The camera part of the menu is kept as wide as the
  pictures. New `types/tile/extra.js`: `markupApply` puts Map Studio's own `camBoxHtml` after the hidden `.tbody` (the file is the
  Stat tile's), and `camRuntime` (the builder's, already in the tile code) refreshes it; its timers are recorded and stopped when it
  runs again or the kind changes, so a camera switched off asks for no more pictures. The address is checked by the builder's
  `camNorm` (http or https, no quotes or angle brackets).
- **A Camera tile under Live data** (after Line): `tpl:tile:camera` in `addItem` (06) adds a Tile with `cfg {kind:'camera'}`, 420 x 300.
Only the Tile's files changed (`map-studio-object-tile.htm`, `obj/ms-tile-2b61fe04ae.js`, `index.js`).

Checked: 44 tests (tiles order with Camera, 14 template tiles, no Object builder tab, the Camera tile adds a Tile set to Camera and
its menu has the address, its warning and Refresh every, narrower than 560 px); `tools/harness.js tile` all pass, with a new
Camera check (no address: "No camera address yet" and a running clock; a picture refreshed every second, 4 asked in 3 s, with its
label; a bad address: "can't be reached"; back to Stat: no camera box and no more picture requests). On the lab PRTG (new Tile
installed, the old `.htm` kept aside, both new files compared by hash), map 2292's Tile in View Map: Camera chosen in the bar showed
"No camera address yet" and the clock; a picture PRTG serves from `/images` showed with REC, clock and label and was refreshed; a
missing picture said "can't be reached"; after a reload the settings were back; PRTG's Map Designer drew it too. The tile was put
back to Stat afterwards. Not checked: a real camera, a stream (MJPEG), a camera on plain http from an https PRTG, NO SIGNAL on a
down sensor on the real PRTG, the hover preview, public links, the new UI.

## "Show the gear on public links" as a checkbox (1.33.1, 2026-12-03)

The owner found the bar's "Public links" button unclear and chose the words: a checkbox "Show the gear on public links", with the
hover text "Allow styling on public links (changes stay on their screen)". `check()` in `common/bar.js` (a `label.t.ck` with a
checkbox; CSS `.t.ck` in `tools/barcss.js` EXTRA) replaces `toggle()` for this option only, in the bar on the map and in Map
Studio's floating bar; the other on/off buttons (Title, Header, Stripes, Glow ...) stay buttons. The saved setting is the same
(`publicGear`). Shared code, so all 16 object files changed (only the code file name in each `.htm`).

Checked: 43 tests (the bar test now looks for the checkbox, its words and hover text); `tools/harness.js` updated and passing on
all 16 types (the checkbox saves `publicGear`; a public link visitor's bar has no checkbox). On the lab PRTG (all 16 installed,
the old `.htm` files kept aside, all 32 files compared byte for byte): map 2292's gauge bar shows the checkbox with its words and
hover text. Not checked: ticking it on the real PRTG, the new UI.

## Typing a Text object on the PRTG map, left arrow Shape, "Publishing to" (1.33.0, 2026-12-03)

Three requests from the owner:
- **"Publishing to" said "no map chosen yet" while publishing.** `updateTarget` (07) took a greyed-out map list (`#pushmap`
  disabled) for no map; `updateButtons` greys it out while `S.busy` (Review, Publish). Now it reads the chosen map itself
  (`options.length && selectedIndex>=0 && value`). Reproduced in the stand-in before the fix (busy: "no map chosen yet").
- **A new Shape starts as the left arrow** (`kind:'b_arrow', dir:'left'`, "Block arrows > Left arrow"): set as the first settings of a
  Shape added in Map Studio (`addItem`, 06). The Shape file's own default (`BASE` in `types/shape/head.js`, rounded rectangle)
  is not changed: a shape on a map whose kind was never chosen stores no kind, and would have turned into an arrow. So a Shape
  dropped straight from PRTG's Map Designer list still starts as a rounded rectangle. Templates set their shapes' kinds themselves.
- **Double-click a Text object on the PRTG map to type its words** (`types/text/extra.js`), as on Map Studio's canvas (1.31.1): a
  box over the object in its font, Enter keeps, Shift+Enter new line, Escape cancels, leaving the box keeps. The words go through
  the bar: if no bar is open it is opened, the Text menu's Words box gets the words and a `change` event, the menu is closed, and a
  bar opened for this is closed again (`__close`, which saves at once). So saving, rights and public links are the bar's own
  (a visitor of a public link changes only their screen), and an open bar's Undo takes the words back. Only where the gear is; not
  in PRTG's Preview; not in PRTG's Map Designer (`.map_object_overlay` covers every item there); not on a text with a link.
  The shared code (`common/`) is unchanged, so only the Text files changed.

Checked: 43 tests (new: the line keeps the map's name while busy, a new Shape is the left arrow; it fails on 1.32.1); every
other object file byte-identical (only `map-studio-object-text.htm`, `obj/ms-text-321e4138fd.js`, `index.js`). On the lab PRTG (new
Text installed, the old `.htm` kept aside, both compared byte for byte), map 2292's Text in View Map: a real double-click opened
the box with its hint; typed two lines, Enter: the bar opened and closed by itself and after a reload the map showed both lines;
the word "Text" typed back the same way (now saved as the object's words); Escape kept the words. Not checked: public links,
PRTG's new UI, the Map Designer (left out on purpose), the left arrow and the "Publishing to" line on the real PRTG (the stand-in
shows both). Known: PRTG loads the map's page again about every 30 s, and words still being typed then are lost with the old page.

## Icon style pictures in status colours (1.32.2, 2026-12-03)

The owner: the pictures in the Icon's Style menu were all black; they should show PRTG's green, yellow and red. They were meant
to: `iconPic` (`types/icon/menus.js`) draws each style three times with the icon's own CSS in up, warning and down. But it gave
the pictures the first class of `BASECLS` starting with `pst_`, which is `pst_obj`, while the CSS is keyed on
`pst_status_dot`; no colour rule matched and SVG's default fill (black) showed. The picture CSS was also unscoped, so its rules
could reach the icon on the map. Now each picture has a class of its own (`pstpic_<style>`) and its CSS is rewritten to it.
Status bar and Status pill are a word in a coloured box (no SVG), so their pictures were empty: they now show three small boxes
one under the other (Up, Warning, Down; font 7 px).

Checked: 42 tests (new: the Dot picture's three fills are PRTG's up, warning and down colours and the Status pill has three
coloured boxes; it fails on 1.32.1); every other object file byte-identical (only `map-studio-object-icon.htm`,
`obj/ms-icon-09c06f7160.js`, `index.js`). On the lab PRTG (new icon installed, the old `.htm` kept aside, both compared byte for
byte): map 2292's icon loads the new code, its Icon menu shows every picture in the three colours, Status bar and pill included,
and the icon on the map keeps its colour. Not checked: the Map Designer, the new UI.

## The Gauge blank on Core Health (1.32.1, 2026-12-03)

Found while making 1.32.0: the Gauge drew nothing at all (not even "No data") on Core Health. Measured on the lab PRTG: PRTG's
Map Designer, its hover preview and Map Studio's canvas all ask `/controls/mapobjectpreview.htm` with `count=5`, which cuts the
gauge's channel list (sorted by name) to 5 rows. Core Health's main channel is "Health" (channel 0, the 10th by name), so the list
had only Age of Code, Committed Memory, ... and PRTG's own dial (`channelgauges`, `data-mapview="primaryonly"`) found no main
channel and drew nothing; the "Age of Code" channel and its empty limits were not the cause. View Map gets every channel and was
fine. PRTG's API ignores `filter_objid` for channels, so a single channel cannot be asked for. Fix:
- `mainChannel` in `types/gauge/extra.js` (called from `markupApply`): when the gauge's own copy of the list (the comment in
  `.gwrap`) has no channel marked `primary` or with the id in `data-primarychannel`, it asks
  `/api/table.json?content=channels&...&columns=name,info=treejson,...` once (`root.__gfull`; about 7 KB for Core Health), keeps
  the answer in that comment, and for PRTG's dial replaces the plugin's div with a fresh `.prtg-plugin` holding the full list and
  calls `_Prtg.initPlugins` on its parent (measured: `{objects:<the whole API answer>}`, not only its channels array). On View Map
  nothing is asked. The ring faces keep their first drawing (a shown channel) until the next refresh.
- `CFG.preview.countPattern` gets `gauge`, so Map Studio's canvas asks every channel of a gauge (its preview frames cannot call
  PRTG's API).

Checked: 41 tests (new: a gauge's canvas preview asks more than 5 rows; it fails without the fix); every other object file
byte-identical (only `map-studio-object-gauge.htm`, `obj/ms-gauge-f701d180e6.js` and `index.js` changed). On the lab PRTG (new
gauge files installed, the old `.htm` kept aside first, both compared byte for byte): the 5-row preview answer for Core Health,
started as PRTG does, now draws "Health 100 %"; PRTG's real Map Designer hover preview with Core Health and with Application
Server Health selected fetched the full list and drew the dial. Not checked: Map Studio's canvas in the extension itself (the
test checks the request; the full answer was seen to hold Health), the ring faces, the new UI. Seen, not changed: in PRTG's hover
preview the dial is small (about 40 px in a 232 x 83 box), the same on System Health before this fix.

## Install state in step 1, empty canvas start, a stand-in with a reading (1.32.0, 2026-12-02)

The third release from the two UI reviews, with a request the owner added while it was being made: step 1 should say that the
objects must be installed and whether they are up to date. What changed:
- **Setup box first in step 1** (`#tsbox` moved to the top of `#mapfs`), titled "Map Studio's objects on your PRTG server", with
  why ("must be installed on the PRTG server once, and again after a Map Studio update"). Green with a check mark when all 16 are
  up to date (the install script button and the why are hidden then), amber with the summary and the install script otherwise.
  When some are missing or older (`tsWarn` in 07): a chip in the canvas toolbar row ("Objects not installed: step 1" or "Objects
  need an update: step 1", `#tschip`) and a line before "Publishing to" (`#tswarn-pub`), each going back to step 1. A first try
  put a line above the Design tiles: that sticky area grew and covered the background panel (a test caught it); a line above the
  canvas pushed it down so the object's bar had no room (the 1.30.0 test caught it); hence the chip.
- **Empty canvas** (`#dempty` in `#dscroll`, `emptySync` in 06, called from `draftSync` and on `exchanged`): "Start your map" with
  A template (opens Layouts, scrolled to the templates), An object (Design step, the tiles flash), An existing map (step 1, the map
  list focused and flashing). Hidden as soon as there is an item, or a loaded map's items show on the canvas.
- **Stand-in sensor with a reading** (`resolveDefaults` in 07): the owner had chosen "sample data" for objects waiting for a
  sensor. Measured first on the lab PRTG with all ten data objects on their stand-ins: Table, Donut, Sunburst, Status counts, Icon
  and Geo map showed real data; Graph ("No data yet"), Gauge ("No data"), Tile (a big red "No data") and Industrial (lamps grey)
  showed nothing, because the stand-in sensor, PRTG's Probe Health, had no reading there. On System Health the same objects drew
  real data. So instead of invented numbers (which would have meant changing every object's code and reinstalling), the stand-in is
  now the first of System Health, Probe Health, Core Health, any sensor, that has a reading (`hasReading`: a digit in `lastvalue`,
  not Disabled or No data; 25 per name). System Health first: a gauge on Core Health (main channel Age of Code, in days) drew
  nothing at all. Industrial stays grey on any ordinary sensor (its lamps need a machine-state sensor): calm, not alarming.
  A stand-in you chose yourself (Preview with) is kept as before.

Checked: 40 tests (new: the box first in step 1 and amber on the stand-in PRTG, the chip, the Publish line, the empty canvas and its
three buttons). Playwright at 1390x800. On the lab PRTG (web copies 35 and 36, the same code): the box green ("All 16 ... up to
date"), no chip, the start card on the empty canvas and An object; Graph, Gauge and Tile on the System Health stand-in drew 100 %
with a reading, Industrial grey. Not checked: the amber state on the real PRTG (all objects there are up to date), the Chrome
extension itself.
Found, not fixed: the Gauge draws nothing (not even "No data") on Core Health.

## Typing a Text object's words on the canvas (1.31.1, 2026-12-02)

The owner asked (while 1.31.0 was being released) for the words of a Text object to be editable right on the canvas.
- A double-click on a Text object (`isTextObj`, `txEdit` in 06, before the layout cell's double-click fit) selects it and puts a
  typing box over it: its font, weight, italic, capitals and alignment, size scaled with the zoom (12 to 40 px), dark words on
  white, so it reads on every look. The object itself is drawn by PRTG's preview, which cannot take the typing, hence the box.
- Enter or a click elsewhere (also scrolling the canvas) keeps the words, Shift+Enter starts a new line, Esc keeps the old ones.
  They go into the object's settings (`txt`, at most 400 characters, as the bar's Text menu), one Undo step; the bar follows
  (`gearRefresh`). The object's bar fades out while typing (opacity: a part of it sets its own visibility); a hint under the box says the keys. The canvas heading mentions it.
- `DASHAPI.editText(id)` starts it from code. Not done: the second line (`sub`) and typing on the PRTG map itself (the gear's
  Text menu stays the way there).

Checked: 39 tests (new: open, Enter, Esc, Undo, the bar hidden and back). Playwright at 1390x800 with real key presses: two lines,
Esc, a click elsewhere, Undo. On the lab PRTG (web copies 33 and 34, the same code): a real double-click on a new Text object,
"Core network", Shift+Enter, "Building A", Enter: PRTG's preview drew both lines. Copy 33 hid the bar with visibility, but one part of
the bar sets its own, so it showed under the hint; copy 34 fades it (opacity), checked. Not checked: the Chrome extension itself.

## Publish target after a template, Load keeps the canvas (1.31.0, 2026-12-02)

The second of the three releases from the two UI reviews (1.30.0 below). The owner's answers (2026-12-02): a template is
usually for a new map, but it must be possible to put it on the open map; loading a map keeps the objects on the canvas; the
owner does not use the Object builder; objects waiting for a sensor should show sample data (that is 1.32.0). What changed:
- After a template (`mstemplate` event from `tmplApply` in 06), the Publish step's box offers "A new map, named" (picked; the
  template's name, made unique against the map list, `tnewName`) or "The open map". `reviewGo` (07): with a new map, Review first
  makes it with `scCreate` (the scaled copy's addmap2.htm call), the size of the canvas, selects it (a `change` event, so size,
  background and loaded map follow), then reviews as usual. Nothing on the canvas: no map is made. The choice (`TNEW`) goes to
  the open map when a map is picked by hand in the Map step or loaded, and ends after a publish; it is not kept over a page reload.
- The "Publishing to" box (`#pushto`, was "Pushing to") had been inserted before `#pushfs .row3`, which is inside the folded
  More options since that was added, so nobody saw it. It now sits before `#pushmore`. `#pushtarget` stays hidden
  (`p.note:not(.pst)`).
- Load (`exLoad`): the message adds "Your N objects on the canvas stay: Publish puts them on this map."
- The Object builder tab is "Advanced: Object builder", small and grey (`#mObj`, grid `1fr auto`). Nothing else changed in it.

Checked: 38 tests (new: the choice, Review making the map on the stand-in PRTG, the Load line, the tab). Playwright at
1390x800: template, choice, open map and back, Review made "My new wallboard" (map 3001) and Publish put the 4 listed objects
on it; Draft line said "Published to PRTG" afterwards. On the lab PRTG (web copy 32, the same code): Andon board with a map
open, the box offered A new map (picked, "Andon board") or the open map; Review made a throwaway map (1680 x 1010, the canvas size),
Publish added the 7 items (checked on the map: all 7), the Draft line said "Published to PRTG" (not checked at 1.30.0), Load said
"Your 7 objects on the canvas stay", and the map was deleted again. Not checked: the Chrome extension itself, PRTG's Map Designer.

## Design step from the two UI reviews (1.30.0, 2026-12-02)

After ChatGPT's second review (of 1.29.1, through its Chrome extension, `evaluacion-map-studio-1.29.1.txt`) the owner agreed to
the first of three proposed releases: the points both reviews shared that need no decision from the owner. What changed:
- Design tiles under three headings (10-dashtabs.js, `.addgh`): Live data (the ten data objects, Fence, Line), Text and shapes
  (Text, Shape), Map tools (Link style, Map directory, Background, Native PRTG Objects). Nothing hidden; a tile not named stays at
  the end. Tips of the last column open to the left by class (`tipr`/`tipl`), since the headings broke the nth-child rule.
- A Look button (`#dlookbtn`, palette icon) in the canvas toolbar opens the side panel with only "Look for the whole map"
  (`RAIL.on==='looks'`, drawn by `layPopBuild` in `#dlaypop`), and a button to Layouts and templates. Same `layLookApply`.
- `#ddraft` at the end of the toolbar row: "Draft: publish to update PRTG" while the canvas differs from what was last
  published (`savedSnap`, the same test as the leave-page warning), "Published to PRTG" right after a publish (`markSaved('prtg')`).
  A canvas restored when Map Studio opens counts as a draft (it is not compared with PRTG). The row wraps when narrow.
- The object's bar (`fbarPlace`): above the item only if it stays below the top of `#dscroll` (`fbTop`), else under the
  item; above again when under would run off the window. ChatGPT's screenshot showed Status counts' bar over Undo and Grid.
- A Gauge (any object whose kinds are only `s`, `DASHAPI.dataKinds`) given a device or group, by click, the button or a drop,
  keeps its target; the device opens in the tree to list its sensors and the line under the tree says to pick one
  (`needsSensor` in 07). Other mismatches keep the old warning. The target message drops " - style it with its gear".
- Page width: the Feedback button's hidden tip (`[data-tip]::after`, `left:0`, max 220 px) stuck out past the right edge
  (1488 px of page in a 1390 px window); it now opens to the left (`.fbbtn`).

Checked: 37 tests (new: page and side panel fit, three headings, Look panel, Draft line, bar not over the toolbar, gauge asks for a
sensor; the 1.22.0 tile order updated). Playwright at 1390x800 and 1280x720: no sideways scroll, bar under a Status counts object
at the canvas top. On the lab PRTG, web copies 30 and 31: the three headings, the bar under Status counts at the canvas top
(not over the toolbar), a Gauge given the PRTG Core Server device kept its sensor and the tree listed the device's 3 sensors
with the message, the Look panel (Dashboard dark on every object), Draft line, page and panel with no sideways scroll. Copy 30
showed the side panel 410 px wide in 349: the hidden tips of the Object builder tab and of the third tile column (the tiles in
the two right columns now open their tip to the left), fixed in 31. Not checked: "Published to PRTG" after a real publish
(the line follows the same mark as the leave-page warning), the Chrome extension itself (same code), PRTG's Map Designer
(nothing there changed).
Not changed (decided with the owner pending): the Publish target after a template, keep or clear the canvas when loading a
map, the empty-canvas start, calm stand-ins, the Table bar's first level (it is the same bar in every object file), Public
links (the owner's own switch since 1.21.0).

## Quick fixes from the UI assessment (1.29.1, 2026-12-02)

The owner asked for Claude's quick fixes (items 1 to 6 of `CLAUDE-UI-ASSESSMENT-1.29.0.md`, in `gui-review-2026-12-02` on the
Desktop) before ChatGPT's second review. What changed:
- Header text: "Design PRTG maps: add objects, style them, publish" (the old one described Custom HTML labels and buttons).
- The canvas's object bar (`#dfbar`, on `body`) is hidden by CSS while the Object builder is open (`body:not(.dash)`); the
  selection stays, so the bar is back on return.
- Layouts panel: `tmplBlock` puts Templates for scenarios right after the template checklist, before the looks and layouts,
  two to a row with full names (`.ly-tmpl`); they are no longer in the searchable list. The group "PRTG update test maps"
  shows only while searching. The sideways scroll came from each layout button's SVG picture (its scroll width was ~236 px
  in a 148 px button, although every rect fits the viewBox); `overflow:hidden` on `.ly-t` ended it (panel 311/311 px).
- Template checklist: an object on Root (`target.id` 0) is a real choice ("shows all of PRTG"), not a to-do; the heading reads
  "Choose a sensor for N of M objects" or "Every object shows real data".
- A loaded map's item names: `exLabel` (07) drops the category when the name starts with it and the " - style it with its
  gear" ending, so "Map Studio Table".
- Names: the Map step's link is "Take this map off the canvas" (it unloads the map; nothing changes in PRTG); the toolbar's
  button is "Remove every item from the canvas" (two clicks, as before, with its toast).
- Publish: Left offset, Top offset and First z-index are under a folded "More options" (`#pushmore`); ids unchanged.

Checked: 36 tests (new: templates first, no sideways scroll, test maps hidden, Root not counted). A throwaway Playwright run
loaded a map, applied a template, selected an object and switched to the Object builder: no errors, bar hidden and back.
On the lab PRTG, web copies 28 and 29 (29 after the scroll fix; PRTG keeps the first copy of a file): header, item names on
map 2292 ("#1 Map Studio Table"), the Layouts panel order and full names, the checklist (5 on Root, 1 stand-in), the bar
over the Object builder, More options folded. Chrome stopped answering once after loading map 2292 and then applying the
NOC wallboard in a second Map Studio tab; the same steps in Playwright took a few seconds, and Chrome had 3 GB in use with
under 900 MB free on the VM, so it looked like memory, not a loop (not proven). Not checked: the Chrome extension itself
(same code), PRTG's Map Designer (nothing there changed). Left from the assessment: 7 to 14 (Publish target after a
template, a Look button in the toolbar, an empty-canvas start, calm stand-ins, grouped tiles, empty objects on a loaded
map, the page width, the Object builder as a menu).

## Templates for scenarios (1.29.0, 2026-12-02)

- The owner asked for templates built from Map Studio's objects, after the dashboard mockups (1.26.0): Map Studio checks that the
  objects are installed in PRTG, the template builds the map, the looks of all its objects can be changed, the resolution is free.
  Asked whether templates belong in Layouts, the answer was yes: a group "Templates for scenarios" in the Layouts panel, above
  "My layouts". First round, six templates (the rest of the mockups later): NOC wallboard, Network sunburst, Server and
  virtualization, Data center environment, Process overview (OT), Andon board (`TEMPLATES` in 06-dashboard.js).
- How a template works (`tmplApply`): it asks before replacing what is on the canvas (Ctrl+Z brings it back), sets a custom layout
  of cells on a 24 x 14 grid (`tmplLayout`), so any canvas size works and a new size moves the objects with it (the existing
  `layReflow`), adds one object per slot with its settings (`gearSet`), its label (`it.p.slot`, what it should show) and puts it in
  its cell; then the template's look for every object (`lookAll`) and the look's page colour. Objects that count or list (they take
  groups, and their label does not say "a sensor") start on Root, so they show real data at once; the others on the stand-in
  sensor every new object gets. A slot may keep colours of its own after the look (`keep`: the grey process stages and arrows of
  Process overview, as in its mockup); another look for the whole map replaces them.
- `tmplChecklist` (top of the Layouts panel): every object of the template with what it should show and whether it still shows a
  stand-in; a click selects it and opens the device tree. Its note says whether every object the map uses is installed
  (`PUSHAPI.setupState`, from Setup's check).
- Look for the whole map (`layLookApply`) now also gives every object on the canvas that look (`lookAll`: it clears the keys the
  look sets, per type in `LOOKCLEAR`; Geo map, Link style and Background have none, `NOLOOK`), and its looks grid shows on any
  canvas, not only one with a layout. The Dashboard looks give a plain colour page (`mapLooks`), not the dark gradient.
- Found on the lab PRTG and fixed in this release:
  - On Root, Status counts "groups" found none: Root's children are probes, which are not in PRTG's list of groups. On Root it now
    shows the groups right under each probe (`tilesOf`).
  - Status counts tiles in a big box: a Flexible object makes its text bigger with its size (`--mss`, 2.15 for the Racks box of
    Data center environment), so 22 devices got 28 px names in tiles too small for them. Each tile's text now follows the tile size
    the grid picks, never above the object's own scale; and the grid is drawn again when its own box changes size (it watched the
    object, while the box under the title settled later: laid out for 133 px, shown in 276 px).
  - A table showing only some states (the alarms tables) looked empty on Map Studio's canvas: the canvas gets PRTG's first 5 rows
    and hides those not in the states (the table's own call for filtered rows cannot run there). The canvas now asks for 500 rows for
    such a table (`rows` in `objectLayout`, `pvAsk`); on a PRTG with more sensors, alarms after the first 500 rows (PRTG's order by
    status) can still be missing on the canvas only. On the map in PRTG the table fetches its own filtered rows, as before.
  - Graph "All in one chart" stayed empty on the canvas since it was added: it asks with `sortby`, which the canvas bridge (`pm-hist`
    in 07-push.js) refused. Allowed now (`-?[a-z_]{1,30}`); checked with the lab's Ping sensors (channel "Response Time").
  - NOC wallboard's counts bar has no title (it showed "Root").
- Checked: Map Studio's tests 35 pass (the template test also checks the alarms table's 500 rows), status harness ALL PASS, compare
  all identical, jqsim no script broken; only the Status counts files changed among the objects (run the install script again).
- Lab PRTG (web copies 23 to 26): all six templates on the canvas with live data, every object installed. Data center environment
  pushed into a throwaway map (2298 "Map Studio test - templates (safe to delete)", made with Map Studio's New map, deleted
  afterwards, map list back to 22): classic View Map looked like the canvas, Racks tiles with whole names after the fix. In the lab
  the stand-in sensor (PRTG's Probe Health) is in a simulated error, so the sensor objects show "No data" in red until a sensor is
  chosen; on a normal PRTG it is Up with a value. Not checked on the real PRTG: the other five templates pushed (only seen on the
  canvas, which shows PRTG's own drawing of each object), Map Designer, hover preview, the new UI, public links.

## Dashboard light and Dashboard dark looks (1.28.0, 2026-12-02)

- The owner asked for a look matching the dashboard mockups (1.26.0), if none was similar, for every object type. Measured from the
  mockup pictures (colours sampled in Chromium): light: page #F1F1F3, header #050F33, cards white with a border about #D7D8DC, no
  shadow, headings #5E5D62 (small, not bold-looking), numbers near #050F33, table text #2B2B33, row lines #E7E7E9, bars #007DB8
  (PRTG blue), tracks #E5E6EA; dark (wallboards): page #0E1122, cards #050F33, headings #CAE2FA, values white, units #CCE0FB, PRTG
  cyan #00ADEF. The closest looks were PRTG new UI (navy 16 px headings, soft shadow, #0F67FF) and Brand navy (#0A1742 cards, Inter,
  #8C9AC2 headings): not the same, and the mockups use a light and a dark style, so two looks were added.
- `LOOKS` and `LOOKORDER` (09-objects.js): 'Dashboard light' and 'Dashboard dark' after Brand navy. The builder-based objects take them
  from there; the hand-written ones (Table, Text, Shape, Map directory, Fence) from `types/looks13.json`, whose two new entries were
  made by a converter from `lookOf` that reproduces the 13 existing entries exactly (field map: bg=cardBg, ts=titleStyle,
  tfg=titleColor for a bar title else titleText, hs/hbg/hfg/caps=head*, cellx=cellX, zebra=zebraBg when the look sets one). Their
  page colours were added to the map background presets (`BGPRE` in 07-push.js) and to `BGSOLID` (06-dashboard.js), which Map
  Studio's Background panel and the Background object's Color menu offer. Geo map and Link style still have no Looks menu (as
  decided in 1.19.0); their code carries the list but shows no look.
- Every object's code file changed (the look list is in each); the kit copies match Map Studio's own files for the default, all 15
  looks and the variants (compare all identical, 17 files per type), jqsim no script broken, every object's harness ALL PASS, Map
  Studio's tests 34 pass.
- Lab PRTG: all 16 objects installed (32 files, read back identical). Map 2292: the table (item 1) set to Dashboard dark and the
  status counts (item 6) to Dashboard light from their gear bars (both bars list 15 looks, the new two last): navy card with light
  headings, and white card with a thin border and a small grey heading; both items written back, read back identical (empty HTML
  Before). Not checked: the other types' new looks on the real PRTG (stand-in only), the new UI.

## A Graph's bars on Map Studio's canvas (1.27.1, 2026-12-02)

- Found in 1.27.0, fixed at the owner's request: a Graph set to Bars drew nothing on Map Studio's canvas (with old settings too).
  Cause: an object in a preview frame gets PRTG data by asking Map Studio (`pm-hist` message; the page makes the read-only request
  with its own login, `07-push.js`). That answer accepted only what a history graph asks (`content=channels`, columns up to 40
  characters); the bars ask for `content=sensors`, longer columns and `count=*`, so the request was dropped without an answer and
  the bars waited (data-g loading). Now `content` may be channels or sensors, columns up to 120 characters, and `count` `*` or a
  number. Still only `/api/historicdata.json` and `/api/table.json`, still only from this page's own preview frames.
- Stand-in: `/controls/mapobjectpreview.htm` now fills in `<@objectid>` from `dependency_` as PRTG does (it was left as it was,
  so the object had no id to ask about); the 1028 sensors got a value and a device. New test: a Graph set to Bars of the sensors
  below, named by device, on the canvas draws "PRTG Core Server 100 % ; App host 83 %" (read from the sandboxed preview frame with
  Playwright); without the fix the same test fails. Map Studio's tests 34 pass.
- Lab PRTG, web copy build 21 (= 1.27.1): a Graph on Root, bars of sensors named Ping, by device, by limits, 5 most: the canvas drew
  the five highest pings with device names (108, 12, 9, 6, 5 ms) in the look's blue; deleted again. (Build 21's 01-config.js has the
  changelog's apostrophe as the character, the repository as ’: same text on screen; the installed file was left as it is.)
- Not checked: the extension itself in Chrome (web copy only, same code).

## Tile target line and top-N bars (1.27.0, 2026-12-01)

- The two quick wins from the mockups review (1.26.0), as shown to the owner in a mockup first.
- Tile, stat kind (`tileRuntime`, `tileConfig`, `blankTL` in 09-objects.js): a line under the value, `tgt` (a number), `tgtGood` (high:
  "target", low: "limit"), `tgtNear` (a margin, blank = no yellow). Higher is better: missed under the target (red, ", missed"),
  close when under target + margin (yellow, ", close"), else met (green); lower is better the other way round. The value is the
  channel's raw value in display units (`lastvalueraw` scaled as the bar gauge does), else the shown value; the unit is the
  value's. Written into the settings only when a target is set, so other tiles' files are as before apart from the shared code.
  Choices: the object's Tile menu (Target, Better when the value is Higher | Lower, Yellow when this close), Map Studio's side
  panel (`TGOODS`).
- Graph, Bars of the sensors below (`barsRuntime`, `barsConfig`): `blab` (name each bar by the sensor, the device, or both; asks
  PRTG for the `device` column only then), `bord` (highest first, as before, or lowest first, e.g. free disk space), and a new bar
  colouring `bcolor:'limits'` (the look's first colour; warning, down and unusual in PRTG's colours). "Most bars shown" was there.
  Choices in the object's Graph menu, Map Studio's Graph menu and side panel (`BLABS`, `BORDS`, `GRPICK.bcolor`).
- Industrial is a Tile underneath (one runtime), so its code file changed too; no other type's did (compare all identical).
- Checked: harness tile (new: target met, missed with lower is better, close, missed, none without a target), graph (new: three
  bars named by device, lowest first, blue / red / yellow by state) and ind ALL PASS; variants: every new choice can change on the
  map (graph's kind, period, legend and axis change the file as before); jqsim no script broken; Map Studio's tests 33 pass. Lab
  PRTG: map 2292 item 7 (Tile on a Ping sensor, 0 msec): Target 50, Lower: "limit 50 msec" green; Yellow when within 60:
  "limit 50 msec, close" yellow; item 2 (Graph on that sensor) as bars of the sensors below says "No data" (a sensor has none
  below, as before); both items written back, read back identical. A Graph item added to throwaway map 2231 on Root with
  bars of sensors named Ping, by device, by limits, 5 most: View Map showed the five highest pings with their device names
  (64, 34, 8, 7, 3 ms), all in the look's blue (none past a limit); the item deleted again (the map's items as before). Web copy
  build 20 (= 1.27.0) runs.
- Found, not changed then: Map Studio's canvas preview of a Graph set to Bars drew no bars (also with the settings from before
  1.27.0); fixed in 1.27.1.
- Not checked: a bar past a limit in yellow or red on the real PRTG (no sensor past a limit among the pings; checked on the
  stand-in), public links (bars need a signed-in session, as before), the new UI.

## Status counts: one tile per device or group (1.26.0, 2026-12-01)

- Came from the owner's review of 17 dashboard mockups made by another model (IT, OT and MSP; a PDF of pictures, not kept in the
  repo). Compared with Map Studio's objects (from their option lists, not built): covered are status counts, alarm tables, sunburst,
  Geo map, gauges with zones, the hour-by-day heatmap, one sensor's graph, process pictures. Missing, by how many mockups need them:
  a status tile grid (7), a chart of several sensors with a dashed limit line (7), a KPI tile with a "target" line (most), a ranked
  top-N bar list (8), a table with bars in cells (6), a machine state timeline (1), an event list (2); also phone alarm cards with
  Acknowledge and header pickers (device, time range), and data PRTG does not have (tickets, SLA targets, OEE). Suggested to the
  owner: the tile grid inside Status counts (accepted), then a Tile target line and Graph Bars top-N, then the multi-sensor chart;
  skip the event list, phone cards and pickers. The rest waits for the owner (CLAUDE.md section 6, offered).
- Measured on the lab PRTG first: `content=devices` under a group or probe lists every device below it (recursive; 21 under the
  probe), `content=groups` gives each group's `parentid` (the object itself is in the list too); each row has the sensor counts per
  state (downsens, partialdownsens, downacksens, warnsens, unusualsens, upsens, pausedsens, totalsens). A device's own status is not
  its worst sensor (a device with 2 sensors down said Up), so a tile's colour comes from the counts. With `noraw='1'` (as Map
  Studio's files ask) PRTG writes each count as a link to the sensors (`<a href="/sensors.htm?id=..&filter_status=5">2</a>`), empty
  when 0: only the link's text is the number (the first version read the digits of the address too: fixed, and the harness now
  writes counts that way).
- `buildStatus` (09-objects.js) writes two more lists into the file next to the sensors (`"devs"` and `"grps"`, at most 100 rows each,
  sorted by name, only the columns needed), in every Status counts file, so the choice can change on the map (variants: every choice
  can change on the map) and it works where no call to PRTG can be made (public links, previews). Cost measured on map 2292 item 6
  ("1st group", 20 devices): the sensor list 1.8 KB, the device list 7.4 KB, the group list 57 bytes, per refresh, also when it shows
  counts.
- `statusRuntime`: Shows counts (as before, the default), a tile per device, or a tile per group (the groups whose parent is the
  object). Each tile: the name and "Down: 1 sensor", "Warning: 2 sensors", "Up", "Paused", "No sensors"; PRTG's state colours from
  the look; Order worst first (down, ack, warning, unusual, unknown, paused, up) or by name; "Grey out the tiles that are up". The
  tiles fit the object (the number of columns that makes them biggest, at least 80 px wide); below 30 px high the tiles are about
  110 x 34 and the last says "+N more"; below 44 px only the name shows; Box height fixes the row height; a resize draws them again
  (one ResizeObserver, `root.__sgRO`). Choices: Map Studio's Tiles menu and side panel (`SSHOWS`, `SORDERS`), the object's bar
  (`types/status`: spec show, order, calm; Shows at the top of Tiles, the counts' own choices only for counts).
- Checked: harness status ALL PASS (new: a tile per device, worst first, "Warning: 2 sensors", back to counts), compare all
  identical, jqsim no script broken, Map Studio's tests 33 pass, only the status files changed. Lab PRTG, map 2292 item 6 (on "1st
  group", 360 x 200; its empty HTML Before kept and written back after, read back identical): counts as before (Up 52, Warning 3,
  Down 10, Paused 1); a tile per device from its bar: 20 tiles matching PRTG's own counts (10 down, 2 warning, RemoteProbe "No
  sensors", 7 up, worst first); in 360 x 200: 3 columns, 8 tiles and "+12 more"; made 760 x 330 on screen: all 20 in 6 columns,
  and back; the Map Designer draws the same.
- Not checked: a tile per group on the real PRTG (the lab has no group with subgroups under that item; checked on the stand-in only),
  public links, the new UI, the hover preview (PRTG cuts its lists to 5 rows there).

## Background as an object (1.25.0, 2026-12-01)

- Step 5 of the owner's second list (CLAUDE.md section 6), the last one. Measured first on a new throwaway map (2294 "Map Studio
  test - background (safe to delete)", made with `addmap2.htm`, one Text item; deleted afterwards with `deleteobject.htm`, the map
  list back to 21) from the map's own page (classic View Map, signed in as the lab's administrator):
  - the map is drawn on `#mapview` (no frame on 26.4's `map.htm`), its colour and picture in its inline style
    (`background-color: #FFFFFF; background-repeat:no-repeat;`, plus `background-image:url(/mapbackground/<hash>.png?id=..&..)`);
  - the settings form `/controls/objectdata.htm?objecttype=map&id=` has name_, tags_, a hidden `comments` holding `*********`
    (PRTG's own form sends it back as it is), ownerid_, timezone_, tagfilter_, width_, height_, mapautoscale_, usebgimage_ (radio
    1/0), bgcolor_, pubaccess_, mapurl_, accessrights_*; `/editsettings` (multipart, anti-csrf-token) answered 200 and kept a new
    colour, a picture (upfile_, usebgimage_=1) and no picture (usebgimage_=0);
  - PRTG's own refresh showed the new colour 14 s later and a new picture 14 s later, without reloading the page (a new
    `#mapview`). PRTG keeps one picture file per map (same path) and gives its address a new cache-breaker each time, so a
    replaced picture is not shown from the browser's cache;
  - Chrome draws a CSS background (Map Studio's patterns and gradients) into a canvas through an SVG `foreignObject` without
    tainting it, so it can be sent to PRTG as a PNG.
  - Not measured: a PRTG user who may not change the map (the object then says PRTG did not keep it), the public page (the bar
    says only someone signed in can change it), the new UI.
- The object (`types/bg`, hand-written like Shape: `LEGACY.bg` in `tools/build.js`; `bgCode` copies `BGPRE`, `BGSOLID`, `bgCss` from
  06-dashboard.js and `rgba` from 04-page.js and checks they run on their own): `map-studio-object-bg.htm`, 48 x 48, invisible
  on the map (dashed outline and gear under the mouse), "Map background: change it with the gear in View Map" only in the
  designer and previews. Bar: Color (Map Studio's 9 colours, another colour; a colour takes the picture off), Patterns (the 12
  backgrounds of Map Studio's Background panel, made into a PNG of the map's size from width_/height_, the pattern's base colour
  as the map's colour), Picture (Place it: Fill, Fit, Stretch, As it is; Choose a picture..., drawn onto a JPG of the map's size
  with the map's colour round it; Remove the picture; files over 20 MB refused), Undo, a line saying what the map has and what
  happened. Each choice is one call chain (`job`: form read, sent whole, read back to check) and the map on this page changes at
  once (`liveShow`). The item's own settings keep only `place` and `last` (the last choice with a time, so the bar's Undo is
  enabled); when Undo brings back the settings the bar opened with, `apply` restores the map's background as it was then
  (`remember` keeps the colour and the picture itself on `R`, which survives PRTG's refresh). Messages go to the bar on screen
  (`barHost()`): after PRTG's refresh the newest page has taken the bar over.
- Map Studio: the Background tile's panel has "On the map in PRTG" with Add / Select the Background object (one per map,
  `DASHAPI.findTpl`); no tile of its own. In Map Studio its bar says to use the gear in PRTG and has Open Background (no Duplicate).
  Setup installs it with the others (16 objects, 32 files in the script).
- Checked: harness bg ALL PASS (three new checks with a stand-in map settings form: a colour sent and shown at once, a pattern sent
  as a 1200 x 700 PNG and shown, Undo back to white with no picture); the other 15 objects' files unchanged (compare all identical,
  jqsim no script broken); Map Studio's tests 33 pass (new: the Background object from the panel). Lab PRTG, map 2294: the bar
  read "#1D5A80"; real clicks on Patterns > Blueprint grid: sent, shown at once, and after PRTG's refresh (the bar taken over);
  Picture, Fit, an 800 x 400 test picture: arrived 1200 x 700, the picture in the middle, the map's colour above and below; Undo
  (a real click): back to #1D5A80 and no picture; a colour (Executive dark) and Undo again with the corrected message. Web copy
  build 19 (= 1.25.0): Add the Background object, its bar Layer | Open Background | Delete | Public links | x, deleted again.
- Not checked: a PRTG user without the right to change the map, the public page, the new UI, the Map Designer's own canvas
  (the gear works there since 1.20.0; the designer may not show the new background until it reloads).

## Link style: a text in the middle of each line (1.24.0, 2026-12-01)

- Step 4 of the owner's second list (CLAUDE.md section 6). Measured first on the lab PRTG (26.4), map 2254: every line PRTG draws
  says which two items it joins, `<line id="connection_2_4" class="elmfrom2 elmto4 connectionline" fromsubid="2" tosubid="4">`,
  the same in View Map and in the Map Designer; items are `#mapelement_<map>_<subid>`. `#mapsvg` takes clicks (pointer-events
  auto) wherever no item lies over it. Not measured: the public map page (its lines are `connectionlineGradient`; if they carry
  no subids, no text is drawn there).
- `mlsRuntime` (09-objects.js): `keyOf(line)` = "from_to"; with `C.lbl` (pill, solid = Filled, plain = Text only) and `C.texts`
  each line's text is drawn over the lines (`lblOn`, the same three styles as Map Studio's connector labels, width from the text's
  own box), at the middle of the part of the line not covered by its two items (`freeMid`, 40 steps along the path; PRTG draws
  lines centre to centre, under the items). While the Link style's bar is open on the map (`window.__mlsEd`), each line gets an
  invisible wider path to click (`.mls-hit`, pointer-events stroke) and the picked one a blue mark. `window.__mls.redraw`.
  `lkCfg` adds lbl, lsize and texts only when a style is chosen, so Link style files without text keep their settings (the
  runtime's own code changed, so every Link style file built by the Object builder differs from 1.23.0; no other type's does).
- The object (`types/links`): spec lbl, lsize, texts (a new kind, `['texts',60]`, cleaned by a `cleanSpec` in `extra.js` that
  replaces kit.js's for this type only, so the shared code and the other 14 code files are byte-identical); a Text menu (pictures
  from `lblThumb`, size, "Each line's own text": the marked line by its items' titles, a box, Remove). A click on a line opens
  the Text menu and puts the cursor in the box; typing a text while No text is chosen switches to Pill. In Map Studio (no lines)
  the menu says to click a line in PRTG.
- Checked: stand-in harness links ALL PASS (new check: click line 2_4, type, drawn on that line only, saved as
  `"texts":{"2_4":"10 Gbps"}`; the harness lines now carry PRTG's attributes); compare all identical; jqsim no script broken;
  Map Studio's tests 32 pass. Lab PRTG, map 2292 (its Link style item 11 had an empty HTML Before): two test lines added the way
  the designer saves them (`editmapobject` `addconnection`, items 1 to 2 and 6 to 7); gear, a real mouse click on line 6_7
  opened Text with "The marked line, from 1st group to Ping v2", typed 10 Gbps: drawn and Saved; after a reload it came back
  (in the gap between the items, after `freeMid`; before it the pill was half under the left item); Filled checked; with the bar
  closed no line is clickable. Cleaned up: item 11's HTML Before written back empty (read back identical to before), both lines
  removed (`delallconnections`), the map has 18 items and no lines.
- Not checked: the public map page, PRTG's new UI, a line drawn with one of the Connector looks (the label code path is the same).

## Native PRTG Objects: PRTG's own files, Device and Size (1.23.0, 2026-12-01)

- Step 3 of the owner's second list (CLAUDE.md section 6). The list behind the Native PRTG Objects tile shows PRTG's own object
  files only: `prtgOwn` in `07-push.js` leaves out every entry whose file or name says Map Studio (`map[-_\s]*studio`, which also
  catches a stray "AyerMap Studio" file on the lab PRTG) and the files kept in Your objects in this browser. The categories are
  PRTG's own (the keys of PRTG's object list); a category left empty disappears. The "Built with Map Studio only" switch and the
  "Not in PRTG yet" note about Object builder files are gone from this list (`S.catalog` itself is unchanged, so Review's missing
  file check and older canvases still see every file). Measured on the lab PRTG: on PRTG 26.4 every stock file starts with a BOM
  and the Map Studio files don't; not used, the name rule is enough.
- The bar of such an object on the canvas (`natBar`/`natSync` in `06-dashboard.js`, inside `fbarBuild`): Device (what it shows,
  which kinds it works on from `PUSHAPI.kindsFor`, Show the device tree; the button turns amber while it shows a stand-in), Size
  (Automatic / I set the size / As big as PRTG draws it, Width and Height), then Layer, Duplicate, Delete. No link and no text
  settings. `DASHAPI.barOnly` hides the side panel for every PRTG object (older Object builder files on old canvases included).
  The Data menu of Map Studio's own objects now says the tree is beside the canvas (`kindWords`, `showTree` shared).
- Checked on the lab PRTG with web copy build 18 (= 1.23.0): 786 files in PRTG's list, 83 of them Map Studio's; the list showed
  703 in 17 of PRTG's categories (Default Icons A/B, Icons A/B/C and their Static, Status Icons, Cluster, Data Tables, Device Tree
  Views, Status Donuts, Geo Maps, Graphs, Shapes, Top 10 Lists); searching "studio" found nothing. Status Icons: Traffic light
  added with Add to canvas: bar Device | Size | Layer | Duplicate | Delete, side panel hidden, Device said "a stand-in" and "Works
  on a sensor"; a click on Core Health in the tree set it; Size to I set the size, 260 x 140; PRTG drew it green; deleted with the
  bar's Delete (nothing published). Stand-in: tests 32 pass (two new: the list, the bar).
- Not checked: publishing a native object (its push is unchanged since before), the extension itself (web copy only), the new UI.

## The device tree in its own column (1.22.1, 2026-12-01)

- The owner wanted the device tree always in view (under the tiles it scrolled away), approved a mockup with it right of the
  canvas, and asked to keep the tree's format. `#tgtbox` (unchanged inside) moves into `<aside id="dtree">` between `#stage` and
  `#drail` (`10-dashtabs.js`); the main grid is `350px minmax(0,1fr) auto 60px` with each column placed explicitly. It shows in the
  Design step only (`body[data-dstep]`, set by `show()`), 300 px wide and full height (the tree fills it). The Devices button on
  the right-hand bar (`#dtreebtn`, only in Design) folds it away and back, remembered in this browser (`prtgMapTool.treeFolded`);
  each change fires `resize`, so the canvas fits the room left. When not connected it says so. The Data menu's "Show the device
  tree" unfolds it.
- Checked on the lab PRTG with web copy build 17 (= 1.22.1): the column 300 x 997 with the real tree; a Gauge added, one click on
  Core Health (Autonomous) in the column set its target; Devices folded it (canvas area 1407 -> 1707 px) and back, the object's
  bar stayed; the test gauge deleted (nothing published). Stand-in: Map Studio's tests 30 pass (the tree check now looks for the
  column right of the canvas); folding, remembering after a reload, and the column and button only in Design checked in the
  stand-in.
- Not checked: the extension itself (web copy only), windows narrower than 1600 px.

## The new Design step: tiles, device tree, the bar on the canvas (1.22.0, 2026-12-01)

- Step 2 of the owner's second list (CLAUDE.md section 6), as in the owner's screenshot of the Design step.
- Tiles (`10-dashtabs.js`): the 13 objects, Fence, Line, Map directory, then Background and Native PRTG Objects (the old PRTG Server
  Objects tile and section, renamed; step 3 reworks the list). No PRTG objects group tile any more; Frame and Connector tiles
  removed from `app.html`. Canvases saved before keep their frames and connectors (their code stays).
- Device tree (`#tgtbox`) moved out of the object list into `.treehold` under the tiles, always shown when connected. With an
  object selected one click on an entry sets what it shows (`trClickUse` in `07-push.js`; `DASHAPI.takesData` says which items
  read PRTG data); drag onto an object as before. The Use as target button only shows for the defaults and the plain list. Its
  heading stays hidden like every `p.note` without `pst` (a global rule), as in the owner's screenshot.
- The bar on the canvas (`06-dashboard.js`): selecting one of the 16 objects puts the object's own bar (its code file, `ED.float`
  in `common/bar.js`) into the canvas's floating box `#dfbar` (class `fb-gear`), placed like the other items' bar. Map Studio adds
  Data (what it shows, and how to choose), Layer, Duplicate and Delete (`gearExtra`); Public links is in the bar; × deselects. The
  side panel shows nothing for them (`DASHAPI.gearItem`). Fence, Line and Map directory get the bar too: their settings are turned
  into the bar's (`gearCfg`, from `OBJAPI.fence/mapdir.before`) and back (`gearSet`, `fromBefore`), the points and kind kept.
  `tplForm`, `fenceForm` and `mapdirForm` removed.
- Found and fixed: Map Studio's shortcuts looked at the event's target, which for a key typed in a bar inside a shadow root is the
  bar's host, so Backspace in the bar's Title box deleted the item (already so with the docked bar). Now `composedPath()[0]`, and
  the floating bar stops its keys.
- Layouts no longer add frames (`layLookApply`, the "A frame in each cell" switch shows only on a canvas that has them).
- Checked on the lab PRTG with web copy build 16 (= 1.22.0, files added beside build 15; objects installed with
  `tools/install.ps1`, all read back identical): tiles in the new order; the device tree (after switching the web copy's saved
  plain-list choice back to the tree) from the real PRTG; a Graph added, its bar on the canvas with Looks | Colors | Graph | Title |
  Data | Layer | Duplicate | Delete | Public links | ×, side panel empty; Executive dark picked in the bar; a click on Core Health
  (Autonomous) set its target; Fence: width 4 -> 9 from the bar, its 8 points kept; Map directory: Dark card from the bar; both
  deleted with the bar's Delete; the Graph published to map 2231 (Added 1 item, checked), drawn in View Map with its gear and the
  look in HTML Before, then Undo (Removed 1 item; the map's item list back to the same length). Native PRTG Objects opens PRTG's
  list (789 entries). Stand-in: all 15 ALL PASS; Map Studio's tests 30 pass (new: the tiles, the bar on the canvas with nothing in
  the side panel, Backspace in the bar, one click in the tree). `tests/shots-design.js` takes screenshots of the Design step.
- Not checked: the extension itself on the real PRTG (only the web copy, same code), screen sizes other than 1600 x 950 in the
  stand-in, the new UI.

## The gear bar saves by itself (1.21.0, 2026-12-01)

- Step 1 of the owner's second list of 2026-12-01 (see CLAUDE.md section 6). All in the objects' shared code (`common/bar.js`,
  `common/tail.js`, `common/core.js`, `tools/barcss.js`); Map Studio's extension code is unchanged apart from the version and the
  templates. Every code file has a new name, so Setup asks to install again.
- The Save menu is gone. Every change is saved for everyone by itself, `SAVEMS` (1 s) after the last change (`queueSave`,
  `saveNow`; one save at a time, a change during a save is saved after it). The bar says Saving… / Saved / Not saved (click to try
  again; a refusal says the account may not change the map). Undo (`R.undo`) goes back to the settings and size the object had when
  the bar was opened, and saves that. Public links is a switch of its own in the bar (hidden on a public link). × closes; what is
  not saved yet is saved then (`doneBar`), and if PRTG refuses, the object goes back to what PRTG has. Gone with the menu: Start
  over and Only on this browser. Signed in, an older look kept only in this browser is no longer shown (`savedRaw` reads this
  browser's own only on a public link); on a public link a visitor's changes are kept in their browser, nothing is sent.
- Measured on the lab PRTG 26.4 (classic View Map, map 2292): View Map loads the map's page again every 30 to 60 s, the new page
  first, the old one removed a moment later. The bar left on the top page then no longer answers clicks, and a save waiting on a
  timer is lost (the bar stayed on Saving…). So the 1.18.1 note "a bar left open survives PRTG's refresh" held only for what was
  seen, not for the buttons. Fixed: each run remembers its page (`R.doc`); a new run takes over once the old page has no window
  (`takeOver` in `tail.js`, checked every 0.5 s for up to 30 s): the old bar is removed and opened again with the menu that was
  open (`R.menu`), and a waiting save is made again. A page still alive (View Map while the Map Designer tab runs) is left alone,
  and a bar whose object is now elsewhere (`R.where`) is closed.
- Checked on the lab PRTG (map 2292, after installing with `tools/install.ps1`, which now also takes `fence` and `mapdir`; all 30
  files read back identical): Graph in View Map: two looks picked quickly sent one save, PRTG kept the second; Public links on sent
  one save (`publicGear:true`); Undo sent one save and went back; a drag of the size handle sent one save (420 x 339 stored);
  after PRTG loaded the page again, a new bar with the Looks menu open, and a look picked there was saved. Gauge in the Map
  Designer: one save, PRTG kept it, the Properties panel's HTML Before was brought up to date, the outline stays off there. Both
  items then put back as they were (empty HTML Before, 360 x 300 and 300 x 220). Stand-in: all 15 ALL PASS (new checks: saving by
  itself and how many saves, Public links, Undo, closing sends nothing new, the page loaded again with a save waiting, open and
  just closed; the last two fail with the takeover switched off). Map Studio's tests 27 pass; `compare.js` all identical.
- Not checked on the real PRTG: a save cut off by PRTG's refresh (only in the stand-in), public links, the new UI, two people on
  one item at once (last save wins).

## The gear in PRTG's Map Designer (1.20.0, 2026-12-01)

- Measured first on map 2292 (see CLAUDE.md section 6, E): moving sends `top,left` only; the Properties panel's Save sends all
  fields and wiped a look saved after the item was selected.
- Built: the gear shows in the designer (`tail.js`); no size outline there (`bar.js`, `tail.js`); after Save for everyone the
  panel's HTML Before is brought up to date (`designerPanel` in `save.js`); the gear is above PRTG's `.map_object_overlay`
  (z-index 99999 on every designer item) at 100000 (`kit.css`, the table's `style.css`).
- Checked on the lab PRTG: Graph selected in the designer, its gear opened the bar (item neither moved nor deselected), Executive
  dark saved for everyone, the panel showed the new HTML Before, the panel's Save (layer retyped) kept the look; then put back as
  it was. After installing, 11 of the 18 gears on map 2292 were the top element at their spot; the other 7 were off screen, under
  the Properties panel or under other items of that test map. Stand-in: all 15 ALL PASS (the harness now expects the gear in the
  designer); Map Studio's tests 27 pass.
- Not checked: two browsers on the same item at once (last save wins).

## One standard bar and the 13 looks on every object (1.19.0, 2026-12-01)

- As in the mockup the owner approved: see CLAUDE.md section 6, D. Kit objects were already in this order.
- Checked on the lab PRTG (map 2292, after the Setup script, which rewrote only the five changed objects; read back identical):
  the bars read Text: Looks, Colors, Text, Save; Shape: Looks, Colors, Shape, Save; Map directory: Looks, Colors, Maps, Title,
  Save; a Text banner with Executive dark is dark with light words; a Shape with Corporate blue is navy; a Map directory with Dark
  card has dark links with light words (looked at only, not saved). Stand-in: all 15 ALL PASS (the harness checks Text's Flexible
  by its font size); Map Studio's tests 27 pass.
- Not checked: Map Studio's own Map directory and fence editors reading back a look saved with the gear (code only).

## PRTG objects fixed in PRTG (1.18.1, 2026-12-01)

- Fixes B1 to B6 of CLAUDE.md section 6, all in the objects' shared code (`common/bar.js`, `common/tail.js`, `tools/build.js`)
  and the gauge's type; Map Studio's extension code is unchanged apart from the version and the templates it carries. Every
  code file has a new name, so Setup asks to install again.
- Checked on the lab PRTG (map 2292, after installing with the Setup script, read back identical): a Text dropped in the Map
  Designer arrives without scripts and is started by the watcher; a second gear closes the first bar, and bars sit below the
  tabs; switching to the Map Designer closes the bar, View Map does not reopen it; a bar left open survives PRTG's refresh; the
  gauge with Executive dark has a dark card and dial; in the object list's preview (Root selected) Fence 232x174 with its
  outline and the note, Map directory 232x155, Shape 232x128, Gauge/Industrial/Tile with the note. Stand-in: all 15 ALL PASS,
  Map Studio's tests 27 pass.
- Not checked: public links; the note's wording on other kinds than Sensor.

## PRTG objects measured in PRTG (2026-12-01, no change)

The owner's list (gear in PRTG's Map Designer, previews, the bar across tabs, the Incompatible message, one bar at a time, gauge
looks, one standard of looks) was measured first on the lab PRTG 26.4 with web copy 1.18.0. Map 2292 "Map Studio test - all
objects (safe to delete)" holds the 15 objects in a grid (sensor objects on Ping v2, the others on 1st group), plus a Map
directory and a Text dropped in PRTG's Map Designer for the test. The findings and planned fixes are in CLAUDE.md section 6
(A and B). Measured how: the page's own elements read with JavaScript (`__mst`, sizes, scripts inside each object, bar hosts on
the page); the object list's previews opened one by one with jQuery's mouseenter on each list entry. In the Map Designer the
items' ids are the same as in View Map (`mapelement_<map>_<sub>`). Not measured yet: the gear in the Map Designer (point E),
public links.

## Fence / line and Map directory with a gear (1.18.0, 2026-12-01)

- **Same files, now with a gear**: `map-studio-fence.htm` and `map-studio-map-directory.htm` keep their names, category and
  markup. `tools/own.js` builds them with Map Studio's own code (the fence through kitrun; the map directory's block, from
  `var MD_FILE=` to `var MDSAMPLE=`, is copied and run, as it sits outside PURE2), takes out their script and gives them the shared
  gear code. Their settings stay in their own tag (`msf-cfg`, `msd-cfg`) in the shape their drawing reads, so Map Studio's
  editors (the fence points on the canvas) and the gear read and write the same thing. The shared code got `CFGCLS` (the tag's
  class; `mst-cfg` for the others), which changed every code file's name: Setup shows all as an older version until installed.
- **Fence bar**: Line (width, pattern, smooth, posts, glow, white edge, tint), When it is down (which side breaks, words at the
  break, own words, sparks, hide while up); the points stay in the Map designer. On View Map a fence lets clicks through, so its
  gear shows only with the mouse over the top right corner of its box (CSS `pointer-events:auto` on the gear).
- **Map directory bar**: Style (shown as, title, text size, mark this map, background), Colours (the four themes, accent), Maps
  (group by, hide, what a click opens, new tab). The map list is asked again 150 ms after a change.
- **Map designer**: their tiles moved into PRTG objects; their install buttons gave way to a note (Setup installs them); Review
  also notices a fence or map directory restyled with the gear (settings compared whatever their key order) and takes the look
  over (`DASHAPI.lookTake`). The index marks them `own`, so they are not added as docked-bar objects.
- Tests: 27 pass (new: a fence restyled on the map is noticed and taken over, points kept). Harness: fence and mapdir ALL PASS
  (the harness now knows each type's tag, and points at the fence's gear itself).
- **Checked on the lab PRTG**: the Setup script replaced the two files (backups on the Desktop, `Claude outputs`, and in the
  script's own backup folder) and installed every new code file, all read back identical; web build 10: Setup "All 15 objects
  are installed in PRTG and up to date"; a fence (on a Ping sensor) and a map directory published to map 2231 (19 map links,
  outline drawn); the fence's gear changed its width to 12 and saved it for everyone; Review warned and took it over, points
  unchanged. They sit below the bottom edge of that test map (the offset used), so no picture was taken.
- **Not checked**: the map directory's gear on the real map (only in the stand-in); the extension itself (web copy only).

## Old Label, Button, Banner and Shape tiles removed (1.17.1, 2026-12-01)

- The owner chose to replace them with the Text and Shape objects ("Yes, replace them"). Only the four tiles in app.html went;
  the code that draws and edits those pieces stays, so canvases, saved layouts and maps made with them keep working (a
  Connector is still a line shape inside). PRTG objects is now the first Build tile, and PRTG Server Objects takes one cell, so
  the Build tiles fit in two rows of four.
- Tests: 26 pass. Not checked on the real PRTG (no change to what is sent to PRTG).

## Text and Shape as PRTG objects (1.17.0, 2026-12-01)

The owner asked for Text and Shape as installed objects with a gear ("for consistency"), after a review of the Design tiles
(mockup: PRTG objects and "drawn on the map"). Frame, Connector and Background were not changed: a Connector is best as PRTG's own
link, and the background is a map setting.
- **Text** (`types/text`, hand-written, built like the table): plain words, a button with a link (a map number, or a web address;
  anything that is not http(s), / or mailto gets https:// in front), or a banner. Bar: Style (kind and 12 styles), Text (words
  with line breaks, a second line, alignment, weight, italic, capitals, Fit, colour), Box (fill, strength, border, corners, room,
  shadow), Link; quick: font, size, Fit, Caps. The words are put in with textContent, never as HTML.
- **Shape** (`types/shape`): Map Studio's own shapes. Their list, picker groups and outlines (from `var SHAPES=` to `var SHF=` in
  06-dashboard.js) are copied in at build time and run on their own (checked by build.js). Boxes, block arrows (with direction),
  flowchart shapes and callouts with words inside; lines, arrows and flowing arrows drawn across the box in its direction, with
  pattern, start and end heads (arrow, open arrow, dot) and a moving pattern. Elbow and curved lines stay with the Map
  designer's Connector. Drawn again when the item is resized.
- Both: no PRTG data, so no target (the Map designer hides the target fields; the index gives them no kinds); without their
  script they show the word "Text" or a blue box. `tools/build.js` LEGACY gains `kitcss` (the gear's styles) and `pre`.
- Tests: 26 pass (counts now 13 objects). Harness: text and shape ALL PASS (gear, bar, menus, Save for everyone, size outline,
  public links, PRTG's Map Designer and hover preview).
- **Checked on the lab PRTG**: the Setup script installed the two object files and code files (the other 22 unchanged); web
  copy build 7: Setup says all 13 up to date; a Danger banner and a right arrow with "Core network" drawn by PRTG on the canvas;
  published to map 2231 and drawn there with those looks (they sit behind the Site status table there, from the stacking order
  of that test push); the gear on the map opened the Shape bar with its 37 pictures and Hexagon redrew it (closed without saving).
- **Not checked**: the extension itself on the real PRTG (only the web copy); the Text bar on the real map; public links.
- Old Label, Button, Banner and Shape tiles (pasted HTML) are still there; replacing them was proposed, not decided.

## One object per type: phase 4 and release (1.16.0, 2026-12-01)

The release of "one template per object" (phases 2 and 3 below are part of it). Phase 4 took the parts of ChatGPT's interface
proposal (`gui-review-2026-11-30` on the VM's Desktop) with the most effect for the least risk; the full one-screen rebuild was
left out.
- **Opens on the Map designer** (11-start.js `DASHAPI.enter()`); its tab comes first; the Object builder is second, with a tooltip
  saying it is the advanced way (one file per combination). It still runs at start: the frame editor in the designer uses it.
- **PRTG objects first in Design**: their tiles are open while nothing is selected and fold away once something is (the Build
  tiles stay in view while the settings scroll, so they are kept short); the PRTG objects tile reopens them.
- **A new object goes into the first free cell** of the layout (`DASHAPI.add` for `tpl:` types, as `addObject` already did).
- **Data row** on top of a PRTG object's options: what it shows (marked when it is the stand-in default), what kind of PRTG object
  it takes, and Choose..., which opens PRTG's device tree on the right kind (`PUSHAPI.pickTarget`); Use as target then goes back
  to the object's options.
- **"Push" reads "Publish"** on screen (the step, the section, its buttons, the Review warning). The code, the tests and these notes
  keep the word push.
- **Final names in PRTG**: `map-studio-object-<type>.htm`, category "Map Studio", name "Map Studio <Title> - style it with its
  gear" (`fileOf` in tools/build.js). The test files `map-studio-zz-<type>-self-styling.htm` stay installed on the lab PRTG for
  maps 2254 and 2231 and are no longer built; their code files are the same.
- Tests: 26 pass (1 new for the start screen, Data row and Publish; the update notice test no longer assumes a version below
  1.16). Harness (table, graph, links) all pass.
- **Checked on the lab PRTG**: the Setup install script, run on the lab VM, created the 11 new object files and left the 11 code
  files (already there) unchanged, all read back identical. Web copy build 6 (1.16.0): opens on the Map designer, Setup says all
  11 up to date, a Table added with a double-click shows live data, its Data row's Choose... opens the device tree with "Use as
  target for" it.
- **Not checked on the real PRTG**: the extension itself (only the web copy, same code); a Publish of the final-name objects (the
  test names were published in phase 2, same code); public links; PRTG's new UI; the old Object builder flows beyond the tests.
- Left for later (from ChatGPT's list): an edit mode that shows every gear on the PRTG map, a visible way to the Link style,
  search in the objects, one screen without steps.

## One template per object, phase 3: Setup (released in 1.16.0, 2026-12-01)

- **Setup box** in the Map designer's Map step ("Map Studio's objects in PRTG", 07 `tsCheck`/`tsRender`, markup in app.html):
  for each of the 11 objects it says Up to date, Older version (install again), Not installed, or Installed (version not checked).
  Not installed = not in PRTG's object list. The version: PRTG's preview of the object file names the code file it loads
  (`ms-<type>-<hash>.js`), compared with the one in `templates/index.js`. Measured on 26.4: with target 0, or a target of the
  wrong kind ("Incompatible object type"), PRTG still sends the file, so the check reads no data: 11 requests of 3 to 11 KB, made
  when PRTG's object list is read (connect, Check again), not on every refresh.
- **One install script** for everything ("Download the install script", `Install-map-studio-objects.ps1`, about 1.7 MB, too long
  to paste): every code file first, into `webroot\javascript\mapstudio\obj\`, then every object file into `webroot\mapobjects\`
  (08 `installScript`: a file marked `js`; `[ordered]` keeps the order; the old scripts are unchanged otherwise). An existing
  identical file is left alone ("Unchanged"); a different one is backed up first, as before. Also a ZIP with the same files
  under `webroot/...`, to copy by hand. "Check again" reads PRTG's object list again.
- **Fixed in every install script**: PRTG 26.4 runs its core server from `...\PRTG Network Monitor\64 bit\`, so the script
  looked for `webroot` one folder too deep and fell back to the typed folder ("PRTG was not found as a service"). It now also
  looks one level up. Seen on the lab VM; with PRTG in its default folder the fallback had hidden it.
- Tests: 2 new (Setup states with an older version; the script holds 22 files, code first). The stand-in now answers
  `mapobjectpreview.htm` with the template file (or an "older" one, mode `oldtpl`) and serves `/javascript/mapstudio/obj/`;
  a leave-page question is accepted in the tests. 25 pass.
- **Checked on the lab PRTG**: the generated script run on the lab VM found PRTG through its service and reported all 22 files
  Unchanged (nothing written); web copy build 5 showed "All 11 objects are installed in PRTG and up to date".
- **Not checked**: the script installing for real on a PRTG without the files (the stand-in test checks its content only), the
  ZIP copied by hand, the extension itself (only the web copy).

## One template per object, phase 2: the objects in Map Studio's Map designer (released in 1.16.0, 2026-12-01)

Part of the change approved on 2026-12-01 ("Ejecutá tus ideas"); released together as 1.16.0 at the end. Version still 1.15.9.

- **Same bar in both places.** The Map designer edits an object with its own bar using the very bar its gear opens on the map,
  run from the object's own code file and docked in the side panel. `common/bar.js` `openBar(ED)`: with ED it builds into
  `ED.host`, edits `ED.cfg`, sends each change to `ED.change(clean(d))`, has no Save menu, no outline, no placing; menus open
  inline (`DOCKCSS`: `.m{display:contents}`, `.pop` static and full width). It returns `{clean, tag, sync, set, destroy}`.
  `common/tail.js` starts with `if(ED) return openBar(ED)`, before anything is drawn. The code file's entry is now
  `__MSK[type](ITEMID, ED)`, with `root = ED ? ED.root : getElementById(ITEMID)`. So every code file has a new hash.
- **Map Studio carries the templates.** `tools/build.js` also writes `extension/templates/<object file>.htm`,
  `extension/templates/obj/ms-<type>-<hash>.js` and `extension/templates/index.js` (`window.MSTPL`: type, file, category, name,
  title, code file, the kinds of PRTG object it takes, its initial size). The index is made from what is in the folder.
  `app.html` loads `templates/index.js` first; a type's code file is loaded only when one of its items is selected (06, `tplLoad`,
  found next to the index, so the web copy can serve it from its own folder).
- **Map designer** (06-dashboard.js): a "PRTG objects" tile opens one tile per type (10-dashtabs.js; closed again once one is
  added, because the Build tiles stay in view while the settings scroll). Item: `prtgobj` with `p.tpl`, `p.cfg`, and
  `p.before` = `<i class="mst-cfg" data-c="...">` (as the file's own Save writes it: lines of 200, other HTML Before kept). New
  items start on a default of a kind they take (`PUSHAPI.bindFor(kinds)`; `kindsOf` reads MSTPL). A copied map brings the look
  back (`addCopies`). A checkbox sets "gear on public links" (that option lives in the Save menu on the map).
- **Canvas preview**: PRTG's own drawing of the template (it must be installed), with the item's settings put first inside the
  object, where PRTG puts HTML Before (07 `pvCfg`); the frame is drawn again when they change (250 ms after the last change).
- **Review** (07 `reviewTpl`): for each such item pushed before, PRTG's HTML Before is read back (one call per item). When its
  settings differ from what was pushed (someone used Save for everyone on the map), the list says so and "Use the look from the
  map" puts them on the canvas. Otherwise the last save wins, as the owner decided.
- Tests: 4 new checks (tile and docked bar; Push sends the look; Review warning and take-over; copied map). The stand-in now lists
  one template in its catalogue and keeps HTML Before for every item. 23 pass. Harness (table, graph, links) all pass.
- **Checked on the lab PRTG** (web copy build 4, Chrome signed in): Graph added from the tile, bar in the panel, preview follows
  Looks (Executive dark, Dark card), history drawn on a Ping sensor (the Probe Health sensor has nothing to draw, "No data yet");
  pushed to map 2231 and shown there with that look; restyled there with the gear (Teal glass, Save for everyone); Review
  warned and took the look over; the bar then showed Teal glass. All 11 templates reinstalled on the lab PRTG with their new
  code files (old code files stay, as always).
- **Not checked**: the extension itself on the real PRTG (only the web copy, same code); types other than Graph on the real
  PRTG from the Map designer; public links; the new UI. Install of templates from Map Studio is phase 3 (today
  `experiments/self-styling/tools/install.ps1`).

## Map Designer fixes found with the self-styling objects (1.15.8, 2026-11-29)

- The owner asked to fix in Map Studio the three problems the self-styling work found. 09-objects.js only:
  - `statusRuntime`: in PRTG's hover preview (`.previewloading`) an object with no height gets its `initialheight` scaled to the
    width, at most what PRTG's `.preview` box (max-height 200px, its "Preview:" label above) leaves. Was 0 px high and empty.
  - `sbRuntime`: in the hover preview it asks `/api/table.json?content=sensorxref&count=*` (same filters and columns as the file's
    table) once and draws again with all rows (`C.full`), as the donut and status counts have since 1.9.2; and gets the same height
    as above (PRTG gave it 92 px, too low for the ring under the title and legend). Was 4 slices.
  - `indRuntime`: `L[k]<r.max` (twice), `vals.length<2`, `hi-lo<1e-9` written the other way round. PRTG's designer loads objects
    with jQuery, whose htmlPrefilter turned such a comparison plus the next self-closing SVG tag in a string into one tag, so in the
    designer the process value's trend was nested inside its setpoint line and not drawn. **A space after `<` does not help: PRTG
    removes it when it serves the file** (seen in maponly.htm: `vals.length< 2` arrived as `vals.length<2`).
- How it was found and checked: `experiments/self-styling/tools/jqscan.js` (shipped runtimes with the shape: indRuntime, eqsRuntime),
  `jqsim.js` (PRTG's space removal plus jQuery's rewrite on Map Studio's own files: tile and Industrial kinds, machine state, every
  other type's default; all parse, none touches code now; eqsRuntime's matches are whole SVG tags inside strings, rewritten to the
  same tag). `bytecheck.js`: 405 files (every type x 15 looks, tile and Industrial kinds, both gauge engines) against 1.15.7: only
  status counts, sunburst and Industrial lamps/on-off/tank/process value/countdown changed; tables, gauges, graphs, donuts, icons,
  tiles, fence, line and machine-state equipment byte-identical. 18 tests pass.
- On the lab PRTG (map 2254, files built from the new code: `map-studio-zz-1158-status/sunburst/tank/pv.htm`, and
  `map-studio-zz-1157-pv.htm` from 1.15.7 for comparison, all in "Map Studio Tests", items 10 to 12): designer canvas, process value
  1.15.7 `line(polyline)` (trend not drawn), 1.15.8 `line polyline` (trend 278 px); tank 4 limit marks; hover preview: status counts
  111 px, Up 64 / Warning 3 / Down 11 / Paused 1 of 80; sunburst 165 px inside the box, 24 slices, 80 sensors. View Map unchanged.
- The VM's extension folder: its PNGs (icons, gauge pictures) differ from git's (valid PNGs, larger, not in git history); left as
  they were, only the three changed files copied.

## Self-styling Graph: every kind in one file (experiments/self-styling, 2026-12-01, no extension change)

- Phase 1 of the plan (fill the gaps). The Graph is now built from Map Studio's own `buildGraph` like the other kit types (the
  hand-written graph of the first experiment is kept in `types/graph-handmade-old`, not built). One file for every kind Map Studio
  draws itself: History (a sensor), Current values (a sensor's channels, bars), Each sensor's history, All in one chart, Current
  values of the sensors below, Status (device, group, probe). No `checkobjecttype` (`defaults`: `check=false`, `draw='own'`), so
  the same item goes on a sensor or a group; the kind is a setting (`kind`, `bsrc`), with period, chart style, dots, line width,
  fill, grid, bar corners, legend, axis, most channels, bar direction/colours/count, channel names, sensor name/tag filters, main
  channel, most sensors. The bar's Graph menu is Map Studio's: the six "Shows" pictures, then only the options that apply.
- Left out: PRTG's own graph picture (`draw:'pic'`) and toplists (undone in 1.8.5); PRTG's "Graphs of X (period)" title (PRTG
  tags) becomes the object's name.
- Kit change: `jobsOf` calls an optional `jobsExtra(script,out)`, for drawing code of another shape: the graph's
  `graphRuntime(root,C[,src])` and `listRuntime(root,C,draw)` (`RT.__list`, `RT.__multi` in `types/graph/extra.js`). Build check:
  default, 15 looks and 6 variants (every kind) build the same file as Map Studio (`scriptKey`: drawing functions + settings).
- Checked: harness ALL PASS; every other type renders identically to the previous build (all their code files got new names);
  lab PRTG 26.4, map 2254: item 2 (traffic sensor) draws its history with Map Studio's graph; item 13 (group "1st group", 66
  sensors), switched in the bar: Each sensor's history (9 charts), All in one chart, Current values, Status, all drawn, no errors
  (not saved).

## Self-styling objects: code in shared files (experiments/self-styling, 2026-12-01, no extension change)

- First step of the approved plan "one template per object" (owner: "Ejecutá tus ideas", 2026-12-01; decisions: last save wins
  with a warning before publishing, PRTG's own rights decide who may Save for everyone, frames hold items only when asked,
  order: shared code, fill the gaps, edit in Map Studio's Map designer, Setup screen, new interface, one release 1.16.0).
- `tools/build.js` `external()`: the finished script becomes `window.__MSK[<type>]=function(ITEMID){...}` in
  `javascript/mapstudio/obj/ms-<type>-<sha256 10>.js`; the object file gets `<script src="/javascript/mapstudio/obj/...">` and a
  caller that runs it for `<@itemid>` (retrying 100 x 100 ms if the code is not there yet). Object files: 2 to 14 KB (were 70 to
  180 KB); code files 62 to 166 KB. `install.ps1` installs the code file first and checks it byte for byte.
- Checked: all 11 harness ALL PASS (it serves the code files; its refresh copies `src`); every element's computed style identical
  to the previous build (all types, default and two settings); two copies keep their own looks. Lab PRTG 26.4, map 2254: View
  Map 231 KB per refresh (was 1490), 10 items with gear, saved looks, Link style drawing, no errors; Map Designer (jQuery 1.11.1
  loads the code files): drawn, no gear, CSS keyed on the item, no errors; hover preview (reproduced): donut 213 x 127 and
  Industrial 213 x 175 drawn by their code, no gear.

## PRTG 26.4 security token, and measurements for one template per object (1.15.9, 2026-12-01)

- Found on PRTG 26.4.126.1836: a push from the web copy (which uses the browser's PRTG sign-in) stopped with "PRTG answered 401
  for /api/addobjecttomap.htm". `csrf()` in 07-push.js read the `csrf-token` meta from `/index.htm`, which 26.4 no longer has;
  `/welcome.htm` still has it. The same call with the token: 200, without: 401. Now `csrf()` tries `/index.htm`, then
  `/welcome.htm`. Not signed in (the extension's username + passhash, `credentials:'omit'`) neither page has a token (index 200
  without it, welcome 401), so the extension sends what it sent before; push with a passhash on 26.4 not checked (the owner's
  login is never typed by Claude). The self-styling objects' `save.js` already fell back to `/welcome.htm`.
- Tests: the stand-in now serves the token only on `/welcome.htm` (as 26.4) and logs the token header; new check "push sends
  PRTG's security token found on /welcome.htm" (fails on 1.15.8's code, passes now). 19 tests pass.
- Checked on the lab PRTG 26.4 with the web copy (build 3 = 1.15.9): push of a label to map 2231 (5 -> 6 items, "Checked on the
  map"), Undo (back to 5). The VM's extension folder has the three changed files (backup in `Desktop\Claude outputs\extension-
  backup-1.15.8`).
- Measured for the one-template-per-object plan (phase 0):
  - `maponly.htm` (sent again on every refresh, `Cache-Control: no-cache`, deflate): map 2254 with 10 self-styling items 1490 KB,
    map 2231 (4 items of today's files) 128 KB. The self-styling files carry the whole builder code (70 to 180 KB each).
  - Files under `webroot\javascript\mapstudio\` are served to anyone, signed in or not (so on public map links too), with
    `Cache-Control: public, max-age=86400`, deflate. So shared code there is downloaded once a day per browser, not per refresh.
  - Stand-in, 60 frame replacements (PRTG's refresh) with all 11 self-styling objects: heap stays 3.4 MB, old frames released,
    no leak; 43 ms of script and 107 ms of main-thread work per refresh for all 11 together.
  - A Chrome tab that had shown map 2254 for over an hour (with many test scripts run in it, across PRTG's restart) froze; a new
    tab on the same map stayed at 18 to 25 MB and responsive. Not reproduced.
  - PRTG 26.4's Map Designer still uses jQuery 1.11.1 (its htmlPrefilter rewrite still applies); map 2254 there: no errors, no
    gear, each item's CSS keyed on its id.

## PRTG updated to 26.4.126.1836 on the lab VM (2026-12-01, no extension change)

- Before the update every Map Studio file PRTG holds was copied to the lab VM's Desktop (`PRTG Map Studio\mapobjects-backup-
  2026-11-30-before-PRTG-update`, with SHA256 lists): 71 object files in `webroot\mapobjects` (60 of them exist only there, built by
  the extension; 11 are the self-styling test files), the web copy's `webroot\javascript\mapstudio` (20 files), its three pages
  at the top of `webroot` and four pictures in `webroot\images`.
- After the update from 26.3.124.1728: all 91 files byte-identical, none gone. So files Map Studio adds under `webroot`
  (mapobjects, javascript, images) survived this PRTG update; worth knowing for a shared script file.
- Map 2254 on the new version, classic View Map: 16 items, the 10 self-styling items with their gear, the Link style drawing,
  the saved Geo map pin; no console errors. Not yet checked on the new version: the Map Designer, the hover preview, push and
  Undo from the extension, the jQuery rewrite.
- The web copy of Map Studio (served by PRTG at `/mapstudio-web.htm`, not on GitHub by the owner's choice, notes in the VM's
  `Desktop\PRTG Map Studio\webapp\READ ME.txt`) got build 2 = 1.15.8, added beside build 1 as its notes say (PRTG keeps the first
  copy of a served file until it restarts). Checked: opens as v1.15.8 (web), connects, 19 maps, no errors. It is what ChatGPT is
  asked to review (instructions on the VM's Desktop, `gui-review-2026-11-30`), for the planned change to one template per object.

## Self-styling Geo map and Link style (experiments/self-styling, 2026-11-30, no extension change)

- The owner asked for the two missing types: a Geo map that restyles its markers as Map Studio's does, and a Link style that shows
  only in the Map Designer, not on the map, "unless there is a discreet way" to reach it there.
- Geo map (`types/geomap`): Markers (shape pictures, size 50-200 %, shadow), Icon (device icon, status icon, one symbol), Colors
  (the sets, or each of the seven states; `c_<state>` settings, Down acknowledged from the set as Map Studio blends it), Card
  (on/off, fill, border, corners, shadow). Not offered: how many locations the legend lists (a value inside PRTG's own
  `locationlist` tag; only a new file changes it). The marker CSS is moved inside the item, where the on-map code rewrites it.
- Link style (`types/links`): Look (the Connector looks), Shape, Line, Color, Ends, Motion (only when the look can move), Width.
  The file runs `mlsRuntime` again when the settings change (it stops the earlier one itself; one Link style per page, the last to
  run wins). As in Map Studio's file, the picture (`.mls-chip`) shows only in `#mapeditor` and PRTG's previews; the discreet
  way on the map: the item is invisible, and with the mouse over its spot a thin dashed outline and the gear appear. The chip
  says "Link style (test): change it in View Map".
- `tools/build.js`: a type may add code from outside the builder region (`pre`) and say what its scripts come down to
  (`scriptKey`, for the Link style's settings); the finished copy is compared with Map Studio's own files for the default, the
  15 looks and 3-4 variants each. The nine other test files were rebuilt byte-identical (hashes compared).
- Stand-in (`tools/harness.js`, which now has sample markers and two PRTG-like lines): both ALL PASS, including markers and
  lines changed by the menus, PRTG's lines hidden, one drawing on the page, the chip only in the designer.
- Lab PRTG: both files installed in `webroot\mapobjects` (byte-identical). Map 2254: item 14 Geo map on Local Probe (only one
  device on the lab PRTG has a location, so one marker), item 15 Link style, and two test lines (2 to 4, 5 to 7), saved the way
  PRTG's designer saves a dragged connector: `editmapobject.htm` with `subid`, `id`, `addconnection=<other subid>` (removed with
  `delallconnections=1`; `_Prtg.Maps.js`, `dropObjectHandler`). The items were moved with `editmapobject` `top`/`left` only, as
  PRTG's designer does after a drag.
- Checked on the real PRTG, classic View Map: Geo map pin, size 180 %, Server symbol, Vivid colours and the card changed the
  marker on PRTG's own map; Save for everyone wrote them to HTML Before; after a reload and after PRTG's own refresh (the
  frame and the items are replaced) the saved look is back. Link style: invisible, outline and gear only under the mouse; Beads,
  width 10, one colour redrew both of PRTG's lines (they are `line.connectionlineGradient` on this View Map, hidden); one drawing
  on the page; saved, back after a reload and after PRTG's refresh. Map Designer (`map.htm?id=2254&tabid=2`, no console errors):
  both drawn, no gear; the Geo map in its saved look; the Link style's picture shows the saved line and its text; PRTG's lines
  stay as they are there. Hover preview (PRTG's own request and insert, reproduced from `_Prtg.Maps.js`): Geo map 213 x 176, one
  marker, no gear; Link style shows its picture, no gear, draws nothing on the designer's lines.
- Found, then fixed at the owner's request (every kit type, the earlier nine included): two items from the same file on one map
  shared one look. The CSS each item writes was keyed on the file's class, the same for every copy, so the copy that ran last won
  for all of them (stand-in: two Geo maps saved as pin 180 % and circle 60 % both showed the circle; two donuts, Midnight and
  Minimal, both Minimal); the designer's hover preview took the canvas copy's saved look too. Now `kitApply` passes the CSS through
  `scopeCss` (`common/kit.js`): every Map Studio object class in it (`p<letters>_...`, e.g. `pgm_map_studio_geo_map`) becomes
  `#<item id>.<class>`. Table and graph were already per item (CSS variables on the item, `[data-mst=...]`) and are unchanged.
- Checked: one item per type, old build against new, every element's computed style (21 properties) for the default and two
  settings each, all 11 types: identical. Two copies with different looks side by side: each keeps its own (all 10 types that
  draw in the item). Stand-in harness: all 11 ALL PASS. Lab PRTG (the 9 changed files reinstalled, backups in
  `Desktop\Claude outputs\mapobjects-backup-2026-11-30`): item 16, a second Geo map in the default look, next to item 14 (saved
  pin): View Map and Map Designer each show their own; the hover preview shows the default (its item id is
  `mapelement_2254_-999999`); every kit item's CSS starts with `#mapelement_2254_<n>.`; no console errors.
- Not checked: public links on the real PRTG, the new UI, a hover with the real mouse.

## Self-styling test objects, every type (experiments/self-styling, 2026-11-26, no extension change)

- The owner asked to bring the self-styling table up to the graph (at least Fixed | Flexible), then build the same for gauge, donut,
  status counts, tile, Industrial, icon, sunburst, testing each on the stand-in and on the lab PRTG; still test objects, not in the
  extension. How it is built: `experiments/self-styling/README.md`.
- Shared parts moved to `common/` (core, save, sizer, bar, tail; kit and kitbar for the new types). The new types carry Map Studio's
  own builder code, copied from the PURE2 region of `09-objects.js` (plus `readableOn`, 04-page's font helpers and `PMSSETS`) by
  `tools/extract.js`; `tools/compare.js` checks it builds byte-identical files to the extension (gauge, donut, status, tile, icon,
  sunburst, graph, table x 15 looks: all identical), using the 1.15.2 `__OBX` hook on a temporary copy.
- Fixed along the way (table and graph too): with the map in View Map's frame, a click on the map or Escape did not close an open
  bar menu (the bar only listened on the top page), so a menu could stay open over the object and its handles. The gear icon in the
  first build of the shared files was escaped twice (fixed before anything was installed).
- Table: Fixed | Flexible (text, row spacing, dots follow the box against the size it had when Flexible was chosen; title keeps
  its size; text never under 12 px, then the box scrolls); after PRTG's refresh a dragged size is put back while the bar is open.
- Lab PRTG, throwaway map 2254 "Map Studio test - self-styling (safe to delete)" (created with addmap2.htm; item 1 table on a
  device with 16 sensors, item 2 graph on a traffic sensor). Table, checked: classic View Map (map in maponly.htm's frame, scaled to
  the window), gear and bar, a look, Flexible (title stays 14 px, text 15.9 px at scale 1.22), the outline (760 x 430 -> 927 x 531,
  PRTG kept it), Save for everyone (stored in HTML Before), after 38 s and after a full reload the same look from PRTG (nothing in
  localStorage), Map Designer canvas (drawn with the saved look, no gear), the designer's hover preview (6 rows, script ran, no gear).
  Not checked there: public map links (the map is not public), the new UI.
- Gauge (item 3, the disk free sensor): Map Studio's default file (Flat minimalist on PRTG's dial, Corporate blue). All 13 faces
  in the bar: PRTG's dial ones restyle the dial; Map Studio's ring ones need a drawing area the dial file lacks, so the file
  carries one more (`.gwrap` + `svg.gsvg`, hidden) with a second copy of the channel table (PRTG fills that tag twice per
  refresh: the cost of having every face). "All channels" only on ring faces (PRTG's dial reads data-mapview when it draws).
  Checked on the lab PRTG: the default and Neon glass on the dial, Zones and needle on the ring (32 %, from the real channel),
  Flexible (scale 1.26, title 14 px), outline 340 x 300 -> 441 x 367, Save for everyone (ring face) back after PRTG's refresh
  and a reload, Map Designer canvas (ring, no gear), hover preview with the sensor selected (dial, script ran, no gear).
- Donut (item 4, the local probe): Map Studio's ring donut (PRTG new UI look, Flexible). Every Donut-menu choice changes on the
  map; the legend's place is a class on `.dbody`. Checked on the lab PRTG: 77 sensors drawn; Indigo board, Alarms only (14: 11
  down, 3 warning), legend below, outline 340 x 220 -> 424 x 287, Save for everyone back after PRTG's refresh and a reload
  (scale 1.25, title 18 px as the look has it), Map Designer canvas (no gear), hover preview on the probe (80 sensors: the 1.9.2
  full count works; the map's own count is 77, the same for Map Studio's donut: not looked into).
- Status counts (item 5, the probe device): every Tiles-menu choice changes on the map. Checked on the lab PRTG: Up 8 / Warning 0 /
  Down 2 / Paused 0 of 11; Slate fintech, Total and Percent up added, Paused taken out, no caption; outline 420 x 200 -> 520 x
  250; Save for everyone back after PRTG's refresh and a reload (scale 1.24); Map Designer canvas (no gear).
- Found and fixed (in the test objects only): in PRTG's hover preview a status counts object is 0 px high and shows nothing,
  because PRTG gives the preview a width and no height and the drawing fills the box. Map Studio's own status counts files do the
  same (checked: "Map Studio Status counts - Dark card - up, warning, down, paused", 0 px). `previewHeight()` in `common/kit.js`
  gives the object its initial height scaled to the preview's width, in the preview only (status counts: 111 px, drawn, 80
  sensors, no gear). Map Studio itself is not changed: offer the same fix for the extension.
- Tile (item 6, the traffic sensor): Stat, String, Bar gauge, Interface, Channel chips and chips (fit) all switch on the map
  (the String tile's hidden message line `.tmsg` is always in the file); Camera left out (it needs a camera address). The kind's
  own fields from the side panel are in the Tile menu. Checked on the lab PRTG: every kind drawn from the real channels, Teal
  glass, outline 260 x 170 -> 360 x 220, Save for everyone (Interface) back after PRTG's refresh and a reload (scale 1.37),
  Map Designer canvas, hover preview (stat tile, no gear).
- Found and fixed: **in the Map Designer the tile's script did not run** (SyntaxError "Unexpected token '>'"). The designer puts
  items on its canvas with jQuery's `.html()`; that jQuery's htmlPrefilter turns anything shaped like `<name ... />` into
  `<name ...></name>`, inside scripts too, and the copied code had `i<list.length ... replace(/>/g` (eqsRuntime) shaped like that.
  View Map loads the file directly, so it was fine there. `jqSafe()` in `tools/build.js` puts a space after `<` in code and writes
  `/>` as `\x2f>` in strings and regexes; the build fails if jQuery's pattern still matches anywhere, and checks the finished copy
  still builds Map Studio's files (default + 14 looks per type; scripts compared by function and settings). After it, all six
  items' scripts parse and run in the designer. Map Studio's own files may meet the same jQuery rule: not checked.
- Industrial (item 7, "Test PLC" 2237): State lamps, On/Off, Tank (and silo), Equipment (all 9 symbols, machine state, health
  badge), Process value and Countdown switch on the map (the three hidden lines machine state reads, `.eqs-lc/.eqs-iv/.eqs-msg`, are
  always in the file); Fence and Line left out as asked. The side panel's fields per kind are in the Industrial menu; picking PLC,
  Drive, Breaker or UPS turns machine state and health on, as Map Studio does. Checked on the lab PRTG: every kind drawn from the
  real sensor; PLC machine state RUN / "RUN (solo mode)" / "Updated 22 s ago"; Dark card; outline 280 x 230 -> 330 x 281; Save for
  everyone back after PRTG's refresh and a reload; Map Designer canvas (machine state, no gear); hover preview (lamps, no gear).
- Found and fixed: machine state's settings are pretty JSON over several lines, which the on-map code did not read, so the symbol
  stayed a plain pump/"Up". The reader takes several lines now, the build fails on any script whose settings it cannot read, and
  its byte check also builds each type's listed variants (Industrial: PLC with machine state and health).
- Icon (item 8, "Probe Health", Down): Map Studio's custom icons (CSS only, state from PRTG's class); PRTG's stock icons left out.
  All 27 styles (pictures drawn by the icon's own CSS in up/warning/down), text next to it, animate, card, colours. A style is a
  different svg and the text is a different span: the script copies them from the built file and fills the name from the link's
  tooltip. As in Map Studio: no Fixed | Flexible (FLEXT has no icon), no Title, Looks only with the card on. Checked on the lab
  PRTG: red dot; horizontal traffic light, name and word, card, Indigo board; outline 60 x 60 -> 244 x 76; Save for everyone back
  after PRTG's refresh and a reload; Map Designer canvas (all 8 items' scripts parse and run); hover preview (red, no gear).
- Found and fixed: PRTG's tooltip moves the link's title into `data-original-title` once hovered (the name came out empty), and the
  tooltip box opened over a small object's handles so the outline could not be dragged; while the outline shows, tooltips let
  the pointer through (`html.mst-sizing .tooltip`, in `common/sizer.js`, so every object has it).
- Sunburst (item 9, the local probe): Map Studio's four own faces (Solid, Separated, Glow, Soft pastel) and every Sunburst-menu
  choice switch on the map (the legend's place is a class on `.sbbody`); PRTG classic left out (PRTG's own drawing, other markup).
  Checked on the lab PRTG: 22 slices; Glow, percent up in the middle, legend right, Executive dark; outline 330 x 360 -> 430 x 410;
  Save for everyone back after PRTG's refresh and a reload; Map Designer canvas (all 9 items' scripts parse and run); hover
  preview drawn without the gear, but with 4 slices: PRTG's preview gives 5 rows and Map Studio's sunburst, unlike the donut and
  status counts (1.9.2), does not ask for the full list there. Not changed (it is Map Studio's own drawing code): offered.
- Not checked on the real PRTG for any of the nine: public map links (the test map is not public; checked on the stand-in only),
  PRTG's new UI, other browsers than Chrome. Map 2254 and its 9 items are left on the lab PRTG; earlier copies of the replaced
  test files are in the VM's `Desktop\Claude outputs\mapobjects-backup-2026-11-26\`.
- In the designer, PRTG's red "Change Default Password" notice covers the "Map Studio Tests" heading in the object list; a click
  there opens edituser.htm (nothing changed). Click the heading's left end.

## Internal details removed from the public repo (1.15.4, 2026-11-17)

- The owner asked to remove internal lab information. The lab PRTG's address, the lab VM's name, the shared lab server's address and a
  colleague's name were replaced with plain descriptions in this file, in the 1.5.76 changelog entry (the update window shows changelog
  text) and in a comment in `06-dashboard.js` (inside `connLiveRuntime`; comments are stripped before a connector is pushed, so no map
  carried it). Rule 9 keeps such details out from now on. Nothing Map Studio does changed and no object file changed.
- Older commits still contain the removed details. Rewriting the history was offered to the owner, not done: it cannot be undone, it breaks
  every other session's clone, and a server with a valid certificate is listed in public certificate logs anyway.
- The VM extension folder was not updated in this session (no bridge). 1.15.4 differs from 1.15.3 only in the changelog text and a comment.

## PRTG 26.4 checked, read only, on a shared lab server (2026-11-17, no extension change)

- The owner signed in to a shared Paessler lab server in Chrome (PRTG 26.4.126.1824; its address is not written here, ask the owner).
  Read only: change nothing there without asking.
  Maps there with Map Studio objects: 4765 MSP Customer Status, 4973 Global Status, 4573, 4642, 4974, 4975. 30 Map Studio files in its
  object list (icons, sunburst, geo map, graphs, 20 link styles, status counts, bar gauge tile).
- Same as 26.3: View Map lives in `/controls/maponly.htm` inside an iframe of `mapshow.htm`; all tags filled in, no page errors; the Link
  style takes over the 3 lines (`#mapsvg.mls-on`, PRTG lines hidden, one `g.mls-g`, SMIL running); shields carry `map_objectstate_*`;
  `/controls/mapobjectpreview.htm` (in `/javascript/prtg.js`: count 5, dependency_, mapelements, maptitles, width/height, selected,
  `.previewloading`, `_Prtg.initPlugins`) draws status counts, bar gauge, graph, shield, sunburst; `/api/tree.json` is one Root object
  `{data,state,attr{objid,type},children}` (what `trParse` handles); channels `info=treejson` is `{data:[{lastvalueraw,graphminraw,
  graphmaxraw,limitmode,primary,...}]}`; sensors columns `*_raw` as before; historicdata, `/api/mapobject.json`, `/api/mapsvg.htm`,
  `/api/mapobjects.htm`, `/controls/mapdesigner.htm`, `/controls/objectdata.htm` (width_, height_, mapautoscale_, usebgimage_, upfile_,
  bgcolor_) all answer; PRTG table rows `odd|even sr rowdown`, cells `12px 10px 3px baseline`, `prtg-plugin-initialized`, `.pagenavigation`.
- Difference seen: during 40 s the map's `#mapsvg` was not replaced (26.3 replaces it about every 30 s), while the counts updated. Not
  confirmed why; harmless for Map Studio.
- Not checked: anything that writes (push, Undo, delete, background upload, new map; offered a throwaway test map, no answer yet), object
  types not installed there (tables, gauges, donuts, Industrial, fence, map directory), the new UI.

## Every object starts bound to a default it supports (1.15.7, 2026-11-19)

- The owner asked that every object added to the canvas be bound by default to a probe, group, device or sensor, depending on what it
  supports. Most of it existed (double-click and drag used `defFor(kindOf(c))`); the gaps were a single kind per file, the one
  "group or device" default given to every non-sensor object (a device default on a probe/group-only sunburst), files whose kind was
  only guessed (made elsewhere, not in Your objects), and objects with no target at all.
- 07-push.js: `kindsOf(e)` gives every kind a file takes, best first (`kindOf` = its first). The learned store
  (`CFG.keys.kindOf+'.learned'`) now keeps the whole list (`klearnOf` also reads 1.15.6's single letters). The user's group-or-device
  default keeps its kind (`type` from the tree or the list's Devices/Groups); `defFits`, `autoFor`, `bindFor(ks)`: your default when it
  fits a kind the object takes (an old saved default without a kind counts for every non-sensor kind, as before), else the server's
  first device / group / Local Probe / sensor in the object's order, else `defFor` as before. Used by double-click, drag and the
  object list's preview pane. `rebindLearned` (from `kindLearn`): when PRTG's preview says "only supports ...", every canvas item of that
  file still on that default target moves to `bindFor` of what PRTG said, with a toast. `bindUnbound` (when the defaults are found after
  connecting): items with target 0 and no name and not marked default get `bindFor`; an item on Root keeps it (Root has a name).
- 06-dashboard.js: `objectLayout` also gives `tname` and `dflt`; `DASHAPI.setTargetDefault(id,tgt)` keeps the item marked as default.
- Not changed: choosing a new default does not move items already on the old default; fence, line and map directory items have no target.
- Checked: 18 tests; 1116 files identical to 1.15.6; stand-in server with routed answers: an item added before connecting got device 40
  after connecting; a sensor-only file put on device 40 was moved to the default sensor as soon as the canvas asked PRTG for its preview,
  and the file was learned as sensor-only. Not checked on the real PRTG.

## Fixes from an outside test run (1.15.6, 2026-11-18)

- The owner had another AI test a temporary web copy of the tool (kept only on the lab VM, not in this repo, and not of interest any
  more: "only the extension") and asked which findings hold. Agreed and fixed, each checked with the 18 tests and the 1116-file comparison:
  - Target kind (07-push.js): `kindsIn(body)` reads PRTG's preview answer "Incompatible object type ... only supports: Sensor";
    `kindLearn` keeps it in localStorage `CFG.keys.kindOf+'.learned'` (file -> kind) and `KBAD[file|target]`; `kindOf` uses the learned
    kind before `SENSOR_FILES`. `reviewKinds` (end of `review()`) asks the preview for each object item and shows `#pushkindwarn`.
  - Scaled copy: `scSync` also runs (120 ms later) on `dsize`, `secopen` and `builditemadded`, so its size and button are current.
  - After a 401 while connected: `authNeeded` says so in the status, `swSync` shows "Sign-in needed" with a red dot (`lost`);
    `S.needLogin` is cleared only by a successful connect (and by Disconnect), not merely because maps are loaded.
  - The missing-file message says to press "Refresh object list" (under PRTG Server Objects), not Connect again.
  - Canvas size (06-dashboard.js): `layCells(cw,ch)` takes another size; `layReflow(ow,oh)` (from `sizeChange` and
    `DASHAPI.setCanvasSize`) maps every layout item from its old cell's inner box to the new one (boxes scale, others keep size), syncs
    frames and dividing lines, and moves items in no cell in proportion. `DASHAPI.newMapCanvas` sets a new layout and is unchanged.
  - Quotes: measured on the owner's lab PRTG (throwaway map 2252 "Map Studio test - quotes (safe to delete)", six Custom HTML items,
    left there): PRTG turns every raw `"` in HTML Before into `'` (attribute quotes too, harmless), and keeps `&quot;`, `&#34;`,
    `&#x22;` and typographic quotes, which then show as written. Map Studio's own builders already send `&quot;`; text typed on the
    canvas (kept as HTML, with `<br>`) did not, which is how the test map 2249 got 'double'. `qfix(h)` in 07-push.js turns `"` in
    text into `&quot;` for every `editmapobject` call (`editCall`, `xeEditCall`), leaving tags, comments, `<script>` and `<style>` alone.
    Checked: an edit with the fixed text on 2252 is stored with `&quot;` and View Map shows "double".
  - Status pill and Status bar (09-objects.js, `iFitWord`): `.pst` is a size container; every state sets `--wn` (letters of its word);
    the pill/bar font is `max(min(1em,9px),min(1em,(100cqw - edge) / (rest + per * --wn)))`. At 160 x 32 "Down (Acknowledged)" is 9.7 px
    in the pill and 10.5 px in the bar, the other words keep the look's size. No script, so it works in PRTG's previews too. Only status
    bar and pill files change (14 files of the comparison set, all status bars; pills are not in it). The name, when shown as well, is not
    counted: it is cut with "..." as before.
  - A double-clicked object (`DASHAPI.addObject` without a place) goes to the first empty layout cell (title row skipped) through
    `extra.at` and `layAfterAdd`.
  - `LAYBSIG` keeps, for this session only, how a layout-made banner looked; `layApply` to a layout without a title row removes it
    when unchanged and no line is glued to it (Undo brings it back). After a reload nothing is removed.
  - `DASHAPI.selected()` returns `name` (`itemName`); the target button reads "Use as target for <name>" and the heading names it.
- The owner, during this work: the small Connect to PRTG panel closed when selecting text in a field and letting go outside it. The
  outside-click closer now ignores a click whose press started in the panel or its bar (`popPressIn`). Headless Chromium sends no click
  for such a drag, so it was checked by sending the events Chrome sends (press in the field, click on the page): closed before, stays now.
- Not agreed with: the 401 on connect (the web copy took its token from a page without one) and the version label (web copy only).
- Not checked on the real PRTG: the reflow, the pill sizes, the Review warning and the learned kinds, the double-click placement,
  the banner removal, the target button text and the panel fix (all with the stand-in server); only the quotes were measured there.

## Floating bar hidden behind the Connect window (1.15.5, 2026-11-17)

- The owner (screenshot, window 2312 x 948): the Table's floating bar showed over the full-page "Connect to PRTG" window. Caused by 1.15.2
  (the page starts on Table; before, it started on the label tool, which has no bar). `#obar` is fixed on `body` with z-index 100000, the
  gate (`#prtgpop.gate`) has 1000, and `obPlace` still finds `#ocanvas` with client rects while `#appMain` is hidden.
- Fix, one CSS rule in app.html after `body:not(.objs) #obar`: `body:has(#prtgpop.gate:not([hidden])) #obar{display:none!important}`.
  `openApp()` removes the class `gate` on the first successful connect, so the bar comes back then.
- Checked: bar `display:none` at 2312x948, 1280x720, 1920x1080 before connecting; a point grid over the whole window lands only inside
  `#prtgpop`; after connecting the bar shows (71 / 102 px tall); 1116 files identical; 18 tests. Not changed: the small re-auth popup
  (no gate class) shown later when a session expires; whether the bar overlaps it was not checked.
- Made first as "1.15.4" in this session; GitHub already had another session's 1.15.4 (rule 9), so it was redone on top as 1.15.5.
- Also asked (no change yet): http:// connections are accepted with a warning (`httpWarn`), `normalize` adds https:// when no scheme is
  typed, and the manifest's optional host permissions include `http://*/*`. Proposed to the owner: refuse http:// except localhost and
  127.0.0.1, drop `http://*/*` from the manifest (needs a real reload), and decide separately about the camera tile's http:// address.

## The three Colors controls agree (1.15.3, 2026-11-17)

- Fix 3 of 1.15.2, the owner's answer: show the same thing in all three, PRTG UI still the default, files byte-identical (asked with
  the choice "PRTG UI = today's default" vs "force PRTG UI from the start", which would have changed 32 of 140 default files).
- 09-objects.js, after `csetApply`: `csetShown()` = `gmSetOf()` for the Geo map, else `csetOf(M().look)` (the set the colours match;
  PRTG UI on a new object). Used by the header picker `#ocset` (its "The look’s own" row is gone), the side panel's Status colors and
  both bar Colors menus. `csetChoose(id)`: any set but PRTG UI = `csetApply` as before; PRTG UI = `PS.cur=''`, `PS.over={}` and the default
  colours back (`look.c = mix(LOOKBASE.c,{})`, Geo map `palette 'prtg'` + `blankGM().cols`), i.e. no set forced. So forcing PRTG UI (graph
  lines in status colours, Geo map acknowledged-down blend, PRTG default look made custom) is no longer reachable; the owner accepted that.
- Checked: 1116 files identical to 1.15.1; 18 tests; clicking the real controls for 10 types x 4 looks: all three say PRTG UI at start,
  follow Vivid and Color-blind safe, PRTG UI from each control gives the default file back; Vivid's file identical to 1.15.2's.
  Exception, as before: on the PRTG default look a picked set turns PRTG's own styling into Map Studio's, and PRTG UI does not turn it back.
  Left as it is: the Map designer's own Color set picker (`fbColorsFill`) sets `PS.cur='prtg'` when PRTG UI is picked there, which then
  forces the set in the Object builder (labels still agree; files of graphs, Geo maps, PRTG-look objects would differ). Not reported as
  a problem by the owner.
- Fix 4: the owner said "Not now"; the bar is unchanged.

## Small interface fixes (1.15.2, 2026-11-17)

- The owner asked for five small fixes, one at a time, with the 17 tests (18 checks) after each, before/after screenshots, no layout
  change, no feature removed, and the object files byte-identical. Done: 1, 2 and 5. Reported only, waiting for the owner: 3 and 4.
- 1 (09-objects.js): the page starts with Table chosen: `setType('table')` after `OBJAPI.enter()` at startup (the label tool's code is
  untouched, `TYPE` still starts as 'label' and is switched like a click on Table). `START_LOOK` (the starting table's look as JSON):
  `setType` does not carry that look to the next type while it is unchanged, so every type's first file is the one it was when the page
  started on the label tool (without it Donut, Sunburst, Icon and Geo map got Corporate blue on their first click). A changed table look
  is carried as before.
- 2: `LYGROUPS`' "PRTG update test maps" moved last with `{last:true}`; `layPopBuild` draws such groups after "Other" (`lastG`).
  app.html: `#objsamples`, its note and `#sampmsg` are inside `<details class="subsec" id="objadv"><summary>Advanced</summary>`.
- 5: the bar's four colour boxes are wrapped in `obLab`: Text, Labels (secondary text), Fill, Border. Same bar height and rows at
  1280x720, 1400x900, 1920x1080 (at 1920 the second row now starts after the first box, not the second).
- 3, reported (done at 1.15.3, above): the Colors picker above the preview (`#ocset`) shows `PS.cur` ('' = "The look’s own" = no set chosen); the side
  panel's Status colors and the bar's Colors menu show `csetOf(look)`, the set the look's status colours match, which since 1.6.0 is
  always PRTG UI. Choosing PRTG UI is not a no-op: in 32 of 140 type x look cases the file changes (graph series colours come from the
  set instead of the look, the geo map's down-acknowledged colour, and the PRTG default look turns custom). Proposed: let the side panel
  and the bar read `PS.cur` too and offer "The look’s own" (files unchanged). No answer yet.
- 4, reported (owner: not now): `obPlace` puts the bar `bh+10` above the object; at 1280x720 the bar wraps to 3 rows (102 px) and rises over the preview's
  Colors/Zoom/Background row (and at 1400x900 too). Smallest change proposed: `if(!below)top=Math.max(top,cr.top+4)` (never above the
  preview; at 1280x720 it then covers ~40 px of the object's top). Tried and not proposed: flipping below when there is no room above
  (at 1400x900 it covers Add to this list). No answer yet.
- How the files were checked (rebuild this, it is not in the repo): a copy of the extension with `window.__OBX=function(s){return eval(s)};`
  inserted right after `try{` at the top of 09-objects.js, served by `tests/mock-prtg.py`, driven by Playwright: (A) for each of the 11
  types a fresh page and one click on the type; (B) every type x 14 looks (reset all models with the blank* functions, `setType`,
  `lookSet`, `codeNow()`) plus `pkBuild('both')`; (C) every table template. 1116 files, deterministic between runs; identical to 1.15.1
  after every fix. The `#prtgpop` connect gate covers the page until connected, so click through `element.click()`.
- Step 1 of the request (update the VM folder from 1.14.1 to 1.15.0) was not needed: it already held 1.15.1, hash-identical to GitHub.
- Not checked on the real PRTG: nothing here changes what PRTG receives; the screenshots are from Playwright with the stand-in server,
  not the owner's Chrome.

## New version notice (1.15.0, 2026-11-17)

- The owner asked how users could learn about updates. Chosen: a notice inside the tool, not intrusive ("optional"), whose click starts
  the download. All of it is `window.MSUPD` in `js/01-config.js` (after the 1.6.1 refresh bar) plus `CFG.update` and the storage key
  `CFG.keys.update` (`prtgMapTool.update`: `{at, v, notes, more, skip, off}`).
- `MSUPD.check(force)` reads `extension/manifest.json` on `main` from raw.githubusercontent.com (it answers with
  `access-control-allow-origin: *`, so no host permission is needed) and, only when that version is newer, this same file for the
  changelog. `notesFrom(text,current)` takes the changelog string out as text (never run) and returns the entries newer than this copy;
  everything is shown with `textContent`. At most once every `everyMin` (360) unless forced; never by itself when switched off.
  Runs 2.5 s after the page opens and when the tab comes back into view, only as a real extension (`chrome.runtime`); a Web Store
  copy (`update_url`) skips all of it.
- Page: `#updbtn` ("Update available", after the h1, hidden unless a newer version is known, not skipped and the check is on) and the
  version number `#ver` (now a button) both open the window `.updbox`: what changed (up to `maxNotes` 6 versions, "and N earlier
  versions"), how to install, the check box `#updauto`, Close, Skip this version (`#updskip`), Download (`#upddl`, a link with
  `target=_blank` to `CFG.update.zip`, GitHub's ZIP of `main`; a new tab so the page's unsaved-changes question is not raised), or
  Check now (`#updnow`) when there is nothing newer.
- 1.15.1 (owner's choice): the button only shows when the first or middle number is higher (`MSUPD.big`, e.g. 1.15.x -> 1.16.0). A fix
  (last number only) is not announced; the window opened from the version number still offers it. So the version rule in Rules 4 now
  decides what users are told: bump the middle number for something new the owner would tell people about. Test 18 checks it. GitHub Releases with a ZIP (which would also count downloads) were explained to the
  owner but not set up: the Download link would then change to the release's file.
- README: the update paragraph and the Privacy section now say that GitHub is asked for the version. Test 17 answers GitHub's two files itself.
- Checked: 17 tests; the window looked at (update found; up to date); `notesFrom` on this copy's real changelog (five entries since 1.13.1);
  with curl, the manifest address answers 200 with `access-control-allow-origin: *` and the ZIP address answers with
  `Content-Disposition: attachment`. **Not checked**: the notice running as a real extension in Chrome against the real GitHub (only the
  tests' web page with GitHub answered by the test), and the download click in the owner's Chrome.
- The VM extension folder got 1.15.0 from a later session (2026-11-17): `manifest.json`, `app.html` and `js/01-config.js` written and
  hash-checked identical to GitHub (`js/09-objects.js` was already 1.14.1's, also identical). 17 tests passed on that copy.

## Five element fixes from the Pre-update maps (1.14.1, 2026-11-17)

- The owner agreed to five of the fixes offered at 1.14.0 (all in 09-objects.js):
  - Status counts: `SC.boxH` small/medium/large (64/96/140 px, `SBOXH`); `statusCss` then sets `grid-auto-rows` and
    `align-content:center`. Absent = Fill, as before. "Box height" in the bar's Tiles menu (`pfSel`) and the side panel (`inSel`).
  - Industrial lamps: `.in-lamps` gets `grid-auto-rows:minmax(auto,60px)`, `align-content:center` and `flex:1`, so in a tall box the
    lamps grow up to 60 px and sit in the middle. The rule is in every Industrial file.
  - Tables (`tableCss`, Map Studio looks only): `white-space:nowrap` on every cell except message, sensor, device, group, probe,
    name, tags and comments, plus `tbody td a::before{display:none}`. PRTG puts a `prtg-icons` glyph in `::before` on the name
    link (`a.sensg`, `a.sensr`, ...), seen on map 2244. Checked there by putting the two rules into the page: the glyph is gone and
    the rows went from 54 to 39 px.
  - Sparkline with value: the big number's size leaves room for the change figure (`cw`). `legend(only)` lists only the
    channel drawn, with no click-to-hide.
  - Sunburst labels: "(...)" at the end is dropped, and a host name shows only its first part. A name that does not fit shows its
    first word, or is cut only when 7+ characters fit, otherwise nothing. The full name is in a `<title>` on the label (and the
    slice's own title).
- Checked: 16 tests; 444 files compared with 1.14.0: 10 identical, 434 changed only in the expected rules/runtime (tables, graph,
  sunburst, every Industrial file); builder previews of status Medium, tall lamps, sparkline, sunburst. Not checked on the real
  PRTG apart from the two table rules: the files were not installed.
- Still offered, no answer: 2228's middle item is an old test sheet; Flexible tables still scale their title.

## Layout cells arrange their items; titles keep their size (1.14.0, 2026-11-17)

- The owner built maps 2244 "Pre-update", 2245 "Pre-Update-2", 2228 "Pre-Update-3" from the update test layouts and found objects not
  fitting their cells and titles of different sizes. Measured on classic View Map (2244): titles 24, 31, 31, 35, 35, 37, 38, 45 px - every
  Flexible object scaled its title with `--mss`, and table titles (line-height 1.4 forced at 1.5.103) were 3 px taller than the rest.
- Layouts (06-dashboard.js): `layFree(x)` (no parent, or the parent is a cell frame: items dropped in a framed cell got the frame as parent
  and were skipped by `layDrop`/`layItems`), `layInCell`, `layArrange(k,cells)` (one item: `layPut`; several: a grid inside `layInner`,
  the column count that gives the largest min(w,h), gap = the layout gap clamped 8 to 24, reading order), `layCellNear` (the cell covered
  most when the middle is in a gap), `layAfterAdd(it,at)` (from `addItem` when `extra.at`: Build drops and the PRTG object list drop;
  the cell under the pointer). `layDrop` now arranges instead of swapping/refusing ("That cell already has an item" is gone) and re-arranges
  the cell the item came from. Double-click on a PRTG object or a cell frame in a cell arranges that cell (labels, buttons, tiles, banners
  keep double-click for typing).
- Titles (09-objects.js): `tpx(n)` in `titleRules` = `calc(Npx)` (untouched by `flexCss`) unless `m.titleFlex`; `flexNorm` gives `tf`,
  and `flexRuntime` leaves a fixed title's height out of the scale sum. Bar: "Title Fixed | Flexible" after Flexible | Fixed (`obTitleFlex`,
  only while the object is Flexible, not tables); side panel: Flexible or fixed › Title. Every title rule gets `line-height:1.4` (not the
  accent style), so all default titles are 40 px. Tables' own Flexible (transform) still scales their title: not changed.
- Checked: 16 tests; 408 of 444 object files change, all only in title rules and the Flexible code (masked compare); titles 40 px for
  8 defaults; Flexible graph/donut/status at 220x150 and 700x520 keep 40 px (titleFlex gives 17 to 82); stand-in Map designer: drops,
  2 and 4 items in a cell, double-click fit, a framed cell. Not checked on the real PRTG (PRTG's CSS could still change the title height).
- Seen on the owner's maps, offered as fixes, not done: status counts boxes stretch to the full cell height; Industrial lamps sit at the top
  of a tall cell; the narrow table wraps values and shows PRTG's own tick icon before names; Sparkline-with-value's big number overlaps the
  change figure; sunburst labels cut; 2228's middle item is an old Map Studio test sheet (14 gauge faces), not a real object.

## Corners 10 px by default (1.13.3, 2026-11-16)

- The owner asked for the mockups' 10 px corners as the default and a corner setting in the floating bar. Every `LOOKS` radius under 10
  became 10 (PRTG new UI, Corporate blue, Slate fintech, Neon plum, Teal glass, Wall display) and `LOOKBASE.radius` 4 -> 10 (Light card,
  Dark card, Minimal); Clean card and Indigo board were already 10, Executive dark keeps 14, PRTG default (PRTG's own look) untouched.
  The bar already had an unlabelled corner number (the "2" box); it is now `obLab('Corners', ...)`.
- 350 of the 444 compared files change, and only in numbers after `border-radius` (checked: with every number masked the texts and names
  are identical); 94 unchanged (icons, links, looks already at 10). File names are the same, so reinstalling replaces the old file. Inner
  parts that take the look's radius capped at 12 (tile tracks, chips, segments) are rounder too. 16 tests; previews of 7 defaults looked at.
  Not checked on the real PRTG. Files already installed keep their old corners until made again and installed.

## Lines between rows on/off (1.13.2, 2026-11-16)

- The owner found no way to remove the line between table rows. Look key `rowLines` (absent = on; `false` = off). `tableCss` then adds
  `tbody td{border-top:0 !important;border-bottom:0 !important;}` (after the 1.5.103 padding rule), so files are unchanged unless it is off.
  Floating bar: first check box of the table's Row style menu (`pfChk`, through `lkEd`); side panel: Look details › Rows (`inChk`).
  Picking a look puts the lines back (the look replaces `rowLines`). The file name does not change with it.
- Checked: 444 object files byte-identical; 16 tests; in the builder the line is 1.35 px with it on, 0 off, and the rule is in the file.
  Not checked on the real PRTG (PRTG's own `.table` rules might draw another line; the `!important` rule should win).

## PRTG update test maps (1.13.1, 2026-11-16)

- The owner is about to update PRTG and asked for maps to check the extension afterwards. Mockups: Design canvas "PRTG update test maps"
  (artifact JqXxXcMsJxqKsRcCT2a5A6): 1 every object type, 2 every status, 3 lines and connectors, 4 OT control room (sensors 2237-2240),
  5 live data, 6 layout, background and links; each board lists what it checks. The owner asked for them as Map designer layouts:
  six `LAYOUTS` entries appended ("Test 1: objects" ... "Test 6: layout, links", all with a title banner; Test 3 has gaps between
  its cells, Test 6 has its banner over the content only, beside a full-height sidebar) and a first `LYGROUPS` group "PRTG update test maps".
- Checked: 16 tests; the group and thumbnails in the Layouts panel; Test 4 applied on the canvas (banner + 8 cells). No object file changes.
- Not done yet: building the six maps in PRTG, and the "before" list of files with hashes plus screenshots (proposed to the owner).
  PRTG version before the update: 26.3.124.1728.

## Map directory in the Map designer (1.13.0, 2026-11-15)

- The owner asked for a map that links to all other maps; mockups (Design canvas artifact MvGokQYGqczVWMW6mAEfAZ: index page,
  sidebar, tab bar, wall buttons), then for one designer object that builds them. Build button `data-add="mapdir"` ("Map directory").
- One shared file `map-studio-map-directory.htm` (category "Map Studio"), built by `buildMapDir()` in 09-objects.js (block before
  `OBJAPI.fence`). Like the fence: the item's settings go in HTML Before as `<i class="msd-cfg" data-c="...">` (URI-encoded JSON, lines of
  200), merged by `MD_MERGE`. `mdMarkup(C,maps,cur)` draws (plain function, copied into the file; also the canvas preview, in an iframe
  srcdoc), `mdRuntime` puts it in a shadow root on `.md-host`, finds the current map id in the address of the page, its parent or top
  (`[?&]id=` or `/maps/N`), draws the item's copy of the list (`snap`) at once, then `/api/table.json?content=maps&columns=objid,name&count=*`
  (key `maps`, checked on the real PRTG). Settings (`mdItemNew`/`mdItemCfg`): style index/side/tabs/wall, title, group (text before
  the separator, default " - "; maps without it come first with no heading), hide (comma words), nav show (default, `/mapshow.htm?id=N`)
  / map (`/map.htm?id=N`, PRTG's Map Details page, which is why it is not the default) / new (`/maps/N/overview`), colours `MDTHEMES`
  light/corp/dark/wall + accent, fs, showCur, bgOn, newtab. Links use target `_top`. Tab bar scrolls sideways.
- 06-dashboard.js: `isMapDir`, `mapdirSync` (copies `PUSHAPI.state.maps` into `snap` when connected), `mapdirForm`, preview in `objHTML`,
  restored in `addCopies`, excluded from `objectLayout`; Target / Size / preview-status fields removed for it. Plain `p.note` is hidden
  everywhere (`p.note:not(.pst)`), so the form's notes are `note pst` (the fence form's notes have never shown, not changed).
- Checked: 444 object files byte-identical to 1.12.0; 16 tests; stand-in View Map page for all 4 styles x light/dark (live list, groups,
  current marked). **On the real PRTG**: file in `mapobjects` (hash-checked), map 2242 "Map Studio test - map directory" with the four
  styles (subids 1-4), classic View Map: live list of the 6 maps, groups, current map marked, a click opens the other map
  (`mapshow.htm?id=2234`).
- Not checked: the new UI (:1616 asked for a sign-in), the public page (snap fallback; its links need a sign-in), the Map Designer
  canvas and hover preview in PRTG (the file's script-free part is a dashed "Map directory" box), loading the item back from PRTG
  (`mdItemFromBefore`, same regex as the fence's), group status colours on wall buttons (offered as a later option), "add to all maps".

## Machine state apart from data health on Equipment (1.12.0, 2026-11-13)

- Test sensors (owner's standing approval of the plan; folder access to `Custom Sensors\EXEXML` granted this session): EXE/Script
  Advanced sensors on Probe Device (40), tag `mapstudiotest`: 2237 "Test PLC" (CPU Status with `prtg.standardlookups.paessler.s7.cpu_status`,
  OB1 Cycle Time, Max), 2238 "Test UPS" (Battery Status `paessler.snmp.ups_battery_status`, Output Source `ups-mib.upsoutput.upsoutputsource`,
  Charge Remaining %, Current Load %, Estimated Time Remaining s), 2239 "Test drive" (Running and Fault with `paessler.modbus.lookup_boolean`,
  Output Frequency Hz, Motor Current A), 2240 "Test breaker" (Position 1 closed / 0 open / 2 tripped, no lookup; Current A).
  Scripts `Custom Sensors\EXEXML\map-studio-test-*.bat` (CRLF) read one word from `Desktop\Map Studio - OT test sensors\<plc|ups|drive|breaker>.txt`
  (READ ME there lists the words; LOST makes the sensor report `<error>1</error>` "No connection to the ..."). PRTG reads them as LocalSystem.
  Left in the normal states (RUN, NORMAL, RUN, CLOSED). Sensors were added by posting PRTG's own add-sensor form (`addsensor5.htm`) from the page.
- **Measured on the real PRTG** with a probe file (`map-studio-zz-probe-e.htm`, left in `mapobjects`) through `mapobjectpreview`:
  PLC STOP: `tlst-sensy`, message "Warning caused by lookup value 'STOP (internal)' in channel 'CPU Status'", channels keep values.
  UPS on battery: `tlst-sensr` (Down), message "Error caused by lookup value 'Battery' in channel 'Output Source'", **channels keep values**,
  lastup old, lastcheck fresh. Drive fault over Modbus: `tlst-sensg` (Up). Lost connection: `tlst-sensr`, every channel's lastvalue
  "No data" and **no** `lastvalueraw`. Unknown / no data yet (2235): `tlst-sensx`, empty values. Right after a "scan now" a channel's
  lastvalue can be empty while `lastvalueraw` is there. The channel `status` inside `info=treejson` is the sensor's status, the same on
  every channel. `<#objectstatus name="lastcheck">` gives e.g. `11/13/2026 3:49:21 PM <span class="percent">[17 s ago]</span>`; the
  bracket forms seen on the server: `N s ago`, `N m N s ago`, `N d ago`, `N d N h N m ago`. `<#objectproperty name="interval" show="number">`
  gives `60`. So data health = the state channel has a raw value (and the sensor is not Unknown/Paused), plus the age of the last scan;
  not PRTG's colour (the plan's "Down = no data" would have been wrong for the UPS).
- Code (js/09-objects.js, after `indSample`): `EQNEW` (plc, vfd, breaker, ups appended to `IEQ`), `EQW` (per-symbol default words: run,
  stop, chg, fault, show; `eqW(eq)`), `isEqs(S)` = equip and (`ms` or `hb` or a new symbol), `eqsConfig` (= `indConfig` + ms, hb, hage, msch,
  fch, val2, wRun/wStop/wChg/wFault/wShow (blank = defaults), stale, ageCh, accent), `eqsCss`, `eqsRuntime`, `eqsScript` (config as
  pretty JSON so no long line; longest file line ~440), `EQPV`/`eqsSample` (preview states run/stop/chg/fault/stale/nodata, `TL.eqPv`).
  `buildTile`/`drawTilePreview` branch on `isEqs`; the file then also carries hidden `.eqs-lc` (lastcheck), `.eqs-iv` (interval),
  `.eqs-msg` (message, the badge's tooltip). Matching: words against the channel's text (`wre`, longest word wins, so "Battery Normal"
  beats "Battery" and "RUN SYNCUP" beats "RUN"), plain numbers against the raw value (only if no word matched); else "other" (the word
  itself, accent colour). Fault channel: on (`onish`) = fault. Colours: run up-green, stop grey (`mix(base,text,.62)`), chg warning, fault
  down + a "!" mark, unknown grey + "?". Health: live (green), stale (yellow; symbol and word fade; limit = minutes or max(180 s, 3 x interval);
  age from `ageCh` raw seconds or lastcheck), nodata (red), paused (blue). In PRTG's hover preview (`.previewloading`, tables cut to 5 rows,
  Downtime counted) the runtime asks `/api/table.json?content=channels&count=*&columns=objid,name,lastvalue` once and draws again (`C.full`).
  Side panel: Equipment list; "Show the machine's own state" (`ms`); State channel, Fault when this channel is on, Second value, the four
  word lists with the symbol's defaults as placeholders, Words shown; "Data health badge" (`hb`), with the time, Stale after, Age from a
  channel; Preview it as. Picking a new symbol switches `ms` and `hb` on. Names: "..., machine state" / "..., health badge"
  (label 'Drive', not 'Drive (VFD)': the longer name was cut at 64). Presets `ind_plc`, `ind_vfd`, `ind_breaker`, `ind_ups` (190 x 220,
  `set`, so `setTileKind` ignores them) and the same four in `PACKS.ind`.
- Checked: 440 files (every type's default; every Industrial kind x 14 looks x Flexible/Fixed, equipment x 5 old symbols x both layouts;
  the Industrial pack) byte-identical to 1.11.1, only the 4 new pack files new; 16 tests; builder previews of 6 symbols x 6 states in
  Corporate blue, Dark card and Wall display; the side panel. **On the real PRTG** (map 2241 "Map Studio test - machine state", items
  on 2237 to 2240 with `map-studio-zz-test-<plc|ups|vfd|breaker>-state.htm`, category "Map Studio Tests"): classic View Map with PLC STOP
  (grey STOP, "STOP (internal) · 0 msec", Updated 50 s ago), UPS BATTERY (red ALARM, "Battery · 64 %", data OK while PRTG says Down),
  drive FAULT (FAULT, "Fault · 0 Hz", PRTG says Up), breaker LOST (UNKNOWN, No data), then all normal (RUN, NORMAL, RUNNING, CLOSED) and
  the breaker paused (faded, Paused); Map Designer canvas; the hover preview reproduced as in 1.9.2 (all four right after the full-channel
  fix). Earlier copies of the test files: `Desktop\PRTG Map Studio\mapobjects-backup-2026-11-13\`.
- Not checked: stale data on the real PRTG (only the preview; a stopped probe was not simulated), `ageCh` with a real MQTT sensor, the new UI
  (:1616), the public map page, Flexible at other sizes on the real map, the floating bar (no new menu there).

## Real OT data, for the planned industrial objects (2026-11-13, no extension change)

- The owner suggested PLC/RTU, drive (VFD), breaker and UPS objects, OT symbols for the Status icon, and showing equipment state apart
  from monitoring health and stale data. Claude's proposed order (not started): 1) state + health badge on Equipment with PLC, drive,
  breaker (and UPS) symbols, plus test script sensors on the lab PRTG; 2) "last updated" time; 3) OT symbols for the Status icon;
  4) pipe flow direction, instrument symbols. Geo map markers were advised against (PRTG draws them itself).
- Read only, on a PRTG demo server the owner signed into (no names or addresses recorded here, the repo is public): ~150 OT sensors.
  SIMATIC S7-300/400 CPU Status: "CPU Status" (lookup, raw 8 = "RUN (solo mode)"), "Cycle Time Events", "OB1 Cycle Time" / Max / Min
  (msec). S7-300/400 LED Status: one channel per LED (BUS1F, BUS2F/BUS5F, FRCE, MAINT, RUN, SF, STOP), raw 1 Off / 2 On. S7-1200/1500
  CPU Status: Operating Mode, Mode Selector, Current/Longest/Shortest Cycle Time, Communication Load, Program Load (all "No data" there).
  S7-1200/1500 Alarm Status and Hardware Status: alarm counts, per-module status. SNMP UPS Status (NEW): Battery Status (raw 2 "Battery
  Normal"), Charge Remaining %, Current Load %, Estimated Time Remaining (raw seconds). Modbus TCP / OPC UA Custom / MQTT Subscribe
  Custom: channel names are whatever the user typed (Voltage, Power, Temperature, "Connected" true, Alarm State, Battery), so objects
  for them must let the user pick channels. **Stale data seen**: two MQTT sensors Up while their "Time Since Last Message" was 34 d.
- PRTG's lookup files (lab PRTG `lookups`, folder access granted by the owner 2026-11-13), value=text (state):
  `paessler.s7.cpu_status` 0 Unknown, 1-4 STOP (update/reset memory/self-initialization/internal) W, 5-7 STARTUP (cold/warm/hot) W,
  8 RUN (solo mode) OK, 9 RUN-R (redundant mode) OK, 10 HOLD W, 11 LINK-UP W, 12 UPDATE W, 13 DEFECTIVE E, 14 SELFTEST W, 15 NO POWER E.
  `s7.operating_mode_s7web` 1 RUN OK, 2 STOP E, 3 STARTUP W, 4 HOLD W, 5 RUN REDUNDANT OK, 6 STOP SELF-INITIALIZATION W, 7 SYNCUP W,
  8 RUN SYNCUP W, 9 REMOTE UNKNOWN W, 10 ERROR SEARCH W. `s7.mode_selector` 1 RUN, 2 STOP W, 3 No Switch, 4 UNKNOWN W.
  `s7.led_indicates_ok` 1 Off E, 2 On OK, 3/4 Flashing W; `s7.led_indicates_error` 1 Off OK, 2 On / 3,4 Flashing E.
  `s7.hardware_status` 1 Good, 2 Deactivated W, 3/4 Maintenance W, 5 Unknown W, 6 Error E, 7 Not Reachable E, 8 I/O Not Available E.
  `s7.alarm_state` 1 Inactive, 2 Active - Acknowledged W, 3 Active - Unacknowledged E. `s7.recent_cycle_time_status` 1 OK,
  2 Cycle Time Exceeded E, 3 Diagnostic Buffer Overflow W. `snmp.ups_battery_status` 2 Battery Normal, 3 Low W, 4 Depleted E.
  `ups-mib.upsoutput.upsoutputsource` 3 Normal, 4 Bypass W, 5 Battery E, 6 Booster W, 7 Reducer W. `opcua.server_state` 0 Running,
  1 Failed E, 2 No Configuration W, 3 Suspended W, 4 Shut Down W, 5 Test, 6 Communication Fault E, 7 Unknown E.
  `modbus.lookup_boolean` 0 Off, 1 On.
- So in PRTG a stopped PLC turns its sensor Warning (STOP is a lookup Warning): PRTG's status mixes machine state and data health.
  A Map Studio object must take the machine state from the channel's value/word and the health from whether data arrives.

## Fence and Line in the Map designer (1.11.0, 1.11.1)

- The owner asked for the fence to be a Map designer item so it can be shaped over the real map background. Build has two new
  buttons, Fence and Line (`data-add` `fence` / `fline`, icons and names in `10-dashtabs.js`). Each is a `prtgobj` item with
  `p.fence` (the outline model of `OBJAPI.fence.newItem`: kind, pts in % of the box, smooth, lw, dash, posts, glow, tint, hideUp, gap,
  brk, label none/words/message, words, anim, edge) and `p.value` = `map-studio-fence.htm`; `fenceSync(it)` writes `p.before` =
  `OBJAPI.fence.before(f)`, a hidden `<i class="msf-cfg" data-c="...">` (URI-encoded JSON, cut into 200-character lines).
- One shared file for every fence and line: `OBJAPI.fence.fileText()` = `buildFence(fenceGenModel(),true)`; `gen` adds `FENCE_MERGE`, which
  reads `.msf-cfg` inside the root (HTML Before is put inside the root by `<#mapobject type="htmlbefore">`) and merges it into CFG.
  `buildFence` without `gen` is byte-identical to 1.10.2 (checked: fence and line, plain and smooth). Install script: button in the
  item's settings (`OBJAPI.fence.installScript`). PRTG's designer and hover preview show the file's default octagon (script-free part).
- Canvas (`06-dashboard.js`): `fenceHTML` (outline, break side marked 32-68 % by `fenceGapPts`, an invisible wide hit path; the item's
  node is `pointer-events:none` so items inside stay clickable), `fenceHandles` in the selection box (`.dfpt` points, `.dfside` side
  numbers; rebuilt only when the signature changes so double-clicks work), drag mode `fpt` (`fenceSetAbs` refits the box round the
  points with padding and rewrites the %), double-click a point removes it (min 3 / 2), double-click the line adds one on the nearest
  side, click a number sets/clears the break. `fenceForm` in the side panel. Excluded from the live preview (`objectLayout`);
  `addCopies` restores `p.fence` from HTML Before.
- **PRTG stores HTML Before with single quotes** (seen: `<i class='msf-cfg' ... data-c='...'>`). The runtime reads it with
  `getAttribute`, fine; `fromBefore` needed a regex for either quote (1.11.1).
- Map 2234: the T-Rex fence is now item 37 (map-studio-fence.htm on 2236, 474,277 164x244, z 1) and the raptor fence 38 (on 2096,
  297,293 165x114, z 2); old items 32 and 3 deleted. Same outlines as the old files (a stand-in render was pixel-identical).
  Checked on the real PRTG, classic View Map: the shapes, the red T-Rex fence with its label, the green raptor pen. The old files
  `map-studio-fence-t-rex-paddock.htm` and `-raptor-pen.htm` stay in `mapobjects`, unused.
- Not checked: dragging points in the owner's own Chrome, a fence loaded back from PRTG into the canvas with the real server
  (only `fromBefore` on PRTG's stored text), whether Review shows a reloaded fence as changed (quote rewrite), the new UI (:1616).

## "CONTAINMENT BREACH" sensor; String tile strip removes every match (1.10.2, 2026-11-13)

- The owner asked how to change the alarm banner's text ("The host "google-kukui" could not be resolved." is the ping's real error).
  Answer: a sensor whose message we control. First tried an HTTP Push Data sensor (2235 "T-Rex fence" on Probe Device 40, still there,
  Unknown/"No data yet"; owner not yet asked whether to delete it): pushing needs its identification token in a URL, which Claude does
  not handle, so it was dropped. Instead, with the owner's folder approval, `Custom Sensors\EXE\map-studio-t-rex-fence.bat`
  (`echo 0:CONTAINMENT BREACH - T-Rex fence down`, `exit /b 2`) and an EXE/Script sensor 2236 "T-Rex fence" on Probe Device 40.
  PRTG shows it Down with "System Error: CONTAINMENT BREACH - T-Rex fence down (code: PE022)". Green again: `exit /b 0`.
- The String tile's "Remove this text first" (`strip`) used `new RegExp(C.strip,'i')`, removing only the first match; now `'gi'` (one
  changed line in the tile runtime, so every tile file built from now differs in that line). The alarm banner file now has
  strip `^System Error:\s*|\s*\(code: PE\d+\)$` and shows "CONTAINMENT BREACH - T-Rex fence down". Old copy in
  `Desktop\PRTG Map Studio\mapobjects-backup-2026-11-13\`.
- Map 2234: the T-Rex fence, beacon, alarm banner and T-Rex power lamp now point at 2236 (added new, old items deleted). Desktop folder
  updated (layout targets, READ ME, the .bat, picture). Checked on the real PRTG, classic View Map. 16 tests.

## Isla Nublar wall screen, map 2234 (2026-11-13, built)

- The owner asked for a more striking version of map 2233 (mockup: Design artifact VvACmsttbNYXWhgr5NDL8w), new elements allowed.
  Map 2234 "Isla Nublar - Wall screen", 1680 x 1010, scale to fit, bgcolor #0A1420, background picture
  `webroot\images\map-studio-isla-nublar-wall-background.jpg` (dark gradient, the poster 716 x 900 at 40,80 in a glowing frame, a
  #0F1B2A panel 776,70 to 1660,990). Poster point (x,y) -> map (40 + x*0.6401, 80 + y*0.6401). 2233 left as it was.
- 23 items, all Dark card, made with the hooked 1.10.1 builder (`nb2build.js` in the session): Custom HTML banner; Industrial Fence
  T-Rex paddock (2144, traced pts, smooth, brk 7, words "CONTAINMENT BREACH") and raptor pen (2096); beacon + 9 dots (reused files);
  String tile alarm banner with hazard stripes (2144, shows PRTG's message); Status counts "Park systems" (probe 1); graph "Raptor fence
  response" (2096: the down sensor 2144 has no data to draw); On/off "T-Rex/Raptor fence power" (channel Response Time, `onIf` "msec",
  so any reading = POWER ON; a ping at 0 msec read as Off without it); four Stat tiles with custom titles; table "Needs attention".
  Sensor names are all "Ping v2", hence custom titles (one file per title).
- Desktop folder `Map Studio - Isla Nublar wall screen`: READ ME, objects\ (14 files), install script, layout JSON, background, picture.
- Left unused in `mapobjects` (first tries, no delete through the bridge): `map-studio-tile-dark-card-stat-tile.htm`,
  `...-stat-tile-alarm-banner.htm`, `map-studio-industrial-dark-card-on-off-lamp.htm`, `map-studio-graph-dark-card-area-live-data.htm`.
  The two fence-power files were replaced once; the first copies are in `Desktop\PRTG Map Studio\mapobjects-backup-2026-11-13\`.
- Checked on the real PRTG, classic View Map: the fence draws red with the gap, sparks and label on 2144, the raptor fence green, stripes
  on the alarm items, live values in tiles, lamps and graph, counts 57/3/10/1. Not checked: Map Designer canvas, hover preview, new UI, public page.
- Fixed 2026-11-13 after the owner's feedback: the break moved to side 5 (bottom, later rejected: "definitely not the coast"; now side 8,
  upper left along the tour road by the raptor pit, beacon moved to 486,318; the label sat over the poster's "Visitors center"
  on side 7; sides 3 to 6 compared on a stand-in page, 4 covered the T-Rex). Status counts were unreadable at 844 x 96 with a title
  (labels 10 px, number over caption): now no title, built at fit 420 x 100 and placed at 844 x 134 (Flexible scale 1.34), so labels
  ~13 px, numbers ~40 px. Graph and lamps moved down to 388 (lamps 410 x 108). Old files in `mapobjects-backup-2026-11-13`.
  The owner said to leave the unused HTTP Push Data sensor 2235.

## Fence files keep short lines (1.10.1)

- Found while building the striking Isla Nublar map: a fence traced with 8 smooth points wrote its static SVG (fill, edge, line, posts)
  on one 1095-character line, and 120 points put the config at 1713. PRTG fills in no tag of a file with a very long line (1.8.0 notes).
  `fenceStatic` now puts each element and each path segment on its own line; `fenceCfgText` writes the points ten to a line.
  Longest line now 356 for 8, 40 or 120 points. Only fence/line files change. Checked: 16 tests; the T-Rex fence on a stand-in View
  Map page (tags filled in by hand): red outline, gap on side 7, sparks, "CONTAINMENT BREACH". Not checked on the real PRTG.

## Fence, Line, Camera and hazard stripes (1.10.0)

- The owner, planning a park map (their own poster picture as the map background, a T-Rex paddock whose electric fence
  breaks), approved: a Fence object, a Line object (road, pipe, cable), a Camera object, and hazard stripes for alarms.
  Mockups were images only (scratchpad), not files in the repo. Built in a parallel session first as "1.6.0" on top of 1.5.112, found
  GitHub already at 1.9.2 when pushing, and moved onto 1.9.2 unchanged (the patch applied cleanly) as 1.10.0. The other session had
  meanwhile built map 2233 (Isla Nublar) from existing pieces; these objects can replace its fence lines and stubs. "Names inside the status pill" was also asked about: it
  already exists (Icon, style Status pill, Text next to it: name), so nothing was built for it.
- Where they live (picked from the Kind pictures: since 1.9.1 tiles and Industrial objects have no template list): Fence and Line are
  Industrial kinds (`IKINDS` fence, line; `TLPRESETS` `ind_fence`, `ind_line`, used by packs and `indFromPreset`; category
  Industrial; names "Industrial - fence, octagon" / "..., traced" once points are dragged). Camera is a Tile kind (`TKINDS`
  camera, `TLPRESETS` `camera`, category Tiles). Hazard stripes are an "Alarm look" section for every tile and industrial
  object except fence and line (`TL.hazard` '' / 'down' / 'warn'). All three are in the packs (`PACKS.ind`, `PACKS.tile`).
- Isolation: the new kinds have their own build, runtime and preview (`buildFence`/`fenceRuntime`/`drawFencePreview`,
  `buildCam`/`camRuntime`/`drawCamPreview`), reached by one test at the top of `buildTile` and `drawTilePreview`;
  `hazardCss` returns '' when the option is off. So every existing file is byte-identical (checked on 1.9.2: all 375 files the
  builder makes, every type x every template x 3 looks + packs, before vs after; only the 3 new pack files are new). `setTileKind` fills
  in a fence/line's or camera's defaults (`fDefaults`, `camDefaults`) when switching to them, and gives a fence/line's
  title back when leaving.
- Fence/line model: `pts` (points in % of the box, -20..120), `fShape` (preset id or 'custom'), `smooth` (a curve through
  the points: Catmull-Rom as cubic Beziers, `fPathD`), `lw`, `dash` never/always/notup, `posts`, `glow`, `edge` (a white
  edge under the line: without it the look's red vanished on the poster's orange road), `tint` (fence), `hideUp`, `gap`,
  `brk` (side number, 1-based), `flabel` none/message/value/words + `fwords`, `anim` (sparks flicker, line pulses),
  `pvState` (preview only), `gx`/`gy` (where the box sits on the map, for the guide picture). `fNorm(S)` fills defaults and
  is safe on any kind (the side panel's syncs call it while hidden).
- The file draws twice: a static SVG in % of the box (`fenceStatic`: `viewBox 0 0 100 100`, `preserveAspectRatio=none`,
  `vector-effect:non-scaling-stroke`, posts as zero-length round-capped paths) coloured by CSS from PRTG's
  `tlst-sens*` class, so it shows in PRTG's Map designer and hover preview without a script; on View Map `fenceRuntime`
  replaces it with a pixel drawing (gap at 32-68 % of side `brk`, sparks with a dark edge, label, glow) and sets the root's
  `pointer-events:none` so clicks reach the objects under the outline. Redrawn on resize (ResizeObserver).
- Builder: handles over the preview (`fenceEditor`): drag a point, double-click a point to remove (min 3 / 2), double-click a
  side to add, click a side's number (drawn at 22 % along it, so the gap stays visible) to choose where it breaks.
  "Trace on a picture of your map": a picture (object URL in `FGUIDE`, never saved) drawn inside the box at -gx,-gy.
- Camera: `camUrl` (only http/https, no quotes/brackets; the address is in the file, so the note says to use one without a
  password), `camMode` snap (refreshed every `camSec` s with a cache-buster, swapped on load) / stream (MJPEG), `camFit`,
  `camRec`, `camClock`, `camLabel`, `camGray`. The `<img>` is in the file, so the designer shows the picture too. While its
  sensor is down (or acknowledged) it says NO SIGNAL; a picture that fails to load says so. The interval stops when PRTG
  replaces the map items.
- Checked: 375 old files identical (and 524 on 1.5.112 before the move); 21 builder checks (drag, add/remove, side number, shape reset, kind switching, typed
  points, camera address refused/escaped, packs, bars, no page errors); 16 tests; pictures of every new kind in the
  preview, and the built files on a stand-in View Map page (PRTG's tags filled in by hand) on the owner's poster, with and
  without scripts. Not checked on the real PRTG (Chrome and the VM were not reachable when this was made): how PRTG's
  designer draws the static SVG, the label/sparks on a real map, a real camera (and mixed http/https), the stripes in PRTG.
- Copied into the VM's extension folder with 1.10.1 on 2026-11-13 (hash-checked).
- Open from the owner: they chose to make a real sensor say "Containment breach" (an HTTP Push Data sensor or a script
  sensor; not checked which) rather than a "words when down" option on the String tile. Waiting for Chrome or the VM.

## Isla Nublar map 2233 (2026-11-12, no extension change)

- The owner sent a theme-park island map picture (1119 x 1406) and asked for a map on it with the T-Rex electric fence broken, using only
  existing Map Studio elements, plus a Desktop folder to rebuild it elsewhere. Map 2233 "Isla Nublar - Park systems", scale to fit on,
  background #1D5A80. 23 items: fence = 4 Glow lines (#F5C500, 8) under 4 Circuit lines (#FFE45C, 3, the dots read as posts), breach =
  2 red Tube stubs with a gap; chip "T-REX FENCE DOWN · 0 kV" (danger); Dark banner; Map Studio icons (`map-studio-icon-dot.htm` x9,
  `map-studio-icon-beacon.htm` animated on Down sensor 2144); status counts `map-studio-status-counts-park-systems.htm` on Local Probe.
- Built with the builder's own code (hooked copies: `__OBX` in objects, `__DBX` added before `DASHAPI.pushItems` in 06-dashboard),
  `pushItems()` replayed from a signed-in PRTG tab with addobjecttomap/editmapobject (lines first, then banner/chip, objects on top).
- Background: PRTG does not serve files from `webroot\mapobjects` (non-200), it does from `webroot\images`. The picture was put there
  with the owner's OK, fetched in the page and sent to `/editsettings` (`upfile_`, `usebgimage_=1`). Copies left in `webroot\images` and
  `webroot\mapobjects` (`map-studio-isla-nublar-background.jpg`), safe to delete. Chrome's file_upload tool needs a person's approval.
- Desktop folder `Map Studio - Isla Nublar map`: READ ME, the three object files, Map Studio's install script, layout data (loads back:
  23 items, 1119 x 1406), the picture. Checked in classic View Map only (states, counts, picture); not the designer, not the new UI.
- Seen: a look carried over from one type to the next can be an odd one (icon -> Status counts came out "Minimal").

## Every default checked on the real PRTG; hover preview counts (1.9.2)

- The owner asked for Corporate blue as every object's default ("corporate dark" was a slip) and for the previews to work in Map
  Studio and PRTG for every object. Every type already started on Corporate blue (Link style has no look; icons start without their
  card). A look changed by hand is carried to the next type in the session.
- PRTG's hover preview, read in `_Prtg.Maps.js`: `$.ajax` to `/controls/mapobjectpreview.htm` with `count: 5`, then
  `$(".previewloading", $this).html(preHtml)` (`.objtitle` hidden) and `_Prtg.initPlugins($(".previewloading", $this))`. So it renders
  against the object picked in the designer's tree (Root when none), and every embedded table is cut to 5 rows.
- How it was checked (reuse this): each type's default file swapped into `map-studio-zz-test.htm` (map 2231: Local Probe 1, group 50,
  device 2095, sensor 2106), the Map Designer canvas looked at, and the hover preview reproduced in the designer page: fetch the same
  URL per object, put it into a 200 x 200 `div.previewloading` with jQuery, call `_Prtg.initPlugins`, read it after 4 s. One preview
  at a time: four on one page share `<@itemid>` and the scripts find the wrong copy. Test file restored byte-identical after.
- Results: table on all four; gauge, graph, tile, Industrial on the sensor (PRTG's "only supports Sensor" on the others, by design);
  donut and status counts on probe, group and device; sunburst on probe and group; icon on all four (red where sensors are down);
  Geo map on probe, group, device; Link style shows its chip. Canvas = View Map for all (View Map itself looked at for gauge, graph).
- Fixed: donut and status counts said "5 sensors" in the hover preview. `donutRuntime` and `statusRuntime`: inside `.previewloading`
  they fetch `/api/table.json?content=sensors&columns=objid,status_raw&count=*` once and draw again with `C.full`. Checked: 71 / 66 /
  16 sensors. Only these two types' files changed (runtime text); 35 others identical; 16 tests.
- Seen, not fixed: a sensor-only object on a probe/group/device shows PRTG's message and an empty card under it (canvas and View Map).
- Not checked: hovering with the real mouse (the request and insert were reproduced from PRTG's own code instead); the new UI (:1616).

## No templates for gauges, sunbursts, tiles, Industrial (1.9.1)

- The owner agreed after the 1.8.3 review: these templates only repeated the objects' own choices. `buildPresetOptions` uses `[]` for
  gauge, sunburst and tile (Industrial included); the blank entry reads "Gauge", "Sunburst", "Tile", "Industrial object". Gauges: no bar
  Templates menu and no side-panel list (no Any gauge). Sunburst and tile keep the menu for blank + their Any object. `GPRESETS`,
  `SBPRESETS`, `TLPRESETS` and their functions stay (packs use them). Table, donut, status counts and icon templates kept.
- Checked: 37 files byte-identical to 1.9.0; menus per type; Any sunburst still reachable; 16 tests.

## Graphs in two levels; All in one chart; Which sensors (1.9.0)

- The owner: the graph had no clear structure. Agreed: level 1 is what it is put on (the bar's Sensor / Device / Group / All,
  `attachTo`), level 2 is Shows, level 3 only the options that do something. Status stays on graphs (owner: "keep it").
- `GRSHOWS` [key, label, tip, 'sn'|'gd', kind, bsrc]: on a sensor `hist` (kind sensor), `now` (bars/channels); on a device or group
  `each` (sensors), `multi` (new kind), `snow` (bars/sensors), `status` (bars/status). `grShow(G)` maps a model to its key, `setShow(k)`
  sets kind/bsrc. `grShowPicker(done)`: one picture grid per group; with All both, under "On a sensor" / "On a device or group".
  The bar's Graph menu and the side panel both use it; "Bars show" is gone as a step (Direction, Bar colors stay as options).
- All in one chart (`kind:'multi'`, `GD`, always Map Studio's drawing): `multiSrc(root,C)` asks `/api/table.json` for the sensors below
  (`objid,sensor,device,tags`, sorted by priority), keeps those passing Which sensors, at most `lmax` (1 to 20), asks each one's
  `/api/historicdata.json`, takes one channel (`C.mch` part of the name, else the first that is not "(Volume)"), merges the rows by
  `datetime` and hands `{histdata}` to `graphRuntime`, which got a third argument `src` (one changed line in `load`, plus
  `src.demo()` for the preview). Live data is averaged to 60 s so the sensors' times line up. Lines are named by sensor, or by
  device when sensor names repeat (seen: every ping is "Ping v2"). Cost: 1 + one request per sensor each refresh.
  `multiConfig` sets names '' (series are sensors), no limits, no legend values. File: `buildGraphMulti`, checkobjecttype
  device,group,probenode. Name "Graph - one chart, <style>, <period>". Added to the Graphs pack.
- Which sensors: `G.sname` (part of the name, comma list) and `G.stag` (tags), written as `sf`/`st` only when set (`grWho`), checked
  client-side by `who(r)` in `listRuntime`, `barsRuntime` and `multiSrc`. Bars of sensors keep using `names` (old `chNames`, now
  `sname` when set). Shown for each (own drawing), multi, snow, status (`grWhoOn`).
- Checked: 89 graph variants against 1.8.5: 9 files identical, 80 differ only in the runtime text, 0 otherwise; previews identical
  (glow differs only in random ids, as between two 1.8.5 runs); the other 35 object files identical; 16 tests. On the real PRTG
  (map 2231 through `map-studio-zz-test.htm`, restored byte-identical): All in one chart with name "Ping" on Local Probe and group 50
  (8 lines, device names, two axes), Proxmox a flat 0 ms line (its ping really is 0); Status with name "Ping": probe 11 up / 7 down,
  Proxmox 1 up.
- Seen, not fixed: on a sensor, PRTG prints "Incompatible object type..." and the card still draws "No data yet" under it.
- Not checked: tag filters on the real PRTG, Each sensor's history with a filter, the Map Designer canvas and hover preview for
  All in one chart, the new UI (:1616).

## Graph menu: only options that do something; Toplist removed (1.8.5)

- The owner asked why the toplist looked like a ring and what Tooltips does. The toplist is PRTG's `data-plugin="toplist"` (flow
  sensors); the preview's ring (`mockToplist`) is a guess, never seen on the real PRTG (no flow sensors there). `GR.tooltips` only
  writes PRTG's `tooltexts` on the picture graph (`draw:'pic'`); Map Studio's own drawing always has hover values (`tips` in the
  runtime config). Owner's choice: show only what matters, remove the toplist for now.
- Bar's Graph menu: Period, Legend, Axis only for kinds `sensor`/`sensors`; Tooltips only for `sensor` with `draw==='pic'` (the side
  panel already did this). Toplist removed from `GRPICK.kind`, `GRKINDS` and the Graph pack; `buildGraph`'s toplist code stays, so an
  old toplist object still builds.
- Checked against the stand-in server: menus for sensor/own, sensor/picture, every sensor, bars; Shows has three choices; 36 files
  byte-identical to 1.8.1's comparison set (the default graph included); 16 tests.

## Graph: no Any version, no Templates menu (1.8.4)

- The owner asked what separated "Graph" from "Works on a probe, group, device or sensor" (same picture). The Any graph (1.5.71) never
  draws history: on a sensor it draws bars of the channels' current values, on a probe/group/device bars of the sensor states, which
  the graph's own Bars kind already does (`bsrc` channels / status), only without switching by itself. The owner: then the Templates
  option is not needed either. `graph` removed from `ANYT` (no Any group, no Any item in the Graph pack, `anyOn()` false for graphs);
  the bar's Templates menu and the side panel's template list are skipped for graphs. An old Any graph opens as a plain graph.
- Checked: 36 files byte-identical to 1.8.3 (only the old `any:graph` path differs); the graph's bar has no Templates, gauge and
  table keep theirs; no page errors; 16 tests.

## Graph: one starting point instead of 21 templates (1.8.3)

- The owner asked what the Blank graph is and whether it could replace the other templates; they want the tool simpler. Checked: the
  21 `GRPRESETS` are PRTG's own graph files, each only a mix of kind (sensor graph, every sensor below, toplist), period, text size
  (12/9/7/0) and legend/axes/tooltips, all of which the graph's own controls already set. `buildPresetOptions` now uses `[]` for graphs
  and the blank entry is called "Graph"; `GRPRESETS` and `graphFromPreset` stay so nothing else breaks. The Any object entry stays.
- Checked: the list and the bar's Templates menu show "Graph" and the Any object only; 37 files byte-identical to 1.8.2; 16 tests.
- Reviewed the other types' template lists for the same question (not changed, reported to the owner): gauge 8 (PRTG's dial with
  kind/small/priority, all reachable from the gauge's own controls), table 27 (recipes such as "Top 10: Slowest Ping": every setting
  is reachable, but each template sets several at once), donut 8 (PRTG-drawn with dark/light text and with name: `DN.light` and
  `DN.withName` have no control of their own, so these are not fully reachable), sunburst 5 (all reachable), stock icons (PRTG's own
  markup, not reproducible by Map Studio's icon), tile/industrial 13 (the same as the Kind pictures), status counts 3 (small recipes).

## Group / Device / Sensor / All belongs to each object (1.8.2)

- The owner had not realised the bar's Group / Device / Sensor / All was one setting for the whole builder (remembered in
  `localStorage` `pmScope`): a new gauge's bar said "Group" and "Works on a sensor" without them having chosen anything. Agreed after
  talking it through: keep it as a filter, but per object. Sensor shows only what works on a sensor, Device what works on a device
  (whether only there or on several types), Group what works on a group (a probe counts as a group), All everything.
- `curScope()` reads `M().attachTo` (absent = All) and replaces the old global `SCOPE` everywhere (`fitsScope`, the bar's buttons,
  the Templates menu's note, `obKey`). `setScope(v)` sets or deletes `attachTo` on the model on screen, then `scopeFix()`; when the
  object did not fit, `scopeFix` now changes it to the nearest choice that does (as before) and returns its label for a toast
  ("Changed to ... so it works on a device"). `scopeGrid()` no longer dims object types. `pmScope` is no longer read or written.
- `attachTo` is not written into any file (checked: the same file with and without it). Your objects keeps files, not models, so it
  is not saved there; it lives on the model for the session (each object type keeps its own while switching between types).
- Checked against the stand-in server: new gauge on All even with an old `pmScope=group`; Device turns it into the
  "sensors by priority" kind with the toast, Sensor back to the main channel; the Templates menu on Sensor lists only the four sensor
  templates; a table starts on All; back to the gauge keeps Sensor; no dimmed types; 37 files byte-identical to 1.8.1; 16 tests.

## Gauges are sensor-only again: 1.7.0 and 1.8.0 undone (1.8.1)

- After 1.8.0 the owner found two things wrong: a probe with one sensor down drew the whole gauge red (the band was painted in the worst
  state's colour), and the gauges did not look like their face pictures (always a green-yellow-red band and a dark needle). Asked what a
  green-to-red needle should mean on a probe, group or device, the owner asked whether gauges make sense for anything but a sensor. They
  don't: a gauge shows one value against a range, only a sensor has one, and PRTG's own gauges are sensor-only too (Status counts or a
  donut tell a group's story). The owner then said: revert the gauge changes and the Any, "as it does not make any sense".
- `js/09-objects.js` was taken back to 1.6.2 (`git checkout 171a732`), then `gauge` was taken out of `ANYT`, so no gauge offers "Works on a
  probe, group, device or sensor" (no Any group in the Templates list, no Any item in the Gauges pack, `anyOn()` false for gauges).
  `anyRuntime` keeps its 1.6.2 text (its gauge branch is now never used) so the other Any objects' files stay as they were.
  `01-config.js` keeps the 1.7.0 and 1.8.0 changelog entries and adds 1.8.1's.
- A gauge saved as an Any gauge in Your objects (1.5.71 to 1.8.0) now opens as a plain gauge and is built by `buildGauge`.
- Checked: 37 files (13 faces, 8 PRTG templates, the default gauge, 8 other defaults, 7 other Any objects) byte-identical to 1.6.2;
  a new gauge is Flat minimalist on PRTG's dial, Corporate blue, with no Any group; 16 tests.
- What 1.7.0/1.8.0 found on the real PRTG stays true and is kept below: the preview facts, the 200 x 200 hover preview, scripts
  running in the designer, and **the long-line limit** (a line of about 5000 characters makes PRTG fill in no tag of the file; keep
  every line of an object file under 900). If a script-free gauge is ever wanted again, the two sections below say how it was done.
- Left in `mapobjects` (no delete through the bridge): `map-studio-gauge-corporate-blue-any-object.htm` (installed at 1.7.0, not used on
  any map Claude knows of), and the test files `map-studio-zz-probe-a/b/c/d.htm` and `map-studio-zz-gauge-static.htm`.

## (Undone at 1.8.1) Every gauge face is a style of the Any gauge (1.8.0)

- The owner: "all gauges should be available with the any option ... the gauges option more kind of a look and not individual objects".
  Asked about the six faces that were PRTG's own dial (PRTG draws it only for a sensor): "imitate them, what matters most is that they
  work and that the previews work both in Map Studio and in PRTG".
- `G.aface` (default `'dial'`, the 1.7.0 Status dial) holds the face of an Any gauge; `gFace()` returns it when `G.any`. `setFace(k)` on an
  Any gauge only sets `aface` and stays Any (it no longer calls `gLeaveAny`; templates still do, and `gLeaveAny` drops `aface`).
  `AGFACES` = Status dial + `GFACES`; `gFaceGrid(after,true)` shows them in the bar's Gauge menu and the side panel's Any object section.
  Old (non-Any) saved gauges keep `GFACES`, `buildGauge` and their files. The Gauges pack (`pkFace`: `blankG()` then `setFace()`) now
  makes Any gauges, one per face.
- Drawing (js/09-objects.js, before `anyCss`): `AFDRAW[face]()` builds static SVG in a 200 x 170 box (centre `AF` 100,94, sweep -135 to
  135 degrees) from shared parts: track, reading arc (`.agact`, `pathLength=100`, dasharray from `--p`), empty zone arcs (`.agzn`, own
  `data-r`), needle (`.agnd` rotated by `--p`), ticks, scale numbers (`.agsl[data-f]`), lit segments (`.agseg`, `opacity:clamp(...)` from
  `--p`, `--i`, `--n`), words in a `foreignObject`. `afCss` writes the colours and the `ISTATES` rules (same `--p/--c/--w` as the
  dial). The Status dial still uses `anyGaugeHtml`/`anyGaugeCss`, so its file is byte-identical to 1.7.0 apart from `anyRuntime`.
  Names: "Map Studio Any gauge - <look> - <face>" (the dial keeps "Map Studio Gauge - <look> - any object"); 196 face x look names unique.
- `anyRuntime` (View Map) refines every face: geometry from the svg's `data-cx/cy/a0/a1` (the dial has none: 100, 100, -120, 120),
  zone arcs at each `.agzn`'s radius (only the dial's `.agzone` gets opacity .28), scale numbers rewritten in the channel's own units
  (factor from the shown maximum or value, as the Tile does: sensor 2106 showed 0 to 43 Mbit/s), lit segments coloured by zone.
- **Found on the real PRTG: a very long line stops PRTG filling in any tag of the file.** A face file whose markup was on one 5061-character
  line came back with every `<#...>` as text; the same markup split into lines of at most 425 characters worked (the 1.7.0 file's longest
  line, 899, works; the limit is somewhere between). `afHtml` now puts one element per line. Keep every line of an object file under
  900 characters. A 119 KB file worked, so size is not the problem.
- Also fixed after seeing it on View Map: the scale numbers' font sizes are `calc(9px)`/`calc(7.5px)`, else Flexible's rewrite doubled
  them on a 600 px item.
- Checked on the real PRTG: all 14 faces script-free in one test sheet (`map-studio-zz-gauge-static.htm`, the real markup and CSS of each
  face) through `mapobjectpreview` on sensor 2106 (green, live value), Root and device 2095 (red, "Down"); with the script, map 2231's four
  items swapped to Cyber tech and to Speedometer (View Map: 79 % / 56 of 71, 52 of 66, sensor 0.21 Mbit/s with zones and 0 to 43 scale)
  and the Map Designer canvas; `map-studio-zz-test.htm` restored byte-identical. Builder: every face on a group and a sensor, with and
  without the script; 29 files (13 old faces, 8 templates, 8 defaults) byte-identical to 1.7.0; the other 7 Any objects differ only in
  `anyRuntime` and their previews are pixel-identical (14 compared); 16 tests.
- Left in `mapobjects` (no delete through the bridge): `map-studio-zz-probe-a/b/c/d.htm` now hold test sheets and two face files
  (originals copied to the session's outputs), `map-studio-zz-gauge-static.htm` the 14-face sheet.
- **Not checked**: the faces in looks other than Corporate blue on the real PRTG; the new UI (:1616); the public page; Wall display's size;
  each face individually on View Map (only Cyber tech and Speedometer were, the sheet covers the static drawing of all).

## (Undone at 1.8.1) The default gauge works on all four object types and shows inside PRTG (1.7.0)

- The owner asked for the default of every object to work like the default table: on a probe, group, device or sensor, drawn
  completely by Map Studio in every look if that is what it takes, and visible in PRTG (Map Designer, hover preview) as well as in Map
  Studio; status colours from PRTG, Corporate blue by default (1.6.0). Order agreed: the gauge first, then the other types one by one,
  each verified on the real PRTG before the next. Asked what to do where a script-free preview is impossible: stop and ask for that type.
  Asked how the needle should behave given there is no raw number: "hybrid" - status position everywhere, exact reading on View Map.
- Default: `blankG()` is the Any gauge (`any:true`, `cat:'Any object'`, 300 x 260, Flexible, Corporate blue). The template list's
  first entry reads "Works on a probe, group, device or sensor" (as the table's) and the separate "Any object" group is gone for
  gauges; picking it turns a PRTG look into Corporate blue (as the table does). `gLeaveAny(g)` (called by `setFace()` and first thing in
  `gaugeFromPreset()`) gives back exactly the pre-1.7.0 starting values - category Gauges, name "Bandwidth gauge" unless typed, no
  size, no Flexible - so every face, every PRTG template and the Gauges pack (`pkFace`: `blankG()` then `setFace()`) build the same
  files as before. This is the trap 1.5.111 fell into with the pack.
- The dial is plain markup PRTG fills in (`anyGaugeHtml`, inside `.abody`): a track arc, three zone arcs (empty until the script
  fills them), the reading arc (`.agact`, `pathLength=100`, `stroke-dasharray:calc(var(--p) * 100) 200`), the needle (`.agnd`,
  `rotate(calc(-120deg + var(--p) * 240deg))` round 100,100), a hub, and a `foreignObject` with the value (`<#objectstatus
  name="lastvalue">`), the status and the type. The state: `<#sensor type="colorclassofstate" prefix="msgs-">` on `.agz`; `anyGaugeCss`
  writes one rule per `ISTATES` entry in its rising-severity order (the Icon object's own table), so the worst class wins and sets
  `--p` (`AGPOS`), `--c` (the state colour, `donutPalette`) and `--w` (`AGWORD`). On a probe, group or device (no value) the big word
  is `--w` through `::after`, not PRTG's own status: Root said "Up" under a red dial. The dial's root gets `width:<@width>px;
  height:<@height>px` before PRTG's coordinates: in a preview the item has no size of its own, so a dial that fills its box drew at
  0 px high. Its two font sizes are written `calc(19px)`/`calc(10.5px)` so Flexible's `flexCss` rewrite leaves them alone (the svg
  already scales them; on a 600 x 531 item the rewrite had doubled them). The words sit on a patch of the card colour so the needle,
  near either end of the scale, passes behind them.
- On View Map (`anyRuntime`, `V==='gauge'`) the same dial is refined, not redrawn (`body.innerHTML` is no longer emptied for it, and
  "No sensors" is not said). A sensor: its primary channel from the channels table, now asked for with
  `columns='name=textraw,lastvalue,info=treejson,minimum,maximum'` (gauge only; the other types' files keep `name=textraw,lastvalue`):
  `--p` = (lastvalueraw - graphminraw) / (graphmaxraw - graphminraw), lookup channels left at the status position; with
  `limitmode` 1 the zones are drawn from the max limits (good below) or the min limits (good above), otherwise the track alone.
  A probe, group or device: `--p` = share of sensors up, "52 of 71 sensors up", the reading arc in the worst state's colour; the
  red/yellow/green thirds of the first draft were dropped because a share has no thresholds.
- Checked on the real PRTG (map 2231, its four items swapped to the gauge and back, `map-studio-zz-test.htm` restored byte-identical
  each time): classic View Map, items 600 x 531 and 600 x 330 - Local Probe 73 % (52 of 71), 1st group 73 % (48 of 66), Proxmox 94 %
  (15 of 16), sensor 2106 0.08 Mbit/s at 0.19 %; the Map Designer canvas the same. Sensor 2106's channel JSON read in the page: primary
  Traffic Total, raw 876920 on 0 to 319454553 (PRTG labels the range 0 to 43 Mbit/s), limits 37493750 / 74987500 - the needle and
  the zones match. The script-free path, with a copy of the file without its script (`map-studio-zz-gauge-static.htm`, left in
  `mapobjects`), through `mapobjectpreview` at the hover preview's own size: Root and Proxmox red "Down", sensor 2106 green with its
  live value. Builder (stand-in server): every face (13), every PRTG gauge template (8) and every other type's default (8) build
  byte-identical files to 1.6.2; the seven other Any objects differ only in the shared `anyRuntime` text inside them and draw
  pixel-identical previews (14 compared, group and sensor); 16 tests; Corporate blue, Executive dark and Wall display looked at.
- **Corrections to older notes**, seen this time: (1) scripts in object files **do** run in the Map Designer canvas (the canvas
  showed the refined 73 %; 1.5.65 says they don't). (2) The hover preview (`_Prtg.Maps.js`) asks for **200 x 200**, against the
  object selected in the designer's device tree or Root (0) when none is, and puts the answer in with jQuery, which runs scripts.
  (3) `<@width>`/`<@height>` are the item's current size on a map (600 x 531 and 600 x 330 on map 2231) and the requested size in
  a preview.
- Installed: `map-studio-gauge-corporate-blue-any-object.htm` (the builder's own file, byte-checked). Left in `mapobjects` (no
  delete through the bridge): `map-studio-zz-probe-a/b/c/d.htm`, `map-studio-zz-gauge-static.htm`.
- **Not checked**: hovering the entry in the designer's list by mouse (its request was checked instead: an earlier attempt to
  select a device-tree node clicked a link off the page); the new UI (:1616); the public map page; a sensor in Warning or Down; a
  lookup channel; looks other than Corporate blue on the real PRTG.

## Gauge title readable on a title bar (1.6.2)

- The owner (screenshot): the new gauge's title "Core switch uplink" was black on Corporate blue's navy bar. Caused by 1.6.0: the
  gauge's default look became Corporate blue (`titleStyle:'bar'`), and `nativeCss` (gauges on PRTG's dial) forces the title to the
  dial's ink (`#1d2433` on the white dial background, `nbg:'light'`) whenever the dial background is not "From the look". Its
  selector `.cls .gtitle b` (0,2,1) beats `titleRules`' `.cls .gtitle *` (0,2,0), both `!important`. Before 1.6.0 the default look's
  title was a plain heading on white, so it never showed.
- Fix: that rule is skipped when the look's title is a bar (`G.look.titleStyle==='bar'`); the bar's `titleColor` then applies.
  Only gauge files on PRTG's dial with a bar look change, by that one CSS line.
- Checked in the builder (stand-in server, Playwright), every object type's default, lowest-contrast visible text against what is
  really behind it: gauge title 1.34:1 before, 11.62:1 after (white on #1F3864); table, graph, donut, sunburst, status counts
  unchanged and fine (the table's lowest is a link on a down row's 12% red tint, 5.41:1 once the tint is blended over white).
  Status counts' "Paused" box is white on PRTG's paused blue #477EC0, 4.19:1 - PRTG's own colour since 1.6.0, not changed.
  16 tests. **Not checked on the real PRTG.**

## New versions arrive with a tab refresh (1.6.1)

- The owner asked for no manual steps after a release: Claude updates the folder, the owner does at most one thing.
- Checked in Playwright with the extension really loaded as an extension (`--load-extension`, not the tests' http page): with no
  extension reload, a refreshed or new tab gets the new `app.html` and `js\` from disk. Only `chrome.runtime.getManifest()` (and
  `background.js`) stay as Chrome loaded them. So `CFG.version` is now read from `manifest.json` on disk with a synchronous XHR
  (a tiny local file; falls back to `getManifest()`), and the version shown is always the real one.
- If a newer `manifest.json` lands while a tab is open, a bar (`#msupd`, bottom centre, Corporate blue) offers "Refresh"
  (`location.reload()`, the page only) or "Later". It checks when the tab comes back into view, at most every 10 s. Skipped for a
  Web Store copy (`update_url` in the manifest) and in the tests (no `chrome.runtime`).
- Tried first and dropped: the page calling `chrome.runtime.reload()` and `background.js` reopening it (`onInstalled`). In this
  Playwright Chromium an extension that reloads itself never comes back (`ERR_BLOCKED_BY_CLIENT`, no service worker) - even
  1.6.0's own unchanged code - so it could not be verified, and failing would leave the owner with no Map Studio at all.
  `background.js` is unchanged from 1.6.0.
- Checked: 16 tests; the flow above (1.6.0 running, 1.6.1 written, refresh shows 1.6.1; 1.6.2 written with the tab open, bar after
  focus, page state untouched, Refresh shows 1.6.2; the extension's service worker never restarted; no page errors).
  **Not checked on the owner's Chrome**: there the extension may have been added with "Load unpacked" rather than the command
  line; both read from the folder, but that was not seen.

## Status colours no longer come from the look; Corporate blue is the default (1.6.0)

- The owner asked that the status colours be PRTG's own everywhere and that a look never overwrite
  them, tables included, and that a new object start on Corporate blue.
- `LOOKBASE.c` now holds PRTG's set (`up #B8C419`, `warning #F5C500`, `down #E30613`,
  `unusual #F59C00`, `paused #477EC0`, `unknown #878787`) - the same values as the `prtg` entry in
  `PMSSETS.sets`, so `csetOf()` reports "PRTG UI" as the chosen set by default.
- `lookOf()` no longer reads a look's own `c`; every look returns `LOOKBASE.c`. The `c:{...}` blocks
  still written in `LOOKS` are left as a record of what each look used to set and are deliberately
  not read. Checked by evaluating the real definitions: all 14 looks return the same six colours.
- The Colors menu is unchanged and still the one deliberate way to change them: `csetPaint()` and
  the per-colour editors write into `look.c` after the look is applied.
- Every `lookOf('PRTG new UI')` default became `lookOf('Corporate blue')` (6 places: gauge, graph,
  status counts, geomap, and the two `anyStart`/table fallbacks). `blankT` was already Corporate
  blue from 1.5.104, so the other types now match the table.
- Checked: 16/16 tests. **Not checked on the real PRTG**: no object files were built or installed
  from this version; the owner tests the extension by hand.

## 1.5.111 (the Any gauge as the default) reverted (1.5.112)

- 1.5.111 made the gauge follow the table's lead: an Any gauge (works on a probe, group, device or
  sensor) as the default instead of a named preset, drawing a complete dial (backdrop zones, a
  needle) instead of a flat colour fill. The owner chose, when asked, to keep Map Studio's own
  drawn dial rather than switch to PRTG's native "channelgauges" widget, accepting that it would
  stay blank in PRTG's Map Designer canvas and the hover preview (same as before 1.5.111), the way
  every other Any object already does except the table.
- The owner then said this "messed up" something, with no detail given, and asked for it to be
  reverted. Done with `git revert` of commit `fd93303` (not a reset, so the 1.5.111 history stays
  visible) on `connectors`, pushed to `connectors` and `main`, redeployed to both VM locations.
  The gauge is back to exactly how it worked at 1.5.110: `blankG()` defaults to the named
  "Bandwidth gauge" preset again, picked from the Templates list, not an Any object; `setFace()`
  and `gaugeFromPreset()` are back to their 1.5.110 bodies; the `sector()` helper and the
  Any-gauge drawing branch in `anyRuntime` are gone again.
- **What specifically broke was not identified before the revert** - the owner did not say, and
  the session that made 1.5.111 was interrupted before it could ask. Whoever picks this up next:
  ask the owner what went wrong before trying anything like this again (a different default, a
  different gauge drawing, or giving the Any gauge PRTG's native "channelgauges" widget after
  all). Everything 1.5.111 tried, and why, is still in this file's git history (`git show fd93303`
  and the 1.5.111 section it added to this file, both still reachable even though reverted) in
  case the next session wants to understand the earlier approach without redoing the analysis.
- Checked: `tests/run-tests.js` after the revert; the four changed files (`manifest.json`,
  `js/01-config.js`, `js/09-objects.js`, this file) match 1.5.110 apart from the version number
  and this changelog/notes entry; redeployed and hash-checked against both VM locations.
- Not checked: the real PRTG (nothing here needed checking there; the revert undoes a change that
  itself was only checked in the builder and the stand-in server).

## Title bar covers full scrollable width (1.5.110)

- The owner saw the table object's title bar stopping at the visible right edge of the preview box
  when the table content was wider than the box (a horizontal scrollbar visible at the bottom).
- Root cause: `maptablecontainer` is a standard block element, so its width defaults to 100 % of
  its parent — the visible-width root `.map_object` div. The 1.5.105 fix gave it `overflow:visible`,
  which lets the inner `<table>` overflow and triggers the root's horizontal scrollbar, but
  `maptablecontainer` itself stayed at the visible width, so `.tabletitle` (a block child) matched
  only the visible width, not the full table width.
- Fix in `js/09-objects.js`: for the `overflow:visible` case (Fixed, non-rotated tables) the inline
  style of `maptablecontainer` now also carries `width:max-content;min-width:100%`. `max-content`
  makes the container grow to fit its widest descendant (the `<table>`); `min-width:100%` prevents
  it being narrower than the visible box when the table is narrow. Applied in both `buildTable`
  (the actual object file HTML) and `drawTablePreview` (the in-builder preview), keeping both in
  sync. The `overflow:hidden` path for Flexible tables and rotated tables is unchanged.
- 16 tests pass. Not verified on the real PRTG (fix confirmed in the builder preview and test suite
  only).

## New toolbar icon, made bigger, then the odd end-blobs removed (1.5.107 to 1.5.109)

- The owner sent a picture (a traffic-style gauge: green-to-yellow-to-red dial, a needle pointing
  into the yellow at "62.4 Mbit/s", labelled "Traffic In", 0 to 100) and asked for it to replace
  the extension's icon.
- The picture had a plain white background and small text that would not survive shrinking to
  16 px, so only the dial itself (the coloured arc, the needle and the centre dot) was kept, with
  the background made transparent; it was then redrawn clean at high resolution (same colours,
  measured from the picture: green `#B8C419`, yellow `#F5C500`, navy needle `#2B3A55`; a small red
  wedge added at the end, matching what the picture showed) so the thin needle would not fade to a
  grey blur once shrunk - the first attempt (just resizing the sent picture) did exactly that at
  16 px. `extension/icons/icon16.png`, `icon32.png`, `icon48.png`, `icon128.png` replaced;
  `manifest.json`'s `icons` and `action.default_icon` blocks already pointed at these same four
  files, so nothing else needed to change there.
- 1.5.108: the owner saw it next to the other toolbar buttons and said to make it bigger and
  easier to identify. The 1.5.107 drawing was a half-circle (180°) centred in a square canvas with
  room around it, so it only filled the square sideways, not up and down, and looked small next to
  the square Chrome icons either side of it. Redrawn as a 270° ring (bottom-left, over the top, to
  bottom-right) with a thicker ring and needle, cropped close to the drawing: it now fills nearly
  the whole square.
- Checked: all four sizes looked at after shrinking (16 px and 32 px zoomed back up to check they
  stay readable - the 16 px one in particular, since that is what shows in the toolbar); 16 tests;
  nothing else in `extension/js` touched, so no object file is affected.
- 1.5.109: the owner found round blobs at the two open ends of the ring (bottom-left and
  bottom-right) odd-looking. They were round end-caps drawn on purpose at 1.5.108 so the ring's
  flat-cut ends wouldn't look chopped off; with a 270° ring instead of the old half-circle they sit
  low on the icon and read as two stray dots rather than part of the dial. Removed; PIL's own arc
  drawing already gives each end a flat cut, which looks right without them.
- Not checked: how the icon looks in Chrome's own toolbar and the extensions page (only the PNG
  files were checked here; the owner's screenshots of the icon in the toolbar are what prompted
  both 1.5.108 and 1.5.109).

## Status icon toolbar (1.5.56)

- The bar's Icon menu shows the styles as pictures (`fillStyleGallery(el,pfx)`, shared with the
  side panel's gallery; the menu uses prefix `obg` so its gradient ids don't clash with the side
  panel's, which made LED and Soft orb draw blank).
- `obRoot()` for icons is the whole preview strip, so a click on any state's icon opens the bar.
- Looks is shown only when `iHasBg(IC)`, which since 1.5.57 means only when the icon's card
  ("Card behind the icon, from the look", `IC.card`) is on. The owner asked to remove Looks from
  the Tile and the Traffic light too. A tried change (tile on the look's card colour, traffic-light
  housing in the look's title colour) was shown as a mockup and rejected; don't redo it unasked.

- 1.5.58 added 14 styles to `ISTYLES` (new gallery group "Shapes"): square, diamond, hexagon,
  corner, rbar; sign, bars, server, beacon, flag; tlout, tlh, ledstrip, sbar. The three-lamp
  styles share the traffic light's lamp rules through `ITL`; Signal bars use `IBARS`; Status
  bar is HTML like the pill and always shows its word; Beacon's rays blink on alarm states when
  Animate is on. Existing styles were checked pixel-identical to 1.5.57 (traffic, dot, pill,
  tile, badge, LED).

## Colors menu on top, preview starts on Fit (1.5.106)

- The owner: the Colors menu must sit over any menu open at that moment, and the table preview must not be cut off.
- `.csp-pop` (the shared colour-set picker, `PMSSETS.picker` in js/06-dashboard.js) and `#obar` both had `z-index:100000`, so the bar
  won by being added to the page later. `.csp-pop` is now 100010. Checked with the two forced to overlap: `elementFromPoint` in the
  overlap lands inside the popup.
- `#ozoom` starts on Fit instead of 100 %. `obZoom` already only shrinks when the object is wider than the canvas (`z=1` otherwise),
  so small objects are unchanged and the box still lets you pick 50/75/100/150/200 % by hand. The 1400 px default table comes out at
  zoom 0.72 in a 1162 px canvas, fully inside, canvas `scrollWidth` = `clientWidth`. Dragging to resize already divides by `OZ()`
  (the measured zoom), so handles still track the pointer at any zoom.
- No object file changes at all (compared against 1.5.105: 0 of 41 differ) - this is the builder's own UI. 16 tests.
- Not checked: the owner's own Chrome, and Fit on the other object types (the rule is shared, and only objects wider than the canvas
  are affected).

## A shrunk table can be scrolled sideways (1.5.105)

- The owner, with a screenshot of a narrow table cut off at the Group column: "I cannot move to the right if the table is shrunk".
  A Fixed table's root is `overflow:auto`, but `buildTable` wrote the box inside it (`maptablecontainer` / `top10listcontainer`) as
  `overflow:hidden`. That box is as wide as the root, so it clipped the table at its own width and the root never saw anything wider
  than itself: the vertical bar appeared, the horizontal one never did, and the right-hand columns were unreachable.
- Now that box is `overflow:visible` for a Fixed table, so the root takes both bars. It stays `hidden` for a Flexible table
  (`tableFitRuntime` sets its overflow itself at runtime) and for a turned card (the card moves onto that box in `tableExtraCss` and
  has to clip its rounded corners). `drawTablePreview` writes the same rule, so the builder behaves like PRTG.
- Checked on the real PRTG (map 2231, classic View Map, the default table): at 430 x 300 the content is 795 px wide, it scrolls to the
  end and the last column is reachable; at 700 x 400 it scrolls 105 px; from 1000 px up nothing to scroll. 16 tests.
  27 table files change by exactly one attribute (`overflow:hidden` -> `overflow:visible`, nothing else); the 14 non-table object
  files are untouched.
- Watch out: `device_commit_files` wrote a stale copy again when the same `stagedPath` was reused (the file on disk kept the old
  byte count). Staging under a fresh name fixed it. Always read the file back and compare before trusting a write.

## The owner's own default table, five more status shapes (1.5.104)

- The owner asked for Corporate blue as the default look of a new table, for the nine columns of their own table to be the default, and
  for more status shapes in the bar's Status menu. They confirmed "a la tabla" when asked whether Corporate blue meant the table or the
  graph (the screenshot showed a table but the message said graph).
- `blankT`: `look` Corporate blue, `cols` status, device, sensor, group, message, lastvalue, minigraph, downtimesince, uptime,
  `initW`/`fitW` 1400. Width measured on the real PRTG (map 2231, four items): at 900 px the group and message columns wrap and rows go
  to 60 to 81 px; at 1100 px three of the four objects settle at 44 px; at 1400 px all four do, including Local Probe with its 71 sensors.
  Narrower than that is not wrong, it just scrolls, as before.
- `tableNeedH`: the row's content is `max(1.4 x size + links, 1.8 x size when the Mini graph column is shown)` - PRTG draws that column
  as its own block (`div.sensorgraph` with a sparkline canvas and two labels), which makes a 41.4 px row 44 px. Row heights still depend
  on the data: a long message in a narrow table wraps and the box scrolls.
- Five shapes added to `GRPICK.tstatus` (after the four that were there, so nothing moved): square, diamond, ring, bar, and
  `rowbar` "Stripe on the row". `TSHAPES`, `stDot`, `stShape(L,how)`, `stProp(how)` (a ring is drawn by its border, the rest by their
  fill) and `stStripe(L)` give both paths the same geometry: `anyTabCss` colours from PRTG's row classes with no script (the default
  table), `tableCss` plus `tableScript`/`tablePaintOnce` for the others. The script now also sets `dot.style.color`, which is where a
  ring's border takes its colour from. The stripe reads the row's class, so it is emitted before the "is there a status column" gate and
  works with the column dropped; on the default table it is scoped to `.ms-sens`, because a channels table's rows carry no state.
- Checked on the real PRTG (map 2231, classic View Map): all nine columns arrive; at 1400 x 598 every one of the four objects has content
  exactly 598 and no scrollbar, rows 44 px, dots in the look's green; the row stripe takes PRTG's own row classes (sg green, sy, sr).
  16 tests; the 41 object files still identical; pictures of all nine shapes and of the Status menu.
- Not checked on the real PRTG: square, diamond, ring and bar there (the stripe and the dot were, and all nine in the preview); the new UI;
  the public page; a table whose look is not Corporate blue at the new default size.

## Row padding for every table, paging in the look's colours (1.5.103)

- The owner asked to fix the row padding for the other tables too, and for the paging parts to be readable and pleasant (a look may be
  redesigned if needed; none was).
- Row padding: the `!important` rule moved out of `anyTabCss` into `tableCss`, so every table in a Map Studio look gets the look's padding,
  middle alignment and line height 1.4. Tables in PRTG's own look (`L.mode==='prtg'`, which `tableCss` returns early for) are untouched, so
  all 41 compared object files and the three PRTG-look table templates stay byte-identical; 12 template-plus-Map-Studio-look files gain
  10 lines and lose none.
- `pagingCss(T,cls)`, next to `pgPx`/`pgHeadH`/`pgFootH`: PRTG paints its "Items" line and page arrows #575756 with #EFEEEE spent arrows,
  at 11 px, whatever the look. Now, for a Map Studio look: text in `muted`, page sizes and live arrows in `link`, the current size in
  `text` bold, spent arrows `tint(muted,0.55)`, hover `text` (the accent is only 3.2 to 3.9 against the card on four dark looks), a
  `line` hairline over the arrows row, and the look's horizontal padding so both line up with the columns. The arrows are glyphs from
  PRTG's own `prtg-icons` font in `::before`, which take the `color`, so only colours are set, never the glyphs. Contrast against the card
  for all 13 Map Studio looks: muted 5.3 to 8.8, link 4.3 to 8.3, text 7.9 to 16.3; the lowest is Slate fintech's link at 4.27.
- Sizes follow the look: `pgPx` = max(11, size x 11/13), `pgHeadH` = pgPx + 5 (12 px of space above), `pgFootH` = pgPx x 2 + 26 (48 at 11,
  as PRTG lays it out). `tableNeedH` uses the same three, dropping its old 12/15/47 constants, and ends with +4 px of slack (the parts
  round differently per look; 1 px over would put a scrollbar there).
- Preview: the paging parts now show for every table with a row limit, not only the default one, and the "Items" line floats right and
  shows only the current size, as PRTG does. `PRTGBASE` paints them in PRTG's own greys, so the preview shows what a look has to beat.
- Checked on the real PRTG (map 2231, classic View Map and the new UI at :1616, the owner signed in): PRTG new UI look, content 587 in a
  588 px box (and 544 with the slack) with no scrollbar; Dark card, content 541, all four items fit 544 with no scrollbar; the colours
  land (muted #A9B7CA, link #38BDF8, spent arrows at 55 %), row padding 9px 14px, text 13 px. 16 tests; 41 files identical.
- Not checked: the other 11 looks on the real PRTG (formula and contrast only), the public page, PRTG's own page-size flyout once opened.

## Default table: preview with PRTG's paging parts, real row height (1.5.102)

- The owner asked about the empty space at the bottom of the default table's preview. It was the room `tableNeedH` keeps for the two parts PRTG
  adds to a group with more sensors than the table shows, which the preview did not draw. Seen on the real PRTG (map 2231, file
  `map-studio-zz-test.htm`): the `div.pagenavigation.pagenavigation-header` "Items: 50 100" line (12 px margin above, 16 px) shows on Local Probe
  and group 50 but not on device 2095 (empty, 0 px; rule not checked, perhaps more than 50 sensors), and `tfoot.pagenavigation` (48 px,
  "1 to 10 of 71" and four arrows) shows when there are more rows than the limit; a sensor's channels table (4 rows) has neither.
- Preview (`drawTablePreview`, default table on a group, no status/value filters): fills the rows up to the limit (`host-NN`), draws that line
  (when `T.infoheader`) and the page arrows with PRTG's class names; `PRTGBASE` styles them as measured, and now has PRTG's `line-height:normal`
  and PRTG's link box (`.table tbody tr td a`: inline-block, 1 px above and below, bottom) for every table preview.
- Found: PRTG's `.table tbody tr td, form .table tbody tr td` (padding 12px 10px 3px, baseline) beats the look's `.ptbl_x tbody td` rule, so Row padding
  did nothing in PRTG. `anyTabCss` (default table only) now forces the look's padding, middle alignment, line height 1.4 on cells and the title.
  Other tables still have this (not changed: their files stay identical).
- `tableNeedH` row = 2 x pad + 1.4 x size + 1.25, + 2 when name links are shown (sensor, device or group column; PRTG's links are inline blocks).
  Real: rows 41.4 (39.5 without links), content 584 px; formula 586. Preview content ends about 3 px above real.
- Checked: 16 tests; 41 other files identical; preview pictures. Not checked: other looks on the real PRTG (Wall display 699 from the formula),
  the group column's links, Links off, the new UI. PRTG's paging text is grey (#575756, arrows #EFEEEE/#575756) on every look, so it is hard
  to read on dark looks; the preview shows that as PRTG does (not styled by Map Studio).

## Bar menus over a tall object (1.5.101)

- The owner saw the table's Looks menu squeezed into a thin strip over the page header. Cause: `obOpenAway` opens a menu on the side of the
  bar away from the object; the 1.5.99/1.5.100 default table (600 x 541) fills the preview, so above it there was about 150 px and every
  table menu opened upward at that height (reproduced at 1918 x 950: Looks 156 px of 920). Now, when the menu fits neither above nor below
  the object, the bar stays where it is and the menu opens over the object on the side of the bar with the most room (`stay`).
- Checked against the stand-in server: all nine table menus open downward at their normal height; gauge, graph, tile and donut menus
  placed exactly as in 1.5.100; 16 tests. Not checked in the owner's Chrome.

## Fixed tables by default, titles in proportion (1.5.100)

- The owner: tables Fixed by default; titles must grow in proportion to the rest. `blankT` `fit:false` (Flexible is the bar's button);
  `tableAutoH` no longer needs Flexible, so a Fixed default table still arrives at the height its rows need (541 for ten rows in
  PRTG new UI). A Fixed file has no script; the root's `overflow:auto` makes a too-small box scroll.
- `thPx(T)`: the default table's header labels are 10/13 of the text size (10 px at 13, 13.8 at 18); other tables keep size - 3.
  `anyTabCss` also forces that size on `thead th` (`!important`, PRTG's 90 %). `tableTitleFollows(l,v)`: changing the text size of a
  table (bar's Text size, side panel's Size) scales the title size by the same ratio (13 -> 18 takes 16 -> 22).
- Checked: 16 tests; 41 other files identical; the default file 600 x 541, `overflow:auto`, no script, header 10 px. Not checked on the
  real PRTG yet: Chrome's PRTG session had ended (login page), and Claude does not sign in.

## Readable tables: height from the rows, text never under 12 px (1.5.99)

- The owner: tables must be readable; at least a 12 px font. Before, a Flexible table shrank everything until all rows fitted the box
  (the 1.5.96 default, 10 rows in 600 x 330, came out at scale 0.605, about 7 px).
- Measured on the real PRTG (map 2231, PRTG new UI look, 600 px wide): title 33, "Items" line (info header) 15, header 29, rows 35.4
  (36.7 once the text is really 13 px), page arrows (tfoot) 47, spaces 12, card padding 17 + 17. PRTG's stylesheet sets table cells to
  90 %: the look's 13 px came out as 11.7 px. `anyTabCss` now adds `tbody td{font-size:<size>px !important}` (default table only).
- `tableNeedH(T)` (formula from those parts and the look: pad, size, titleSize, head, infoheader, count; count 0 counts ten rows),
  `tableAutoH(T)` (default table with `T.autoH` and Flexible: `initH` = the need; run in `buildTable` and `drawTablePreview`). A height
  set by hand (dragging the bottom/top edge, or the Height box) turns `autoH` off; "Height follows the number of rows" in Sorting and
  rows and in the bar's Rows menu, with a note of the height needed.
- `tableFitRuntime`: `C.min` = `tableMinScale(T)` = min(1, 12 / text size) (`TABLE_MIN_PX`). Below it the scale stays at the minimum,
  the container scrolls (`overflowY:auto`) and the plugin gets a negative bottom margin so the scroll ends where the scaled table ends.
  This runtime is in every Flexible table file (templates are Fixed, so unchanged).
- Checked: 16 tests; the 41 other files identical; on the real PRTG (test file `map-studio-zz-test.htm`, map 2231): 600 x 531 -> scale
  0.989 (so the formula went to 541), 600 x 330 -> scale 0.923, text 12.0 px, scrolls (498 / 330); device and sensor tables at 1.0,
  13 px. Not checked: other looks' heights (formula only), the header labels (look size - 3, so 10 px), the new UI for the scroll.

## Map designer zoom bar (1.5.98)

- The owner asked for the zoom bar's number to be editable and the zoom to be less abrupt. `#dzval` is now a label holding `#dzin`
  (text input, 10 to 400; Enter or leaving applies, Esc restores, Up/Down step to the next multiple of 5) and a "%".
- `#dzslider` runs 0 to 1000 (`step="any"`) on a log scale: `zoomToPos(z)` / `posToZoom(p)` = 10 % x 40^(p/1000), so each pixel
  changes the zoom by the same share (~1.5 %); it snaps to 100 % within 3 %; arrow keys x/÷ 1.1. Before it was linear 10..400
  (1.6 points per pixel, very jumpy at small zooms). `zoomMid(z)` zooms around the middle of the visible canvas.
- Wheel: lines/pages turned into pixels (`deltaMode`); plain wheel `exp(-clamp(d,±100)*0.0005)` (about 5 % per notch), Ctrl or pinch
  `exp(-clamp(d,±25)*0.004)` (about 10 % per notch; a pinch sends many small deltas). Before: up to 12 % per notch, and Ctrl up to x2.
- Checked against the stand-in server (Playwright): typed 150 / 1000 (-> 400) / 37 (leave), arrow, one notch 100 -> 105, Ctrl notch
  105 -> 116, slider ends 10 % and 400 %, 620 -> 100 %; 16 tests. Not verified by the owner's hand on a real mouse or trackpad.

## Behaviour on by default, Look details in the bar (1.5.97)

- The owner asked for every Behaviour option on by default and every Look details setting in the floating bar "in an intuitive way"
  (the header fill was missing). `blankT`: `links`, `sortable`, `refreshable`, `infoheader` all true (templates keep their own).
  Seen on the real PRTG (test map 2231): links in the link colour, sort arrows that re-sort, and the info header is PRTG's
  "Items: 50" page-size picker over tables with many rows.
- Bar (js/09-objects.js): `pfColor(pop,label,get,set)` (a colour row in a menu, the existing `.pf-col` style; `.pf-cols` lays them out
  two per row) and `lkEd(fn)` (switches PRTG's own look to custom first, like `obSet`). New: "Title style" menu next to the title size
  (`GRPICK.ttl` pictures: bar, heading, divider, accent; Heading colour, or Bar and Bar text colours for the bar style); a Secondary text
  colour swatch after Text colour; for tables a "Header" menu (show, capitals, style pictures moved here from Status, Header text, Header
  fill, which also switches the style to Filled) and a "Row style" menu (stripes, stripe, row line, row hover, links, row and side padding);
  Colors gets "Or each color on its own" (six colours, `PS.over` as the side panel); the Graph menu gets Line width, Fill strength, Grid
  lines, Bar corner radius. The Status menu keeps Shown as, Dot size and Tint.
- Checked against the stand-in server: 16 tests; the 41 other files still identical to 1.5.95; a Header fill pick lands in the file
  (`background:#123456`, style Filled, look custom); pictures of the menus looked at. Not verified on the real PRTG: the bar itself
  (it is the builder); the default file's new Behaviour lines were checked there as above.

## The default Table works on all four object types (1.5.96)

- The owner asked for the Any object table to be the default when the Table button is clicked, to support probe, group, device and
  sensor, to have exactly the other tables' options, and to show fully in PRTG (the 1.5.71 Any table is drawn by a script, so PRTG's
  Map Designer and the object list's hover preview showed nothing). Server: the owner's lab PRTG (valid certificate).
- Seen on the real PRTG with test files through `/controls/mapobjectpreview.htm` (map 2229, `dependency_` = object): `<#checkobjecttype>`
  aborts the whole item on any other type ("The selected object cannot be used here."), so it can't be used to branch; `<#sensor
  type="colorclassofstate">` and `<#objectproperty name="primarychannel">` abort on non-sensors too. `content="sensors"` on a sensor gives one
  row of "-"; `content="channels"` on a probe, group or device gives one row of "-" (no abort). Data rows: sensors `odd|even` + `sg` up,
  `sy` warning, `sr` down (also "Down (simulated error)"), `sb` paused (unusual `so` not seen); channels `odd|even`. `<#objectstatus
  name="type">` gives Group/Probe/Device/the sensor type, `name="sensor"` the sensor's name or nothing (not used).
- Model: `T.anyType` (true in `blankT`, false in `fromPreset`), `T.pvOn` (preview only), `blankT` count 10 (a table on Root with all 71
  sensors shrank to unreadable with Flexible). `buildTable` with `anyType`: checks all four types; `.ms-box-prtg-plugin` (has "prtg-plugin"
  in its class, so `tableFitRuntime` scales it) holding `.ms-sens` (PRTG's sensors table, all the usual parameters) and `.ms-ch` (channels
  table, `chanParams`: `name,lastvalue_` as PRTG's own Channels template, sort by name or by value when Sort by is Last value, count,
  title, links/sortable/refreshable). Each table has its own `.prtg-plugin`: with both in one plugin, PRTG's refresh put the sensors rows
  into the channels table (seen in the designer after a hover).
- `anyTabCss`: `.ms-ch` hidden unless `:has(.ms-ch tbody tr.odd)`, which hides `.ms-sens`. Status dots and row tint from the row classes
  with CSS only (no script), so they show in the designer too; pills still need `tableScript` (View Map only), the CSS only colours
  their text. `tableScript` returns '' for `anyType` unless pills.
- Builder: the template list's first entry is "Works on a probe, group, device or sensor" (`__blank`); no separate Any group for tables;
  `anyStart()` for a table gives the same table. Columns section and bar: a note and "Preview it on" (sample channels `SAMPLE_CHANS`);
  the column editor is off while previewing a sensor. Old Any tables (`m.any`) still load and build as before.
- Checked: 16 tests; 41 other files identical to 1.5.95 (every other type's default, every PRTG table template, four Any objects) and the
  table with `anyType` off and count 0 identical to the old blank table. On the real PRTG (test map 2231 "Map Studio test - default
  table", items on Local Probe 1, group 50, device 2095, sensor 2106, file `map-studio-zz-test.htm`, category "Map Studio Tests"): right
  table on all four in `mapobjectpreview`, in the Map Designer, in the object list's hover preview and in classic View Map; unchanged after
  PRTG's refresh (40 s); paging one table leaves the others alone; the new UI (the lab PRTG on port 1616, the owner
  signed in) View Map and Map Designer the same. Not checked: the public page.
  The test map and the test file are still there (no delete through the bridge).

## SolarWinds-style maps 2229 and 2230 (2026-11-11, no extension change)

- The owner sent two SolarWinds Orion screenshots ("Current Servers": RDS session counts, two server tables, graphs; "East/West Network":
  utilisation and traffic numbers, peak numbers, line charts) and asked for two maps as close as possible using only Map Studio and PRTG's own
  objects. Maps: 2229 "Map Studio - Current Servers" (1600 x 1250) and 2230 "Map Studio - East/West Network" (1600 x 1080), background #EFEFEF,
  "scale to fit" on. Tabs at the top are frames with map links to each other.
- 10 object files made by the Object builder's own code (a copy of the extension with `window.__OBX=function(s){return eval(s)}` added to the
  objects module, driven by Playwright: set the model, `codeNow()`, `fileNameOf()`), installed in `mapobjects`, byte-checked. Look PRTG new UI with
  Open Sans; status counts with the Color-blind safe set. Five were made again after looking at the map (ping table `count` 10, HTTP graphs only
  `Loading Time`, sparkline titles say bytes/s); the first versions are in `Desktop\PRTG Map Studio\mapobjects-backup-2026-11-11\`.
- The canvas (frames, banners, objects) was built with `DASHAPI.add`/`addObject` plus the layout data, pushed to a copy of `mock-prtg.py` that also
  lists the new files and logs every parameter, and the logged addobjecttomap/editmapobject calls were replayed on the real PRTG from a signed-in
  tab (Custom HTML element there is `x_ownhtmlonly.htm`).
- Copies of the files, both layouts, pictures and a Spanish LEEME: `Desktop\Map Studio - Current Servers and East-West maps\`.
- Limits (no data in this lab): no RDS/CPU/memory per server, no utilisation % (a bar against 1 Gbit/s instead), no peak number (sparkline with the
  latest value), graph periods only 2 h / 2 d / 30 d / 365 d, graph values are raw bytes/s without a unit.
- Bug seen, not fixed: a graph legend shows a value beginning with "<" as `&lt;` (e.g. "Bytes Received &lt; 0.01 MB").
- Seen: `mapobjects` no longer holds the earlier kit files or the three mockup dashboard files listed below (cause not checked).
- Checked in classic View Map (`mapshow.htm`). Not checked: the new UI (`localhost:1616` showed Chrome's certificate warning), the public page.

## Feedback (1.5.95)

- The owner chose option 1 of four (GitHub issue, form, e-mail, posting to a service): a "Feedback" button in the header (`#fbopen`)
  opens a window (`fbOpen` in js/07-push.js, before `window.PUSHAPI`): Report a problem / Suggest an idea, a text box (the owner asked
  for it), "Filled in for you" (Map Studio version, PRTG version from the `prtg-version` of the map list read at connect, `S.prtgVersion`,
  Classic or New PRTG UI, browser from the user agent) and, for a problem, a ticked box with the error message on screen (`fbError`: visible
  `.pst.err` / `.note.err`, the server's host replaced by `<server>`, other addresses and IPs by `<address>`, at most 1500 characters).
  "Continue on GitHub" opens `https://github.com/keeper1306/prtg-map-studio/issues/new?template=problem.yml|idea.yml&...` in a new tab;
  Map Studio sends nothing itself (the README's privacy promise holds). The text goes to `what` (problem) or `idea`.
- Issue forms: `.github/ISSUE_TEMPLATE/problem.yml` (label bug) and `idea.yml` (label enhancement), text fields with the ids used in the
  address (`what`, `expected`, `steps`, `error`, `ms-version`, `prtg-version`, `prtg-ui`, `browser`; `idea`, `why`). GitHub fills
  issue-form text fields from query parameters named after the ids (seen in github/docs#22835, not in GitHub's own docs).
- `tests/mock-prtg.py` sends `prtg-version` with the map list; check 16 (`window.open` caught: the address, the text, the version, no
  server address). Checked: 16 tests; on github.com (signed in as keeper1306, 2026-11-10) the problem form opened with the text and all four
  version fields filled in (closed without creating). Not checked from inside the extension in Chrome, nor the idea form on github.com.

## Delete box in sight, and choices as pictures in the bars (1.5.94)

- The owner could not delete a map's background item (an item already on the map, at 0,0 1920 x 1080): marking it for deletion staged it
  ("1 change not sent to PRTG yet"), but nothing could be applied, because the box "Also delete the items marked for deletion" (`#xerm`)
  only appeared under the list after Review changes in the side panel, and without it a deletion counts for nothing. Now `#xermrow` sits at
  the top of the review section and shows as soon as an item is marked (`xeStaged`), and the strip over the canvas (`#exbar`) has the same box
  (`#exbarrmrow`, `#exbarrm`), kept in step by `xeBar` and both change handlers.
- The owner asked for the table's "Shown as" (status display) in the floating bar with pictures, and the same for similar settings of other
  objects. `GRPICK` got `tstatus`, `thead`, `scap`, `gcolor`, `ionoff`, `itank`, `ieq`, `icount` and `grPic` their drawings. Bars: the table has a
  new Status menu (Shown as, Dot size, Tint rows, Header style); Status counts' Tiles menu has the caption; the ring gauge's Gauge menu the
  colour; the Industrial menu the style of the kind on screen (`obKey` now includes `TL.kind`). Side panel: `inPick(label,g,get,set)` replaces
  the lists for the same eight choices. Title style and other look settings were left as lists (not asked).
- `tests/mock-prtg.py` serves `/api/mapsettings.htm?type=objectproperties`; new check 15 (mark, tick in the strip, Review, Apply: the item is
  gone). Checked: 15 tests; every type's default file byte-identical to 1.5.93 (11 types); Pill chosen in the bar gives the same file as Pill
  chosen from the 1.5.93 list. Not verified on the real PRTG.

## Background picture (1.5.93)

- The owner asked for a way to upload a background image that the tool adds to the map, with editing options (cut, center,
  expand and others). Build › Background (the panel with the colours) has a "Picture" part: Choose a picture… (`#mapbgipick`,
  hidden `#mapbgifile`), Edit the current one (`#mapbgiedit`, re-opens the picture PRTG shows), Remove (`#mapbgidel`), a thumbnail
  (`#mapbginow`) and `#mapbgimsg`. All the code is in js/07-push.js after `bgPreSync` (`BGI`, `bgi*`, `bgeOpen`).
- PRTG's manual: Map settings › Background Image is a choice "Use a custom background image" / "Do not use a background image"
  plus a file (JPG, PNG or GIF, under 20 MB); PRTG draws it at its own size from the map's top-left (Paessler's KB says the same;
  `exPaintBg` draws it that way). So the editor (`bgeOpen`) always makes a picture of exactly the map's size (`readMapSize`).
- `bgiForm(id)` reads `/controls/objectdata.htm` and finds the field names instead of guessing them: the form's file input, and
  the radio group whose labels mention an image with and without "do not". `bgiSend` sends the whole form (`mapForm`) with that
  radio on "use" and the file (a `File` in `httpMultipart`'s FormData), then reads the map back (`exMapView`) and checks the
  picture's size. Remove sets the radio to "do not use" and checks that no picture is left.
- Editor: Cut (aspect Free / Map shape / Square / 16:9 / 4:3, box with 8 handles), Place (Fill, Fit, Stretch, Original size, Tile),
  Zoom (slider and mouse wheel), position (drag, arrow keys, 3 x 3 buttons, Center), turn left/right, flip across/up-down,
  Brightness, Contrast, Colour, Black and white, Blur, Picture strength, Tint (colour and strength, presets Darker / Lighter /
  Map colour), empty-area colour (the map's own PRTG colour by default), JPG (quality) or PNG (empty areas see-through),
  Start over, Download, and a picture dropped on the preview replaces the one in the editor. Drawn with canvas `filter`.
- `tests/mock-prtg.py` got a made-up radio group (`mapbgpic_`) and file field (`mapbgfile_`), real multipart parsing, the picture in
  `/controls/mapview.htm`, and `/api/mapsvg.htm` gives a size only with mode `{"svg":1}`. Two new checks (14 in all): a 1200x600
  picture, cut square and fitted, arrives as 1920x1080 with the right colours left, right and in the empty area; Remove removes it.
- Not verified on the real PRTG: the real names and labels of the Background Image fields (found by type and label, see above),
  that PRTG accepts the upload this way, how it stores the file, and that the picture appears in the classic and new UI.

## Mockup dashboards 01 to 03 (2026-11-09, no extension change)

- The owner asked why the maps did not have the mockups' elements and to make maps 01 to 03 look like them. Each map is now one
  object that draws the whole mockup (1280 x 900) with live data: `map-studio-mockup-01-noc-overview.htm`, `-02-slos-and-error-budget.htm`,
  `-03-wan-and-bandwidth.htm` in `webroot\mapobjects` (new files, category "Map Studio Dashboards", byte-checked). Source and sensor choices:
  `dashboards/mockups/` (`node gen.js <out>` rebuilds the installed files exactly). The drawing is in a shadow root (PRTG's CSS can't touch it),
  scaled to the item's box; data from `/api/table.json` and `/api/historicdata.json` (with `X-Requested-With`), cached on `window.top`
  (30 s / 5 min / 60 s), so it needs a signed-in PRTG session (the public map page will say "Sign in"). In View Map the map's frame page
  takes the dashboard colour.
- Maps 2204, 2205, 2206: width 1280, height 900, "Scale map view to fit browser size" on, background #0E1218, old items removed, one item
  each (on Local Probe, id 1, at 0,0, 1280 x 900). Backups first: PRTG clones 2224, 2225, 2226 "... (backup before mockup)" with all 17/12/12
  items (`POST /api/duplicateobject.htm` with id, name, targetid=0 and the anti-csrf-token header; GET answered 400).
- Real PRTG facts seen: sensors table columns `status_raw`, `lastvalue_raw`, `message_raw`, `downtimesince_raw` (seconds), `tags` (space or
  comma separated); historic data keys `Traffic In (Speed)` (bytes/s), `Downtime` (per cent per row), `Response Time` (ping, raw ms),
  `Loading Time` (HTTP v2); most sensors have ~6 days of history. Map settings form: `width_`, `height_`, `mapautoscale_`, `bgcolor_`,
  `usebgimage_` (1 "Use a background image" / 0 "Do not use a background image") and the file field `upfile_` (1.5.93 finds these by label).
- What the data can't fill (shown as a note in the mockup's own card): 02 HTTP status mix (no sensor counts status codes), 03 Top talkers
  (no NetFlow sensor: shows the busiest interfaces instead, labelled) and Interface errors (the SNMP Traffic sensors have no Errors/Discards
  channels). 02's SLO goals and 03's link capacities (1 Gbit/s, printer 100 Mbit/s) are set in `gen.js`, not read from PRTG.
- Checked on the real PRTG: all three in classic View Map (`mapshow.htm`). Not checked: the new UI, the public page, a real wall screen.

## After 1.5.92 (no code changes; done 2026-11-09)

- 20 dashboard kits from the owner's 20 mockups (claude.ai Design artifact "20 PRTG Dashboard Mockups", 1280 x 900 boards):
  `Install-NN-*.ps1` and a README in `C:\Users\Administrator\Desktop\Map-Studio-dashboard-kits\`. The generators (`kitspec.js`,
  `kitgen.js`, `design.js`, `inpage.js`) were lost with that session. The kits map each mockup panel to the nearest Map Studio object in a
  Map Studio look (01 Wall display, 02 to 07 Dark card, ...), not the mockups' own colours, fonts, sizes or positions.
- 61 object files installed in `webroot\mapobjects`, hash-checked; three replaced, with copies in
  `Desktop\PRTG Map Studio\mapobjects-backup-1.5.92\` (status-counts-wall-display-up-warning-down, industrial-light-card-state-lamps,
  tile-light-card-stat-tile).
- 20 maps in PRTG, ids 2204 to 2223, "Map Studio NN - Title". Targets: group objects Local Probe 1; ping 2096; status bars the pings
  2096, 2132, 2136, 2137, 2138, 2144; traffic and toplist 2097; CPU and multichannel System Health 1001; memory 2166; disk 1004; SSL
  countdown 2140. Every item checked on its map; View Map only looked at for maps 01, 04, 09, 18 and 19.
- Running the scripts: `powershell -ExecutionPolicy Bypass -File "<path>"`; each ends with "Press Enter to close" (run them one by one or
  with `ForEach-Object`). On this server they say "Unchanged / 0 written".
- Lab PRTG limits seen (not bugs): Top 10 CPU table empty, no NetFlow data in the toplist, the On/off object shows "Off", status bars
  are small and show no names.
- Offered, no answer yet: dark looks give frame titles dark on dark (fixed by hand with #A9B7CA in specs 01 to 07, not in the tool);
  names on status bars; a double-click `.cmd` launcher in packs and kits; the scripts said "PRTG was not found as a service"
  (`Get-CimInstance` for `PRTGCoreService`) although PRTG is installed (they fell back to the right default folder; cause not checked).
- Maps 01 to 03 were rebuilt to look like the mockups on 2026-11-09 (see "Mockup dashboards 01 to 03" below).

## Scaled copy for another screen (1.5.92)

- The owner asked, at push time, for a new map that is a scaled copy of the same map in another size. Owner's choice for a
  different shape: "spread to fill" (spaces stretch, items keep their shape).
- `DASHAPI.scaledItems(W,H)` (js/06-dashboard.js, next to `pushItems`): sx=W/D.w, sy=H/D.h, k=min. The map background (`p.mapBg`)
  fills W x H; frames (not path shapes) and banners stretch (x*sx, y*sy, w*sx, h*sy); everything else keeps its shape (w*k, h*k),
  centred where it was (centre moves by sx, sy). Lines: ends mapped (a glued end keeps its spot on its item, a free end x*sx, y*sy),
  then `lnSetAbs` in design units; live connectors only get thickness and label size x k. Pasted pieces are drawn at their size in
  design units (final / k) and wrapped as `<div style="zoom:k;width;height;position:relative">`, so fonts, borders and padding
  scale; PRTG objects only get the new box (Flexible files rescale themselves). Every item is restored in place afterwards (JSON per
  item), and `itemInner` rebuilds the code panel's HTML.
- js/07-push.js: box `#scbox` at the end of the Push step (`SCSIZES`, `#scsize`, `#scw/#sch` for Another size, `#scname` default
  "<map> WxH", `#scgo`, `#scmsg`); after a successful push it gets class `ask` and asks. `scMake()`: `scCreate` (addmap2.htm like
  `createMap`, keeps the selected map), copies the PRTG map's `bgcolor_` from the pushed-to map (`mapForm` + `/editsettings`),
  adds every item with addobjecttomap + `editCall` (objects whose file PRTG does not list are left out), reads the map back to
  count, and saves a push-history entry for the new map (Undo last push there removes it). No sync record: not kept in step.
- Not copied: the PRTG map's own background picture (a PRTG map setting with an uploaded file) and PRTG map items that are not on
  the canvas (Load and Copy/Paste them onto the canvas first).
- `tests/mock-prtg.py`: addmap2.htm makes maps (ids 3000+) with their own items, `/controls/objectdata.htm` + `/editsettings`.
- Checked against the stand-in server: Title and five columns + lines + Neon plum + tiles, label and a gauge, copied to 1280x1024 and
  3840x2160 (17 items each, background colour copied), drawn and compared by eye; canvas and the pushed map unchanged; 12 tests;
  22 object files unchanged. Not verified on the real PRTG, including whether PRTG keeps the CSS `zoom` in HTML Before.

## Animated or still in packs and names (1.5.91)

- The owner asked for Link styles animated by default, or the pack to ask (animated, still or both), and the same for every object
  that moves. Only two things move: Link styles with `lkAnimOk` (plain dashed, Beads, Chevron, Dash sweep; switch `LK.flow`) and
  the Beacon and Pulse icons (`ICANIM`, switch `IC.animate`). The builder's own default (`blankLK` flow off) was left unchanged.
- Pack dialog: "Animation" buttons Animated (default) / Still / Both (`.pkanim`, `data-anim`), shown only when the pack has
  something that moves; `pkBuild(anim)` makes one file per item, or two for Both (`pkCanAnim`, `pkAnimSet`). Pulse joined the icon pack.
- Names: a Link style with flow on that can move is "Link style - animated <look>, ..."; a Beacon or Pulse with Animate off is
  "Icon - beacon, still". Link style words were shortened so all 1080 combinations stay unique within 64 characters (4 trimmed,
  none alike): plain dashed lines are named by the dash (dashed, dotted, dashdot), Dash sweep = "sweep", Rounded elbow = "round
  elbow", ends "arrows"/"dots" (both), "arrow start", "dot end", "dot-arrow". Before, 19 combinations with end markers shared a name.
- Checked against the stand-in server: Animated/Still/Both give 8/8/13 Link style files (5 with flow) and 10/10/12 icon files
  (beacon/pulse animated or not), all names unique; the builder's Animate switches change the names; pack files equal the
  builder's own; 22 object files identical to 1.5.90 (defaults are not animated); 12 tests. Not verified on the real PRTG.

## Packs (1.5.90)

- The owner asked for predefined objects per object type, in one look/colour set (e.g. PRTG's UI), downloadable together as a script.
  "Download a pack" (`#opack`, next to Add to this list; hidden for Geo map) opens a dialog (`pkOpen`, `.pkbox`) with the pack's files
  (checkboxes), and buttons Download install script (`LIBAPI.installScript` + `LIBAPI.mapDir`, new export), Download ZIP (`LIBAPI.zip`)
  and Add to Your objects (warns when the 60-file list drops old ones). `PACKS` in js/09-objects.js: table 5, gauge 6, graph 8, donut 3,
  sunburst 3, status 3, icon 8, tile 6, ind 7 (key `ind` = Tile with fam ind), links 8; plus the type's Any object (`anyStart`).
- `pkBuild()`: per item, start from a copy of the object on screen, make the item's model (blank/template + field changes, with the
  builder's own helpers: `setFace`, `setGrKind`, `iStyle`, `tileFromPreset`, ...), `lookSet` with the screen's look, the dial background
  (`nbg`) as on screen, `csetPaint(PS.cur)`, automatic name (`obAutoName`; pack tables get short names of their own because PRTG's
  templates give names that collide when cut at 64), text from `codeNow()` (render's dispatch, moved into a function; files unchanged).
  The screen's model is put back afterwards (`pkSet`); render/history are not touched.
- Icons without a card and Link styles have no look in their names, so icon packs in other status colours give the same file names
  (the install script backs up a replaced file). Zip/script names: `<pack>-<look>` (icons: colour set; links: none).
- Checked against the stand-in server: the pack's first item equals the builder's own file for 10 types in PRTG new UI, and for
  7 types in Neon plum and Corporate blue, and the Wall display gauge with Vivid colours; the object on screen unchanged; names unique;
  the 22 object files identical to 1.5.89; 12 tests. Not verified on the real PRTG (no pack installed there yet).

## Plain tile presets (1.5.89)

- The owner removed Light tile and Dark tile from the Map designer's plain Tile (`TSTYLES` in js/06-dashboard.js): they were almost
  the same as the Clean card and Dark card looks. `TSTYLES` keeps only Accent tile; a new tile starts from `TILE0` (the old Light tile
  values, not offered as a preset), so a new tile is unchanged. Tiles saved with those styles keep their colours (`p.style` is only a name).
- Checked against the stand-in server: a new tile's pushed HTML and an Accent tile's are identical to 1.5.88; the Presets menu shows
  only Accent tile; 12 tests. Not verified on the real PRTG.

## Names follow every picture choice (1.5.88)

- The owner asked that every object name its files the way icons and Link styles do (a new choice gives a new name).
  Checked in the builder (every visible picture group of every type clicked through): only three choices did not change the name.
  `amName` now: a sensor graph (not a picture) is "Graph - <chart style>, <period>" (was "sensor, <period>", the style only when
  not area); Bars add their colour mode ("by state", "colourful", "one colour"); a Link style adds "<marker> start" / "<marker> end".
- Every look x period x chart style and every Bars combination fits in 64 characters (no cut, no two choices with one name).
- Object files equal 1.5.87 apart from the name (graphs: header line and the class names made from it); 22 compared; 12 tests.
  So those objects get new file names when made again; files already in `mapobjects` are not replaced. Not verified on the real PRTG.

## Outlined whole-map looks (1.5.87)

- The owner asked for more of the whole-map looks with the columns fully surrounded by lines. `OBJAPI.mapLooks()` now also
  returns an outlined copy of each look (`name` "<look> outlined", `label` the look's name, `outline:true`, `border` = accent,
  frame `bcolor` accent, `bw` 2, no shadow; banner `bcolor` accent, `bw` 2). The picker shows them as a second group
  "Columns outlined in the accent colour" (`.ly-looks-out`); thumbnails draw the outlines thicker.
- Checked against the stand-in server: Neon plum, Executive dark and Clean card outlined drawn; 22 object files unchanged; 12 tests.

## Which dividing lines (1.5.86)

- The owner asked for only vertical lines, or one horizontal on top plus the verticals (columns with several boxes stacked).
  `D.layLineMode`: `all` (default), `vt` (verticals plus the topmost horizontal boundary, i.e. under the title row), `v` (verticals
  only). In `vt`/`v`, `layLineSegs` makes each vertical boundary one line from its first to its last segment. Picker "Which
  lines" (`.ly-lmodes`, `data-mode`, `layModeThumb`) under the line colour/thickness. Not in the saved model.
- Checked against the stand-in server: Title and six tiles gives 4 / 3 / 2 lines for all / vt / v; 12 tests.

## A look for the whole map (1.5.85)

- The owner asked for combinations with predefined backgrounds in the layouts, in the objects' Looks (Neon, Indigo, ...).
- `OBJAPI.mapLooks()` (js/09-objects.js): every look in `LOOKORDER` except PRTG default, as {name, dark, accent, card, border,
  bg, frame, banner}: `bg` is a glow gradient (`base` = the look's `stage`, `g2`/`g3` = accent and link, `str` 40) for dark
  stages (`readableOn`), a plain colour otherwise; `frame` = `lookToFrameP(n,'frame')`; `banner` = `OBJAPI.bannerLooks()`.
- In js/06-dashboard.js: `D.layLook`, `mapLookOf(n)`, `layLookApply(n)` (sets the map background with `bgSet`, turns the cell
  frames on and restyles them, styles the title banner, recolours the dividing lines to the accent), `layLookThumb(ML)`,
  picker "Look for the whole map" (`.ly-looks`, `data-look`) in the "On the canvas" box. A new title banner takes `D.layLook`.
  Picking a frame look from the old list clears `D.layLook`. `layFramesSync` skips cell 0 of a title layout (no frame
  around the banner).
- Checked against the stand-in server: Neon plum, Indigo board, Light card drawn; switching to another title layout keeps the
  look; push of Title and four columns + lines + Neon plum added 12 items (background, banner, 5 frames, 5 lines); 22 object
  files unchanged; 12 tests. Not verified on the real PRTG.

## Title banner layouts and dividing lines (1.5.84)

- The owner (screenshot of an "MSP Customer Status" wall map with blue lines between the columns) asked for dividing lines as a
  layout option, more layouts with a title space on top, and the banner put in automatically for editing.
- `LAYOUTS` got ten entries appended (indexes of the old ones unchanged: the New map form keeps them by number) with a fifth
  element `{banner:true}`; the first cell is the title row (1/9 or 1/10 of the height). `layT()`, `layHasBanner(T)`. Group
  "With a title banner" first in `LYGROUPS`. Thumbnails draw the title cell dark with a white bar (`layTitleCell`).
- `layBannerEnsure()` makes one banner item (`p.layBanner`, style Dark, "Dashboard title") if there is none; `layApply` selects a new
  one and `layFill` puts it in cell 0 before the other items. `DASHAPI.newMapCanvas` does the same for the New map form.
  `LAYBMADE` holds "just made" so nothing extra is saved on the item.
- Dividing lines: `D.layLines`, `D.layLineColor` (#3B82F6), `D.layLineW` (3). `layLineSegs()` finds the shared edges of the cells
  (grid units, merged per x or y), in the middle of the gap; `layLinesSync()` replaces the `p.layLine` line items (straight
  `frame` shape lines, `matchLS:false`); `layApply`/`laySpacing` resync them; `layItems()` leaves them out. Checkbox and colour/
  thickness in the "On the canvas" box (`#dlaylines`, `#dlaylinecol`, `#dlaylinew`). Not in the saved model: the box ticks itself
  when the canvas has such lines.
- Checked against the stand-in server: five columns + title = 5 lines (one under the title, four between columns), switching to
  three columns 3, gap 60 kept them, Two columns 1, off 0; one banner throughout; push added all 6 items; 12 tests.
  Not verified on the real PRTG.

## Two Link styles on one map (1.5.83)

- The owner: two Link style items on a map crash everything. Reproduced on map 2203 (a second item, subid 15, added through the
  designer's own `addToMap` + `InitMapObject`, without its size save): the designer was fine, opening View Map froze Chrome (the
  Claude extension and the device bridge dropped). Reproduced in Playwright: two Link style scripts run in one go crash the page.
- Cause: the second script calls `window.__mls.stop()` on the first, but the first one's draw was already queued as a microtask; it
  ran afterwards, re-attached its MutationObserver (`if(mo)watch()`), and the two observers redrew each other forever.
- Fix in `mlsRuntime`: `dead` flag set by `stop()` (draw and schedule return), and the observer ignores childList records whose
  added/removed nodes are all `g.mls-g` or `linearGradient` (`mlsNode`). Last one to run wins.
- An old file plus a new one still loops (the old copy has no `dead`), so all six installed `map-studio-link-style-*.htm` were
  patched in place on 2026-11-08: only the runtime text replaced, config and everything else byte-identical; originals kept in
  `Desktop\PRTG Map Studio\link-style-backup-1.5.82\`; all checked byte for byte. Playwright with the patched files: no crash,
  one `g.mls-g`, clock continuous over three refreshes.
- Then checked on the real PRTG (map 2203 with both items, classic View Map in a fresh Chrome tab): one `g.mls-g`, alive across a
  refresh, clock continuous (14.7 -> 46.8 s); the public page too. A tab that froze earlier stays frozen (close it, don't reuse).
  The test item (subid 15) was removed again with the designer's own `DeleteMapObject`; the map has its one Link style (subid 14).

## Link style choices as pictures (1.5.82)

- The owner asked for pictures instead of words in the Link style's Line type list. `lkPic(kind,v)` (kind `line`, `dash`,
  `start`, `end`; 64x44, two item boxes for line types) and `lkPicGrid(kind,list,get,set,done)` (same chips as `grPicGrid`,
  `.grpick`, `syncPick`) replace the selects for Line type, Line style and the two markers in the side panel and the bar
  (Shape, Line and Ends menus are now `fb-wide`). Files unchanged (default Link style file identical to 1.5.81; 22 others too).

## Animations keep running across PRTG's refresh (1.5.81)

- Seen on the real PRTG (map 2203, classic View Map, Link style with chevrons): every ~30 s PRTG replaces the whole map view,
  `#mapsvg` included (`document.getElementById('mapsvg')` is a new element, `getCurrentTime()` back to 0). SMIL times count
  from the outermost `<svg>`'s own clock, so every animated line (Link style and Connectors) snapped back to its start.
- `msClock(svg)` in `mlsRuntime` and `connLiveRuntime`: one clock `__msClock` (Date.now at first run) on `window.top` when
  reachable (the public page reloads its iframe, the top page stays), and each new `#mapsvg` gets `setCurrentTime(now-clock)` once
  (`svg.__msClk`). Checked on the real map by setting it from the console: across a refresh the first chevron went
  911 -> 993 -> 1072 px instead of restarting. Playwright: a replaced svg went on at 3.33 s (1.5.80: 0.30 s).
- Installed Link style files and pushed Connectors carry their own copy of the code: make/install and push again.

## Stock icons and Link style names and box (1.5.80)

- The owner: picking a PRTG stock icon template left no preview ("No preview for PRTG\u2019s own icons", with the escape shown
  as text) and no floating bar, so there was no way back to another template; the Templates menu showed the same three dots
  for every stock icon. Now: `stkHTML(raw)` fills the template's own markup with sample values in the shapes PRTG outputs
  (checked on PRTG 26.3 through `/controls/mapobjectpreview.htm`: a count is `<a class="sensorlink(red|warn|green|paused)">
  <div class="sens(r|y|g|b)">N</div></a>`, zero counts left out, `colorclassofstate` gives `map_iconcolor_has...` on a group),
  drawn with Map Studio's own CSS `STKCSS` (`.stkv`; own glyphs, not PRTG's `prtg-icons` font, the repo is public). Used for the
  preview and the Templates pictures (`stkThumb`, from `pvThumb`). `<@...>` must be removed before the `<#...>` tags.
- When connected, `stkLive()` shows PRTG's own drawing under it through `PUSHAPI.livePreview(frame,file,{w,h,kind,name})` in
  `js/07-push.js` (the designer's request, on the map chosen under Existing PRTG maps or the first map, and the default
  target; `pvDoc` content mode, `prtgCss`). `customStatusDot-*.htm` are not on every server ("File ... not found!" is reported).
- `obBuildStock()`: the bar for a stock icon is the scope buttons and Templates only; `obOk()` no longer excludes stock icons.
- Link style: `amName` puts the line look first ("Link style - beads, curve"; dash only for plain). `lkChipSvg(L)` draws the
  line in its look (96x24) inside `.mls-chip`; `linksCss` shows the chip in `#mapeditor`, `.mapobjectpreviewcontainer` (the
  wrapper of PRTG's preview answer) and `#pvhost` (Map Studio's preview frames), hidden elsewhere. Not verified on the real PRTG:
  that PRTG's designer list keeps `.mapobjectpreviewcontainer` around the hover preview.
- Checked: 12 tests; the 22 other object files identical to 1.5.79; stock icon files unchanged (PRTG's raw file).
- The "weird" View Map animation was found and fixed in 1.5.81 (below).

## Link style on the public map page (1.5.79)

- Seen on the real PRTG (map 2203 "Global", public link `/public/mapshow.htm?id=2203&mapid=...`): the Link style's script
  ran (`window.__mls`, `#mapsvg.mls-on`) but restyled nothing. The public page is `webroot\public\mapshow.htm`, which loads
  `mapshow_simple.htm` in an iframe and refreshes by loading a new iframe; its own `createLine()` gives the lines the class
  `connectionlineGradient` (the classic View Map uses `connectionline`, `_Prtg.Maps.js` `calcNewConnection`). Gradients carry
  `connectionlineGradient` too, so the runtime selects `line.connectionline,line.connectionlineGradient` and `linksCss` hides both.
- Checked on that public page in Chrome by running the patched script in the page (not saved): six beads lines, curved.
- SMIL check (Playwright): an `<animate>` inserted later keeps the same phase as one that was there from the start, so a
  redraw does not restart the beads.

## Link style looks, preview and bar (1.5.78)

- The owner asked for the Object builder's Links to have exactly the Connector looks, a preview that shows the object as in
  PRTG and just says "Drop anywhere on the map", and a floating bar.
- `LK.lnlook` (also in `LK_VKEYS`/`LK_DEFAULTS`, default `plain`; `LK.look` stays the object's Map Studio look). `lkLook(L)`,
  `lkAnimOk(L)`. `lkCfg` adds `look` and `sp` (speed from `flowSec`, as `lsSpeed`) only for a look other than plain, and
  `lkScript` then wraps the file's script as `(function(){var mkLook=...;(mlsRuntime)(cfg);})();` so `mkLook` stays out of
  the page's globals. In `mlsRuntime` a look draws through `mkLook`; `ends(paint)` takes the two end colours from the first and
  last stop of the PRTG line's gradient (or its one colour). Markers use those colours. Dash, glow and round ends are hidden
  with a look (as for Connectors); Animate shows for dashed plain lines, Beads, Chevron and Dash sweep.
- The file's `.mls-chip` (seen only in PRTG's map designer) now says "Drop anywhere on the map" (was "Link style"). The preview
  draws that chip over the sample map; the sample map is `.map_object.lk-demo`, which `obRoot()` uses for the bar.
- `obBuildLinks()`: Look (picture grid, `fgal`/`fgtile`, `lookThumb`), Shape, Width, Line, Color, Ends, Motion (hidden when
  nothing can move). `obOk()` no longer excludes links. CSS `#obar .pf[hidden],#obar .fb-m[hidden]{display:none}`.
- Checked against the stand-in server: plain files differ from 1.5.77 only in the chip text and the runtime's new (unused for
  plain) code; the scripts for six looks ran on a PRTG-like `#mapsvg` (a gradient line and a one-colour line) without errors;
  the 22 other object files are identical to 1.5.77; 12 tests pass. Not verified on the real PRTG: the looks on a live map,
  whether PRTG's lines use a gradient there, and the chip in the map designer.

## Names stay automatic after Add (1.5.77)

- The owner found an icon's file name (as used in the install script) not following a changed icon. Cause: `askNames()` (the
  "Name this object" dialog behind Add to this list) set `m.nameUser=true` and `m.fname` on every Add, so `obAutoName()` and
  `fileNameOf()` were frozen from then on (checked: shield, then flag and hexagon all stayed `map-studio-icon-shield.htm`).
  Now `go()` sets `nameUser` only when the name differs from what was offered, and stores `fname` only when it was edited or
  was already set. Applies to every object type. Objects frozen before keep their names until both fields are emptied.
- Checked in the builder against the stand-in server: shield, Add, flag, Add, hexagon gave three file names; a typed name stays.

## Connector colours on Map Studio icons (1.5.76)

- Seen on the real PRTG (the shared lab server, map 4823 "Global Status", shield icons on groups/devices, three connectors with
  `colorMode:'status'`, look `beads`): every line drew in the fallback grey `#9aa4af`. A Map Studio icon on a probe, group or
  device carries PRTG's rollup flags on the item itself (`map_objectstate_hasred ... map_objectstate_hasgreen`, `hasno...`
  for the rest) and no inner label, and `statusColor()` in `connLiveRuntime` only read `map_objectstate_sens*` on the item and
  `map_iconcolor_has*` on an inner label. It now also reads `map_objectstate_has<colour>` on the item (worst first, `ICOLORDER`).
- Checked on that map by running the new runtime in the page (not saved): two lines red, one half green half red, as the
  shields are. A connector's code is in its pushed HTML, so lines already on a map change only after the map is pushed again.
- How the lines were read: `/controls/mapview.htm?id=N` still has each connector's `data-msln` (base64 of the runtime and its
  JSON config); the live page drops the `<img>` once it has run.

## Banner looks (1.5.75)

- The owner found the Map designer's banners missing the Looks every other object has. `OBJAPI.bannerLooks()` (in
  `js/09-objects.js`, read at click time from `fbPresets()` in `js/06-dashboard.js`) maps each look in `LOOKORDER` to banner
  settings: looks with `titleStyle:'bar'` (PRTG default, Corporate blue, Light card, Dark card, Wall display) give the bar
  colours (`titleBg`/`titleColor`); the others the card fill, border, shadow, `titleText` and `muted`; plus `font`.
  The banner's Presets show "Colours" (`BSTYLES`, unchanged) and "Looks"; `p.style` is set to the look's name.
  Frames, backgrounds and shapes already had the Looks through the Object builder (`lookToFrameP`); tiles still have only
  `TSTYLES` (not asked). Checked on the stand-in server only: five looks applied and pushed; object files unchanged.

## The look in automatic names (1.5.72)

- The owner asked for the look in the autofilled file name. `amLook(m,x)` puts `m.look.name` after the type in every
  `amName()` result ("Map Studio Gauge - Wall display - flat minimalist, main channel"), Any object names included.
  Skipped where the builder offers no Looks: Geo map, Link style, icons with the stock engine or without their card.
  Names over 64 characters now end on a whole word (`sp>40`) before the "…".
- So every automatic name and file name changed, ring gauges included (1.5.54 had kept those unchanged because such
  files are installed in `mapobjects`): an object made again gets a new file name and does not replace the old file in
  PRTG. Checked: every object file equals 1.5.71 apart from the name (header line and the class names made from it).

## Any object templates and the Wall display fix (1.5.71)

- The owner asked for one extra item per object that works on a probe, group, device and sensor, without removing anything.
  Each type's template list ends with the group "Any object" (option value `any`; Table, Gauge, Graph, Donut, Sunburst,
  Status counts, Icon, Tile, Industrial = `ANYT`, Industrial is the Tile with `fam:'ind'`). `anyStart()` makes a fresh
  model of the type with `any:true` (`anyOn()`), size `ANYSZ` (times the look's text size / 13), Flexible except tables and icons.
  `buildAny()` writes the file: `checkobjecttype` all four, hidden `.aname` / `.astatus` / `.alast` (`objectproperty Name`,
  `objectstatus status` and `lastvalue`), and two JSON comments: `<#table content='sensors'>` and `<#table content='channels'>`.
  `anyRuntime(root,C)` (C.view = the type): channels present and at most one sensor row = a sensor; else the sensors below.
  No API calls. The type's own sections and bar menus hide while `anyOn()` (`ANYSEC`, `data-sec` on sections, `applyVis`);
  the bar shows an "Any object" menu and the side panel an "Any object" section with "Preview it on" (`m.anyPv`, preview only).
- Geo map (PRTG's own `locationlist` drawing) and Link style (not attached to an object) have no Any object template.
- 1.5.73: the owner found the floating bar missing on the Any object table: `obRoot()` returned `#edwrap` (the table's
  column editor) for every table. Now `anyOn()` is checked there and in `edOn()`, `eoModel()`/`eoOk()` (drag-resize in the
  preview), the Width/Height inputs (`ogauge`, `owlabel`), the Flexible buttons (hidden for the Any table: `buildAny` has no
  table fit), the table's Header/Stripes/Title buttons and the gauge's Needle/Min/max (hidden), and the align buttons
  (`L().align`, not `T.tAlign`). Checked: the bar shows for all nine Any templates; other object files unchanged.
- 1.5.74, seen by the owner on the real PRTG (maps "WallDisplay", "WallDisplay Device", "WallDisplay Sensor", 2202):
  on View Map all six Any objects were right on Root, a device (Proxmox) and a sensor, so the files work. The Map designer
  canvas was wrong for the gauge, graph, icon and tile on Root and the device ("4 of 5 sensors up"): its preview asks
  `/controls/mapobjectpreview.htm` with `count=5` (`pvCountFor`, as PRTG's designer does), which cuts the sensors table to 5
  rows, except for names matching `CFG.preview.countPattern`. That was 'count|donut' (so status counts and donuts were right);
  now 'count|donut|sunburst|any.object' (category "Any object", name or file "any object"). Sunbursts had the same cut.
  The fix itself was not re-checked on the real PRTG.
- Wall display is the only look with text size 18 (all others 13); the owner calls it the big screen preset. Fixes:
  `lookSet(m,look)` scales `initW/initH/fitW/fitH` by the size ratio when a look is picked or carried over by a type switch
  (tables had shrunk their text back by the Flexible fit, donut legends overflowed over the title and lost rows);
  `lookTs(L)`/`tsCss()` scale the fixed font sizes in `tileCss` and `indCss`, and graphs get `C.ts` (the drawing is
  enlarged like Flexible). For size 13 the files are unchanged. The donut legend now clips with … (all ring donuts' CSS changed).
- Checked: 12 tests; object files identical to 1.5.70 except graphs (one runtime line) and ring donuts (three legend rules);
  the any files run against simulated PRTG output (sensor with and without itself in the sensors table, device whose channels
  table errors, empty group). Not verified on the real PRTG (signed out in Chrome): what `<#table content='sensors'>` and
  `content='channels'` return for a sensor and for a device, and whether `<#objectstatus name="status">` and `lastvalue` work
  on probes, groups and devices.

## Right-side bar: layouts, background, grid (1.5.70)

- R1 from the "Map Studio backgrounds and layouts" mockups (claude.ai artifact): `#drail` is a third column of `main`
  (60px, only in `body.dash`) with Layouts, Background and Grid (`data-rail`). `#drpanel` slides out to its left over the
  canvas; it starts under the canvas toolbar (`railTop()`, `--drtop`) so Undo and the toolbar stay in reach, and stays open
  while you work (× or Esc). `railOpen(k,keep)`, `railClose()`, `railPaint()`. The old `#dlaypop` and `#dgridpop` are built
  inside `#drbody`; the toolbar's Layouts and Grid buttons open the same panel. Shapes stayed under Build (not in the bar).
- Layouts: `LYGROUPS` (names; anything not listed goes under Other), search (`LY.q`), names under the pictures, the current
  layout's settings in `.ly-cur`. Build my own: `LY.b={cols,rows,cells,sel,name,gap,margin}`, `lbEven(n)` (rows from the
  canvas shape, the last row's boxes share its width), `lbGrid`, `lbJoin` (picked boxes must cover a rectangle),
  `lbSplit` (doubles the grid when a box is one unit), `lbNorm` (smallest grid, reading order). My layouts:
  `CFG.keys.myLayouts` in localStorage, up to 40, newest first. A custom layout on the canvas is
  `D.layout={id:-1,custom:[name,cols,rows,cells],gap,margin}`; `layCells()` uses `custom` before `LAYOUTS[id]`.
- Background: one frame item with `p.mapBg` (and `group:false`, so it never holds items), `p.bg={id,mode,pat|grad,base,pc,
  size,str,g2,g3}`. `bgCss()` builds the CSS `background` value (gradients; honeycomb and circuit are SVG data URIs);
  `frameHTML` → `bgHTML`. `bgFix()` (before every `renderAll`, and on `dsize`) keeps it at 0,0, the canvas size and the
  lowest `ord`. Clicks pass through it (`pointer-events:none`). Presets `BGPRE`, solid colours `BGSOLID`. The map's own PRTG
  colour (`setMapBg`, Build › Background) is unchanged and separate.
- Checked against the stand-in server: push sends the background first at 0,0 with the canvas size; all 20 choices draw;
  undo; canvas resize; every object file identical to 1.5.69 (22 compared). Not verified on the real PRTG: whether PRTG keeps
  the CSS gradients and the SVG data URIs in HTML Before, and how a full-map item behaves in PRTG's map designer (clicks on
  empty map areas may select it there).

## Graph choices as pictures, sunburst resize (1.5.69)

- The owner found the graph's options (Shows, Bars show, ...) not intuitive. `GRPICK` (kind, bsrc, bdir, bcolor, draw: value,
  short name, tooltip) and `grPic(group,value)` draw a 64x44 picture per choice; `grPicGrid(group,get,set,keep,done)` makes
  the grid (`.grpick`, same chips as the Tile's Kind pictures). Used in the bar's Graph menu (`obPick`, with the scope filter as
  `keep`; Drawing added there too) and the side panel (replacing the selects). Chart style already had pictures (`GRSHOT`).
- The sunburst could not be resized in the preview only because `CFG.edit.types` (set before sunbursts existed) did not list
  it; `drawSunburstPreview` already used `eoSz`. Now listed: dragging changes `initialwidth`/`initialheight` (checked 420x440 ->
  340x380). Every object file is byte-identical to 1.5.68 (22 compared).
- Not verified on the real PRTG (builder only).

## Industrial object (1.5.68)

- The owner chose one "Industrial" object for six OT kinds (mockups: claude.ai artifact "Map Studio OT objects"); the
  "control room look" (mockup 7) is to be a Look and color set later, not part of this object.
- Underneath it is a Tile: `TYPE==='tile'` with `TL.fam==='ind'` (`tlFam()`). Its own type-grid button `ind`
  (`setType('ind')`), and `TLKEEP` keeps the Tile and the Industrial object apart when switching. `blankInd()`,
  `indFromPreset()`, templates in `TLPRESETS` with `fam:'ind'` (`ind_lamps`, `ind_onoff`, `ind_tank`, `ind_silo`,
  `ind_equip`, `ind_pv`, `ind_count`), kinds `IKINDS` (pictures `iKindSvg`), category `Industrial`, names "Map Studio
  Industrial - ...". Own config, CSS and runtime (`indConfig`, `indCss`, `indRuntime`, `indScript`) so Tile files stay
  byte-identical (checked for every type, Flexible and Fixed). `obKey()` includes the family so the bar rebuilds.
- Kinds: `lamps` (a lamp lights when a channel value says its word, or a channel named with the word is on; colour = that
  channel's state), `onoff` (`onW`/`offW`/`onIf`/`bad`, styles lamp/switch/word), `tank` (`shape` tank/silo, `fill`,
  `chan2`, lines at the channel's min/max limits, HIGH/LOW badge), `equip` (`eq`, `eLay`, `upW`; colour = sensor state),
  `pv` (limit zones, setpoint `sp`, trend from `/api/historicdata.json` with `X-Requested-With`, last hour at avg 60:
  one small call per object each time PRTG refreshes the map, about every 30 s), `count` (days left; warning/alarm from
  the fields, else the channel's low limits, else 30/7; ring or pill; 0 or less = Expired).
- PRTG's API answers 401 without the `X-Requested-With: XMLHttpRequest` header (that was the earlier "Unauthorized").
- Checked in the builder preview with sample channels only. Not verified on the real PRTG: no OT sensors exist there, so
  the lookup words (S7 CPU status, LEDs), the history column names and the colours on live values are untested.

## Device tree: Root and the new UI look (1.5.67)

- Root was missing: `trParse()` took a single top item's `children` and dropped the item itself. PRTG's classic designer tree
  (`#objectpanel_tree`, from the same `/api/tree.json?groups=1&devices=1&probes=1&allowroot=1`) has exactly one top item,
  Root (objid 0, type group). The raw answer could not be read from the page (401 without the designer's sign-in data), so the
  single-item shape is inferred, not seen. `trParse()` now wraps a single item with children in a list.
- The rows look like the new UI's tree (`localhost:1616`, measured there): 24px indent with 1px #DBDCDF guide lines,
  chevrons, own line icons (group, probe, device; not PRTG's artwork, the repo is public), bold 12px names, selected row
  #E7F0FF with the name in #0F67FF, sensors with a status square. Under each probe, group and device: status-count boxes
  (`trChips`; down #E3063D, warning #F2BE25, paused #478EFF, up #B4BF17), from `upsens`, `downsens`, ... added to the
  status call in `trLoadStatus()`. The tree box is now up to 360px tall.
- `tests/mock-prtg.py` now serves a tree (Root as one item, as above), counts for devices/groups/probenodes and two sensors.
- Checked against the stand-in server only (screenshot before/after). Not verified on the real PRTG: the counts columns and Root.

## Flexible limits follow the scale (1.5.66)

- Found on the real PRTG (map 2197): a Flexible Status counts at 300x170 (scale 0.714) wrapped its 4 boxes onto two rows,
  because `.sbody` had `minmax(64px,1fr)`, `gap:8px` and the boxes `padding:4px 6px` in fixed px; and the box texts use
  `clamp(Apx, cq units, Bpx)`, whose px floor and ceiling don't scale. Tiles have the same clamps.
- Fix: `flexCss()` now runs `flexClamp()`, which turns a clamp's px floor and ceiling into `calc(Npx * var(--mss,1))`;
  `statusCss()` writes the grid minimum, gap, margin and box padding with `fpx()`. Only Flexible tile and status files
  change (checked: every type's file, Flexible and Fixed, identical to 1.5.65 except those two).

## Checked on the real PRTG (1.5.65, 2026-11-03)

- Nine 1.5.65 files written straight into `mapobjects`; the classic map designer listed them at once (no restart).
- In the designer, dropping a look onto an existing item replaces that item's look (it keeps position, size, object and link).
  A drop onto a place that seems empty can still land on the selected item, so drop onto an existing item on purpose.
  The list's hover previews shift the entries; find an entry by its `data-url` (file name) right before dragging.
  A double-click on a device-tree node adds it to the map at 0,0. Object scripts don't run in the designer, only on View Map.
- Results on View Map (classic UI): table 300x170 after dragging its corner -> 0.47, rows fit; gauge 320x280 -> 1.0, then
  190x170 after a corner drag -> 0.594 (title 16 -> 9.5px); graph on 190x170 -> 0.365; tile on 190x170 -> 0.731; donut on
  300x170 -> 0.773, slices in PRTG UI Up green #B8C419 (only Up sensors exist); status counts 300x170 -> 0.714 but wrapped
  (fixed in 1.5.66). Hexagon, beacon and status bar icons draw on a live map and keep the item's External Link.
- Not checked: the new UI (`localhost:1616`) for these files; donut colors with other looks or non-Up states.

## Status counts name and donut category (1.5.65)

- The owner chose to keep Status counts its own object (not a Tile kind): a tile follows one sensor, Status counts
  a group or device. Only the type button's short name changed (`TYPESHORT.status`, 'Status' -> 'Status counts'),
  plus its tooltip (`TYPETIP.status`). It fits the grid button (checked in the builder preview).
- The owner chose one category for donuts: `donutFromPreset()` now sets `D.cat='Donuts'` (was the preset's
  'Status Donuts'), as sunbursts got 'Sunbursts' at 1.5.60. `DPRESETS` still say 'Status Donuts', which only groups
  the template list. Donuts saved before keep their saved category (the field is editable under Name and title).
  Checked: a donut from `donut_alarms_font-dark` now starts `<!--Donuts: ...-->`; a blank donut is unchanged.
- Not verified on the real PRTG.

## Checked on the real PRTG (1.5.64)

- Test map 2197 has PRTG's `table1.htm` (sub 4, device 1028) and the installed `map-studio-sunburst-solid-by-sensors.htm`
  (sub 5, Root). The scaling code was run in the map page (classic UI and the new UI, whose map view is the classic
  `controls/mapview.htm` in an iframe): tables scale (600x330 -> 0.93, 800x440 -> 1.24, 300x165 -> 0.46) and the
  sunburst's title and legend follow `--mss` (210x220 -> title 8px, 800x500 -> 18px).
- Found and fixed: PRTG renames `.prtg-plugin` to `.prtg-plugin-initialized`; `tableFitRuntime` now uses `[class*="prtg-plugin"]`.
- PRTG strips `<script>` from an item's HTML Before (it shows as text), so scripts can only come from object files.
- PRTG's map refresh (every 30 s) replaces the items, so the file's script runs again each time.
- A Chrome window behind others gets about 1 frame per second, so resizes there apply late; not a bug.
- External Link works in the new UI too: clicking the item on map 2197 opened `/maps/2126/overview`.
- 2026-11-03: Claude wrote nine 1.5.65 test files straight into `mapobjects` (Flexible table, gauge, graph, donut,
  tile, status counts; icons hexagon, beacon, status bar), all checked byte-identical.

## Flexible or Fixed for every object with a box (1.5.63)

- `FLEXT` lists the types (table, gauge, graph, donut, sunburst, tile, status). `m.fit` is the switch (Fixed = PRTG's
  standard), `m.fitW`/`m.fitH` the normal size. `setFlex()` gives an object without a size the preview's size.
- Tables: `tableFitRuntime` (1.5.62). The others: `flexRuntime` sets `--mss` on the root to min(width/fitW, height/fitH);
  `fpx()` writes the title, root font, padding sizes as `calc(Npx * var(--mss,1))` and `flexCss()` does the same to every
  `font-size:Npx` in the object's own CSS (preview via `setStyle`, file via `flexAppend`). The graph's own drawing
  (`graphRuntime` drawInner) draws at the normal scale and enlarges (`C.flex`, `grCfg`). Drawings that already fill their
  box (donut, sunburst, dial, tile values) keep doing so.
- With Fixed the files equal 1.5.62's, except graphs (the runtime text changed, not what it draws).
- The bar's style group has Title size (`L.titleSize`) and Text size (`L.size`) and the Flexible | Fixed buttons (`obFlex`).
- Not verified on the real PRTG.

## Tables that scale with the object (1.5.62)

- `T.fit` (on in `blankT`, off for templates and for tables saved before) and `T.fitW` (the normal width, 600).
  `tableFitRuntime(root,C)` lays `.prtg-plugin` out at width box/scale and scales it with a transform: the largest scale
  that fits the box's height, never above box width / normal width. It refits on resize (ResizeObserver) and when
  PRTG refreshes the rows (MutationObserver). The file carries the function's own source (`tableFitScript`) and the root
  gets `overflow:hidden`. Only for tables with a size (initW and initH > 0). With fit off the file is unchanged.
- Not verified on the real PRTG (PRTG was signed out in Chrome when this was made): only the builder preview.

## Object links and donut colors (1.5.61)

- Checked on the real PRTG (test map 2197 "Map Studio link test", made for this): a map item's External Link
  (`ElementLink` in `editmapobject.htm`, `externallink` in `mapsettings.htm?type=objectproperties`) makes PRTG add
  `map_linkedobject`, `data-link` and `title` to the item's first div. `_Prtg.Maps.js` then opens it on a click: an address
  with `://` in a new window, anything else with `window.location` (so `map.htm?id=2126` opens that map). PRTG's own
  picker writes `map.htm?id=N`. Clicking a PRTG icon and a Map Studio icon with the link both opened map 2126 in the
  classic UI. Not checked in the new UI (`localhost:1616`).
- Canvas: `objLink(p)` in `js/06-dashboard.js` keeps an object item's link in `p.elink` (pushed as `rec.link`) and the
  kind in `p.elinkT`; the bar's link menu and `linkSec()` use it, without the new-tab box.
- Donuts: the slices use `DN.look.c`, which a look never replaces (`dnKeepC()` around every look change, `dnLook()` for
  new donuts with the `prtg` color set). The header Colors picker shows the donut's set (`csetOf`) and hides
  "The look's own" for donuts. PRTG-drawn donuts (`engine:'prtg'`) are still drawn by PRTG in its own colors.

## Sunburst category (1.5.60)

- Every sunburst Map Studio builds (own faces and PRTG-drawn) gets the category `Sunbursts`
  (the `<!--Category: Name-->` first line PRTG's map designer groups by), like gauges get `Gauges`.
  PRTG's own sunburst templates stay under `Device Tree Views`. Only that line changed (checked for all faces).

## Tile kinds (1.5.59)

- The Kind is a grid of pictures (`tKindSvg(k)`, `tKindGrid()`), in the bar's Tile menu and the side panel.
  Both use `setTileKind(v)`: name and size follow the new kind only while they were still the old kind's.
  The files made were checked identical to 1.5.58 for all six kinds.

## Gauges on PRTG's dial and lookup channels (1.5.55)

- Checked on the real PRTG (sensor pages 1004 and 1027, map 2126): PRTG's number dial has its
  cut-out (`circle.backgroundfill`) at (89.1, 108.9) in a 198 px svg, with the needle at (99, 99);
  Map Studio's faces move the needle to the cut-out on purpose. A **lookup** channel's dial has no
  cut-out: four `g.arc.lookups` quarter arcs round (99, 99), no min/max text. Lookup channels also
  carry `info.lookups` and a meaningless graph range (0 to about 72 million on sensor 1027).
- `nativeRuntime()` now detects `g.lookups`: centre (99, 99), no scale, no value line, no
  25/50/75 or ticks, decorations round the whole circle (`A0=-332`), text inside the ring.
  `rangeOf()` returns no range for a channel with `lookups`. `ringRuntime()` never draws a
  lookup channel on a number range. Scale numbers of 10,000 and up are written with k, M or G.
  `fit()` may now scale PRTG's dial up to 4 times (was 1.6).
- Number dials were compared old against new on PRTG's real markup for all six faces: the same
  except for anti-aliasing noise (0 to 2 pixels).
- An object file carries its own copy of this code, so files installed before 1.5.55 (for
  example `bandwidth-gauge.htm` on map 2126) keep the old drawing until made again and installed.

## Object names (1.5.54)

- The owner wants every Object builder object named "Map Studio ..." automatically (until they
  type their own). `amName()` in `js/09-objects.js` builds it. Since 1.5.54 it also names gauges
  on PRTG's dial, PRTG-drawn donuts, sunbursts and graphs, and PRTG's stock icons; template-based
  names add what tells them apart. Ring-gauge names were deliberately left unchanged, because
  files named that way are already installed in `mapobjects`.
- Still the same name for different templates (already so before 1.5.54): the graph templates
  that only differ in font size or labels, and four table templates cut off at 64 characters.

## Done recently (1.5.41 to 1.5.43)

- 1.5.41: Undo (push and map edits) only uses history recorded for the current server.
  History saved before 1.5.41 has no server and is not offered for Undo.
- 1.5.42: Replacing an item adds the new one first and deletes the old one after.
- 1.5.43: A push, Undo or map-edit record that can't be saved gives a red warning.
- Tested by the owner on the real PRTG and by `tests/run-tests.js`.

## Done earlier (1.5.37 to 1.5.40)

- Gauges on PRTG's own dial (PRTG classic, Neon glass, Flat minimalist, Cyber tech, Ambient glow,
  Clean) have three options:
  - Scale numbers: outside or inside, from the sensor's real min/max.
  - Value line: complete or up to the value.
  - Zone colours: PRTG's, or cyan `#01AEF0` / navy `#050F33` / pink `#E70062`.
- Glass & metallic was removed from the choices; objects already saved with it still draw.
- Face order: classic first, then the modern styles. The face pictures are on white.
- Defaults: Flat minimalist, Cyber tech and Clean start with the complete line and the scale
  inside. A new gauge starts as Flat minimalist on white.

## Not verified on the real PRTG

- The scale's numbers with live sensors.
- The Map designer stand-in dial.
- Whether the navy zone is readable on dark backgrounds.

## Brand .htm files (not in the repo; ask the owner for them)

- Already Tile kinds in the builder: Stat tile, String tile, Bar gauge, Interface tile,
  Channel chips, Channel chips (auto-fit).
- Ready but not in the builder: Radial gauge, Section backdrop, Text box, Weather widget.
  - Radial gauge: its maximum doubles when an error limit exists (90 becomes 200), and the
    value overlaps the ring.
  - Weather widget: defaults to a colleague's widget account and New York, and needs weatherwidget.org
    reachable.
- Not ready: both NetFlow panels, SNMP Trap and Syslog. They contain `YOUR_READONLY_USER` /
  `YOUR_READONLY_PASSWORD` placeholders, and the NetFlow ones need the toplist ID in HTML Before.
