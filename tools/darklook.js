/* Makes the dark look of extension/app.html (1.35.0; since 1.37.0 from one small palette, the --ms- names).
   Usage: node tools/darklook.js   (rewrites the block between "dark: begin" and "dark: end" from the light list; run it again after adding a colour) */
const fs = require('fs');
const F = process.argv[2] || require('path').join(__dirname, '..', 'extension', 'app.html');
let html = fs.readFileSync(F, 'utf8');
const BASEV = { blue: '#050F34', cyan: '#007DB8', cyan2: '#00AEEF', g5: '#F1F1F3', g10: '#E5E6E9', g20: '#D0D1D5', g90: '#383B47', red: '#E60060', ink: '#1a2342', line: '#e6e9f0', soft: '#f6f8fb' };
const PAL = [   /* name, dark, light (since 1.38.0), what for */
  ['text', '#f1f5f9', '#1a2342', 'main text'], ['text2', '#b0bece', '#4b5563', 'secondary text'],
  ['muted', '#8b9bb0', '#6b7380', 'hints, muted text, steps to come'], ['icon', '#cbd5e1', '#383b47', 'icons, headings, steps done'],
  ['accent', '#22c5ea', '#007db8', 'the active colour'], ['border', '#334155', '#d0d1d5', 'panel borders'],
  ['border2', '#2a374a', '#e5e6e9', 'thin dividers'], ['border3', '#475569', '#b9bfcc', 'outlines of fields'],
  ['disabled', '#536174', '#b6bcc8', 'disabled controls'], ['track', '#536174', '#d0d5de', 'empty part of a slider'],
  ['btn', '#172436', '#ffffff', 'button'], ['btnhover', '#25364a', '#f1f5f9', 'button under the mouse'],
  ['hoverfg', '#ffffff', '#050f34', 'icon under the mouse'], ['btnon', '#103b4d', '#e6f3fa', 'button that is on'],
  ['danger', '#ef4444', '#d0021b', 'delete, confirm'], ['dangertint', '#3a1d24', '#fdecec', 'behind a delete to confirm'],
  ['ok', '#86cfa0', '#1e7b34', 'success text'], ['oktint', '#172a2c', '#f1faf3', 'success boxes'],
  ['okborder', '#2b4a42', '#b7dfc1', 'success box borders'], ['head', '#0b1220', '#050f34', 'the header'],
  ['soft', '#1b2a3e', '#eef1f6', 'soft bands and cards'], ['soft2', '#182638', '#f6f8fb', 'very light tints'],
  ['cyantint', '#103b4d', '#e6f4fb', 'cyan tints'], ['cyantint2', '#14303f', '#f3fafe', 'light cyan tints'],
  ['thumb', '#ffffff', '#ffffff', 'knob of a slider'], ['primary', '#007db8', '#007db8', 'main buttons (white text)'],
  ['primaryhover', '#006a9b', '#006a9b', 'main button under the mouse']
];
const V = (n) => 'var(--ms-' + n + ')';
function parse(v) {
  let m = /^#([0-9a-f]{3,8})$/i.exec(v.trim());
  if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map((x) => x + x).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1]; }
  m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\)/.exec(v); return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
}
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
function out(h, s, l, a) { s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l)); const k = (n) => (n + h / 30) % 12, A = s * Math.min(l, 1 - l), f = (n) => l - A * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const c = [f(0), f(8), f(4)].map((x) => Math.round(x * 255)); return a < 1 ? 'rgba(' + c.join(',') + ',' + (+a.toFixed(2)) + ')' : '#' + c.map((x) => ('0' + x.toString(16)).slice(-2)).join(''); }
function mix(h, w, base) { const b = parse(base), c = parse(out(h, .85, .5, 1)); return '#' + [0, 1, 2].map((i) => ('0' + Math.round(b[i] * (1 - w) + c[i] * w).toString(16)).slice(-2)).join(''); }
const NAVY = 220;
function dark(kind, v, name) {
  const [r, g, b, a] = parse(v), [h, s, l] = hsl(r, g, b), chroma = Math.max(r, g, b) - Math.min(r, g, b);
  const grey = s < 0.2, greenish = h >= 85 && h <= 170 && s > 0.25, bluish = h >= 205 && h <= 250, cyanish = h >= 180 && h < 205 && s > 0.45;
  if (kind === 'bg') {
    if (name === 'bg-blue') return V('head');
    if (a < 1) { if (l > 0.9) return out(NAVY, .45, .13, a); return v; }
    if (grey && l > 0.75) return out(NAVY, .45, Math.max(0.08, 0.15 - (1 - l) * 0.45)); /* white cards, grey wells */
    if (l > 0.8) {
      if (cyanish) return l > 0.95 ? V('cyantint2') : V('cyantint');
      if (bluish || grey) return l > 0.965 ? V('soft2') : V('soft');
      if (greenish) return V('oktint');                                                               /* 1.38.0: calm success boxes */
      return mix(h, .16, '#161d27');                                                                /* warm and green tints, on a neutral base (no purple) */
    }
    if (grey && l < 0.3) return out(NAVY, .5, .07);
    return v;
  }
  if (kind === 'fg') {
    if (l > 0.93) return v;
    if (name === 'fg-dfe4ee') return v;   /* light text on the header, which is dark in both looks */
    if (name === 'fg-blue' || name === 'fg-050f34') return V('icon');
    if (name === 'fg-6d3bd4') return '#a78bfa';   /* the purple of the MS tags, lighter */
    if (cyanish && l < 0.6) return V('accent');
    if (bluish && s > 0.8 && l > 0.3 && l < 0.7) return V('accent');
    if (grey || bluish || (h >= 190 && s < 0.45)) {
      if (l < 0.42) return V('text');
      if (l < 0.56) return V('text2');
      if (l < 0.70) return V('muted');
      return V('disabled');
    }
    if (greenish && l < 0.62) return V('ok');
    if (l < 0.62) return out(h, Math.min(1, s), Math.max(l, (h < 20 || h > 330) ? 0.71 : 0.66), a);                                /* status colours: lighter on dark */
    return v;
  }
  if (kind === 'bd') {
    if (a < 1) { if (l > 0.9) return 'rgba(148,170,210,' + Math.min(0.5, a) + ')'; return v; }
    if (cyanish && l < 0.6) return V('accent');
    if (bluish && s > 0.6 && l < 0.7) return V('accent');
    if (grey || bluish) { if (l > 0.93) return V('border2'); if (l > 0.79) return V('border'); if (l > 0.55) return V('border3'); return v; }
    if (cyanish && l > 0.7) return '#1e5a6e';
    if (greenish && l > 0.75) return V('okborder');
    if (l > 0.75) return mix(h, .38, '#1e2733');
    return v;
  }
  if (l < 0.35 && a < 1) return 'rgba(0,0,0,' + (+Math.min(0.7, a * 1.8).toFixed(2)) + ')';
  if (grey && l > 0.6) return V('border');
  return v;
}
const s0 = html.indexOf('<style>') + 7, s1 = html.indexOf('</style>');
let css = html.slice(s0, s1);
css = css.replace(/\/\* dark: begin \*\/[\s\S]*?\/\* dark: end \*\/\n/, '');
const list = css.slice(css.indexOf('/* 1.34.1'), css.indexOf('}\n', css.indexOf('/* 1.34.1')));
const names = [...list.matchAll(/(--(bg|fg|bd|sh)-[\w-]+):([^;]+);/g)];
let blk = '/* dark: begin */\n/* 1.35.0: the dark look (the switch in the header). Each colour of the list above, as it is in the dark look.\n   1.37.0: made from one small palette, the --ms- names first; change a colour there and every part using it follows.\n   Made by a script from the light list: text, icons and borders meet WCAG AA on the dark panels.\n   1.38.0: the palette has light values too (first), for the parts styled with it in both looks. */\n:root{\n';
PAL.forEach((p) => { blk += '  --ms-' + p[0] + ':' + p[2] + ';\n'; });
blk += '}\nhtml[data-theme="dark"]{color-scheme:dark;\n';
PAL.forEach((p) => { blk += '  --ms-' + p[0] + ':' + p[1] + ';   /* ' + p[3] + ' */\n'; });
const res = {};
names.forEach((m) => { let v = m[3].trim(); const b = /^var\(--(\w+)\)$/.exec(v); if (b) v = BASEV[b[1]]; const name = m[1].slice(2); const d = dark(m[2], v, name); res[name] = [v, d]; if (d.toLowerCase() !== v.toLowerCase()) blk += '  ' + m[1] + ':' + d + ';\n'; });
blk += '}\n/* the canvas is the PRTG map: it keeps the light colours, and so does the start card over it */\nhtml[data-theme="dark"] :is(#dcanvas,#dempty){color-scheme:light;\n';
PAL.forEach((p) => { blk += '  --ms-' + p[0] + ':' + p[2] + ';\n'; });
names.forEach((m) => { blk += '  ' + m[1] + ':' + m[3].trim() + ';\n'; });
blk += '}\n/* dark: end */\n';
const at = css.indexOf('}\n', css.indexOf('/* 1.34.1')) + 2;
css = css.slice(0, at) + blk + css.slice(at);
fs.writeFileSync(F, html.slice(0, s0) + css + html.slice(s1));
console.log('tokens', names.length);
