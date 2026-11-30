/* Runs PRTG's Map Designer jQuery rewrite (htmlPrefilter) on Map Studio's own files and reports what it does to their scripts:
   whether they still parse, and whether the rewrite touches code or only text inside strings.   node tools/jqsim.js */
const K=require('./kitrun');
const JQ_TAG=/<(?!area|br|col|embed|hr|img|input|link|meta|param)(([\w:]+)[^>]*)\/>/gi;
/* where each character is: code, string, regex or comment (a rough scanner, the same as the build's) */
function kinds(js){
  const k=new Array(js.length).fill('c');let i=0,prev='';
  while(i<js.length){
    const c=js[i],d=js[i+1];
    if(c==='/'&&d==='*'){const j=js.indexOf('*/',i+2),e=j<0?js.length:j+2;k.fill('m',i,e);i=e;continue;}
    if(c==='/'&&d==='/'){const j=js.indexOf('\n',i),e=j<0?js.length:j;k.fill('m',i,e);i=e;continue;}
    if(c==='"'||c==="'"){let j=i+1;while(j<js.length&&js[j]!==c){if(js[j]==='\\')j++;j++;}k.fill('s',i,j+1);i=j+1;prev=c;continue;}
    if(c==='/'&&(!prev||/[(,=:[!&|?{};+\-*%<>~^]/.test(prev))){let j=i+1,cl=false;while(j<js.length){const x=js[j];if(x==='\\'){j+=2;continue;}if(x==='[')cl=true;else if(x===']')cl=false;else if(x==='/'&&!cl)break;else if(x==='\n')break;j++;}k.fill('r',i,j+1);i=j+1;prev='/';continue;}
    if(!/\s/.test(c))prev=c;i++;
  }
  return k;
}
const k=K.make('tile',['buildTile','blankInd','blankTL','flexAppend']);
const cases=[];
['lamps','onoff','tank','pv','count'].forEach(kd=>cases.push(['ind '+kd,Object.assign(k.blankInd(),{kind:kd})]));
['pump','motor','valve','fan','conveyor','plc','vfd','breaker','ups'].forEach(eq=>{cases.push(['ind equip '+eq,Object.assign(k.blankInd(),{kind:'equip',eq})]);cases.push(['ind equip '+eq+' ms+hb',Object.assign(k.blankInd(),{kind:'equip',eq,ms:true,hb:true})]);});
['stat','string','bar','interface','chips','chipsfit'].forEach(kd=>cases.push(['tile '+kd,Object.assign(k.blankTL(),{kind:kd})]));
let bad=0;
/* the other types: their defaults, a ring gauge, a table that fits its box */
const others=[['gauge','buildGauge','blankG',[{},{engine:'ring'},{engine:'ring',kind:'sensor-all'}]],['graph','buildGraph','blankGR',[{}]],['donut','buildDonut','blankD',[{}]],
  ['status','buildStatus','blankSC',[{}]],['sunburst','buildSunburst','blankSB',[{}]],['table','buildTable','blankT',[{},{fit:true,initW:600,initH:400}]],['icon','buildIcon','blankI',[{}]]];
others.forEach(([ty,bf,bl,ps])=>{const ko=K.make(ty,[bf,bl,'flexAppend']);ps.forEach((p,i)=>cases.push([ty+' '+i,Object.assign(ko[bl](),p),ko,bf]));});
cases.forEach(([label,m,ko,bf])=>{
  const kk0=ko||k, b=bf||'buildTile';
  kk0.use(m);const t=kk0.flexAppend(kk0[b](m));
  [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach(s=>{
    /* PRTG itself removes the space after "<" when it serves the file (seen on 26.3: "a< 2" arrives as "a<2") */
    const js=s[1].replace(/<\s+(?=[\w:])/g,'<'), kk=kinds(js), hits=[...js.matchAll(JQ_TAG)];
    if(!hits.length)return;
    const after=js.replace(JQ_TAG,'<$1></$2>');
    let parse='parses';try{new Function(after.replace(/<@itemid>/g,'x'));}catch(e){parse='BROKEN: '+e.message;bad++;}
    /* harmless only when the whole match lies in string text (a self-closing SVG tag written out in full): anything else counts */
    const codeHits=hits.filter(h=>kk[h.index]!=='s'||kk[h.index+h[0].length-1]!=='s'), inCode=codeHits.length;
    if(process.argv[2]==='show'&&label==='ind pv')codeHits.forEach(h=>console.log('   '+JSON.stringify(js.slice(h.index-60,h.index+h[0].length+20))+'\n   -> '+JSON.stringify(h[0].replace(JQ_TAG,'<$1></$2>').slice(-60))));
    console.log(label+': '+hits.length+' rewrites ('+inCode+' touching code), after the rewrite the script '+parse);
  });
});
console.log(bad?bad+' scripts broken':'no script broken');
