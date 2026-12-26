/* Builds the self-styling test objects into experiments/self-styling/.   node tools/build.js [table graph donut ...]
   Every object = its own parts (types/<name>/) + the shared parts (common/). The new types also carry Map Studio's own builder code,
   copied out of extension/js/09-objects.js by extract.js, so they look exactly like the objects Map Studio makes. */
const fs=require('fs'), path=require('path'), {readText}=require('./lf');
const B=require('./barcss'), K=require('./kitrun');
const DIR=path.join(__dirname,'..');
const read=f=>readText(path.join(DIR,f));
const LOOKS13=JSON.parse(read('types/looks13.json'));
const BCSS='[\n'+B.PCSS.concat(B.EXTRA).map(x=>'    '+JSON.stringify(x)).join(',\n')+'\n  ].join("\\n")';
/* the hand-written types; kitcss: the gear's styles from common/kit.css; pre: code copied in from the extension at build time */
const LEGACY={table:{pfx:'mst.',noun:'table',pre:feedCode},text:{pfx:'msx.',noun:'text',kitcss:true,looks:true},shape:{pfx:'msh.',noun:'shape',kitcss:true,pre:shapeCode,looks:true},
  bg:{pfx:'msb.',noun:'background',kitcss:true,pre:bgCode},
  gif:{pfx:'msg.',noun:'picture',kitcss:true,looks:true},
  panel:{pfx:'msp.',noun:'panel',kitcss:true,looks:true},
  site:{pfx:'msi.',noun:'site picker',kitcss:true,looks:true}};   /* 2.19.0 */
/* Map Studio's 13 looks, as the hand-written objects carry them (looks: common/looks.js) */
const LOOKTXT=()=>'{\n'+LOOKS13.names.map(n=>'    '+JSON.stringify(n)+':'+JSON.stringify(LOOKS13.looks[n])).join(',\n')+'\n  }';
/* 1.17.0: the Shape object draws Map Studio's own shapes: the Map designer's shape list and outlines, copied from 06-dashboard.js
   (from "var SHAPES=" to "var SHF=", which use nothing else) and checked to run on their own */
function shapeCode(){
  const src=readText(path.join(DIR,'..','..','extension','js','06-dashboard.js'));
  const a=src.indexOf('  var SHAPES=['), b=src.indexOf('  var SHF=',a), e=src.indexOf('\n',b);
  if(a<0||b<0)throw new Error('shape: the shape code was not found in 06-dashboard.js');
  const code=src.slice(a,e+1);
  const t=new Function(code+'return [SHAPES,SHPCAT,DIRKINDS,shapeGeom("b_arrow",120,60,{dir:"right",radius:4}),shapeGeom("f_hex",100,60,{})];')();
  if(!t[0].length||!t[1].length||!/^M/.test(t[3].d)||!/^M/.test(t[4].d))throw new Error('shape: the copied shape code does not run on its own');
  return '  /* ---- Map Studio\'s shape code, copied from extension/js/06-dashboard.js by tools/build.js ---- */\n'+code;
}
/* 3.6.0: the Table object's rows on a public link: the query, copied from 06-dashboard.js so both write the same one */
function feedCode(){
  const src=readText(path.join(DIR,'..','..','extension','js','06-dashboard.js'));
  const a=src.indexOf('    var MSTFEEDRE='), b=src.indexOf("    /* end of the Table's query */",a);
  if(a<0||b<0)throw new Error('table: the query code was not found in 06-dashboard.js');
  const code=src.slice(a,b);
  const t=new Function(code+'return [mstFeed({},0,"*"),mstFeed({statuses:["down"],count:5},40,"*")];')();
  if(t[0]!==''||!/filter_status='5'/.test(t[1])||!/then='0' else='40'/.test(t[1]))throw new Error('table: the copied query code does not run on its own');
  return "  /* ---- the public link's query, copied from extension/js/06-dashboard.js by tools/build.js ---- */\n"+code;
}
/* 3.7.0: the same for the Graph's bars */
function barsCode(){
  const src=readText(path.join(DIR,'..','..','extension','js','06-dashboard.js'));
  const a=src.indexOf('    function mstBarsWho('), b=src.indexOf("    /* end of the bars' query */",a);
  if(a<0||b<0)throw new Error('graph: the query code was not found in 06-dashboard.js');
  const code=src.slice(a,b);
  const t=new Function(code+'return [mstBars({},0),mstBars({kind:"bars",bsrc:"sensors",sname:"CPU"},40)];')();
  if(t[0]!==''||!/filter_name='%40sub\(cpu\)'/.test(t[1])||!/then='0' else='40'/.test(t[1]))throw new Error('graph: the copied query code does not run on its own');
  return "  /* ---- the public link's query, copied from extension/js/06-dashboard.js by tools/build.js ---- */\n"+code;
}
/* 1.25.0: the Background object offers Map Studio's own backgrounds (colours, patterns, gradients): copied from 06-dashboard.js
   (from "var BGPRE=" to the end of bgCss) and 04-page.js (rgba), and checked to run on their own */
