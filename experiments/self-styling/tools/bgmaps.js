/* Writes the 13 world and region maps of the owner's icon pack into types/bg/extra.js (the Background object's code), for its Maps
   menu (2.16.0). The pack is kept outside the repository (on the lab VM); the owner allowed it to be published (2026-12-08).
   Usage: node tools/bgmaps.js <folder of the unpacked pack>
   To keep the file small, each outline is kept once (two maps share theirs) and written as steps in tenths of a pixel
   (BGMP; bgMapSvg() turns it back into the drawing exactly: the pack's coordinates have one decimal; a -0.0 comes back as 0.0). */
const fs=require('fs'), path=require('path');
const R=process.argv[2], MD=R&&path.join(R,'maps');
if(!MD||!fs.existsSync(MD))throw new Error('usage: node tools/bgmaps.js <folder of the unpacked pack>');
const OUT=path.join(__dirname,'..','types','bg','extra.js');
const man=JSON.parse(fs.readFileSync(path.join(R,'manifest.json'),'utf8'));
const label={};man.entries.filter(e=>e.kind==='map').forEach(e=>{label[e.id]=e.label;});
const FIRST=['world-political','world-physical','world-blue-planet'];
const ids=fs.readdirSync(MD).filter(f=>/\.svg$/.test(f)).map(f=>f.replace(/\.svg$/,''))
  .sort((a,b)=>(FIRST.indexOf(a)<0?99:FIRST.indexOf(a))-(FIRST.indexOf(b)<0?99:FIRST.indexOf(b))||a.localeCompare(b));
function encode(d){
  const out=[];let px=0,py=0,m;const re=/([MLZ])([^MLZ]*)/g;
  if(d.replace(re,'')!=='')throw new Error('a path has other commands than M, L and Z');
  while((m=re.exec(d))){
    if(m[1]==='Z'){out.push('z');continue;}
    const n=m[2].split(',');
    if(n.length!==2||!n.every(v=>/^-?\d+(\.\d)?$/.test(v)))throw new Error('a path has a point with more than one decimal: '+m[0]);
    const x=Math.round(+n[0]*10), y=Math.round(+n[1]*10);
    out.push((m[1]==='M'?'m':'')+(x-px)+','+(y-py));px=x;py=y;
  }
  return out.join(' ');
}
/* the decoder below must give back exactly the pack's path */
function decode(e){
  let x=0,y=0;
  return e.split(' ').map(t=>{if(t==='z')return 'Z';const mv=t.charAt(0)==='m', p=(mv?t.slice(1):t).split(',');x+=+p[0];y+=+p[1];return (mv?'M':'L')+(x/10).toFixed(1)+','+(y/10).toFixed(1);}).join('');
}
function q(s){if(/['\\\n\r]/.test(s))throw new Error('a quote, backslash or line break');return "'"+s+"'";}
const paths=[], pidx=new Map(), maps=[];
ids.forEach(id=>{
  if(!label[id])throw new Error(id+': not in the manifest');
  let s=fs.readFileSync(path.join(MD,id+'.svg'),'utf8').trim();
  if(/<script|<image|<foreignObject|href=|on\w+=/i.test(s))throw new Error(id+': has something other than a drawing');
  s=s.replace(/<title>[^<]*<\/title>/,'');
  s=s.replace(/ d="([^"]*)"/g,(m0,d)=>{
    if(d.length<30)return m0;
    if(!pidx.has(d)){const e=encode(d);if(decode(e)!==d.replace(/-0\.0(?![0-9])/g,'0.0'))throw new Error(id+': a path does not come back the same');paths.push(e);pidx.set(d,paths.length-1);}
    return ' d="@'+pidx.get(d)+'"';
  });
  const bg=(/<rect width="\d+" height="\d+" fill="(#[0-9A-Fa-f]{6})"/.exec(s)||[])[1]||(/<stop stop-color="(#[0-9A-Fa-f]{6})"/.exec(s)||[])[1]||'#FFFFFF';
  maps.push('    ['+[q(id),q(label[id].replace(/'/g,'’')),q(bg.toUpperCase()),q(s)].join(',')+']');
});
const out=[
  '  /* ---------- 2.16.0: the Maps menu’s 13 world and region maps (the owner’s icon pack), written by tools/bgmaps.js: do not edit ----------',
  '     BGMAPS: [id, name, the colour round it, the drawing with its outlines as @n]; BGMP: the outlines, as steps in tenths of a pixel */',
  '  var BGMP=[',
  paths.map(p=>'    '+q(p)).join(',\n'),
  '  ];',
  '  var BGMAPS=[',
  maps.join(',\n'),
  '  ];',
  '  function bgMapPath(e){',
  '    var x=0,y=0;',
  "    return e.split(' ').map(function(t){if(t==='z')return 'Z';var mv=t.charAt(0)==='m', p=(mv?t.slice(1):t).split(',');x+=+p[0];y+=+p[1];return (mv?'M':'L')+(x/10).toFixed(1)+','+(y/10).toFixed(1);}).join('');",
  '  }',
  '  function bgMapSvg(m){return m[3].replace(/ d="@(\\d+)"/g,function(a,n){return \' d="\'+bgMapPath(BGMP[+n])+\'"\';});}',
  ''
].join('\n');
fs.writeFileSync(OUT,out);
console.log(ids.length+' maps, '+paths.length+' outlines, '+out.length+' characters: '+ids.join(', '));
