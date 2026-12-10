  /* ---------- Site picker (2.19.0, the owner's request): a row of buttons, one per PRTG group or probe ("site"). Choosing one makes
     every object that follows it (Status counts, Donut, Sunburst; since 2.22.0 Gauge, Tile, Graph, Industrial, Table: common/site.js) show that site instead of its own target; the
     first button (Default) gives each object its own target back. The choice is kept on the top page (window.top.__mssite) and in
     this browser tab (sessionStorage, per map), so PRTG's reload of the map keeps it.
     The sites come from one call for the whole server (/api/table.json, groups 15 KB or probes 1 KB on the lab PRTG), shared with
     the objects for 25 s. Only in View Map: PRTG's Map Designer and hover preview show sample buttons. Since 2.20.1 also on public
     links (owner's request; PRTG may refuse the data there). It needs no PRTG object of its own. ---------- */
  var SRCS=[['top','Top-level groups'],['all','All groups'],['probes','Probes']];
  var STYLES=[['buttons','Buttons'],['menu','A drop-down list'],['index','Group index'],['banner','Banner']];   /* 2.29.0: Banner: a title and the site being shown (the owner's Sensor overview mockup) */   /* 2.24.0: Group index (owner's request) */
  var SHADOWS=[['none','None'],['soft','Soft'],['strong','Strong']];
  var BASE={src:'top',style:'buttons',only:'',hide:'',label:'Site',deflabel:'Default',dots:true,alarms:true,size:13,
    fill:'#FFFFFF',fillA:0,bw:0,bcolor:'#CBD5E1',radius:16,shadow:'none',text:'#1F2937',chip:'#FFFFFF',chipLine:'#CBD5E1',on:'#1F5FA8',onText:'#FFFFFF',publicGear:false};
  var LOOKS=__LOOKS__;
  var LOOKNAMES=__LOOKNAMES__;
  var DETAILKEYS=['fill','fillA','bw','bcolor','shadow','text','chip','chipLine','on','onText'];
  function lookPart(L){
    var acc=L.accent||L.link;
    return {fill:L.card?L.bg:'#FFFFFF',fillA:L.card?100:0,bw:+L.bw||0,bcolor:L.border,shadow:lookShadow(L),text:L.text,
      chip:L.card?L.bg:'#FFFFFF',chipLine:L.line||L.border,on:acc,onText:inkOn(acc),radius:Math.min(+L.radius||0,20)+6};
  }
  function clean(o){
    var c={}, v;
    if(!o||typeof o!=='object')return c;
    function put(k,x){if(x!==undefined)c[k]=x;}
    put('src',has(SRCS,o.src)?o.src:undefined);put('style',has(STYLES,o.style)?o.style:undefined);put('look',lookByName(o.look)?o.look:undefined);
    ['only','hide'].forEach(function(k){v=txt(o[k],200);if(v!==undefined)put(k,v.replace(/["]/g,''));});
    ['label','deflabel'].forEach(function(k){v=txt(o[k],40);if(v!==undefined)put(k,v.replace(/["]/g,''));});
    v=txt(o.sections,400);if(v!==undefined)put('sections',v.replace(/["]/g,''));   /* 2.24.0: the Group index's sections */
    ['fill','bcolor','text','chip','chipLine','on','onText'].forEach(function(k){put(k,hex(o[k]));});
    put('fillA',int(o.fillA,0,100));put('bw',int(o.bw,0,20));put('radius',int(o.radius,0,40));put('size',int(o.size,10,28));
    put('shadow',has(SHADOWS,o.shadow)?o.shadow:undefined);
    ['dots','alarms','publicGear'].forEach(function(k){put(k,bool(o[k]));});
    return c;
  }
  function eff(d){d=d||{};var L=lookByName(d.look);return mix(BASE,L?lookPart(L):{},d);}
  function rgbaOf(h,a){var n=parseInt(String(h||'#000000').slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}

  /* ---------- the shared choice, on the top page ---------- */
  function siteStore(){var w;try{w=window.top;w.document.body.appendChild;}catch(e){w=window;}var S=w.__mssite||(w.__mssite={id:'',name:'',subs:[],cache:{}});if(!S.cache)S.cache={};if(!S.subs)S.subs=[];S.__w=w;return S;}
  function siteKey(){return 'mss-site.'+MAP;}
  function siteLive(){return !(typeof ED==='object'&&ED)&&!inPreview()&&!inDesigner();}   /* 2.20.1: on public links too (owner's request); PRTG may refuse the data there */
  /* the site this tab chose on this map, kept over PRTG's reloads (and over a reload of the whole page) */
  function siteRestore(S){
    if(S.map===MAP)return;
    S.map=MAP;S.id='';S.name='';
    try{var v=JSON.parse(S.__w.sessionStorage.getItem(siteKey())||'null');if(v&&/^-?\d+$/.test(String(v.id))){S.id=String(v.id);S.name=String(v.name||'').slice(0,120);}}catch(e){}
  }
  function sitePick(id,name){
    var S=siteStore();
    S.id=id?String(id):'';S.name=id?String(name||''):'';
    try{if(S.id)S.__w.sessionStorage.setItem(siteKey(),JSON.stringify({id:S.id,name:S.name}));else S.__w.sessionStorage.removeItem(siteKey());}catch(e){}
    S.subs=S.subs.filter(function(s){try{return s.r.isConnected;}catch(e){return false;}});
    S.subs.forEach(function(s){try{s.f();}catch(e){}});
  }
  /* the sites: one call for the whole server, shared for 25 s */
  /* 2.20.3: on Map Studio's canvas the object sits in a sealed frame (about:srcdoc) with no PRTG session: Map Studio fetches the list
     for it (pm-hist, as the Graph's history) */
  function onCanvas(){return location.protocol==='about:';}
  function canvasList(c,cb,err){
    var id='s'+Math.random().toString(36).slice(2), p=c.src==='probes'?{content:'probes',columns:'objid,name,parentid,status_raw,downsens,partialdownsens,warnsens,totalsens',filter_parentid:'0',count:'*'}:
      {content:'groups',columns:'objid,group,parentid,status_raw,downsens,partialdownsens,warnsens,totalsens',count:'*'}, tm;
    function on(e){var d=e.data;if(!d||d.type!=='pm-hist-r'||d.id!==id)return;window.removeEventListener('message',on);clearTimeout(tm);if(d.ok&&d.json)cb(d.json);else err('Map Studio could not read them from PRTG');}
    window.addEventListener('message',on);
    try{window.top.postMessage({type:'pm-hist',id:id,path:'/api/table.json',params:p},'*');}catch(e){}
    tm=setTimeout(function(){window.removeEventListener('message',on);err('no answer from Map Studio');},20000);
  }
  function siteList(c,cb,err){
    if(onCanvas()){canvasList(c,cb,err);return;}
    var S=siteStore(), u=c.src==='probes'?'/api/table.json?content=probes&columns=objid,name,parentid,status_raw,downsens,partialdownsens,warnsens,totalsens&filter_parentid=0&count=*':
      '/api/table.json?content=groups&columns=objid,group,parentid,status_raw,downsens,partialdownsens,warnsens,totalsens&count=*', e=S.cache[u], now=Date.now(), p;
    if(e&&e.body){try{cb(JSON.parse(e.body));}catch(x){}}
    if(e&&e.p&&now-e.t<25000)return;
    p=S.__w.fetch(u,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}}).then(function(r){if(!r.ok)throw new Error('PRTG answered '+r.status);return r.text();});
    S.cache[u]={t:now,p:p,body:e&&e.body};
    p.then(function(b){var x=S.cache[u];if(x&&x.p===p)x.body=b;if(document.documentElement.contains(root)){try{cb(JSON.parse(b));}catch(err){}}},
      function(er){var x=S.cache[u];if(x&&x.p===p){x.p=null;x.t=0;}if(err&&!(x&&x.body)&&document.documentElement.contains(root))err(String(er&&er.message||er));});
  }
  function words(s){return String(s||'').toLowerCase().split(',').map(function(w){return w.replace(/^\s+|\s+$/g,'');}).filter(Boolean);}
  function sitesOf(j,c){
    var L=(j&&(j.groups||j.probes))||[], ids={}, only=words(c.only), hide=words(c.hide), out=[];
    L.forEach(function(g){ids[g.objid]=1;});
    L.forEach(function(g){
      var n=String(g.group||g.name||''), ln=n.toLowerCase();
      if(c.src!=='probes'&&(g.parentid===-1000||g.objid===0))return;            /* Root */
      if(c.src==='top'&&ids[g.parentid])return;                                  /* inside another group */
      if(only.length&&!only.some(function(w){return ln.indexOf(w)>-1;}))return;
      if(hide.some(function(w){return ln.indexOf(w)>-1;}))return;
      out.push({id:String(g.objid),name:n,st:worstOf(g),down:(+g.downsens_raw||0)+(+g.partialdownsens_raw||0)});
    });
    out.sort(function(a,b){return a.name.localeCompare(b.name);});
    return out;
  }
  var STC={up:'#B8C419',warning:'#F5C500',down:'#E30613',paused:'#477EC0',unusual:'#F59C00',unknown:'#878787'};
  function worstOf(g){
    if((+g.downsens_raw||0)+(+g.partialdownsens_raw||0)>0)return 'down';
    if(+g.warnsens_raw>0)return 'warning';
    var s=parseInt(g.status_raw,10);
    if(s===3)return 'up';if(s===4)return 'warning';if(s===5||s===13||s===14)return 'down';if(s===10)return 'unusual';if(s>=7&&s<=12)return 'paused';
    return (+g.totalsens_raw>0)?'up':'unknown';
  }

  /* ---------- drawing ---------- */
  var LAST=null, SITES=null, SUBBED=false, SITEERR='';
  function sample(){return [{id:'s1',name:'Site 1',st:'up',down:0},{id:'s2',name:'Site 2',st:'down',down:3},{id:'s3',name:'Site 3',st:'warning',down:0}];}
  function apply(d){
    var c=eff(clean(d)), box=root.querySelector('.msi-b'), live=siteLive(), S=siteStore(), st;
    LAST=d;
    if(!box)return;
    st=box.style;
    st.background=rgbaOf(c.fill,c.fillA/100);st.border=c.bw>0?c.bw+'px solid '+c.bcolor:'0';st.borderRadius=Math.min(c.radius,20)+'px';
    st.boxShadow=shadowCss(c.shadow,c.fill);st.color=c.text;st.fontSize=c.size+'px';
    if(live){
      siteRestore(S);
      if(!SUBBED){SUBBED=true;S.subs=S.subs.filter(function(s){try{return s.r.isConnected;}catch(e){return false;}});S.subs.push({r:root,f:function(){draw(eff(clean(LAST)),SITES||[]);}});
        if(S.id)setTimeout(function(){S.subs.forEach(function(s){if(s.r!==root){try{s.f();}catch(e){}}});},0);}
      siteList(c,function(j){SITEERR='';SITES=sitesOf(j,eff(clean(LAST)));draw(eff(clean(LAST)),SITES);},function(m){SITEERR=m;draw(eff(clean(LAST)),SITES||[]);});
      draw(c,SITES||[]);
    }
    else draw(c,sample());
  }
  /* 2.23.5: why no site is listed. Before, a filter that matched nothing kept saying "Reading the sites…", and a visitor not signed in
     (a public map: PRTG answers 401 to the list) saw only a code */
  function noSites(c){
    if(SITEERR&&/\b40[13]\b/.test(SITEERR))return 'Sign in to PRTG to switch sites.';
    if(SITEERR)return 'The sites could not be read ('+SITEERR+').';
    if(SITES===null)return 'Reading the sites…';
    return (words(c.only).length||words(c.hide).length)?'No sites match this filter.':'No sites found.';
  }
  /* ---------- 2.24.0: Group index (owner's request): a vertical list beside the map's objects. Default view, a search field, then the
     sites in sections the author names in Sites ("Sites: site; Monitoring groups: monitoring, probe": a site goes in the first section
     with one of its words in the name; the others in "Other"; no sections: one plain list). Full-width rows; the chosen one with a
     light accent and a check, kept apart from the status colours (dot, "12 down" badge). Sections fold; a search shows the matches
     inside folded ones. The search text and the folded sections are kept while PRTG redraws the map (this page only) ---------- */
  var QRY='', FOLD={};
  function secsOf(c,list){
    var defs=String(c.sections||'').split(';').map(function(p){var k=p.indexOf(':');if(k<1)return null;return {name:p.slice(0,k).replace(/^\s+|\s+$/g,''),words:words(p.slice(k+1)),items:[]};})
      .filter(function(s){return s&&s.name&&s.words.length;}), rest={name:'Other',items:[]};
    if(!defs.length)return [{name:'',items:list.slice()}];
    list.forEach(function(x){
      var ln=x.name.toLowerCase(), i;
      for(i=0;i<defs.length;i++){if(defs[i].words.some(function(w){return ln.indexOf(w)>-1;})){defs[i].items.push(x);return;}}
      rest.items.push(x);
    });
    if(rest.items.length)defs.push(rest);
    return defs.filter(function(s){return s.items.length;});
  }
  function idxRow(c,id,name,o,x){
    var acc=c.on, dk=inkOn(c.text)!=='#FFFFFF';   /* 2.28.0: light words: a dark panel (the owner's sidebar mockup) */
    return '<button type="button" class="msi-p msi-r'+(o?' on':'')+'" data-id="'+esc(id)+'" data-n="'+esc(String(name).toLowerCase())+'"'+(o?' aria-current="true"':'')+' title="'+esc(name)+'" style="display:flex;align-items:center;gap:.5em;width:100%;box-sizing:border-box;margin:0;padding:.55em .7em;border:0;border-radius:'+Math.min(c.radius,10)+'px;'+
      (o?'background:'+rgbaOf(acc,.22)+';box-shadow:inset 3px 0 0 '+acc+';font-weight:600;':'background:transparent;')+'color:'+c.text+';font:inherit;text-align:left;line-height:1.3;cursor:pointer">'+
      (x&&c.dots?'<i style="display:block;flex:none;width:.6em;height:.6em;margin-top:.35em;border-radius:50%;background:'+STC[x.st]+';box-shadow:0 0 0 1px rgba(255,255,255,.6)"></i>':'')+
      '<span style="flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere">'+esc(name)+(o?' ✓':'')+'</span>'+
      (x&&c.alarms&&x.down?'<b style="flex:none;margin-left:auto;font-weight:500;font-size:.78em;padding:.15em .55em;border-radius:6px;background:'+(dk?'#5B1E28':'#FDE2E4')+';color:'+(dk?'#FCA5A5':'#B4232B')+';white-space:nowrap">'+x.down+' down</b>':'')+'</button>';
  }
  function idxFilter(box){
    var q=QRY.toLowerCase().replace(/^\s+|\s+$/g,'');
    [].forEach.call(box.querySelectorAll('.msi-sec'),function(sec){
      var rows=sec.querySelectorAll('.msi-r'), n=0, g=sec.querySelector('.msi-g'), name=sec.getAttribute('data-sec');
      [].forEach.call(rows,function(r){var ok=!q||r.getAttribute('data-n').indexOf(q)>-1;r.style.display=ok?'flex':'none';   /* 2.31.4: 'flex', not '': '' dropped the row's own display:flex, and the status dots got no width */if(ok)n++;});
      sec.style.display=(q&&!n)?'none':'';
      g.style.display=(q?n>0:!FOLD[name])?'':'none';   /* a match inside a folded section shows */
      var a=sec.querySelector('.msi-h i');if(a)a.textContent=(g.style.display==='none')?'▸':'▾';
    });
  }
  function drawIndex(c,list,box,live,cur){
    var h='', secs=secsOf(c,list), foc=(box.ownerDocument.activeElement&&box.ownerDocument.activeElement.className==='msi-q'&&box.contains(box.ownerDocument.activeElement))?box.ownerDocument.activeElement.selectionStart:-1;
    if(c.label)h+='<div class="msi-l" style="font-weight:700;font-size:1.4em;line-height:1.2;padding:.3em .5em .5em;color:'+c.text+'">'+esc(c.label)+'</div>';   /* 2.28.0: as the owner's sidebar mockup: title, search, Default view, then the sections */
    h+='<input class="msi-q" type="search" placeholder="Find a site or group" aria-label="Find a site or group" value="'+esc(QRY)+'" style="display:block;width:100%;box-sizing:border-box;margin:0 0 .6em;padding:.5em .7em;border:1px solid '+c.chipLine+';border-radius:'+Math.min(c.radius,10)+'px;background:'+c.chip+';color:'+c.text+';font:inherit">';
    h+=idxRow(c,'',(c.deflabel&&c.deflabel!=='Default')?c.deflabel:'Default view',!cur,null);
    secs.forEach(function(s){
      h+='<div class="msi-sec" data-sec="'+esc(s.name)+'">';
      if(s.name)h+='<button type="button" class="msi-h" aria-expanded="'+(!FOLD[s.name])+'" style="display:flex;align-items:center;gap:.4em;width:100%;box-sizing:border-box;margin:.5em 0 .15em;padding:.7em .6em .3em;border:0;border-top:1px solid '+rgbaOf(c.text,.25)+';background:transparent;color:'+c.text+';font:inherit;font-size:.95em;font-weight:500;opacity:.85;text-align:left;cursor:pointer"><i style="font-style:normal;width:1em">▾</i><span style="flex:1">'+esc(s.name)+'</span></button>';
      h+='<div class="msi-g">';
      s.items.forEach(function(x){h+=idxRow(c,x.id,x.name,x.id===cur,x);});
      h+='</div></div>';
    });
    if(live&&!list.length)h+='<span class="msi-n" style="opacity:.75;padding:.3em .6em">'+esc(noSites(c))+'</span>';
    box.innerHTML=h;
    idxFilter(box);
    var q=box.querySelector('.msi-q');
    if(foc>=0){q.focus();try{q.setSelectionRange(foc,foc);}catch(e){}}
    [].forEach.call(box.querySelectorAll('button,input'),function(b){b.addEventListener('mousedown',function(e){e.stopPropagation();});b.addEventListener('keydown',function(e){e.stopPropagation();});});
    q.addEventListener('input',function(){QRY=q.value;idxFilter(box);});
    [].forEach.call(box.querySelectorAll('.msi-h'),function(b){
      b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();var n=b.parentNode.getAttribute('data-sec');FOLD[n]=!FOLD[n];b.setAttribute('aria-expanded',String(!FOLD[n]));idxFilter(box);});
    });
    if(!live)return;
    [].forEach.call(box.querySelectorAll('.msi-r'),function(b){
      b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();var id=b.getAttribute('data-id'), n='';list.forEach(function(x){if(x.id===id)n=x.name;});sitePick(id,n);});
    });
  }
  /* 2.29.0: Banner: the words before the buttons as a title, "Showing" and the chosen site (or Default view) under it; it follows the
     choice made in a Site picker on the map. Where PRTG shows sample objects (Map Designer, hover preview), a "Sample data" tag. */
  function drawBanner(c,list,box,live,cur){
    var S=siteStore(), nm='', st=box.style;
    if(cur){list.forEach(function(x){if(x.id===cur)nm=x.name;});if(!nm)nm=S.name;}
    st.flexWrap='nowrap';st.alignItems='center';st.justifyContent='space-between';st.gap='12px';st.padding='8px 16px';
    box.innerHTML='<div style="flex:1;min-width:0"><div class="msi-l" style="font-weight:700;font-size:1.7em;line-height:1.2;color:'+c.text+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(c.label||'Sensor overview')+'</div>'+
      '<div class="msi-sh" style="margin-top:.2em;color:'+c.text+';opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Showing '+esc(nm||((c.deflabel&&c.deflabel!=='Default')?c.deflabel:'Default view'))+'</div></div>'+
      (live?'':'<span style="flex:none;font-size:.82em;padding:.3em .8em;border-radius:999px;border:1px solid '+c.chipLine+';color:'+c.text+';opacity:.85">Sample data</span>');
  }
  function boxFlow(box,ix){   /* the index is a column that scrolls; the others a wrapping row */
    var st=box.style;
    st.flexDirection=ix?'column':'';st.flexWrap=ix?'nowrap':'';st.alignItems=ix?'stretch':'';st.alignContent=ix?'flex-start':'';
    st.justifyContent=ix?'flex-start':'';st.overflowY=ix?'auto':'';st.gap=ix?'1px':'';st.padding=ix?'6px':'';
  }
  function draw(c,list){
    var box=root.querySelector('.msi-b'), S=siteStore(), live=siteLive(), cur=live?S.id:'', h='', i;
    if(!box)return;
    boxFlow(box,c.style==='index');
    if(c.style==='index'){drawIndex(c,list,box,live,cur);return;}
    if(c.style==='banner'){drawBanner(c,list,box,live,cur);return;}
    var pill='display:inline-flex;align-items:center;gap:6px;padding:.3em .85em;border-radius:'+c.radius+'px;border:1px solid '+c.chipLine+';background:'+c.chip+
      ';color:'+c.text+';cursor:pointer;font:inherit;line-height:1.3;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;';
    var on='background:'+c.on+';border-color:'+c.on+';color:'+c.onText+';';
    if(c.label)h+='<span class="msi-l" style="opacity:1;color:'+c.text+';font-weight:500;margin-right:2px">'+esc(c.label)+'</span>';
    if(c.style==='menu'){
      h+='<select class="msi-s" style="'+pill+'padding-right:1.8em;max-width:60%"><option value="">'+esc(c.deflabel||'Default')+'</option>';
      for(i=0;i<list.length;i++)h+='<option value="'+esc(list[i].id)+'"'+(list[i].id===cur?' selected':'')+'>'+esc(list[i].name)+(c.alarms&&list[i].down?' ('+list[i].down+' down)':'')+'</option>';
      h+='</select>';
      if(cur){var s0=null;list.forEach(function(x){if(x.id===cur)s0=x;});if(s0&&c.dots)h+='<i style="width:.7em;height:.7em;border-radius:50%;background:'+STC[s0.st]+';display:inline-block"></i>';}
    }else{
      h+='<button type="button" class="msi-p" data-id="" title="Each object shows its own device or group" style="'+pill+(cur?'':on)+'">'+esc(c.deflabel||'Default')+'</button>';
      for(i=0;i<list.length;i++){
        var x=list[i], o=x.id===cur;
        h+='<button type="button" class="msi-p" data-id="'+esc(x.id)+'" title="'+esc(x.name)+'" style="'+pill+(o?on:'')+'">'+
          (c.dots?'<i style="flex:none;width:.65em;height:.65em;border-radius:50%;background:'+STC[x.st]+';box-shadow:0 0 0 1px rgba(255,255,255,.6)"></i>':'')+
          '<span style="overflow:hidden;text-overflow:ellipsis">'+esc(x.name)+'</span>'+
          (c.alarms&&x.down?'<b style="flex:none;font-weight:500;font-size:.8em;padding:0 .45em;border-radius:8px;background:#E30613;color:#FFFFFF">'+x.down+'</b>':'')+'</button>';
      }
    }
    if(live&&!list.length)h+='<span class="msi-n" style="opacity:.75">'+esc(noSites(c))+'</span>';
    box.innerHTML=h;
    if(!live)return;
    [].forEach.call(box.querySelectorAll('.msi-p'),function(b){
      b.addEventListener('mousedown',function(e){e.stopPropagation();});
      b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();var id=b.getAttribute('data-id'), n='';list.forEach(function(x){if(x.id===id)n=x.name;});sitePick(id,n);});
    });
    var sel=box.querySelector('.msi-s');
    if(sel){sel.addEventListener('mousedown',function(e){e.stopPropagation();});
      sel.addEventListener('change',function(){var id=sel.value, n='';list.forEach(function(x){if(x.id===id)n=x.name;});sitePick(id,n);});}
  }
