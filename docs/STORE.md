# Chrome Web Store: texts to paste

## Store listing

**Name:** Map Studio for PRTG (taken from the manifest)

**Summary** (from the manifest, max 132 characters):
Design PRTG maps and live map objects, then publish them to your own PRTG server. Not made by or affiliated with Paessler.

**Category:** Developer Tools  **Language:** English

**Description:**

Map Studio for PRTG helps you build good-looking PRTG maps quickly, and publish them straight to your own PRTG server.

- Step by step: answer a few questions (what the map is for, what it shows, the screen, the look) and Map Studio builds
  the map for you, its objects already set on matching sensors.
- Design on a canvas: layouts, ready-made templates (Multi-site overview, Network topology, NOC wallboard, data center,
  OT process overview, All maps and more) and a choice of looks, light and dark.
- Live map objects: tables, gauges, graphs, donuts, sunbursts, status counts, tiles, a Sensor panel, Industrial (OT)
  symbols, more than 200 device pictures, text, shapes, fences, a map directory, link styles, images and map backgrounds,
  including world and region maps.
- A Site picker: choose a site on the PRTG map and the other objects follow it. Device pictures can follow it too, by a
  PRTG tag.
- Draw the lines between objects in Map Studio; they are published as PRTG's own lines, with text on them if you like.
- Every object shows PRTG's own live status and has a gear on the PRTG map: after publishing you can keep adjusting
  what each object shows and how it looks right in PRTG's View Map. Adding, removing or moving objects stays in Map Studio.
- Publish to a new or an existing map, review what will change first, and undo a publish.
- Works with the PRTG sign-in you already have in your browser. Your data stays between your browser and your PRTG server.

Map objects are installed on the PRTG server with a script the extension writes for you. After an update that changes
objects, Map Studio tells you which ones, and the same script brings them up to date.

New in 3.1: Step by step, a guided way to build a map, and an Open in View Map button after publishing.

New in 3.0: the Site picker and the Multi-site overview template, device pictures, lines drawn in Map Studio, the Sensor
panel, top lists, link usage in percent, world maps as backgrounds, clearer colour menus and many fixes.

Map Studio for PRTG is an independent project. It is not made by, endorsed by or affiliated with Paessler GmbH. PRTG is a
trademark of Paessler GmbH.

## Privacy tab

**Single purpose:** Design PRTG network monitoring maps and publish them to the user's own PRTG server.

**Permission justifications:**
- `storage`: keeps the user's designs, saved objects, settings, the servers they connected to and the history used for Undo,
  in the browser only.
- Host permissions (optional, asked at connect time for the one server address the user types): read the user's maps, devices
  and sensors from their PRTG server and write map items to it when they press Publish. No other site is accessed.

**Remote code:** No, the extension uses no remote code. All its scripts are in the package. The one sandboxed page
(`preview-sandbox.html`, declared in the manifest's `sandbox` section) shows the user's own PRTG map previews: PRTG's answer
contains PRTG's own scripts, which run only inside that sandbox, with no access to the extension, its storage or Chrome APIs.

**Data use:** tick nothing under "collected data" (the extension collects no user data for the developer). Tick the three
statements: no selling to third parties, no use unrelated to the single purpose, no use for credit decisions.

**Privacy policy URL:** https://github.com/keeper1306/prtg-map-studio/blob/main/PRIVACY.md

## Pictures the store needs

- Screenshots: at least 1, up to 5, 1280 x 800 (the Design step with a template, the Publish step, a live map in PRTG).
- Small promo tile: 440 x 280.
- Icon: taken from the package (128 x 128).
