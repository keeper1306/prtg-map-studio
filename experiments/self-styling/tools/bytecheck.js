/* Which object files a change to 09-objects.js changes: builds every type in every look (plus the tile and Industrial kinds and
   the gauge engines) with the copy in MS_OBJECTS_OLD and with the current file, and lists the ones that differ.
   MS_OBJECTS_OLD=<old 09-objects.js> node tools/bytecheck.js */
const {execFileSync}=require('child_process'), path=require('path');
function build(src){
  const code=`
    const K=require(${JSON.stringify(path.join(__dirname,'kitrun.js'))});
    const out={};
    const T={table:['buildTable','blankT'],gauge:['buildGauge','blankG'],graph:['buildGraph','blankGR'],donut:['buildDonut','blankD'],
      status:['buildStatus','blankSC'],sunburst:['buildSunburst','blankSB'],icon:['buildIcon','blankI'],tile:['buildTile','blankTL'],ind:['buildTile','blankInd']};
    const extra={gauge:[{engine:'ring'}],tile:['string','bar','interface','chips','chipsfit','camera'].map(k=>({kind:k})),
      ind:['onoff','tank','pv','count','fence','line'].map(k=>({kind:k})).concat(['plc','vfd','breaker','ups','pump'].map(e=>({kind:'equip',eq:e,ms:true,hb:true})))};
    for(const ty in T){const [bf,bl]=T[ty];const k=K.make(ty==='ind'?'tile':ty,[bf,bl,'flexAppend','lookOf','LOOKORDER']);
      [{}].concat(extra[ty]||[]).forEach((p,pi)=>[null].concat(k.LOOKORDER).forEach(lk=>{
        const m=Object.assign(k[bl](),p);if(lk)m.look=k.lookOf(lk);k.use(m);
        try{out[ty+'|'+pi+'|'+(lk||'-')]=k.flexAppend(k[bf](m));}catch(e){out[ty+'|'+pi+'|'+(lk||'-')]='ERROR '+e.message;}
      }));}
    process.stdout.write(JSON.stringify(out));`;
  return JSON.parse(execFileSync(process.execPath,['-e',code],{env:Object.assign({},process.env,{MS_OBJECTS:src||''}),maxBuffer:1<<30}).toString());
}
const a=build(process.env.MS_OBJECTS_OLD), b=build('');
const changed={}, same={};
Object.keys(b).forEach(key=>{const ty=key.split('|')[0]+(key.split('|')[1]!=='0'?' (kind/engine '+key.split('|')[1]+')':'');(a[key]===b[key]?same:changed)[ty]=((a[key]===b[key]?same:changed)[ty]||0)+1;});
console.log('files compared:',Object.keys(b).length);
console.log('unchanged:',JSON.stringify(same));
console.log('changed  :',JSON.stringify(changed));
