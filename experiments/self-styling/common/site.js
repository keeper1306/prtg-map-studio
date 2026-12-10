  /* ---------- 2.19.0: following the Site picker, and the sensors behind a number ----------
     The Site picker object (types/site) keeps the chosen site (a PRTG group or probe) on the top page (window.top.__mssite). An
     object that follows it (its "Follow the site picker" choice, on by default) asks PRTG for the same data it shows today, for the
     site instead of its own target: Map Studio's own file is built again for the settings in force, every <#table ...> tag in its
     JSON comments becomes the same /api/table.json call with id= the site (measured on 26.4: the same answer PRTG puts in the tag),
     and the comments are swapped before the drawing code runs again. The answers are kept on the top page for 25 s, so the objects
     asking the same share one call, and PRTG's reload of the map (every 30 to 60 s) draws from them at once.
     Only in View Map (and on public links since 2.20.1): PRTG's Map Designer and its hover preview keep each object's own target.
     When PRTG does not answer, the object goes back to its own target and says why (2.23.2). The map's own tag filter
     (<@tagfilterstring>) is read from the map and kept in the calls (2.23.2). PRTG's sensor texts are written as plain text.
     A click on a number (Status counts) or a slice (Donut) lists the sensors behind it, with links into PRTG. */
  var TOPW;try{TOPW=window.top;TOPW.document.body.appendChild;}catch(e){TOPW=window;}
  var SITE=TOPW.__mssite||(TOPW.__mssite={id:'',name:'',subs:[],cache:{}});
  if(!SITE.cache)SITE.cache={};if(!SITE.subs)SITE.subs=[];
  var SF={orig:null,title:null,on:'',sig:'',seq:0,busy:false,tid:'',o0:null,mt:'',lt:0};
  var SENS=(typeof SITESENS!=='undefined'&&SITESENS);
  var SDEV=(typeof SITEDEV!=='undefined'&&SITEDEV);   /* 2.33.0: a Device picture shows the device with its tag (stag) in the site */   /* 2.22.0: an object on one sensor (Gauge, Tile, Graph, Industrial) shows the same sensor in the site */
  /* 2.31.2: !!document.defaultView: after PRTG's reload of the map the old page is still on the picker's list (its nodes still count as
     connected in their own document) but has no window; its calls never finish, and the new page waited on them through the shared cache */
  function siteOk(){return !!document.defaultView&&!(typeof ED==='object'&&ED)&&!inPreview()&&!inDesigner()&&location.protocol!=='about:'&&!!TOPW.fetch;}   /* 2.20.1: public links too (owner's request) */
  function siteId(){return SITE.map===MAP?SITE.id:'';}   /* the picker sets SITE.map: a site chosen on another map is not this map's */
  function siteCfg(){return eff(clean(R.draft||savedRaw()));}
  /* the JSON comments in the object as PRTG filled them, in their order */
  function siteComments(){
    var out=[];
    (function w(n){for(var c=n.firstChild;c;c=c.nextSibling){if(c.nodeType===8){if(/^\s*\{/.test(c.nodeValue||''))out.push(c);}else if(c.nodeType===1&&!/^(SCRIPT|STYLE)$/.test(c.nodeName))w(c);}})(root);
    return out;
  }
  /* Map Studio's own file for the settings in force: its JSON comments, each with its <#table ...> tags as API calls */
  function siteTemplates(c,id){
    var t, out=[], re=/<!--([\s\S]*?)-->/g, m;
    SF.mtMiss=false;
    try{t=flexAppend(BUILD(modelOf(c)));}catch(e){return null;}
    t=t.replace(/<script>[\s\S]*?<\/script>/g,'').replace(/<@(\w+)>/g,'@@$1@@');   /* <@objectid>, and the map's tag filter <@tagfilterstring> (filled in below) */
    while((m=re.exec(t))){
      if(!/^\s*\{/.test(m[1]))continue;
      var parts=[], urls=[], last=0, tr=/<#table([^>]*)>/g, x;
      while((x=tr.exec(m[1]))){parts.push(m[1].slice(last,x.index));urls.push(siteUrl(x[1],id,SF.mt));last=x.index+x[0].length;}
      parts.push(m[1].slice(last));
      out.push({parts:parts,urls:urls});
    }
    return out;
  }
  function siteAttrs(a){var o=[], re=/([\w]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, x;while((x=re.exec(a)))o.push([x[1],x[2]!=null?x[2]:x[3]]);return o;}
  function siteUrl(a,id,mt){
    var q=[];
    siteAttrs(a).forEach(function(p){
      var v=p[1];
      if(p[0]==='output'||p[0]==='tableid')return;
      if(p[0]!=='id'&&v.indexOf(MTAG)>-1){if(mt===null)SF.mtMiss=true;v=siteTags(v,mt);if(v==null)return;}   /* 2.23.5: null = the map's filter could not be read */
      if(p[0]!=='id'&&/@@\w+@@/.test(v))return;
      q.push(encodeURIComponent(p[0])+'='+encodeURIComponent(p[0]==='id'?id:v));
    });
    return '/api/table.json?'+q.join('&');
  }
  /* 2.23.2: a filter with the map's tag filter in it keeps both: the map's tags as PRTG would fill them, and the object's own tags.
     Before, the whole filter was left out, so an object with its own tags showed every sensor of the site. With no map tag filter,
     '@tag(<map> +own)' becomes '@tag(own)'; with nothing left, the filter is not sent (as PRTG's empty '@tag()') */
  var MTAG='@@tagfilterstring@@';
  function siteTags(v,mt){
    v=v.replace(/%2b/gi,'+');
    if(mt)return v.split(MTAG).join(mt);
    v=v.split(MTAG+' +').join('').split(MTAG+'+').join('').split(MTAG).join('');
    return /^\s*(@tag\(\s*\))?\s*$/.test(v)?null:v;
  }
  /* the map's tag filter (Map settings, "tagfilter"; measured 2026-12-09 on 26.4: getobjectproperty answers it, empty when none).
     Shared by every object on the page through siteGet's 25 s cache. Not readable: null (2.23.5; before, none, so a site could show
     sensors the map's filter leaves out): an object whose requests use the map's filter then keeps its own data (siteRun2) */
  function siteMapTag(){
    if(!/^\d+$/.test(String(MAP||'')))return Promise.resolve('');
    return siteGetS('/api/getobjectproperty.htm?id='+MAP+'&name=tagfilter&show=nohtmlencode').then(function(b){
      var m=/<result>([\s\S]*?)<\/result>/.exec(b||''), v=m?m[1].replace(/^\s+|\s+$/g,''):'';
      return /^\(.*\)$/.test(v)?'':v;   /* "(Property not found)" */
    },function(){return null;});
  }
  /* PRTG's HTML (a message, the last check) as plain text, read without running or loading anything in it */
  function siteText(v){
    if(v==null)return '';
    try{return (new DOMParser().parseFromString(String(v),'text/html').body.textContent||'').replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');}
    catch(e){return String(v).replace(/<[^>]*>/g,'');}
  }
  /* one call per address for every object on the page, made by the top page (an old map page's calls stop when PRTG removes it) */
  function siteGet(u){
    var c=SITE.cache[u], now=Date.now(), p;
    if(c&&c.p&&now-c.t<25000)return c.p;
    p=TOPW.fetch(u,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}}).then(function(r){if(!r.ok)throw new Error('PRTG answered '+r.status);return r.text();});
    SITE.cache[u]={t:now,p:p,body:c&&c.body};
    p.then(function(b){var e=SITE.cache[u];if(e&&e.p===p){e.body=b;e.ok=1;}},function(){var e=SITE.cache[u];if(e&&e.p===p){e.p=null;e.t=0;}});
    return p;
  }
  /* 2.33.3 (owner, Codex): after PRTG's automatic refresh (every 30 s, so past the 25 s above) a follower showed PRTG's own data (all of
     PRTG under "Site 2") for about 0.3 s while it asked again. What it saw last is shown at once (before the page is painted) and asked
     for again behind it; the fresh answer then draws as usual. */
  function siteGetS(u){
    var e=SITE.cache[u];
    if(!e||e.body==null)return siteGet(u);
    if(e.ok&&e.p&&Date.now()-e.t<25000)return e.p;
    if(!(e.p&&!e.ok))siteGet(u).then(null,function(){});   /* asked again; another object may already have (then its answer is on its way) */
    return Promise.resolve(e.body);
  }
  function siteRedraw(){KL.jobs=null;SF.busy=true;try{apply(R.draft||savedRaw());}finally{SF.busy=false;}}
  function siteTitle(name){
    var t=root.querySelector('.gtitle b')||root.querySelector('.gtitle');if(!t)return;   /* 2.22.0: the Graph's title has no <b> */
    if(SF.title==null)SF.title=(t.__orig!=null?t.__orig:t.innerHTML);
    t.__orig=(name==null)?SF.title:esc(name);
  }
  /* 2.20.1: why an object does not show the chosen site (a public link: PRTG answers 401); gone once it does, or with Default */
  function siteNote(t){
    var n=root.querySelector('.mss-note');
    if(!t){if(n)n.remove();return;}
    if(!n){n=document.createElement('div');n.className='mss-note';n.style.cssText='position:absolute;left:8px;right:8px;bottom:8px;z-index:4;box-sizing:border-box;padding:6px 9px;border-radius:8px;background:#FFF7ED;color:#7C2D12;border:1px solid #FDBA74;font:12px/1.35 Roboto,"Segoe UI",Arial,sans-serif;text-align:left';root.appendChild(n);}
    n.textContent=t;
  }
  /* 2.31.2 (ChatGPT's check of a published Sensor overview): the Site picker's banner names the new site at once, while this object
     still shows the site before until PRTG answers. A veil says "Loading <site>..." meanwhile; it shows only after 200 ms (an answer
     already kept on the top page draws at once, without a flash), and goes with the new data, a failure or Default. */
  function siteLoad(name){
    clearTimeout(SF.lt);SF.lt=0;
    var n=root.querySelector('.mss-load');
    if(name==null){if(n)n.remove();return;}
    SF.lt=setTimeout(function(){
      SF.lt=0;if(!document.documentElement.contains(root))return;
      var v=root.querySelector('.mss-load');
      if(!v){v=document.createElement('div');v.className='mss-load';v.style.cssText='position:absolute;left:0;top:0;right:0;bottom:0;z-index:5;display:flex;align-items:center;justify-content:center;background:rgba(128,128,128,.28);border-radius:inherit;pointer-events:none';
        var p=document.createElement('span');p.style.cssText='max-width:90%;box-sizing:border-box;padding:5px 12px;border-radius:999px;background:#1F2233;color:#FFFFFF;font:600 12px/1.35 Roboto,"Segoe UI",Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 8px rgba(0,0,0,.25)';v.appendChild(p);root.appendChild(v);}
      v.firstChild.textContent='Loading '+(name||'the site')+'\u2026';
    },200);
  }
  function siteRestore(){
    siteLoad(null);siteNote('');
    if(SITE.shown)delete SITE.shown[root.id];
    if(!SF.on)return;
    var cs=siteComments();
    if(SF.orig&&cs.length===SF.orig.length)cs.forEach(function(c,i){c.nodeValue=SF.orig[i];});
    var had=SF.o0&&SF.tid;
    if(SF.o0)siteTarget(null);
    if(SDEV)siteDevBack();
    SF.on='';SF.sig='';SF.tid='';siteTitle(null);siteRedraw();
    if(had)plugBack();
  }
  function siteFill(tp,bodies){var k=0;return tp.map(function(x){var s=x.parts[0];x.urls.forEach(function(u,j){s+=bodies[k++]+x.parts[j+1];});return s;});}
  function siteShow(tp,bodies,sig,name,tgt){
    var cs=siteComments(), txt=siteFill(tp,bodies), np=tp.length-cs.length;
    /* PRTG's own plugins (the Gauge's dial) take their JSON out of the page when they start: the first templates are theirs */
    siteLoad(null);(SITE.shown||(SITE.shown={}))[root.id]=SITE.id;   /* the site this object last had data for, kept over PRTG's reloads */
    if(np<0||(np>0&&!tgt))return;
    if(!SF.orig)SF.orig=cs.map(function(c){return c.nodeValue;});
    cs.forEach(function(c,i){c.nodeValue=txt[np+i];});
    if(tgt)siteTarget(tgt);
    siteNote('');SF.on=SITE.id;SF.sig=sig;SF.tid=tgt?String(tgt.id):'';siteTitle(name);siteRedraw();
    if(tgt)plugStart(np>0?txt.slice(0,np):txt.slice(0,1));   /* the Gauge's ring keeps a copy of its dial's JSON: one template for both */
  }
  /* 2.22.0: the object's target while it shows the site's sensor: its objectid (which its drawing code reads), PRTG's state class,
     and the hidden lines PRTG filled for its own sensor (message, last check, interval); t null = back to its own */
  var STSUF={3:'g',4:'y',5:'r',14:'r',13:'o',10:'p',7:'b',8:'b',9:'b',11:'b',12:'b'};
  var HID=[['.tmsg,.eqs-msg','msg'],['.tlu-lc,.eqs-lc','lc'],['.eqs-iv','iv']];
  function siteTarget(t){
    if(!SF.o0){SF.o0={oid:root.getAttribute('objectid'),suf:(root.className.match(/(?:tlst-|map_objectstate_)sens(\w*)/)||[])[1],hid:{}};
      HID.forEach(function(h){[].forEach.call(root.querySelectorAll(h[0]),function(n,i){SF.o0.hid[h[1]+i]=n.innerHTML;});});}
    var o=SF.o0, oid=t?String(t.id):o.oid, suf=t?(STSUF[t.st]||'n'):o.suf;
    root.setAttribute('objectid',oid);
    [].forEach.call(root.querySelectorAll('[data-objectid]'),function(p){p.setAttribute('data-objectid',oid);});
    if(suf!=null)root.className=root.className.replace(/((?:tlst-|map_objectstate_)sens)\w*/g,'$1'+suf);
    /* 2.23.2: another sensor's lines as plain text; its own lines back as PRTG first filled them */
    HID.forEach(function(h){[].forEach.call(root.querySelectorAll(h[0]),function(n,i){if(t)n.textContent=t[h[1]]==null?'':String(t[h[1]]);else n.innerHTML=o.hid[h[1]+i]||'';});});
    delete root.__gfull;
  }
  /* 2.33.0 (owner): a Device picture follows the Site picker by a PRTG tag. PRTG cannot say which device in a site is "the firewall",
     so the picture carries a tag (its gear) and shows the site's device with that tag; of several, the one in the worst state, then
     by name. No such device: the grey picture with "No <tag> in <site>". The name, its tooltip and its link follow the device. */
  function siteDevTag(c){var m=/[^\s,;()]+/.exec(String((c&&c.stag)||''));return m?m[0].slice(0,40):'';}
  var DEVRANK={5:9,14:8,13:7,4:6,10:5,1:4,2:4,6:4,7:2,8:2,9:2,11:2,12:2,3:1};
  function siteDevUrl(id,tag){return '/api/table.json?content=devices&id='+encodeURIComponent(id)+'&columns=objid,device,status_raw&count=2500&filter_tags='+encodeURIComponent('@tag('+tag+')');}
  function siteDevFind(id,tag){return siteGet(siteDevUrl(id,tag)).then(siteDevPick);}
  function siteDevPick(b){
      var L=(JSON.parse(b||'{}').devices||[]).filter(function(x){return x&&x.objid!=null;}), best=null;
      L.forEach(function(x){var r=DEVRANK[x.status_raw]||3, n=siteText(x.device_raw!=null?x.device_raw:x.device);
        if(!best||r>best.r||(r===best.r&&n.localeCompare(best.name)<0))best={r:r,id:String(x.objid),st:x.status_raw,name:n};});
      if(best)best.n=L.length;
      return best;
  }
  function siteDevShow(t,name,tag){
    var a=root.querySelector('a.pst');
    siteLoad(null);(SITE.shown||(SITE.shown={}))[root.id]=SITE.id;
    if(!SF.dev0)SF.dev0={title:a&&a.getAttribute('title'),dot:a&&a.getAttribute('data-original-title'),href:a&&a.getAttribute('href'),cls:root.className};
    siteTarget(t?{id:t.id,st:t.st}:{id:'0',st:0});
    /* a device or a group (Root) gets PRTG's has... classes, several at once (hasgreen hasred): all of them give way to the one state class
       of the device shown (measured on the lab PRTG: Root's map_objectstate_hasred stayed and coloured an Up device red) */
    root.className=SF.dev0.cls.replace(/(^|\s)map_objectstate_\w+/g,'')+' map_objectstate_sens'+(t?(STSUF[t.st]||'x'):'x');
    if(a&&t){a.setAttribute('title',t.name);if(a.hasAttribute('data-original-title'))a.setAttribute('data-original-title',t.name);if(SF.dev0&&SF.dev0.href!=null)a.setAttribute('href','/device.htm?id='+encodeURIComponent(t.id));}
    siteNote('');SF.on=SITE.id;SF.tid=t?t.id:'0';SF.dtag=tag;SF.sig='dev|'+SITE.id+'|'+tag;siteTitle(null);siteRedraw();
    var b=root.querySelector('.pst-b');if(b){if(t)b.removeAttribute('data-none');else b.setAttribute('data-none','No '+tag+' in '+(name||'this site'));}
    root.setAttribute('data-mssdev',t?(t.n>1?t.n+' devices tagged '+tag+' in '+name+': the worst shows':'tagged '+tag):'none');
  }
  function siteDevBack(){
    var a=root.querySelector('a.pst'), d=SF.dev0, b=root.querySelector('.pst-b');
    if(a&&d)[['title',d.title],['data-original-title',d.dot],['href',d.href]].forEach(function(p){if(p[1]==null)a.removeAttribute(p[0]);else a.setAttribute(p[0],p[1]);});
    if(d&&d.cls!=null)root.className=d.cls;
    if(b)b.removeAttribute('data-none');root.removeAttribute('data-mssdev');SF.dtag='';
  }
  /* PRTG's own plugins started again with other JSON (as the Gauge does for its main channel) */
  function plugStart(txts){
    var pls=root.querySelectorAll('[class*="prtg-plugin"][data-plugin]'), W=window;
    if(!pls.length||!txts.length||!W._Prtg||!W._Prtg.initPlugins||!W.jQuery)return;
    [].forEach.call(pls,function(cur,i){
      var nu=document.createElement('div'), k;
      for(k=0;k< cur.attributes.length;k++)nu.setAttribute(cur.attributes[k].name,cur.attributes[k].value);
      nu.className='prtg-plugin';nu.appendChild(document.createComment(txts[Math.min(i,txts.length-1)]));
      cur.parentNode.replaceChild(nu,cur);try{W._Prtg.initPlugins(W.jQuery(nu.parentNode));}catch(e){}
    });
  }
  /* back to its own sensor: the plugins' JSON for it, read the same way */
  function plugBack(){
    if(!root.querySelector('[class*="prtg-plugin"][data-plugin]'))return;
    var tp=siteTemplates(siteCfg(),SF.o0.oid), n, urls=[];if(!tp)return;
    n=Math.max(1,tp.length-siteComments().length);tp=tp.slice(0,n);
    tp.forEach(function(x){urls=urls.concat(x.urls);});
    Promise.all(urls.map(siteGet)).then(function(b){if(!SF.tid)plugStart(siteFill(tp,b));},function(){});
  }
  /* the same sensor in the site: same name; of several, the one on a device of the same name, then PRTG's own order (priority) */
  var SCOLS='objid,sensor,device,priority,status_raw,message,lastcheck,interval';
  function siteMatch(site){
    var oid=SF.o0?SF.o0.oid:root.getAttribute('objectid');
    if(!/^\d+$/.test(oid||''))return Promise.resolve(null);
    return siteGetS('/api/table.json?content=sensors&columns=objid,sensor,device&filter_objid='+oid).then(function(b){
      var me=(JSON.parse(b).sensors||[])[0];
      if(!me)return {id:site,group:true};   /* not a sensor (a Graph on a group or device): the site itself */
      return siteGetS('/api/table.json?content=sensors&columns='+SCOLS+'&count=200&sortby=-priority&id='+site+'&filter_name='+encodeURIComponent(me.sensor_raw||me.sensor)).then(function(b2){
        var L=JSON.parse(b2).sensors||[], best=null;
        L.forEach(function(s){if(String(s.objid)===String(oid))best=s;});
        if(!best)L.forEach(function(s){if(!best&&s.device_raw===me.device_raw)best=s;});
        if(!best)best=L[0];
        if(!best)return {none:me.sensor_raw||me.sensor};
        return {id:String(best.objid),st:best.status_raw,msg:best.message_raw!=null?siteText(best.message_raw):siteText(best.message),lc:siteText(best.lastcheck),iv:siteText(best.interval_raw),name:(best.sensor_raw||'')+' \u00B7 '+(best.device_raw||''),n:L.length};
      });
    });
  }
  function siteRun(){
    if(!siteOk()||!document.documentElement.contains(root))return;
    var c=siteCfg(), id=siteId(), name=SITE.name, seq=++SF.seq;
    if(!id||c.site===false){siteRestore();return;}
    if(SDEV&&!siteDevTag(c)){siteRestore();return;}   /* no tag: always its own device */
    if(SF.on!==id&&(SITE.shown||{})[root.id]!==id)siteLoad(name);   /* PRTG's reload of the map: the same site as before, no label */
    if(SDEV){
      var tag=siteDevTag(c);
      var dk=siteDevUrl(id,tag), de=SITE.cache[dk];
      if(de&&de.body!=null)Promise.resolve(de.body).then(function(b){if(seq===SF.seq&&siteId()===id&&document.documentElement.contains(root))siteDevShow(siteDevPick(b),name,tag);});   /* 2.33.3: the last answer at once */
      siteDevFind(id,tag).then(function(t){
        if(seq!==SF.seq||siteId()!==id||!document.documentElement.contains(root))return;
        siteDevShow(t,name,tag);
      },function(e){siteFail(seq,'The devices of '+name+' could not be read from PRTG ('+String(e&&e.message||e)+'). This shows its own device.');});
      return;
    }
    siteMapTag().then(function(mt){
      if(seq!==SF.seq||siteId()!==id||!document.documentElement.contains(root))return;
      SF.mt=mt;
      if(SENS){
        siteMatch(id).then(function(t){
          if(seq!==SF.seq||siteId()!==id||!document.documentElement.contains(root))return;
          if(!t||t.none){siteRestore();siteNote(t?'No sensor called \u201C'+t.none+'\u201D in '+name+'. This shows its own sensor.':'');return;}
          siteRun2(c,id,t.group?{id:id,group:true}:t,t.group?name:t.name,seq);
        },function(e){siteFail(seq,'The sensors of '+name+' could not be read from PRTG ('+String(e&&e.message||e)+'). This shows its own sensor.');});
        return;
      }
      siteRun2(c,id,null,name,seq);
    });
  }
  /* 2.23.2: PRTG did not answer: back to the object's own data first (not the site shown before), then say why */
  function siteFail(seq,msg){
    if(seq!==SF.seq||!document.documentElement.contains(root))return;
    siteRestore();siteNote(msg);
  }
  function siteRun2(c,id,tgt,name,seq){
    var tid=tgt?String(tgt.id):id, tp, urls=[], sig, have, fresh;
    tp=siteTemplates(c,tid);if(!tp){siteLoad(null);return;}
    if(SF.mtMiss){siteFail(seq,'The map\u2019s tag filter could not be read from PRTG. This shows its own data.');return;}
    tp.forEach(function(x){urls=urls.concat(x.urls);});
    if(!urls.length&&!tgt){siteLoad(null);return;}
    sig=id+'|'+tid+'|'+urls.join('|');
    have=urls.map(function(u){var e=SITE.cache[u];return e&&e.body;});
    fresh=urls.every(function(u){var e=SITE.cache[u];return e&&e.body&&e.ok&&Date.now()-e.t<25000;});   /* 2.33.3: ok: the body is the answer to the last call, not the one before it */
    if(have.every(Boolean)&&(SF.sig!==sig||!fresh))siteShow(tp,have,sig,name,tgt);
    if(fresh&&SF.sig===sig)return;
    Promise.all(urls.map(siteGet)).then(function(b){
      if(seq!==SF.seq||siteId()!==id||!document.documentElement.contains(root))return;
      siteShow(tp,b,sig,name,tgt);
    },function(e){siteFail(seq,'The data of '+name+' could not be read from PRTG ('+String(e&&e.message||e)+'). This shows its own '+(tgt?'sensor':'group')+'.');});
  }
  /* a change in the object's own bar (another kind of count, a tag filter, Follow on or off) builds other calls */
  /* 2.33.3: an object PRTG has just drawn runs before the page is painted (a microtask after PRTG's own script); later changes after a timer */
  function siteSoon(){if(!SF.ran){SF.ran=true;Promise.resolve().then(siteRun);}else setTimeout(siteRun,0);}
  var kitApply0=kitApply;
  kitApply=function(m){
    kitApply0(m);
    if(SF.busy||!siteOk())return;
    var c=siteCfg();
    if(SF.on&&(c.site===false||!siteId())){setTimeout(siteRestore,0);return;}
    if(SDEV){var tg=siteDevTag(c);if(SF.on&&!tg){setTimeout(siteRestore,0);return;}if(siteId()&&c.site!==false&&tg&&tg!==SF.dtag)siteSoon();return;}
    if(siteId()&&c.site!==false){var tid=SENS?SF.tid:siteId();if(SENS&&!tid){siteSoon();return;}var tp=siteTemplates(c,tid), u=[];if(tp)tp.forEach(function(x){u=u.concat(x.urls);});if(tp&&siteId()+'|'+tid+'|'+u.join('|')!==SF.sig)siteSoon(0);}
  };
  if(siteOk()){
    SITE.subs=SITE.subs.filter(function(s){try{return s.r.isConnected;}catch(e){return false;}});
    SITE.subs.push({r:root,f:siteRun});
  }

  /* ---------- the sensors behind a number or a slice ---------- */
  var DRILL={up:[3],warning:[4],down:[5,14],ack:[13],unusual:[10],paused:[7,8,9,11,12],unknown:[1,2,6]};
  var DRILLWORD={up:'up',warning:'warning',down:'down',ack:'down (acknowledged)',unusual:'unusual',paused:'paused',unknown:'unknown',total:'sensors'};
  var DRILLCOL={up:'#B8C419',warning:'#F5C500',down:'#E30613',ack:'#E30613',unusual:'#F59C00',paused:'#477EC0',unknown:'#878787',total:'#878787'};
  function drillState(t){
    var s=t.closest&&t.closest('.stile'), p, l;
    if(s&&root.contains(s)){
      l=((s.querySelector('.sl')||{}).textContent||'').toLowerCase().replace(/^\s+/,'');
      if(/^up/.test(l))return 'up';if(/^warn/.test(l))return 'warning';if(/^down \(ack|^ack/.test(l))return 'ack';if(/^down/.test(l))return 'down';
      if(/^paus/.test(l))return 'paused';if(/^unus/.test(l))return 'unusual';if(/^unkn/.test(l))return 'unknown';if(/^total/.test(l))return 'total';
      return null;
    }
    p=t.closest&&t.closest('path');
    if(p&&root.contains(p)){var m=/(?:^|\s)c-(up|warning|down|ack|unusual|paused|unknown)(?:\s|$)/.exec(p.getAttribute('class')||'');return m?m[1]:null;}
    return null;
  }
  /* the same filters as the object's own count (its tags) */
  function drillTags(){
    var tp=siteTemplates(siteCfg(),'0'), out=[];SF.mtMiss=false;
    if(tp&&tp[0]&&tp[0].urls[0])tp[0].urls[0].replace(/[?&](filter_tags=[^&]*)/g,function(x,f){out.push(f);});
    return out;
  }
  /* 2.21.1: a click anywhere outside the sensor list, or Esc, closes it (owner's request). The handler is made in the top page's own
     realm, so it keeps working after PRTG replaced the map's page; it listens on the top page and on this page (the map may sit in
     its own frame, whose clicks the top page does not see) */
  function drillOut(){
    try{
      if(!TOPW.__mssDrillOut)TOPW.__mssDrillOut=new TOPW.Function('e',"var b=document.getElementById('mss-drill');if(!b)return;"+
        "if(e.type==='keydown'){if(e.key==='Escape')b.remove();return;}if(!b.contains(e.target))b.remove();");
      [TOPDOC,document].forEach(function(d){if(d.__mssOut)return;d.__mssOut=1;d.addEventListener('mousedown',TOPW.__mssDrillOut,true);d.addEventListener('keydown',TOPW.__mssDrillOut,true);});
    }catch(e){}
  }
  function drillOpen(st,at){
    var id=SF.on||root.getAttribute('objectid')||'', name=SF.on?SITE.name:'', D=TOPDOC, old=D.getElementById('mss-drill'), box, r, q, url;
    if(!/^-?\d+$/.test(id))return;
    if(old)old.remove();
    q='content=sensors&columns=objid,device,sensor,status,status_raw,lastvalue,message&count=100&sortby=device&id='+id+
      (DRILL[st]?DRILL[st].map(function(n){return '&filter_status='+n;}).join(''):'')+drillTags().map(function(f){return '&'+f;}).join('');
    box=D.createElement('div');box.id='mss-drill';
    box.style.cssText='position:fixed;z-index:2147483000;width:460px;max-width:calc(100vw - 16px);max-height:380px;display:flex;flex-direction:column;'+
      'background:#FFFFFF;color:#1F2937;border:1px solid #CBD5E1;border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,.25);font:13px/1.35 Roboto,"Segoe UI",Arial,sans-serif;';
    box.innerHTML='<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #E5E7EB">'+
      '<span style="width:10px;height:10px;border-radius:50%;background:'+DRILLCOL[st]+'"></span><b class="mss-dh" style="font-weight:500;flex:1">Reading the sensors…</b>'+
      '<a class="mss-da" target="_top" style="color:#0369A1;text-decoration:none;font-size:12px;display:none">Open in PRTG ↗</a>'+
      '<span title="Close" onclick="var b=document.getElementById(\'mss-drill\');if(b)b.remove();" style="cursor:pointer;font-size:18px;line-height:1;color:#6B7280;padding:0 2px">×</span></div>'+
      '<div class="mss-dl" style="overflow:auto;padding:2px 12px 8px"></div>';
    D.body.appendChild(box);
    /* 2.21.1: a click anywhere outside the list, or Esc, closes it (owner's request). Made in the top page's own realm, so it keeps
       working after PRTG replaced the map's page */
    drillOut();
    r=topRect(at);
    var bw=box.offsetWidth, vw=D.documentElement.clientWidth, vh=D.documentElement.clientHeight, x=Math.min(Math.max(8,r.left),vw-bw-8), y=r.bottom+6;
    if(y+box.offsetHeight>vh-8)y=Math.max(8,r.top-box.offsetHeight-6);
    box.style.left=x+'px';box.style.top=y+'px';
    url='/sensors.htm?id='+id+(DRILL[st]?DRILL[st].map(function(n){return '&filter_status='+n;}).join(''):'');
    TOPW.fetch('/api/table.json?'+q,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}}).then(function(res){if(!res.ok)throw new Error('PRTG answered '+res.status);return res.json();}).then(function(j){
      var L=(j&&j.sensors)||[], n=(j&&j.treesize)||L.length, h=box.querySelector('.mss-dh'), a=box.querySelector('.mss-da'), list=box.querySelector('.mss-dl');
      if(!h)return;
      h.textContent=n+' '+(n===1&&st==='total'?'sensor':DRILLWORD[st])+(name?' in '+name:'');
      a.href=url;a.style.display='';
      if(!L.length){list.innerHTML='<div style="padding:10px 0;color:#6B7280">No sensors in this state right now.</div>';return;}
      list.innerHTML=L.map(function(s){
        var k=stateOfRaw(s.status_raw), lv=String(s.lastvalue||'').replace(/<[^>]*>/g,'').replace(/^\s+|\s+$/g,''), ms=String(s.message_raw||'').replace(/<[^>]*>/g,'').replace(/^\s+|\s+$/g,'');
        if(!lv||lv==='-')lv=ms;   /* a down sensor usually has no value: PRTG's message says why */
        return '<a href="/sensor.htm?id='+esc(s.objid)+'" target="_top" title="'+esc(ms)+'" style="display:grid;grid-template-columns:10px minmax(0,1fr) minmax(0,1.2fr) minmax(0,.8fr);gap:8px;align-items:center;padding:6px 0;border-top:1px solid #F1F5F9;color:inherit;text-decoration:none">'+
          '<span style="width:8px;height:8px;border-radius:50%;background:'+DRILLCOL[k]+'"></span>'+
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#475569">'+esc(s.device||'')+'</span>'+
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(s.sensor||'')+'</span>'+
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;color:#475569">'+esc(lv)+'</span></a>';
      }).join('')+(n>L.length?'<div style="padding:6px 0;color:#6B7280">and '+(n-L.length)+' more: Open in PRTG</div>':'');
    }).catch(function(e){var h=box.querySelector('.mss-dh');if(h)h.textContent='The sensors could not be read from PRTG ('+String(e&&e.message||e)+').';});
  }
  function stateOfRaw(v){var n=parseInt(v,10), k;for(k in DRILL)if(DRILL[k].indexOf(n)>-1)return k;return 'unknown';}
  if(siteOk()&&DRILLON){
    root.addEventListener('click',function(e){
      var st=drillState(e.target);if(!st||e.target.closest('.mst-gear'))return;
      if(root.classList.contains('mst-open'))return;   /* while its bar is open, a click picks a colour */
      e.preventDefault();e.stopPropagation();drillOpen(st,e.target.closest('.stile')||e.target);
    });
    root.classList.add('mss-drillable');drillOut();
    if(!document.getElementById('mss-drill-css')){
      var dcs=document.createElement('style');dcs.id='mss-drill-css';
      dcs.textContent='.mss-drillable .stile,.mss-drillable path[class*="c-"]{cursor:pointer}.mss-drillable .stile:hover{filter:brightness(1.06)}';
      document.head.appendChild(dcs);
    }
  }
