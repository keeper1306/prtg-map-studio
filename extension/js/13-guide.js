/* 3.1.0: Step by step (the owner's request, 2026-12-10): a guided way to build a map, the first choice on the Start your map card.
   A few questions (what the map is for, what it shows, the screen, the look, the objects, a title and extras), then the answers
   become a template of their own (DASHAPI.applyGuided): one Undo step, the map's look, a title banner, and Publish offers a new map
   in the chosen size. The objects and how they find their sensors are those of "Choose what to monitor" (WANTAPI, 10-dashtabs.js).
   The last screen says that the objects can also be changed in PRTG's View Map with their gear. Nothing here changes an object file. */
(function(){
try{
  if(!window.DASHAPI||!DASHAPI.applyGuided||!window.WANTAPI)return;
  var MAXOBJ=12;
  var PURPOSES=[
    {k:'wall',n:'A wall screen',d:'For the operations team: big, dark and readable from across the room',look:'Dashboard dark',topics:['avail','alarms'],title:'Network status'},
    {k:'site',n:'One site or building',d:'Its devices, links and alarms on one page',look:'Dashboard light',topics:['net','avail'],title:''},
    {k:'servers',n:'Servers and applications',d:'Load, memory, free disk space and response times',look:'Dashboard light',topics:['server','web'],title:'Servers and applications'},
    {k:'plant',n:'A plant or process',d:'Machines, tanks, rooms and their alarms',look:'Dashboard dark',topics:['ot','alarms'],title:'Plant overview'},
    {k:'mgmt',n:'A summary for managers',d:'A few numbers and clear colours, little detail',look:'Dashboard light',topics:['avail','cap'],title:'IT summary'},
    {k:'other',n:'Something else',d:'Nothing chosen for you: pick the topics yourself',look:'Dashboard light',topics:[],title:''}];
  var SIZES=[{k:'tv',n:'Wall TV or big screen',w:1920,h:1080},{k:'desk',n:'Desktop screen',w:1600,h:900},{k:'laptop',n:'Laptop',w:1366,h:768}];
  var STEPS=[['purpose','Purpose'],['where','What to show'],['screen','Screen'],['look','Look'],['objects','Objects'],['extras','Title and extras'],['done','Done']];
  var ROOT={id:0,name:'All of PRTG',type:'group',up:[],root:true};
  var A=null, step=0, tree=null, treeErr='', busy=false, dlg=null, built=null;

  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
  function pst(){return window.PRTGSTATE||{connected:false,map:false};}
  function purpose(){return PURPOSES.filter(function(p){return p.k===A.purpose;})[0]||null;}
  function topicOf(k){return WANTAPI.W.filter(function(w){return w.k===k;})[0]||null;}
  function canvasSize(){var z=DASHAPI.size?DASHAPI.size():null;return z&&z.w?z:{w:1920,h:1080};}
  function fresh(){return {purpose:null,where:ROOT,size:null,look:null,topics:[],off:{},touched:{},res:null,title:null,sub:'',dir:false,site:false};}
  /* 3.2.1 (ChatGPT's check of 3.1.0): the purpose's defaults are settled in one place, so Build it now from any step and the full
     path give the same look and size (the shortcut left the look empty: Done said look \u201Cnull\u201D) */
  function defaults(){var p=purpose();if(!A.look)A.look=(p&&p.look)||'Dashboard light';if(!A.size)A.size=pst().map?'map':'tv';}
  function scopeName(){return A.where.root?'all of PRTG':A.where.name;}
  function oneDevice(){return !A.where.root&&(A.where.type==='device'||A.where.type==='sensor');}

  /* the suggestions of the chosen topics, each once (two topics may suggest the same object) */
  function suggestions(){
    var seen={}, out=[];
    A.topics.forEach(function(k){var w=topicOf(k);if(!w)return;w.s.forEach(function(s){
      var key=s.t+'|'+s.d;if(seen[key])return;seen[key]=1;
      if(oneDevice()&&s.cfg&&s.cfg.show==='devices')return;   /* 3.2.1: \u201CEvery device as a tile\u201D on one device has no devices to show */
      if(WANTAPI.tplT(s.t))out.push({key:key,s:s});
    });});
    return out;
  }
  /* 3.2.1: what each suggestion will show, found before building and shown in the Objects step: its sensor under the chosen group or
     device, or nothing. With a group or device chosen, one that finds nothing is unticked (it would show a stand-in sensor's numbers
     under its own title, e.g. Health under Response time); ticking it again keeps it, on a stand-in sensor to replace later. */
  function resolve(){
    var S=suggestions(), p=A.where.root?null:A.where, key=String(A.where.id)+'|'+S.map(function(x){return x.key;}).join('/'), cache={used:{}};
    if(A.res&&A.res.key===key)return A.res.p;
    var r={key:key,map:{},done:false};
    r.p=Promise.all(S.map(function(x){return WANTAPI.targetFor(x.s,p,cache).catch(function(){return null;});})).then(function(tgs){
      S.forEach(function(x,i){
        var tg=tgs[i];if(!tg&&x.s.need!=='s'&&!p)tg={id:0,name:'Root',dflt:true};
        r.map[x.key]=tg||null;
        if(!tg&&p&&!A.touched[x.key])A.off[x.key]=1;
      });
      r.done=true;return r.map;
    });
    A.res=r;return r.p;
  }
  function resText(x){
    var r=A.res, tg, p=A.where.root?null:A.where;
    if(!r||!r.done)return 'Looking for its sensor\u2026';
    tg=r.map[x.key];
    if(tg)return String(tg.id)==='0'?'Shows all of PRTG':('Shows \u201C'+tg.name+'\u201D');
    if(x.s.need==='s')return p?('No matching sensor under \u201C'+p.name+'\u201D. Ticked, it starts on a stand-in sensor that you replace on the canvas.'):'Starts on a stand-in sensor: choose its sensor on the canvas afterwards.';
    return 'Nothing under \u201C'+(p?p.name:'')+'\u201D it can show.';
  }
  function chosen(){return suggestions().filter(function(x){return !A.off[x.key];}).slice(0,MAXOBJ);}
  function titleOf(){if(A.title!=null)return A.title;var p=purpose();return (p&&p.title)||(!A.where.root?A.where.name:'');}

  /* one choice of a group: role radio, arrow keys move within the group */
  function radios(box,list,cur,pick,draw){
    box.setAttribute('role','radiogroup');
    var bs=list.map(function(o,i){
      var b=draw(o);b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',cur===o.k?'true':'false');
      b.tabIndex=(cur===o.k||(cur==null&&i===0))?0:-1;
      b.addEventListener('click',function(){pick(o);});
      b.addEventListener('keydown',function(e){
        var d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();
        var j=(i+d+list.length)%list.length;pick(list[j]);setTimeout(function(){var n=box.querySelectorAll('[role=radio]')[j];if(n)n.focus();},0);
      });
      box.appendChild(b);return b;
    });
    return bs;
  }
  function card(o){var b=el('button','gd-c');b.appendChild(el('b',null,o.n));if(o.d)b.appendChild(el('span',null,o.d));return b;}

  /* ---------- the steps ---------- */
  var DRAW={
    purpose:function(body){
      var g=el('div','gd-ch');g.setAttribute('aria-label','What is this map for?');body.appendChild(g);
      radios(g,PURPOSES,A.purpose,function(o){
        if(A.purpose!==o.k){A.purpose=o.k;A.look=null;A.topics=o.topics.slice();A.off={};A.title=null;}
        render();
      },card);
    },
    where:function(body){
      if(!pst().connected){
        var n=el('p','gd-note','Map Studio is not connected to PRTG, so there is nothing to pick yet. The map will show all of PRTG, and objects that need one sensor start on a stand-in you choose later. To pick a group or device now, close the guide, connect in step 1 (Map) and open it again.');
        body.appendChild(n);return;
      }
      var sel=el('p','gd-sel');sel.setAttribute('aria-live','polite');body.appendChild(sel);   /* 3.2.1: the choice stays in sight while a search hides its row */
      function selDraw(){sel.textContent='';sel.appendChild(document.createTextNode('Selected: '));sel.appendChild(el('b',null,A.where.root?'All of PRTG':A.where.name));if(!A.where.root)sel.appendChild(document.createTextNode(' ('+A.where.type+(A.where.path?', '+A.where.path:'')+')'));}
      selDraw();
      var q=el('input','gd-q');q.type='text';q.placeholder='Search a group, device or probe';q.setAttribute('aria-label','Search a group, device or probe');
      var list=el('div','gd-tree');list.setAttribute('role','radiogroup');list.setAttribute('aria-label','What the map shows');
      body.appendChild(q);body.appendChild(list);
      function row(n,sub,ty){
        var r=el('label','gd-row'), i=el('input');i.type='radio';i.name='gdwhere';i.checked=(A.where.id===n.id);
        i.addEventListener('change',function(){A.where=n;A.res=null;A.off={};A.touched={};if(A.title!=null&&A.purpose==='site')A.title=null;selDraw();foot();});
        var t=el('span');t.appendChild(document.createTextNode(n.root?'All of PRTG':n.name));if(sub)t.appendChild(el('small',null,sub));
        r.appendChild(i);r.appendChild(t);if(ty)r.appendChild(el('span','gd-ty',ty));list.appendChild(r);
      }
      function fill(){
        list.innerHTML='';
        var words=q.value.toLowerCase().split(/\s+/).filter(Boolean), k=0;
        if(!words.length)row(ROOT,'Every probe, group and device','');
        (tree||[]).forEach(function(n){
          if(n.id===0||k>=300)return;
          var hay=(n.name+' '+n.path).toLowerCase();
          if(!words.every(function(w){return hay.indexOf(w)>=0;}))return;
          k++;row(n,n.path,n.type);
        });
        if(tree&&!k&&words.length)list.appendChild(el('p','gd-note','Nothing matches. Try another word.'));
      }
      q.addEventListener('input',fill);
      if(tree){fill();return;}
      list.appendChild(el('p','gd-note',treeErr||'Loading the device tree…'));
      if(treeErr)return;
      PUSHAPI.treeList().then(function(L){
        if(!L){treeErr='The device tree could not be loaded. The map will show all of PRTG.';}
        else tree=L.sort(function(a,b){return (a.path+' '+a.name).localeCompare(b.path+' '+b.name);});
        if(STEPS[step][0]==='where')render();
      },function(){treeErr='The device tree could not be loaded. The map will show all of PRTG.';if(STEPS[step][0]==='where')render();});
    },
    screen:function(body){
      var z=canvasSize(), list=SIZES.slice(), om=(window.PUSHAPI&&PUSHAPI.destination)?PUSHAPI.destination().open:'';
      if(pst().map)list.unshift({k:'map',n:'The open map'+(om?', \u201C'+om+'\u201D':''),w:z.w,h:z.h,d:z.w+' × '+z.h+' pixels. Publish adds the objects to it.'});
      list.forEach(function(o){if(!o.d)o.d=o.w+' × '+o.h+' pixels. Publish makes a new map.';});
      defaults();
      var g=el('div','gd-ch');g.setAttribute('aria-label','Where will the map be shown?');body.appendChild(g);
      radios(g,list,A.size,function(o){A.size=o.k;render();},card);
      body.appendChild(el('p','gd-note',pst().map?'The open map keeps its size and gets the objects; any other choice makes a new map in that size when you publish.':'Publish makes a new map in this size.'));
    },
    look:function(body){
      var L=DASHAPI.mapLooks();
      defaults();
      var g=el('div','gd-looks');g.setAttribute('aria-label','The look of the map');body.appendChild(g);
      radios(g,L.map(function(x){return {k:x.name,n:x.name,thumb:x.thumb};}),A.look,function(o){A.look=o.k;render();},function(o){
        var b=el('button','gd-lk');b.innerHTML=o.thumb;b.appendChild(el('span',null,o.n));return b;});
      setTimeout(function(){var on=g.querySelector('[aria-checked="true"]');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest'});},0);
      body.appendChild(el('p','gd-note','You can change it later for the whole map with Look, in the bar on the right of the canvas.'));
    },
    objects:function(body){
      var tp=el('div','gd-topics');tp.setAttribute('aria-label','Topics');body.appendChild(tp);
      WANTAPI.W.forEach(function(w){
        var b=el('button','gd-t',w.n);b.type='button';b.title=w.sc;b.setAttribute('aria-pressed',A.topics.indexOf(w.k)>=0?'true':'false');
        b.addEventListener('click',function(){var i=A.topics.indexOf(w.k);if(i>=0)A.topics.splice(i,1);else A.topics.push(w.k);render();var n=dlg.querySelector('.gd-t[data-k="'+w.k+'"]');if(n)n.focus();});
        b.setAttribute('data-k',w.k);tp.appendChild(b);
      });
      var S=suggestions();
      if(!S.length){body.appendChild(el('p','gd-note','Choose one or more topics above. Each suggests objects already set up for it.'));return;}
      var box=el('div','gd-sugs');box.setAttribute('role','group');box.setAttribute('aria-label','Objects on the map');body.appendChild(box);
      S.forEach(function(x){
        var r=el('label','gd-row'), i=el('input'), T=WANTAPI.tplT(x.s.t), t=el('span');i.type='checkbox';i.checked=!A.off[x.key];
        i.addEventListener('change',function(){A.touched[x.key]=1;if(i.checked)delete A.off[x.key];else A.off[x.key]=1;count();});
        t.appendChild(document.createTextNode(T?T.title:x.s.t));t.appendChild(el('small',null,x.s.d));
        var rs=el('small','gd-res'+((A.res&&A.res.done&&!A.res.map[x.key])?' miss':''),resText(x));t.appendChild(rs);
        r.appendChild(i);r.appendChild(t);box.appendChild(r);
      });
      var c=el('p','gd-note');c.setAttribute('aria-live','polite');body.appendChild(c);
      function count(){
        var n=S.filter(function(x){return !A.off[x.key];}).length;
        c.textContent=n>MAXOBJ?(n+' ticked: only the first '+MAXOBJ+' fit on the map. Untick some, or add more later.'):(n?(n+(n===1?' object':' objects')+'. Map Studio arranges them in a grid; you can move and resize them afterwards.'):'Tick at least one object.');
        foot();
      }
      count();
      if(!(A.res&&A.res.done))resolve().then(function(){if(STEPS[step][0]==='objects')render();});
    },
    extras:function(body){
      var f=el('div','gd-field'), l=el('label',null,'Title at the top (blank = no title)'), i=el('input');i.type='text';i.id='gdtitle';l.htmlFor='gdtitle';i.value=titleOf();i.spellcheck=false;
      i.addEventListener('input',function(){A.title=i.value;});f.appendChild(l);f.appendChild(i);body.appendChild(f);
      var f2=el('div','gd-field'), l2=el('label',null,'A line under the title (optional)'), i2=el('input');i2.type='text';i2.id='gdsub';l2.htmlFor='gdsub';i2.value=A.sub;i2.spellcheck=false;
      i2.addEventListener('input',function(){A.sub=i2.value;});f2.appendChild(l2);f2.appendChild(i2);body.appendChild(f2);
      function chk(key,t,s){var r=el('label','gd-chk'), c=el('input'), x=el('span');c.type='checkbox';c.checked=!!A[key];c.addEventListener('change',function(){A[key]=c.checked;});
        x.appendChild(document.createTextNode(t));x.appendChild(el('small',null,s));r.appendChild(c);r.appendChild(x);body.appendChild(r);}
      chk('dir','Links to your other maps','A tab bar along the top with every map in PRTG (the Map directory). New maps appear in it by themselves.');
      chk('site','A site picker on the left','For several sites: the counts, charts and lists follow the site chosen in it, so one map shows any site.');
    },
    done:function(body){
      var p=purpose(), z=sizeOf(), ul=el('ul','gd-sum'), parts=[], total=built.total, d=(window.PUSHAPI&&PUSHAPI.destination)?PUSHAPI.destination():null;
      /* 3.2.1: the same count as Review (the background is an item too), in parts */
      parts.push(built.objs+(built.objs===1?' monitoring object':' monitoring objects'));
      if(built.title)parts.push('the title');if(A.dir)parts.push('the map tabs');if(A.site)parts.push('the site picker');if(built.bg)parts.push('the background');
      [p?p.n:'',(A.where.root?'Shows all of PRTG':'Shows '+A.where.name),z.w+' × '+z.h+' pixels, look \u201C'+A.look+'\u201D',
        (parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0])+': '+total+(total===1?' item':' items'),
        built.std?(built.std+(built.std===1?' object is':' objects are')+' on a stand-in sensor until you choose one (the Templates panel lists them: click one, then its sensor in the device tree)'):'']
        .filter(Boolean).forEach(function(t){ul.appendChild(el('li',null,t));});
      body.appendChild(ul);
      /* 3.2.1: where Publish will put it, said before leaving the guide */
      if(d&&pst().connected){
        var dt=el('p','gd-dest');
        dt.textContent=d.isNew?('Publish will make a new map, \u201C'+d.name+'\u201D, at '+z.w+' × '+z.h+' pixels, and add these '+total+' items to it.'):
          (d.name?('Publish will add these '+total+' items to the map \u201C'+d.name+'\u201D.'):'');
        if(dt.textContent){dt.appendChild(el('small',null,'Review and publish opens the list of everything it adds or removes; nothing is written to PRTG until you press Publish there.'));body.appendChild(dt);}
      }
      body.appendChild(el('p','gd-p','Move, resize or change anything on the canvas. Undo takes the whole map back in one step.'));
      var vm=el('div','gd-vm');vm.style.marginTop='12px';
      vm.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>';
      var t=el('div');t.appendChild(el('b',null,'You can keep adjusting it in PRTG too'));
      t.appendChild(document.createTextNode('After you publish, open the map in PRTG’s View Map. Point at an object and click its gear to change what it shows and how it looks. Changes are saved straight to PRTG, for everyone.'));
      t.appendChild(el('small',null,'To add, remove or move objects, come back to Map Studio.'));
      vm.appendChild(t);body.appendChild(vm);
    }
  };
  var HEAD={
    purpose:['What is this map for?','Your answer picks a sensible look, objects and title. You can change everything later.'],
    where:['What should it show?','Pick a group or device, or keep all of PRTG. Objects that need a sensor look for a matching one under it.'],
    screen:['Where will it be shown?','This sets the size of the map.'],
    look:['Choose a look','Colours for the background, the title and every object.'],
    objects:['What goes on it?','Topics suggest objects already set up. Untick what you don’t want.'],
    extras:['A title, and extras','Last step before Map Studio builds the map.'],
    done:['Your map is on the canvas','']};

  function sizeOf(){
    var z=canvasSize();
    if(A.size==='map')return z;
    var s=SIZES.filter(function(x){return x.k===A.size;})[0];
    return s?{w:s.w,h:s.h}:{w:1920,h:1080};
  }
  function canNext(){
    var k=STEPS[step][0];
    if(k==='purpose')return !!A.purpose;
    if(k==='objects')return chosen().length>0;
    return true;
  }

  /* ---------- building: the answers as a template, cells on its 24 x 14 grid ---------- */
  function split(total,k){var a=[], b=Math.floor(total/k), r=total-b*k, i;for(i=0;i<k;i++)a.push(b+(i<r?1:0));return a;}
  function grid(n,x0,y0){
    var shape=[[1,1],[2,1],[3,1],[2,2],[3,2],[3,2],[4,2],[4,2],[3,3],[4,3],[4,3],[4,3]][n-1], cols=shape[0], rows=shape[1], out=[], hs=split(14-y0,rows), y=y0, r, c, x, ws, inRow;
    for(r=0;r<rows&&out.length<n;r++){
      inRow=Math.min(cols,n-out.length);ws=split(24-x0,inRow);x=x0;
      for(c=0;c<inRow;c++){out.push([x,y,ws[c],hs[r]]);x+=ws[c];}
      y+=hs[r];
    }
    return out;
  }
  function build(){
    if(busy)return;
    var p=A.where.root?null:A.where, title=String(titleOf()||'').trim();
    defaults();
    busy=true;foot();setMsg('Finding the sensors…');
    var run=A;   /* 3.2.2 (Gemini): closing the guide while it searches cancels the build */
    resolve().then(function(map){
      busy=false;setMsg('');
      if(run!==A||!dlg||!dlg.open)return;
      var list=chosen(), tgs=list.map(function(x){return map[x.key]||null;});
      if(!list.length){step=STEPS.map(function(s){return s[0];}).indexOf('objects');render();return;}   /* nothing left that can show data: say so in the Objects step */
      var slots=[], targets=[], y0=0, x0=0, cells, std=0;
      if(title){slots.push({t:'text',cell:[0,0,24,1],cfg:{kind:'plain',txt:title,sub:String(A.sub||'').trim(),size:26,upper:true}});targets.push(null);y0=1;}
      if(A.dir){slots.push({t:'mapdir',cell:[0,y0,24,1],cfg:{style:'tabs',title:''}});targets.push(null);y0++;}
      if(A.site){slots.push({t:'site',cell:[0,y0,5,14-y0],label:'Sites and groups (picks the site the others show)',cfg:{style:'index',label:'Sites and groups',src:'top'}});targets.push(null);x0=5;}
      cells=grid(list.length,x0,y0);
      list.forEach(function(x,i){
        var s=x.s, tg=tgs[i];
        if(!tg&&s.need!=='s'&&!p)tg={id:0,name:'Root',dflt:true};   /* counts and lists show all of PRTG until a group is chosen, as in the templates */
        if(!tg)std++;
        slots.push({t:s.t,cell:cells[i],label:s.d.replace(/\s*\([^)]*\)$/,'')+(s.need==='s'?' (a sensor)':' (a probe, group or device)'),cfg:JSON.parse(JSON.stringify(s.cfg||{}))});
        targets.push(tg);
      });
      var T={name:title||((purpose()||{}).n)||'New map',look:A.look||'Dashboard light',slots:slots};
      var r=DASHAPI.applyGuided(T,{size:sizeOf(),open:A.size==='map'&&pst().map,targets:targets,toast:'Built by the guide: '+list.length+(list.length===1?' object':' objects')+' in the look “'+T.look+'”.'});
      if(!r)return;   /* the canvas had something on it and the owner said no */
      var total=(DASHAPI.pushItems?DASHAPI.pushItems().length:slots.length);
      var nmiss=(r.miss||[]).length;   /* 3.2.2: objects that were not added (not installed) are not counted */
      built={made:slots.length-nmiss,std:std,objs:list.length-nmiss,title:!!title,total:total,bg:Math.max(0,total-slots.length)};
      step=STEPS.length-1;render();
    },function(){busy=false;setMsg('');foot();});
  }

  /* ---------- the window ---------- */
  function setMsg(t){var m=dlg&&dlg.querySelector('.gd-msg');if(m)m.textContent=t||'';}
  function foot(){
    if(!dlg)return;
    var k=STEPS[step][0], f=dlg.querySelector('.gd-foot');f.innerHTML='';
    function btn(txt,cls,fn,dis){var b=el('button',cls,txt);b.type='button';b.disabled=!!dis;b.addEventListener('click',fn);f.appendChild(b);return b;}
    if(k==='done'){
      btn('Keep editing here','btn ghost',close);
      f.appendChild(el('span','gd-sp'));
      var go=pst().connected, lab=   /* 3.2.2 (Gemini): connected with no map open, Publish makes the new map */go?'Review and publish\u2026':(pst().connected?'Choose a map in step 1, then publish':'Connect to PRTG to publish');
      btn(lab,'btn',function(){
        close();try{document.dispatchEvent(new CustomEvent('gotodashtab',{detail:go?'pub':'map'}));}catch(e){}
        /* 3.2.1: straight to Review (it lists, it writes nothing); Publish stays its own button there */
        if(go)setTimeout(function(){var r=document.getElementById('pushreview');if(r&&!r.disabled)r.click();},250);
      });
      return;
    }
    if(step>0)btn('Back','btn ghost',function(){step--;render();},busy);
    var m=el('span','gd-msg gd-sp');m.setAttribute('aria-live','polite');f.appendChild(m);
    if(k!=='purpose'&&k!=='extras')btn(k==='where'?('Build for '+(A.where.root?'all of PRTG':'\u201C'+A.where.name+'\u201D')+' now'):'Build it now','btn ghost',build,busy||!chosen().length);
    if(k==='extras')btn('Build the map','btn',build,busy||!chosen().length);
    else btn('Next','btn',function(){if(!canNext())return;step++;render();},busy||!canNext());
  }
  function render(){
    var k=STEPS[step][0], top=dlg.querySelector('.gd-top'), body=dlg.querySelector('.gd-body'), ol=top.querySelector('.gd-steps');
    ol.innerHTML='';
    STEPS.forEach(function(s,i){var li=el('li',i===step?'on':(i<step?'done':''),(i<STEPS.length-1?(i+1)+' ':'')+s[1]);if(i===step)li.setAttribute('aria-current','step');ol.appendChild(li);});
    top.querySelector('.gd-k').textContent=k==='done'?'Guided map builder · done':'Guided map builder · step '+(step+1)+' of '+(STEPS.length-1);
    top.querySelector('h2').textContent=HEAD[k][0];
    var p=top.querySelector('.gd-p');p.textContent=HEAD[k][1];p.hidden=!HEAD[k][1];
    var had=dlg.contains(document.activeElement)&&body.contains(document.activeElement);
    body.innerHTML='';DRAW[k](body);body.scrollTop=0;
    foot();
    if(!had){var first=body.querySelector('[role=radio][tabindex="0"],input,button')||dlg.querySelector('.gd-foot .btn:last-child');if(first)try{first.focus();}catch(e){}}
  }
  function close(){if(dlg&&dlg.open)dlg.close();}
  function make(){
    dlg=document.createElement('dialog');dlg.id='msguide';dlg.setAttribute('aria-labelledby','gdh');
    dlg.innerHTML='<div class="gd-wrap"><div class="gd-top"><button type="button" class="gd-x" aria-label="Close the guide">×</button><ol class="gd-steps" aria-label="Steps"></ol>'+
      '<div class="gd-k"></div><h2 id="gdh"></h2><p class="gd-p"></p></div><div class="gd-body"></div><div class="gd-foot"></div></div>';
    dlg.querySelector('.gd-x').addEventListener('click',close);
    ['mousedown','dblclick','keydown'].forEach(function(n){dlg.addEventListener(n,function(e){e.stopPropagation();});});   /* the canvas's own keys (Delete, arrows, Ctrl+Z) stay out of the guide */
    document.body.appendChild(dlg);
  }
  document.addEventListener('openguide',function(){
    if(!dlg)make();
    A=fresh();step=0;built=null;busy=false;
    tree=null;treeErr='';   /* 3.2.2 (Gemini): read again each time, so another server or a changed tree never shows an old list */
    render();
    if(!dlg.open)dlg.showModal();
    render();
  });
  window.GUIDEAPI={open:function(){document.dispatchEvent(new CustomEvent('openguide'));},close:close,state:function(){return A;}};
}catch(err){if(window.console)console.error('guide module',err);}
})();
