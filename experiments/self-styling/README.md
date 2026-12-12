# Self-styling objects (Map Studio's PRTG objects)

The sources of Map Studio's PRTG objects (since 1.16.0; `map-studio-object-<type>.htm`, category Map Studio). `tools/build.js` also copies every object file and code
file into `extension/templates/` with an index (`index.js`, `window.MSTPL`): Map Studio's Map designer adds these objects and
shows each one's own bar by running the code file with a second argument (`__MSK[type](null, ED)`, see `openBar(ED)` in
`common/bar.js`: the bar in `ED.host`, no saving, each change sent to `ED.change`). Since 1.22.0 Map Studio passes `ED.float`: the
bar floats over its canvas next to the selected item, with Map Studio's own buttons (`ED.extra`) and × (`ED.close`).

Each one is a PRTG map object file (`map-studio-object-<type>.htm`, category "Map Studio" in PRTG's Map Designer; before 1.16.0 the test names `map-studio-zz-<type>-self-styling.htm`, "Map Studio Tests")
with a small gear on the map. The gear opens a floating bar like Map Studio's, right on the map:

- **Every change is saved for everyone by itself** (since 1.21.0), a second after the last change: the choices go into the map
  item's HTML Before (`<i class="mst-cfg" data-c="...">`, through PRTG's own `editmapobject` call). The bar says Saving… / Saved /
  Not saved; **Undo** goes back to how the object was when the bar was opened. There is no Save menu any more.
- **After PRTG's refresh** (View Map loads the map's page again) the new page takes the bar over, with the menu that was open,
  and makes a save that was waiting (`takeOver` in `common/tail.js`).
- Every saved choice is checked against the known values before it is used; anything else is ignored.
- **Public links** get the gear only when the bar's **Public links** switch is on, and then can change only their own screen.
- **The size outline** (8 handles) changes the item's size, which is saved like any other change.
- **Fixed | Flexible:** Flexible grows and shrinks with the box, and the title keeps its size.
- **The gear shows in PRTG's Map Designer** (since 1.20.0), not in its hover preview.
- **Without a script**, PRTG still draws the object (its default look).
- Every line is under 900 characters, and the files are ASCII only.

## Where the code lives (since 2026-12-01)

Each object file holds only its markup, its default CSS (what PRTG shows without a script) and two small scripts: one loads
`/javascript/mapstudio/obj/ms-<type>-<hash>.js`, the other calls it for its own item. The code files are built into
`javascript/mapstudio/obj/` here and installed into `webroot\javascript\mapstudio\obj\` by `tools/install.ps1` (before the object
file). PRTG sends a map's items again on every refresh but serves `webroot\javascript\` to anyone (public links too), cached for a
day; so a map of 10 of these objects went from 1490 KB per refresh to 231 KB (measured on PRTG 26.4). The hash in the name changes
with the content, because PRTG keeps the first copy of a file it served until it restarts; old code files stay (an old object file
may still point to one). The caller waits up to 10 s for the code file.

## What is where

- `types/table`, `types/graph`: the first two objects, written by hand (CSS variables). The table has Fixed | Flexible as Map
  Studio's tables do: text, row spacing and dots follow the box, the title keeps its size, the text never goes under 12 px.
- `types/<other>`: the objects made from Map Studio's own builders. `type.js` names the builder and the options (with the
  values they may take); `menus.js` is the object's own menu in the bar.
  - `types/geomap` and `types/links` have no Looks, font or title in Map Studio, so their `menus.js` declares its own `barMenus` and
    `barQuick` (the later declaration wins in one script), leaving the shared files and the other objects' files as they were.
    Code they need from outside the builder region (the Geo map's shape pictures, the Connector line looks in `03-linkstyle.js`)
    is read by their `type.js` at build time (`pre`).
  - Background (`types/bg`, 1.25.0, written by hand like Text and Shape): changes the map's own settings (colour, picture) through
    PRTG's Map settings form, not the item's look; invisible on the map like the Link style.
  - Link style: the item shows its picture only in PRTG's Map Designer, as Map Studio's own. On the map it is invisible; with
    the mouse over its spot it shows a thin dashed outline and the gear. Its settings change every line on the map.
- `common/`: what every object shares:
  - `core.js`: which item it is, saved settings, checks;
  - `save.js`: saving into the map item;
  - `sizer.js`: the size outline;
  - `bar.js`: the bar, saving by itself, Undo, Public links and Fixed | Flexible;
  - `tail.js`: start and gear;
  - `kit.js` and `kitbar.js`: running Map Studio's builder on the map, and the Looks, Colors and Title menus.
- `tools/`:
  - `build.js` builds the files: `node tools/build.js [table graph gauge ...]`.
  - `extract.js` and `kitrun.js` copy Map Studio's code out of `extension/js/09-objects.js`. They take the region marked PURE2
    plus a few helpers, with everything those use.
  - `compare.js` checks that the copied code builds byte for byte the files Map Studio itself builds. It uses the real
    extension in a test browser.
  - `harness.js` is the stand-in check: a fake PRTG map page with sample data.
  - `install.ps1` copies built files into `webroot\mapobjects` on the lab VM (types as names: `table`, `fence`, `mapdir`, ...), keeping a copy of what it replaces and comparing
    the written file byte for byte.

How a Map Studio type works on the map: the object file is Map Studio's own file for the default settings. A change in the bar
builds the file again with Map Studio's own code, inside the page. From that build it takes what can change on a map without
PRTG: the CSS, the classes, the title, and the settings its drawing code runs with. Then it runs that drawing code again, after
switching off the watchers the last run started.

## Checking

```
node tools/compare.js            # copied code = Map Studio's own files (every type x 15 looks)
node tools/build.js
node tools/harness.js table      # one type at a time
```

What was checked on the real lab PRTG is kept in the maintainer’s release notes, outside this repository.
