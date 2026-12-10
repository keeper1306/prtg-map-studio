/* Builds extension/js/12-tmplpics.js from the pictures in extension/img/tmpl (the Templates panel's previews, 112 x 64, in the
   style of the owner's template previews). Run it after adding or changing a picture: node tools/tmplpics.js
   The pictures are put in the script as data addresses, so the extension and the web copy (which carries only the js folder)
   show them the same way. */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'extension', 'img', 'tmpl');
const pics = {};
for (const f of fs.readdirSync(dir).filter((f) => /\.png$/.test(f)).sort()) pics[f.replace(/\.png$/, '')] = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64');
const out = '/* made by tools/tmplpics.js from extension/img/tmpl: do not edit. The Templates panel\'s previews (06-dashboard.js, TPICS). */\nvar MSTMPLPICS=' + JSON.stringify(pics).replace(/","/g, '",\n"') + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'extension', 'js', '12-tmplpics.js'), out);
console.log(Object.keys(pics).length + ' pictures, ' + out.length + ' bytes');