function bgCode(){
  const src=readText(path.join(DIR,'..','..','extension','js','06-dashboard.js'));
  const pg=readText(path.join(DIR,'..','..','extension','js','04-page.js'));
  const a=src.indexOf('  var BGPRE=['), b=src.indexOf('  function bgHTML(',a);
  const r=/^function rgba\(hex,a\)\{[\s\S]*?\n\}$/m.exec(pg);
  if(a<0||b<0||!r)throw new Error('bg: the background code was not found in 06-dashboard.js / 04-page.js');
  const code='  '+r[0].replace(/\n/g,'\n  ')+'\n'+src.slice(a,b);
  const t=new Function(code+'return [BGPRE,BGSOLID,bgCss(BGPRE[1]),bgCss(BGPRE[BGPRE.length-1])];')();
  if(!t[0].length||!t[1].length||!/radial-gradient/.test(t[2])||!/gradient/.test(t[3]))throw new Error('bg: the copied background code does not run on its own');
  return '  /* ---- Map Studio\'s backgrounds, copied from extension/js/06-dashboard.js and 04-page.js by tools/build.js ---- */\n'+code;
}
/* the object file's name in PRTG (1.16.0: final names; the test maps on the lab PRTG keep the old map-studio-zz-<type>-self-styling.htm) */
const fileOf=t=>'map-studio-object-'+t+'.htm';

