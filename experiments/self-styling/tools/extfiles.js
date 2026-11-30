/* Map Studio's own files for a few cases, built with the extension's current code, renamed into the "Map Studio Tests" category,
   to check a change to 09-objects.js on the real PRTG before it is released.   node tools/extfiles.js <out folder> <tag> */
const fs=require('fs'), path=require('path'), K=require('./kitrun');
const out=process.argv[2], tag=process.argv[3]||'ext';
fs.mkdirSync(out,{recursive:true});
const cases=[
  ['status','status','buildStatus','blankSC',{}],
  ['sunburst','sunburst','buildSunburst','blankSB',{}],
  ['tank','tile','buildTile','blankInd',{kind:'tank',warn:'40',error:'20',min:'0',max:'100'}],
  ['pv','tile','buildTile','blankInd',{kind:'pv',sp:'50',warn:'40',error:'20',min:'0',max:'100'}]
];
cases.forEach(([name,ty,bf,bl,p])=>{
  const k=K.make(ty,[bf,bl,'flexAppend']);const m=Object.assign(k[bl](),p);k.use(m);
  const t=k.flexAppend(k[bf](m)).replace(/^<!--[^\n]*-->/,'<!--Map Studio Tests: '+tag+' Map Studio '+name+' (extension code)-->');
  const f=path.join(out,'map-studio-zz-'+tag+'-'+name+'.htm');fs.writeFileSync(f,t);console.log(f,t.length);
});
