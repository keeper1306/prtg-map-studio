/* Writes the device pictures (the owner's icon pack, Industrial / OT edition) into extension/js/09-objects.js, between the
   DEVPICS-START and DEVPICS-END lines. The pack itself is kept outside the repository (on the lab VM); the owner allowed every
   drawing to be published (2026-12-08). Usage: node tools/devpics.js <folder of the unpacked pack>
   What is kept per drawing: its id, its name, its group, search words, which of the pack's <style> blocks each of its four variants
   uses (outline light, outline dark, two-tone light, two-tone dark), the outline drawing and, when it differs, the two-tone one.
   The drawings are not changed; dpArt() in 09-objects.js turns their classes into attributes when it draws one. */
const fs=require('fs'), path=require('path');
const R=process.argv[2];
if(!R||!fs.existsSync(path.join(R,'manifest.json')))throw new Error('usage: node tools/devpics.js <folder of the unpacked pack>');
const OBJ=path.join(__dirname,'..','..','..','extension','js','09-objects.js');
const man=JSON.parse(fs.readFileSync(path.join(R,'manifest.json'),'utf8'));
const VAR=['outline/light','outline/dark','two-tone/light','two-tone/dark'];
/* the groups of the picker, in this order; the first rule that matches an id wins */
const GROUPS=[
  ['Industrial (OT)',/^ot-/],
  ['Network',/^(switch|router|hub|firewall|access-point|balancer|backbone|patch-panel|modem|carrier|usb-wifi|network-computers|ethernet|rack$|rack-compact)/],
  ['Servers',/^(rack\d|tower|cluster|appliance|probe)/],
  ['Storage and databases',/^(database|nas|disk)/],
  ['Computers and phones',/^(desktop|laptop|workstation|monitor|terminal|desk|compact-pc|phone|tablet|handset|printer|webcam|camera|projector|globe-phone)/],
  ['Internet and services',/^(cloud|globe|website|mail|inbox|application|broker|world-map)/],
  ['Buildings and places',/^(building|house|factory|bank|hospital|school|university|warehouse|shop|door|cart)/],
  ['People',/^user/],
  ['Signs and things',/./]
];
const labels={}, words={};
man.entries.filter(e=>e.kind==='device').forEach(e=>{if(!labels[e.id])labels[e.id]=e.label;});
(man.additions||[]).forEach(e=>{labels[e.id]=e.label;words[e.id]=[e.category,e.keywords].filter(Boolean).join(', ');});
const ids=fs.readdirSync(path.join(R,'devices',VAR[0])).filter(f=>/\.svg$/.test(f)).map(f=>f.replace(/\.svg$/,''));
const styles=[], rows=GROUPS.map(()=>[]);
function q(s){if(/['\\\n\r]/.test(s))throw new Error('a drawing has a quote, a backslash or a line break');return "'"+s+"'";}
ids.forEach(id=>{
  if(!labels[id])throw new Error(id+': not in the manifest');
  const si=[], body=[];
  VAR.forEach(v=>{
    const t=fs.readFileSync(path.join(R,'devices',v,id+'.svg'),'utf8');
    const m=/^<svg [^>]*viewBox="0 0 64 64"[^>]*>(?:<title>[^<]*<\/title>)?<style>([\s\S]*?)<\/style>([\s\S]*)<\/svg>\s*$/.exec(t);
    if(!m)throw new Error(id+' '+v+': not drawn as expected');
    const st=m[1].replace(/\s+/g,' ').trim();
    let k=styles.indexOf(st);if(k<0){styles.push(st);k=styles.length-1;}
    si.push(k);body.push(m[2]);
  });
  if(body[0]!==body[1]||body[2]!==body[3])throw new Error(id+': the light and dark drawings differ');
  if(styles.length>36)throw new Error('more style blocks than expected');
  const g=GROUPS.findIndex(x=>x[1].test(id));
  const kw=String(words[id]||'').replace(/['\\"<>]/g,'').slice(0,160);
  rows[g].push('    ['+[q(id),q(labels[id].replace(/'/g,'\u2019')),g,q(kw),q(si.map(n=>n.toString(36)).join('')),q(body[0]),body[2]===body[0]?"''":q(body[2])].join(',')+']');
});
const out=[
  '  /*DEVPICS-START*/',
  '  /* 2.14.0: the device pictures of the Status icon (the owner\u2019s icon pack, written here by experiments/self-styling/tools/devpics.js:',
  '     do not edit by hand). DPSTY: the pack\u2019s <style> blocks; DEVPICS: [id, name, group, search words, the style block of each',
  '     variant (outline light, outline dark, two-tone light, two-tone dark), the outline drawing, the two-tone one when it differs] */',
  '  var DPGROUPS='+JSON.stringify(GROUPS.map(g=>g[0])).replace(/"/g,"'")+';',
  '  var DPSTY=[',
  styles.map(s=>'    '+q(s)).join(',\n'),
  '  ];',
  '  var DEVPICS=[',
  rows.filter(r=>r.length).map(r=>r.join(',\n')).join(',\n'),
  '  ];',
  '  /*DEVPICS-END*/'
].join('\n');
let src=require('./lf').readText(OBJ);
const a=src.indexOf('  /*DEVPICS-START*/'), b=src.indexOf('  /*DEVPICS-END*/');
if(a<0||b<0)throw new Error('the DEVPICS markers are not in 09-objects.js');
src=src.slice(0,a)+out+src.slice(b+'  /*DEVPICS-END*/'.length);
fs.writeFileSync(OBJ,src);
console.log(ids.length+' drawings, '+styles.length+' style blocks, '+out.length+' characters; groups: '+GROUPS.map((g,i)=>g[0]+' '+rows[i].length).join(', '));
