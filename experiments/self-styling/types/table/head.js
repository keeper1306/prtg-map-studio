  /*__PRE__*/
  /* ---------- what can be chosen (everything read from a saved setting is checked against these) ---------- */
  var LOOKS=__LOOKS__;
  var LOOKNAMES=__LOOKNAMES__;
  var SETS={
    prtg:['PRTG UI','#B8C419','#F5C500','#E30613','#F59C00','#477EC0','#878787'],
    fresh:['Fresh green','#2FA84F','#F0AD22','#D8402F','#F08A22','#8B93A3','#9AA0AD'],
    vivid:['Vivid','#22C55E','#FACC15','#EF4444','#F97316','#3B82F6','#94A3B8'],
    safe:['Color-blind safe','#009E73','#F0E442','#D55E00','#CC79A7','#56B4E9','#999999'],
    bright:['Bright, for dark cards','#4ADE80','#FBBF24','#F87171','#FB923C','#93C5FD','#9CA3AF']
  };
  var STKEYS=[['up','Up'],['warn','Warning'],['down','Down'],['unusual','Unusual'],['paused','Paused'],['unknown','Unknown']];
  var FONTS=[['Roboto','Roboto',1],['Inter','Inter',1],['Open Sans','Open Sans',1],['Lato','Lato',1],['Montserrat','Montserrat',1],
    ['Source Sans 3','Source Sans 3',1],['Segoe UI','Segoe UI',0],['Arial','Arial',0],['Verdana','Verdana',0],['Georgia','Georgia',0],['Consolas','Consolas',0]];
  var COLS=[['status','Status'],['sensor','Sensor'],['device','Device'],['probegroupdevice','Probe / group / device'],['group','Group'],
    ['message','Message'],['lastvalue','Last value'],['minigraph','Mini graph'],['priority','Priority'],['favorite','Favorite'],
    ['downtimesince','Down since'],['uptime','Uptime']];
  var SORTS=[['status','Status'],['sensor','Sensor'],['device','Device'],['probegroupdevice','Probe / group / device'],['priority','Priority'],
    ['lastvalue','Last value'],['downtimesince','Down since'],['uptime','Uptime']];
  var STATUSDEF=[['up','Up',['3']],['warning','Warning',['4']],['down','Down',['5']],['downack','Down (acknowledged)',['13']],
    ['downpartial','Down (partial)',['14']],['unusual','Unusual',['10']],['paused','Paused',['7','8','9','12']],['unknown','Unknown',['1','2','0']]];
  var STROWS={up:['sg'],warning:['sy'],down:['sr'],downack:['sr'],downpartial:['sr'],unusual:['so'],paused:['sb'],unknown:['sx']};
  var SHAPES=[['dot','Dot'],['dottext','Dot and word'],['pill','Pill'],['square','Square'],['diamond','Diamond'],['ring','Ring'],
    ['bar','Bar'],['rowbar','Stripe on the row'],['text','Coloured word']];
  var TSTYLES=[['bar','Bar'],['heading','Heading'],['divider','Heading with a line'],['accent','Accent mark']];
  var HSTYLES=[['fill','Filled'],['line','Underlined'],['plain','Plain']];
  var SHADOWS=[['none','None'],['soft','Soft'],['strong','Strong'],['glow','Glow']];
  var OV=[['bg','Card'],['border','Border'],['text','Text'],['muted','Secondary text'],['link','Links'],['tbg','Title bar'],['tfg','Title text'],
    ['hfg','Header text'],['hbg','Header fill'],['accent','Accent'],['stripe','Stripe'],['line','Row lines'],['hover','Row hover']];
  /* 2.5.0: what a flow sensor shows: PRTG's top lists (its _subid), or Off for the usual channels */
  var TOPS=[['t1','Top talkers','1'],['t2','Top connections','2'],['t3','Top protocols','3'],['off','Off: the channels','']];
  var FILE={top:'t1',cols:['status','device','sensor','group','message','lastvalue','minigraph','downtimesince','uptime'],sortBy:'status',sortDir:'asc',
    count:10,statuses:[],mapTags:true,reqTag:'',nameHas:'',onlyValue:false,onlyFav:false,links:true,sortable:true,infoheader:true};
  var DATAKEYS=['top','topName','cols','sortBy','sortDir','count','statuses','mapTags','reqTag','nameHas','onlyValue','onlyFav','links','sortable','infoheader'];
  var DETAILKEYS=['font','size','tsize','pad','cellx','radius','dot','shadow','border','ts','talign','hs','caps','head','status','tint','stripes','lines','hover','ov'];

  /* a saved setting is used only if it is one of the known values; anything else is ignored */
  function clean(o){
    var c={}, v, k;
    if(!o||typeof o!=='object')return c;
    function put(key,val){if(val!==undefined)c[key]=val;}
    put('look',LOOKS.hasOwnProperty(o.look)?o.look:undefined);
    put('set',(SETS.hasOwnProperty(o.set)||o.set==='own')?o.set:undefined);
    if(o.own&&typeof o.own==='object'){v={};STKEYS.forEach(function(s){var h=hex(o.own[s[0]]);if(h)v[s[0]]=h;});if(Object.keys(v).length)c.own=v;}
    if(o.ov&&typeof o.ov==='object'){v={};OV.forEach(function(s){var h=(s[0]==='bg'&&o.ov.bg==='none')?'none':hex(o.ov[s[0]]);if(h)v[s[0]]=h;});if(Object.keys(v).length)c.ov=v;}
    put('font',has(FONTS,o.font)?o.font:undefined);
    put('size',int(o.size,10,24));put('tsize',int(o.tsize,10,30));put('pad',int(o.pad,2,20));put('cellx',int(o.cellx,4,28));
    put('radius',int(o.radius,0,24));put('dot',int(o.dot,6,20));put('count',int(o.count,0,500));
    put('shadow',has(SHADOWS,o.shadow)?o.shadow:undefined);
    put('ts',has(TSTYLES,o.ts)?o.ts:undefined);put('hs',has(HSTYLES,o.hs)?o.hs:undefined);
    put('talign',(o.talign==='left'||o.talign==='center'||o.talign==='right')?o.talign:undefined);
    put('status',has(SHAPES,o.status)?o.status:undefined);
    put('sortBy',has(SORTS,o.sortBy)?o.sortBy:undefined);
    put('top',(has(TOPS,o.top)||/^t([4-9]|[1-9]\d)$/.test(o.top||''))?o.top:undefined);   /* 2.6.0: t4 and up: a top list added on the sensor */
    put('topName',txt(o.topName,40));
    put('sortDir',(o.sortDir==='asc'||o.sortDir==='desc')?o.sortDir:undefined);
    ['border','showTitle','caps','head','tint','stripes','lines','hover','mapTags','onlyValue','onlyFav','links','sortable','infoheader','publicGear','flex','site'].forEach(function(b){put(b,bool(o[b]));});
    put('fw',int(o.fw,80,6000));put('fh',int(o.fh,50,6000));
    put('title',txt(o.title,80));
    v=txt(o.nameHas,40);if(v!==undefined)put('nameHas',v.replace(/["()]/g,'').trim());
    if(typeof o.reqTag==='string'){
      v=o.reqTag.split(/[\s,]+/).filter(function(t){return /^[\w.\-:]{1,40}$/.test(t);}).slice(0,10);
      c.reqTag=v.join(' ');
    }
    if(Array.isArray(o.cols)){v=[];o.cols.forEach(function(x){if(has(COLS,x)&&v.indexOf(x)<0)v.push(x);});if(v.length)c.cols=v;}
    if(Array.isArray(o.statuses)){v=[];o.statuses.forEach(function(x){if(has(STATUSDEF,x)&&v.indexOf(x)<0)v.push(x);});c.statuses=v;}
    if(Array.isArray(o.hide)&&!c.cols){   /* a setting saved by the first test file: hidden columns */
      v=FILE.cols.filter(function(x){return o.hide.indexOf(x)<0;});if(v.length)c.cols=v;
    }
    for(k in c){if(c[k]===undefined)delete c[k];}
    return c;
  }
  function lookDef(n){
    var L=LOOKS[n]||LOOKS['Corporate blue'];
    return {font:L.font,size:L.size,tsize:L.tsize,pad:L.pad,cellx:L.cellx,radius:L.radius,dot:L.dot,shadow:L.shadow,border:L.bw>0,
      ts:L.ts,talign:'left',hs:L.hs,caps:L.caps,head:true,status:L.status==='pill'?'pill':'dot',tint:true,stripes:false,lines:true,hover:true};
  }
  var BASE={look:'Corporate blue',set:'prtg',showTitle:true,title:'',publicGear:false,flex:false,site:true};
  /* 2.22.0: the Site picker (types/site): a table of sensors shows the chosen site's sensors, built by PRTG as its own rows are (View
     Map, signed in; a flow top list and a sensor's channels keep their own). The choice is on the top page (window.top.__mssite) */
  var TSW;try{TSW=window.top;TSW.document.body.appendChild;}catch(e){TSW=window;}
  function tSite(c){var S=TSW.__mssite;return (c.site!==false&&S&&S.id&&S.map===MAP&&!inDesigner()&&!inPreview()&&!(typeof ED==='object'&&ED)&&location.protocol!=='about:')?S:null;}
  /* 2.31.2: while the rows of a newly chosen site are on their way, "Loading <site>..." over the rows of the site before (after 200 ms,
     so a quick answer shows no flash). Which site each table last showed is kept on the top page, so PRTG's reload of the map, which
     builds the table again for the same site, shows no label. */
  var TLT=0;
  function tLoad(name){
    clearTimeout(TLT);TLT=0;
    var n=root.querySelector('.mss-load');
    if(name==null){if(n)n.remove();return;}
    TLT=setTimeout(function(){
      TLT=0;if(!document.documentElement.contains(root))return;
      var v=root.querySelector('.mss-load');
      if(!v){v=document.createElement('div');v.className='mss-load';v.style.cssText='position:absolute;left:0;top:0;right:0;bottom:0;z-index:5;display:flex;align-items:center;justify-content:center;background:rgba(128,128,128,.28);border-radius:inherit;pointer-events:none';
        var p=document.createElement('span');p.style.cssText='max-width:90%;box-sizing:border-box;padding:5px 12px;border-radius:999px;background:#1F2233;color:#FFFFFF;font:600 12px/1.35 Roboto,"Segoe UI",Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 8px rgba(0,0,0,.25)';v.appendChild(p);root.appendChild(v);}
      v.firstChild.textContent='Loading '+(name||'the site')+'\u2026';
    },200);
  }
  function tSiteUrl(url,c){
    var S=tSite(c), u;if(!S)return url;
    u=new URL(url,document.baseURI||location.href);
    if((u.searchParams.get('content')||'sensors')!=='sensors'||u.searchParams.get('tableid')==='channeltable_map')return url;
    u.searchParams.set('id',S.id);return u.pathname+u.search;
  }
  (function(){
    var S=TSW.__mssite||(TSW.__mssite={id:'',name:'',subs:[],cache:{}});if(!S.subs)S.subs=[];if(!S.cache)S.cache={};
    if(inDesigner()||inPreview()||location.protocol==='about:')return;
    S.subs=S.subs.filter(function(s){try{return s.r.isConnected;}catch(e){return false;}});
    S.subs.push({r:root,f:function(){if(TFX.last!==null&&document.documentElement.contains(root))apply(TFX.last);}});
  })();
  function eff(d){var look=(d&&d.look)||BASE.look;return mix(BASE,lookDef(look),FILE,d);}

  /* ---------- Fixed | Flexible ----------
     Flexible, as Map Studio's tables (1.5.99) and titles (1.14): the text, the row spacing and the dots follow the box, measured
     against the size the box had when Flexible was chosen; the title keeps its size; the text never gets smaller than 12 px
     (below that the box scrolls, as a Fixed table does). */
  var TMIN=12, TFX={ro:null,w:0,h:0,last:null};
  function tableScale(c){
    if(!c.flex||!c.fw||!c.fh){if(TFX.ro){TFX.ro.disconnect();TFX.ro=null;}root.removeAttribute('data-scale');return 1;}
    if(!TFX.ro&&window.ResizeObserver){
      TFX.ro=new ResizeObserver(function(){
        var w=root.clientWidth, h=root.clientHeight;if(w===TFX.w&&h===TFX.h)return;TFX.w=w;TFX.h=h;
        if(TFX.last)apply(TFX.last);
      });
      TFX.ro.observe(root);
    }
    var w=root.clientWidth, h=root.clientHeight, t=c.showTitle?root.querySelector('.ms-sens .tabletitle,.ms-ch .tabletitle,.ms-top .tabletitle'):null, th=(t&&t.offsetHeight)||0;
    if(!w||!h)return 1;
    if(th>=c.fh-40)th=0;   /* a title that keeps its size is left out of the sum */
    var s=Math.min(w/c.fw,(h-th)/(c.fh-th));
    s=Math.max(Math.min(1,TMIN/c.size),Math.min(6,s));
    root.setAttribute('data-scale',s.toFixed(3));
    return s;
  }

  /* ---------- the look ---------- */
  function apply(d){
    var c=eff(clean(d)), L=LOOKS[c.look]||LOOKS['Corporate blue'], ov=c.ov||{}, st=root.style, S=SETS[c.set]||SETS.prtg, own=c.own||{};
    var acc=ov.accent||L.accent, cls=root.classList, k;
    function v(n,val){st.setProperty(n,val);}
    TFX.last=d;
    var s=tableScale(c);
    function z(n){return (Math.round(n*s*10)/10)+'px';}
    loadFont(c.font);
    v('--ms-font',fontStack(c.font));v('--ms-size',z(c.size));v('--ms-head',z(Math.max(9,Math.round(c.size*10/13))));
    v('--ms-tsize',c.tsize+'px');v('--ms-pad',z(c.pad));v('--ms-cellx',z(c.cellx));v('--ms-radius',c.radius+'px');v('--ms-dot',z(c.dot));
    v('--ms-talign',c.talign);
    var see=ov.bg==='none', box=L.card&&!see, card=box?(ov.bg||L.bg):'transparent';   /* 2.3.0: ov.bg 'none' is see-through */
    v('--c-card',card);v('--c-border',box&&c.border?(ov.border||L.border):'transparent');v('--ms-bw',box&&c.border?'1px':'0px');
    v('--ms-shadow',box?shadowCss(c.shadow,acc):'none');
    v('--c-text',ov.text||L.text);v('--c-muted',ov.muted||L.muted);v('--c-link',ov.link||L.link);v('--c-line',ov.line||L.line);
    v('--c-rline',c.lines?(ov.line||L.line):'transparent');v('--c-hover',c.hover?(ov.hover||L.hover):'transparent');
    v('--c-tbg',ov.tbg||L.tbg);v('--c-tfg',ov.tfg||L.tfg);v('--c-hfg',ov.hfg||L.hfg);v('--c-hbg',ov.hbg||L.hbg);v('--c-accent',acc);
    v('--c-stripe',c.stripes?(ov.stripe||L.zebra||'color-mix(in srgb,'+(ov.text||L.text)+' 5%,'+card+')'):'transparent');
    v('--s-up',own.up||S[1]);v('--s-warn',own.warn||S[2]);v('--s-down',own.down||S[3]);
    v('--s-unusual',own.unusual||S[4]);v('--s-paused',own.paused||S[5]);v('--s-unknown',own.unknown||S[6]);
    TSTYLES.forEach(function(t){cls.toggle('mst-t-'+t[0],c.ts===t[0]);});
    HSTYLES.forEach(function(t){cls.toggle('mst-h-'+t[0],c.hs===t[0]);});
    SHAPES.forEach(function(t){cls.toggle('mst-st-'+t[0],c.status===t[0]);});
    cls.toggle('mst-hcaps',!!c.caps);cls.toggle('mst-nohead',!c.head);cls.toggle('mst-tint',!!c.tint);cls.toggle('mst-nohover',!c.hover);
    cls.toggle('mst-k-list',c.top==='off');
    var ts0=tSite(c), tt=c.title||(ts0&&root.querySelector('.ms-sens')?ts0.name:'');   /* 2.22.0: the site's name as the title */
    cls.toggle('mst-notitle',!c.showTitle);cls.toggle('mst-tt',!!tt);
    if(tt)v('--ms-tt',cssStr(tt));else st.removeProperty('--ms-tt');
    wrapStatus();
    /* 2.33.3: just drawn by PRTG with a site chosen: its rows (kept from before) at once, not after the 250 ms wait, so PRTG's own rows do not flash */
    if(!dataT0&&(ts0||isPublic())){dataT0=true;applyData(c);}else dataLater(c);
  }
  /* the pill needs the status word in its own element */
  function wrapStatus(){
    [].forEach.call(root.querySelectorAll('tbody td.col-status'),function(td){
      if(td.querySelector('.mst-sw'))return;
      var s=document.createElement('span');s.className='mst-sw';
      while(td.firstChild)s.appendChild(td.firstChild);
      td.appendChild(s);
    });
    /* 2.5.0: PRTG puts an "Other" row (everything else together) among a flow top list's places; as in the Sensor panel, it is left out */
    [].forEach.call(root.querySelectorAll('.ms-top tbody td.col-position'),function(td){
      td.parentNode.classList.toggle('mst-other',!/^\d/.test(td.textContent.trim()));
    });
  }

  /* ---------- what the table shows: PRTG builds the rows again with the chosen columns, order, sort, filters and row count ---------- */
  function sameData(c){return DATAKEYS.every(function(k){return JSON.stringify(c[k])===JSON.stringify(FILE[k]);});}
  function mapTagOf(q){var t=q.get('filter_tags')||'', m=/^@tag\((.*)\)$/.exec(t);return m?m[1]:'';}
  function codesOf(list){
    var set={};STATUSDEF.forEach(function(s){if(list.indexOf(s[0])>=0)s[2].forEach(function(x){set[x]=1;});});
    return ['3','4','5','10','13','14','7','8','9','12','1','2','0'].filter(function(x){return set[x];});
  }
  function urlFor(orig,c){
    var u=new URL(orig,document.baseURI||location.href), q0=u.searchParams, q=new URLSearchParams(), content=q0.get('content')||'sensors', mt=mapTagOf(q0), dir=c.sortDir==='desc'?'-':'';
    ['tableid','id'].forEach(function(k){if(q0.get(k)!=null)q.set(k,q0.get(k));});
    q.set('content',content);
    if(content==='topdata'){   /* 2.5.0: the flow top list: its kind, its title and the row count; its own columns and order */
      var tp=TOPS.filter(function(t){return t[0]===c.top;})[0]||(/^t\d+$/.test(c.top||'')?[c.top,c.topName||('Top list '+c.top.slice(1)),c.top.slice(1)]:TOPS[0]);
      ['columns','sortby'].forEach(function(k){if(q0.get(k)!=null)q.set(k,q0.get(k));});q.set('topnumber','live');   /* PRTG's preview says -1, and then ignores the kind */
      q.set('_subid',tp[2]||'1');q.set('links','false');q.set('sortable','false');q.set('refreshable','true');q.set('tabletitle',tp[2]?tp[1]:'Top talkers');
      if(c.count>0)q.set('count',String(c.count));
      return u.pathname+'?'+q.toString();
    }
    if(content==='channels'){
      q.set('columns',q0.get('columns')||'name,lastvalue_');
      q.set('sortby',dir+(c.sortBy==='lastvalue'?'lastvalue':'name'));
    }else{
      q.set('columns',c.cols.join(','));q.set('sortby',dir+c.sortBy);q.set('infoheader',c.infoheader?'true':'false');
    }
    q.set('links',c.links?'true':'false');q.set('sortable',c.sortable?'true':'false');q.set('refreshable','true');
    if(q0.get('tabletitle')!=null)q.set('tabletitle',q0.get('tabletitle'));
    if(content!=='channels'){
      var req=(c.reqTag||'').split(' ').filter(Boolean);
      if(!req.length){if(c.mapTags&&mt)q.append('filter_tags','@tag('+mt+')');}
      else req.forEach(function(t){q.append('filter_tags',c.mapTags&&mt?'@tag('+mt+' +'+t+')':'@tag('+t+')');});
      codesOf(c.statuses||[]).forEach(function(x){q.append('filter_status',x);});
      if(c.nameHas)q.set('filter_name','@sub('+c.nameHas+')');
      if(c.onlyValue)q.set('filter_lastvalue','@ntxt()');
      if(c.onlyFav)q.set('filter_favorite','1');
    }
    if(c.count>0)q.set('count',String(c.count));
    return u.pathname+'?'+q.toString();
  }
  /* 2.6.0: a flow sensor's top lists by name (PRTG's own three and the ones added on the sensor), read from PRTG's sensor overview
     (about 70 KB: only when the Top list menu opens, and not on a public link). In Map Studio's Map designer Map Studio reads them
     (ED.tops). cb gets [[number,name],...], or null when they could not be read */
  var TOPLS=null, TOPNONE='<div class="mst-topnone">No data in this top list yet.</div>';
  function topLists(cb){
    var p=null, id;
    if(typeof ED==='object'&&ED)p=ED.tops?ED.tops():null;
    else if(TOPLS){cb(TOPLS);return;}
    else{
      id=root.getAttribute('objectid');
      if(/^\d+$/.test(id||'')&&!isPublic()&&window.fetch)p=fetch('/controls/sensoroverview.htm?id='+id,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}})
        .then(function(r){if(!r.ok)throw new Error('PRTG answered '+r.status);return r.text();}).then(topParse);
    }
    if(!p){cb(null);return;}
    p.then(function(l){if(!(typeof ED==='object'&&ED))TOPLS=l||[];cb(l||[]);},function(){cb(null);});
  }
  function topParse(t){
    var d=new DOMParser().parseFromString(t,'text/html'), out=[];
    [].forEach.call(d.querySelectorAll('.toplistsettings[data-subid]'),function(s){
      var n=s.getAttribute('data-subid'), z=s.querySelector('.zoom'), nm=z&&z.getAttribute('title');
      if(/^\d{1,2}$/.test(n)&&nm)out.push([parseInt(n,10),nm.replace(/[\u0000-\u001F<>\\"]/g,'').slice(0,40)]);
    });
    return out;
  }
  function sameUrl(a,b){
    function norm(x){var u=new URL(x,document.baseURI||location.href), l=[];u.searchParams.forEach(function(v,k){l.push(k+'='+v);});return u.pathname+'?'+l.sort().join('&');}
    try{return norm(a)===norm(b);}catch(e){return a===b;}
  }
  var dataT=null, dataTok=0, dataOk=null;
  var dataT0=false;
  function dataLater(c){clearTimeout(dataT);dataT=setTimeout(function(){applyData(c);},250);}
  /* 2.5.0: on Map Studio's canvas (a sealed frame) the flow top list is asked for through Map Studio */
  function onCanvas(){return location.protocol==='about:';}
  function askTool(url){
    return new Promise(function(res,rej){
      var u=new URL(url,'http://x'), params={}, id='mst'+Math.random().toString(36).slice(2);
      u.searchParams.forEach(function(v,k){if(k!=='_')params[k]=v;});
      function on(e){var d=e.data;if(!d||d.type!=='pm-table-r'||d.id!==id)return;window.removeEventListener('message',on);if(d.ok)res(d.html);else rej(new Error('no'));}
      window.addEventListener('message',on);
      try{window.top.postMessage({type:'pm-table',id:id,params:params},'*');}catch(e){rej(e);return;}
      setTimeout(function(){window.removeEventListener('message',on);rej(new Error('late'));},15000);
    });
  }
  /* 3.6.0: on a public link the rows come with the page, in the item's own query (mstFeed), and are drawn here. False when the item has no
     query for these settings (published before 3.6.0, or saved in PRTG's own Map Designer): PRTG's first rows, hidden where they do not fit */
  function mapTags(){
    var w=root.querySelector('.ms-sens .table-wrapper'), u=w&&(w.getAttribute('data-mst-orig')||w.getAttribute('refreshurl'));
    try{return (u&&mapTagOf(new URL(u,document.baseURI||location.href).searchParams))||'*';}catch(e){return '*';}
  }
  function ownRows(c){
    var f=root.querySelector('template.mst-feed'), k=f&&f.getAttribute('data-k'), src=f&&f.content, done=false;
    if(!k||k!==mstFeedKey(c,mapTags()))return false;
    [['mstf1','.ms-sens'],['mstf2','.ms-ch'],['mstf3','.ms-top']].forEach(function(p){
      var t=src.querySelector('#table_'+p[0]), box=root.querySelector(p[1]), w=box&&(box.querySelector('.table-wrapper')||box.querySelector('.prtg-plugin'));
      if(!t||!w)return;
      if(p[0]==='mstf1')done=true;else if(!t.querySelector('tbody tr.odd'))return;
      if(w.__mstShown===k)return;
      if(!w.hasAttribute('data-mst-orig')&&w.getAttribute('refreshurl'))w.setAttribute('data-mst-orig',w.getAttribute('refreshurl'));
      w.removeAttribute('refreshurl');w.__mstShown=k;   /* nothing here can be asked for again */
      w.textContent='';w.appendChild(drawRows(t,p[0]==='mstf1'?'Sensors':(p[0]==='mstf2'?'Channels':((TOPS.filter(function(x){return x[0]===c.top;})[0]||[0,c.topName||'Top list'])[1])),c));
    });
    return done;
  }
  function drawRows(t,title,c){
    var o=document.createDocumentFragment(), h=document.createElement('div'), tb=document.createElement('table'), th=tb.createTHead().insertRow(), body=tb.appendChild(document.createElement('tbody'));
    h.className='tabletitle';h.textContent=title;tb.className='table hoverable';
    [].forEach.call(t.querySelectorAll('thead th'),function(x){var n=document.createElement('th');n.className=x.className;n.textContent=x.textContent.trim();th.appendChild(n);});
    [].forEach.call(t.querySelectorAll('tbody tr'),function(r){
      var n=body.insertRow();n.className=r.className;
      [].forEach.call(r.cells,function(x){
        var d=n.insertCell(), g=x.querySelector('[data-graph]');d.className=x.className;
        if(g){d.appendChild(miniGraph(g.getAttribute('data-graph')));return;}
        [].forEach.call(x.childNodes,function(y){d.appendChild(document.importNode(y,true));});
        [].forEach.call(d.querySelectorAll('*'),function(y){
          [].slice.call(y.attributes).forEach(function(a){if(/^on|^id$/i.test(a.name))y.removeAttribute(a.name);});
          if(y.tagName==='A'){if(c.links&&/^\/?\w+\.htm\?id=\d+$/.test(y.getAttribute('href')||'')){y.setAttribute('href','/'+y.getAttribute('href').replace(/^\//,''));y.target='_top';}
            /* never without an address: PRTG's public page reads every link's href and stops there, map still hidden, when one has none */
            else{y.setAttribute('href','#');y.style.cursor='default';y.addEventListener('click',function(e){e.preventDefault();});}}
        });
      });
    });
    o.appendChild(h);o.appendChild(tb);return o;
  }
  /* PRTG's mini graph (110 x 18, grey), drawn from its own numbers */
  function miniGraph(v){
    var N='http://www.w3.org/2000/svg', s=document.createElementNS(N,'svg'), a=[], mx=0, d;
    try{a=JSON.parse(v).map(function(x){return +x||0;});}catch(e){}
    s.setAttribute('width','110');s.setAttribute('height','18');s.setAttribute('viewBox','0 0 110 18');s.setAttribute('class','mst-mini');
    if(a.length<2)return s;
    a.forEach(function(x){if(x>mx)mx=x;});
    d=a.map(function(x,i){return (Math.round(i*1100/(a.length-1))/10)+' '+(Math.round((17.5-(mx?x/mx:0)*17)*10)/10);}).join('L');
    [['M0 18L'+d+'L110 18Z','#dddddd','none'],['M'+d,'none','#aaaaaa']].forEach(function(q){
      var p=document.createElementNS(N,'path');p.setAttribute('d',q[0]);p.setAttribute('fill',q[1]);p.setAttribute('stroke',q[2]);s.appendChild(p);});
    return s;
  }
  function applyData(c){
    if(onCanvas()){canvasTop(c);return;}   /* first: on the canvas the table also sits in PRTG’s preview wrapper */
    if(inPreview())return;
    if(isPublic()){if(ownRows(c)){dataOk=true;fallbackCss(null);wrapStatus();}else{dataOk=false;fallbackCss(sameData(c)?null:c);}return;}   /* PRTG does not build tables again for a public link */
    var tok=++dataTok, jobs=[];
    [].forEach.call(root.querySelectorAll('.table-wrapper[refreshurl]'),function(w){
      if(!w.hasAttribute('data-mst-orig'))w.setAttribute('data-mst-orig',w.getAttribute('refreshurl'));
      var orig=w.getAttribute('data-mst-orig'), url=tSiteUrl(sameData(c)?orig:urlFor(orig,c),c);
      if(c.top==='off'&&/[?&]content=topdata(&|$)/.test(orig))return;   /* not shown: not asked for */
      if(sameUrl(url,orig))url=orig;
      if(w.getAttribute('refreshurl')===url&&(w.__mstShown===url||url===orig))return;
      w.setAttribute('refreshurl',url);
      if(R.cache[url]){w.innerHTML=R.cache[url];w.__mstShown=url;}
      jobs.push(fetch(url,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}}).then(function(r){
        if(!r.ok)throw new Error('PRTG answered '+r.status);return r.text();
      }).then(function(t){
        if(tok!==dataTok)return;
        var d=new DOMParser().parseFromString(t,'text/html'), nw=d.querySelector('.table-wrapper');
        if(!nw&&/[?&]content=topdata(&|$)/.test(url)){R.cache[url]=TOPNONE;w.innerHTML=TOPNONE;w.__mstShown=url;return;}   /* 2.6.0: an empty or deleted top list */
        if(!nw)throw new Error('no table in PRTG\u2019s answer');
        R.cache[url]=nw.innerHTML;w.innerHTML=nw.innerHTML;w.__mstShown=url;
      }));
    });
    fallbackCss(null);
    if(!jobs.length){tLoad(null);return;}
    var TS=tSite(c), SM=TSW.__mstTSite||(TSW.__mstTSite={}), sk=TS?String(TS.id):'';
    if(TS&&SM[root.id]!==sk)tLoad(TS.name);else tLoad(null);
    root.classList.add('mst-busy');
    Promise.all(jobs).then(function(){if(tok!==dataTok)return;dataOk=true;SM[root.id]=sk;tLoad(null);root.classList.remove('mst-busy');wrapStatus();},
      function(){if(tok!==dataTok)return;dataOk=false;tLoad(null);root.classList.remove('mst-busy');fallbackCss(c);});
  }
  function canvasTop(c){
    /* PRTG's own table script may not run on the canvas, so the table may have no refreshurl: the address is then made from the file's own */
    var w=root.querySelector('.ms-top .table-wrapper[refreshurl]')||root.querySelector('.ms-top .table-wrapper')||root.querySelector('.ms-top .prtg-plugin'), tok=++dataTok, id=root.getAttribute('objectid');
    fallbackCss(sameData(c)?null:c);
    if(!w||c.top==='off'||!/^\d+$/.test(id||''))return;
    if(!w.hasAttribute('data-mst-orig'))w.setAttribute('data-mst-orig',w.getAttribute('refreshurl')||('/controls/table.htm?tableid=toptable&id='+id+
      '&content=topdata&_subid=1&topnumber=live&columns=position,value_&sortby=-value_2V&links=false&sortable=false&refreshable=true&tabletitle=Top%20talkers&count=10'));
    var orig=w.getAttribute('data-mst-orig'), url=sameData(c)?orig:urlFor(orig,c);
    if(w.__mstShown===url||(url===orig&&!w.__mstShown))return;
    askTool(url).then(function(t){
      if(tok!==dataTok)return;
      var d=new DOMParser().parseFromString(t,'text/html'), nw=d.querySelector('.table-wrapper');
      w.innerHTML=nw?nw.innerHTML:TOPNONE;w.__mstShown=url;
    },function(){});
  }
  /* where PRTG will not build the table again (a public link, no sign-in), hide what can be hidden on the rows already there */
  function fallbackCss(c){
    var tag=root.querySelector('style.mst-gen'), sel='[data-mst="'+KEY+'"]', css=[];
    root.setAttribute('data-mst',KEY);
    if(!tag){tag=document.createElement('style');tag.className='mst-gen';root.appendChild(tag);}
    if(c){
      var ths=root.querySelectorAll('.ms-sens thead tr:first-child th');
      [].forEach.call(ths,function(th,i){
        var m=/(?:^|\s)col-([\w-]+)/.exec(th.className||'');
        if(m&&c.cols.indexOf(m[1])<0)css.push(sel+' .ms-sens thead tr:first-child th:nth-child('+(i+1)+'),'+sel+' .ms-sens tbody td.col-'+m[1]+'{display:none !important;}');
      });
      if((c.statuses||[]).length){
        var keep=[];c.statuses.forEach(function(s){(STROWS[s]||[]).forEach(function(p){if(keep.indexOf(p)<0)keep.push(p);});});
        css.push(sel+' .ms-sens tbody tr'+keep.map(function(p){return ':not([class^="'+p+'"]):not([class*=" '+p+'"])';}).join('')+'{display:none !important;}');
      }
    }
    tag.textContent=css.join('\n');
  }