function prelude(pfx,noun,cfgcls){
  return '(function(){\n  var root=document.getElementById("__ITEMID__");\n  if(!root||root.__mst)return;\n  root.__mst=1;\n'+
    '  var SUB=root.getAttribute(\'subid\')||\'\';\n  var PFX='+JSON.stringify(pfx)+', NOUN='+JSON.stringify(noun)+', CFGCLS='+JSON.stringify(cfgcls||'mst-cfg')+';\n';
}
function common(){return [].slice.call(arguments).map(p=>read('common/'+p+'.js')).join('\n');}
/* the script as PRTG may see it: no PRTG tags, no end of the script element, ASCII only */
function finish(js){
  js=js.replace('__GEAR__',()=>B.GEAR)   /* already a JS string literal (barcss.js keeps it as JSON.stringify(...) of the svg) */.replace('__BCSS__',()=>BCSS);
  js=js.replace(/<#/g,'<\\u0023').replace(/<@/g,'<\\u0040').replace(/<\/script/gi,'<\\/script');
  if(/<[#@]/.test(js))throw new Error('script contains a PRTG tag');
  js=js.replace('__ITEMID__','<@itemid>');
  js=js.replace(/[^\x00-\x7f]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'));
  js=jqSafe(js);
  /* PRTG removes the space after "<" when it serves the file (measured on 26.3), so the spaces alone protect nothing: what does is
     that no "/>" is left (strings and regexes write it "\x2f>"). The check looks at the text as PRTG will send it. */
  const left=[...js.replace(/<\s+(?=[\w:])/g,'<').matchAll(JQ_TAG)];
  if(left.length)throw new Error('the Map Designer’s jQuery would still rewrite '+left.length+' place(s), first: '+JSON.stringify(left[0][0].slice(0,80)));
  return js;
}
/* PRTG's Map Designer puts items on its canvas with jQuery's .html(), whose old htmlPrefilter turns anything shaped like
   <name ... /> into <name ...></name>, inside scripts too. In code, "a<100 ... replace(/>/g" is such a shape and broke the tile's
   script in the designer (SyntaxError), while View Map was fine. In code (not strings, regexes or comments) a space after "<"
   changes nothing, so every "<" followed by a letter, digit or ":" in code gets one. */
const JQ_TAG=/<(?!area|br|col|embed|hr|img|input|link|meta|param)(([\w:]+)[^>]*)\/>/gi;
function jqSafe(js){
  let out='',i=0,prev='';
  const n=js.length;
  while(i<n){
    const c=js[i], d=js[i+1];
    if(c==='/'&&d==='*'){const j=js.indexOf('*/',i+2), e=j<0?n:j+2;out+=js.slice(i,e);i=e;continue;}
    if(c==='/'&&d==='/'){const j=js.indexOf('\n',i), e=j<0?n:j;out+=js.slice(i,e);i=e;continue;}
    /* in strings and regexes "/>" is written "\x2f>" (the same character), so no tag shape is left there either */
    if(c==='"'||c==="'"||c==='`'){let j=i+1;while(j<n&&js[j]!==c){if(js[j]==='\\')j++;j++;}out+=js.slice(i,j+1).replace(/\\?\/>/g,'\\x2f>');i=j+1;prev=c;continue;}
    if(c==='/'&&(!prev||/[(,=:[!&|?{};+\-*%<>~^]/.test(prev)||/(return|typeof|case|in|of)$/.test(out.trimEnd()))){
      let j=i+1,cls=false;while(j<n){const x=js[j];if(x==='\\'){j+=2;continue;}if(x==='[')cls=true;else if(x===']')cls=false;else if(x==='/'&&!cls)break;else if(x==='\n')break;j++;}
      let body=js.slice(i+1,j).replace(/\\?\/>/g,'\\x2f>');if(body[0]==='>')body='[>]'+body.slice(1);
      j++;const fl=j;while(j<n&&/[a-z]/i.test(js[j]))j++;out+='/'+body+'/'+js.slice(fl,j);i=j;prev='/';continue;
    }
    if(c==='<'&&d&&/[\w:]/.test(d)){out+='< ';i++;prev='<';continue;}
    out+=c;if(!/\s/.test(c))prev=c;i++;
  }
  return out;
}
function check(name,file){
  if(/[^\x00-\x7f]/.test(file))throw new Error(name+': non-ASCII left in the file');
  const lens=file.split('\n').map(l=>l.length), long=Math.max(...lens);
  if(long>=900){const i=lens.indexOf(long);throw new Error(name+': line '+(i+1)+' has '+long+' characters (PRTG fills in no tags with lines that long): '+file.split('\n')[i].slice(0,140));}
  const scripts=(file.match(/<script>/g)||[]).length;
  try{for(const m of file.matchAll(/<script>\n([\s\S]*?)<\/script>/g))new Function(m[1].replace(/<@itemid>/g,'x'));}
  catch(e){throw new Error(name+': the script does not parse: '+e.message);}
  return {bytes:file.length,longest:long,scripts};
}

/* ---------- the code goes to a shared file, the object file only calls it ----------
   PRTG sends the whole map again on every refresh (about every 30 s, never cached), but serves webroot\javascript\ to anyone,
   cached for a day (measured on 26.4). So each object's code lives in javascript\mapstudio\obj\ms-<type>-<hash>.js and the object
   file just loads it and calls it for its own item. The file name carries a hash of the content: PRTG keeps the first copy of a file
   it served until it restarts, so new code always gets a new name. Without that file the object still draws (its default look). */
const OBJDIR='/javascript/mapstudio/obj/';
const CODE={};   /* the code file written for each type in this run */
const WATCH="/* PRTG's Map Designer adds a dropped object without its scripts: any Map Studio object on the page that has not started is\n   started here (its type and its code file are on its own element); once per page, whichever code file comes first */\nif(!window.__MSKW&&!/^chrome-extension:/.test(location.protocol)){window.__MSKW=1;(function(){\n  var asked={}, tm=null;\n  function scan(){\n    tm=null;\n    var L=document.querySelectorAll('[data-mst]'), i, r, k, s, e;\n    for(i=0;i<L.length;i++){\n      r=L[i];if(r.__mst||!r.id)continue;\n      k=r.getAttribute('data-mst');\n      if(window.__MSK&&window.__MSK[k]){try{window.__MSK[k](r.id);}catch(x){}continue;}\n      s=r.getAttribute('data-mst-src')||'';\n      if(asked[s]||!/^\\/javascript\\/mapstudio\\/obj\\/ms-[a-z]+-[0-9a-f]{10}\\.js$/.test(s))continue;\n      asked[s]=1;e=document.createElement('script');e.src=s;e.onload=soon;document.head.appendChild(e);\n    }\n  }\n  function soon(){if(!tm)tm=setTimeout(scan,250);}\n  if(window.MutationObserver)new MutationObserver(soon).observe(document.documentElement,{childList:true,subtree:true});\n  soon();\n})();}\n";
/* the object's element says which type it is and where its code is, for the watcher (WATCH) */
function markRoot(t,file){
  const a='<div class="map_object ';
  if(file.split(a).length!==2)throw new Error(t+': the object element was not found once');
  return file.replace(a,()=>'<div data-mst="'+t+'" data-mst-src="'+OBJDIR+CODE[t].name+'" class="map_object ');
}
function external(t,js){
  const head='(function(){\n  var root=document.getElementById("<@itemid>");';
  if(!js.startsWith(head))throw new Error(t+': the script does not start as expected');
  if(!js.endsWith('})();\n'))throw new Error(t+': the script does not end as expected');
  let ext='window.__MSK=window.__MSK||{};\nwindow.__MSK['+JSON.stringify(t)+']=function(ITEMID,ED){\n  var root=ED?ED.root:document.getElementById(ITEMID);'+
    js.slice(head.length,js.length-'})();\n'.length)+'};\n'+WATCH;
  if(/<@itemid>/.test(ext))throw new Error(t+': the shared code still names the item');
  try{new Function(ext);}catch(e){throw new Error(t+': the shared code does not parse: '+e.message);}
  ext='/* PRTG Map Studio: the code of the "'+t+'" object (generated by experiments/self-styling/tools/build.js; do not edit) */\n'+ext;
  const name='ms-'+t+'-'+require('crypto').createHash('sha256').update(ext).digest('hex').slice(0,10)+'.js';
  const out=path.join(DIR,'javascript','mapstudio','obj');
  fs.mkdirSync(out,{recursive:true});
  fs.readdirSync(out).filter(f=>f.startsWith('ms-'+t+'-')).forEach(f=>fs.unlinkSync(path.join(out,f)));
  fs.writeFileSync(path.join(out,name),ext);
  CODE[t]={name:name,text:ext};
  /* the caller waits up to 10 s for the shared file, in case a page inserts the item so that the file arrives after it */
  return '<script src="'+OBJDIR+name+'"></script>\n<script>\n(function(){var n=0;(function go(){var f=window.__MSK&&window.__MSK['+JSON.stringify(t)+'];'+
    'if(f)f("<@itemid>");else if(100>n++)setTimeout(go,100);})();})();\n</script>\n';
}

/* Fence / line and Map directory (1.18.0): Map Studio's own shared files (tools/own.js), given a gear; their names stay */
const OWN=require('./own');
function buildOwn(t){
  const o=OWN.own(t), pfx=t==='fence'?'msf.':'msd.', noun=t==='fence'?'fence':'map directory';
  const head=read('types/'+t+'/head.js').replace('__LOOKS__',()=>LOOKTXT()).replace('__LOOKNAMES__',()=>JSON.stringify(LOOKS13.names));
  if(head.indexOf('  /*__PRE__*/\n')<0)throw new Error(t+': head.js has no place for the copied code');
  let js=prelude(pfx,noun,o.cfgcls)+head.replace('  /*__PRE__*/\n',()=>o.pre)+common('core','save','sizer','bar','looks')+read('types/'+t+'/menus.js')+common('tail');
  js=finish(js);
  if(!/<div class="map_object /.test(o.file))throw new Error(t+': no object element in Map Studio\u2019s file');
  const file=o.file.replace(/<div class="map_object /,'<div class="map_object mssk ').replace(/\s*$/,'\n')+'<style>\n'+read('types/'+t+'/style.css')+read('common/kit.css')+'</style>\n'+external(t,js);
  return {name:o.name,file:file};
}

function buildLegacy(t){
  const L=LEGACY[t];
  const lookTxt='{\n'+LOOKS13.names.map(n=>'    '+JSON.stringify(n)+':'+JSON.stringify(LOOKS13.looks[n])).join(',\n')+'\n  }';
  let head=read('types/'+t+'/head.js').replace('__LOOKS__',()=>lookTxt).replace('__LOOKNAMES__',()=>JSON.stringify(LOOKS13.names));
  if(L.pre)head=head.replace('  /*__PRE__*/\n',()=>L.pre());
  let js=prelude(L.pfx,L.noun)+(t==='graph'?read('types/graph/graphRuntime.js')+'\n':'')+head+common('core','save','sizer','bar')+(L.looks?common('looks'):'')+
    read('types/'+t+'/menus.js')+(fs.existsSync(path.join(DIR,'types',t,'extra.js'))?read('types/'+t+'/extra.js'):'')+common('tail');
  js=finish(js);
  const mk=read('types/'+t+'/markup.html');
  if(mk.indexOf('<script>\n${js}</script>\n')<0)throw new Error(t+': markup.html has no script place');
  return mk.replace('${css}',()=>read('types/'+t+'/style.css')+(L.kitcss?read('common/kit.css'):'')).replace('<script>\n${js}</script>\n',()=>external(t,js));
}

/* ---------- the new types: Map Studio's own file, made restylable ---------- */
function kitSource(k,T,type){
  const rts=k.__kit.names.filter((n,i,a)=>/Runtime$/.test(n)&&a.indexOf(n)===i);
  return '  /* ---------- Map Studio\'s own code for this object, copied from extension/js/09-objects.js (its own scope) ---------- */\n'+
    '  var KIT=(function(){\n'+
    '  var TYPE='+JSON.stringify(type)+',__m=null,G,GR,DN,SB,IC,SC,TL,GM,LK,T;function M(){return __m;}function isPaste(){return false;}function anyOn(){return false;}\n'+
    '  '+K.PMS+'\n'+(T.pre?T.pre+'\n':'')+k.__kit.text+'\n'+
    '  return {BUILD:function(m){__m=G=GR=DN=SB=IC=SC=TL=GM=LK=T=m;return '+T.build+'(m);},flexAppend:flexAppend,lookOf:lookOf,LOOKORDER:LOOKORDER,PMS:__PMS,FLEXT:FLEXT,\n'+
    '    RT:{'+rts.map(n=>n+':'+n).join(',')+'},EXP:{'+(T.expose||[]).map(n=>n+':'+n).join(',')+'}};\n  })();\n'+
    '  var BUILD=KIT.BUILD, flexAppend=KIT.flexAppend, lookOf=KIT.lookOf, RT=KIT.RT, __PMS=KIT.PMS, EXP=KIT.EXP;\n';
}
function buildKit(t){
  const T=require(path.join(DIR,'types',t,'type.js'));
  const k=K.make(T.mstype,[T.build,T.blank,'flexAppend','lookOf','LOOKORDER','FLEXT'].concat(T.roots||[],T.expose||[]),{pre:T.pre});
  let M0=k.use(k[T.blank]());
  if(T.defaults)M0=k.use(T.defaults(M0,k)||M0);
  const base=k.flexAppend(k[T.build](M0));
  const p=/<div class="(map_object[^"]*?)"\s+id=/.exec(base.replace(/<@\w+>/g,'@').replace(/<#[^>]*>/g,''));
  const BASECLS=p[1].replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
  const looks=k.LOOKORDER.filter(n=>!(T.noLooks||[]).includes(n));
  const spec=JSON.stringify(T.spec);
  let js=prelude(T.pfx,T.noun)+kitSource(k,T,T.mstype)+
    '  var M0='+JSON.stringify(M0,null,1).replace(/\n\s*/g,'\n   ')+';\n  var BASECLS='+JSON.stringify(BASECLS)+';\n  var SPEC='+spec+';\n  var LOOKNAMES='+JSON.stringify(looks)+';\n'+
    common('core','kit')+(t==='graph'?barsCode():'')+(T.extra?read('types/'+t+'/'+T.extra):'')+common('save','sizer','bar','kitbar')+
    /* 2.19.0: the types that follow the Site picker (and list the sensors behind a number when T.site is 'drill') */
    (T.site?'  var DRILLON='+(T.site==='drill')+';\n'+(T.site==='sensor'?'  var SITESENS=true;\n':'')+(T.site==='device'?'  var SITEDEV=true;\n':'')+common('site'):'')+read('types/'+t+'/menus.js')+common('tail');
  js=finish(js);
  /* the escaping and the designer-safe spacing must not change what the copied code does: run the finished copy in Node and
     compare what it builds with Map Studio's own file, for the default and for each look */
  {
    const a=js.indexOf('  var KIT=(function(){'), b=js.indexOf('\n  })();\n',a);
    const KIT=new Function(js.slice(a,b+8).replace('var KIT=','return '))();
    [null].concat(k.LOOKORDER,(T.variants||[]).map(v=>v.patch)).forEach(lk=>{
      const m=Object.assign(JSON.parse(JSON.stringify(M0)),(lk&&typeof lk==='object')?lk:{});if(typeof lk==='string')m.look=k.lookOf(lk);
      /* scripts are compared by what the on-map code reads from them (the drawing function and its settings); their copy of
         the drawing code's own text differs by the spaces jqSafe adds, and is never run from there */
      /* a type whose script is not one drawing function with its settings (the Link style) says what its script comes down to */
      const norm=s=>T.scriptKey?s.replace(/<script>([\s\S]*?)<\/script>/g,(x,b)=>'<script>'+T.scriptKey(b)+'</script>'):s.replace(/<script>([\s\S]*?)<\/script>/g,(x,b)=>{if(!/var C=\{w:/.test(b)&&!/\n\s*var CFG=(\{[\s\S]*?\});\n\s*\(function \w+\(root,C\)\{/.test(b))throw new Error(t+': a script whose settings the on-map code cannot read');return x;}).replace(/<script>([\s\S]*?)<\/script>/g,(x,b)=>'<script>'+[(/\(function (\w+)\(root,C\)\{/.exec(b)||[])[1],(/\n\s*var CFG=(\{[\s\S]*?\});\n\s*\(function \w+\(root,C\)\{/.exec(b)||[])[1],(/\n\s*var C=(\{w:\d+,h:\d+,tf:\d\});/.exec(b)||[])[1]].join('|')+'</script>');
      k.use(m);const want=norm(k.flexAppend(k[T.build](m))), got=norm(KIT.flexAppend(KIT.BUILD(JSON.parse(JSON.stringify(m)))));
      if(got!==want){let i=0;while(got[i]===want[i])i++;
        throw new Error(t+': the finished script builds a different file than Map Studio’s code ('+(lk||'default')+') at '+i+':\n want '+JSON.stringify(want.slice(i-60,i+60))+'\n got  '+JSON.stringify(got.slice(i-60,i+60)));}
    });
  }
  /* the file: Map Studio's own, with its scripts replaced by this one, and its CSS marked so the script can rewrite it */
  let file=base.replace(/^<!--[^\n]*-->/,'<!--Map Studio: Map Studio '+T.title+' - style it with its gear-->');
  file=file.replace(/<div class="map_object /,'<div class="map_object mssk ');
  file=file.replace(/<style>/g,'<style class="mss-css">');
  file=file.replace(/\n?<script>[\s\S]*?<\/script>\n?/g,'\n');
  if(T.fileTweak)file=T.fileTweak(file,k);
  file=file.replace(/\s*$/,'\n')+'<style>\n'+read('common/kit.css')+'</style>\n'+external(t,js);
  return file;
}

/* ---------- the copy Map Studio carries: extension/templates/ holds every object file and its code file, and index.js lists them ----------
   Map Studio's Map designer puts these objects on its canvas and shows each one's own bar in its side panel (the code file run with
   ED, see common/bar.js), and its install script copies them into PRTG. The index is made from what is in the folder, so building
   one type keeps the others listed. */
const EXT=path.join(DIR,'..','..','extension','templates');
const KINDS={device:'d',group:'g',probenode:'p',sensor:'s'};
function extWrite(t,name,file){
  const c=CODE[t];if(!c)throw new Error(t+': no code file was written');
  fs.mkdirSync(path.join(EXT,'obj'),{recursive:true});
  fs.readdirSync(path.join(EXT,'obj')).filter(f=>f.startsWith('ms-'+t+'-')).forEach(f=>fs.unlinkSync(path.join(EXT,'obj',f)));
  fs.writeFileSync(path.join(EXT,'obj',c.name),c.text);
  fs.writeFileSync(path.join(EXT,name),file);
}
function extIndex(){
  const out=[];
  fs.readdirSync(EXT).filter(f=>/\.htm$/.test(f)).sort().forEach(f=>{
    const x=readText(path.join(EXT,f));
    const head=/^<!--([^:]+):\s*(.*?)-->/.exec(x), src=/<script src="\/javascript\/mapstudio\/obj\/(ms-([a-z]+)-[0-9a-f]{10}\.js)"><\/script>/.exec(x);
    if(!head||!src)throw new Error(f+': not a Map Studio template');
    if(!fs.existsSync(path.join(EXT,'obj',src[1])))throw new Error(f+': its code file '+src[1]+' is missing');
    const ot=/<#checkobjecttype[^>]*objecttype="([^"]*)"/.exec(x), sz=/initialwidth="(\d+)" initialheight="(\d+)"/.exec(x);
    let ks=ot?ot[1].split(',').map(k=>KINDS[k.trim()]).filter(Boolean):['s','d','g','p'];
    if(!(ks.length===1&&ks[0]==='s'))ks=['d','g','p','s'].filter(k=>ks.includes(k));
    if(!ot&&src[2]==='graph')ks=['s','d','g','p'];   /* a sensor's history first */
    if(['links','text','shape','mapdir','bg','gif','site'].indexOf(src[2])>=0)ks=[];   /* the Link style, Text, Shape, Map directory, Background, GIF and Site picker show no PRTG object */
    out.push({t:src[2],file:f,cat:head[1].trim(),name:head[2].trim(),title:(/^Map Studio (.+?) - /.exec(head[2])||[,src[2]])[1],
      code:'obj/'+src[1],kinds:ks,w:sz?+sz[1]:0,h:sz?+sz[2]:0,own:!/^map-studio-object-/.test(f)||undefined});   /* own: Map Studio's own file, added by its own tile */
  });
  fs.readdirSync(path.join(EXT,'obj')).forEach(f=>{if(!out.some(o=>o.code==='obj/'+f))throw new Error('extension/templates/obj/'+f+': no object file uses it');});
  fs.writeFileSync(path.join(EXT,'index.js'),'/* PRTG Map Studio: the objects with their own bar (generated by experiments/self-styling/tools/build.js; do not edit) */\n'+
    'window.MSTPL=[\n'+out.map(o=>'  '+JSON.stringify(o)).join(',\n')+'\n];\n');
  return out.length;
}

const want=process.argv.slice(2).length?process.argv.slice(2):Object.keys(LEGACY).concat(OWN.types,fs.readdirSync(path.join(DIR,'types')).filter(d=>fs.existsSync(path.join(DIR,'types',d,'type.js'))));
for(const t of want){
  const own=OWN.types.indexOf(t)>=0?buildOwn(t):null;
  let file=own?own.file:(LEGACY[t]?buildLegacy(t):buildKit(t));
  const name=own?own.name:fileOf(t);
  file=markRoot(t,file);
  const c=check(name,file);
  fs.writeFileSync(path.join(DIR,name),file);
  extWrite(t,name,file);
  console.log(name,'bytes',c.bytes,'longest line',c.longest,'scripts',c.scripts);
}
console.log('extension/templates/index.js:',extIndex(),'objects');
