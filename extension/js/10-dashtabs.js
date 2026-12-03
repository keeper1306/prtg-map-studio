
/* @region: dashtabs -- the Dashboard tab's sections are regrouped into four tabs (names and grouping in config, dashTabs). Nothing inside a section changes. */
(function dashTabs(){
try{
  var dp=document.getElementById('dashpanel'), mb=document.getElementById('modebar'), eb=document.getElementById('editbar');
  if(!dp||!mb)return;
  var DT=CFG.dashTabs, MAP={}, FOLD={}, FOLDOPEN={}, DTABS=DT.tabs.map(function(t){MAP[t.id]=t.sections;return [t.id,t.icon,t.label];});
  DT.fold.forEach(function(n){FOLD[n]=1;});
  DT.foldOpen.forEach(function(n){FOLDOPEN[n]=1;});
  var bars={}, panes={}, btns={}, cur=DT.start;
  [].forEach.call(dp.querySelectorAll(':scope > .secfs'),function(fs){var t=fs.querySelector(':scope > .advbar .sectitle');if(t)bars[t.textContent]=fs;});
  DTABS.forEach(function(t){
    var d=document.createElement('div');d.className='dpane'+(t[0]===cur?' on':'');d.id='dpane-'+t[0];
    MAP[t[0]].forEach(function(title){var fs=bars[title];if(!fs)return;if(!FOLD[title]&&!FOLDOPEN[title])fs.classList.add('flat');d.appendChild(fs);if(FOLDOPEN[title]){var ob=fs.querySelector(':scope > .advbar');if(ob&&ob.getAttribute('aria-expanded')!=='true')ob.click();}});
    dp.appendChild(d);panes[t[0]]=d;
  });
  /* the Design step's tools sit under the header: keep their sticky offset equal to the header's height, and keep the map
     background settings (opened from the Background tool) out of that fixed block, with the settings that scroll */
  (function(){
    var setH=function(){document.documentElement.style.setProperty('--mbh',(mb.offsetHeight||0)+'px');};
    setH();try{new ResizeObserver(setH).observe(mb);}catch(e){window.addEventListener('resize',setH);}
    /* and the tools' own height, for what sticks under them (the Native PRTG Objects category buttons) */
    var tools=document.querySelector('#dpane-add > .secfs');
    var setT=function(){var hh=tools?tools.getBoundingClientRect().height:0;if(hh>0)document.documentElement.style.setProperty('--tbh',Math.round(hh)+'px');};
    if(tools){setT();try{new ResizeObserver(setT).observe(tools);}catch(e){}}
    /* the category buttons stay pinned only while header, tools and buttons together leave at least 40% of the panel to scroll */
    var pnl=document.getElementById('panel');
    var chipStick=function(){
      var c=document.getElementById('objchips');if(!c||!pnl)return;
      var need=(mb.offsetHeight||0)+(tools?tools.getBoundingClientRect().height:0)+c.offsetHeight;
      c.classList.toggle('nostick',need>pnl.clientHeight*0.6);
    };
    try{var ro=new ResizeObserver(chipStick);ro.observe(mb);if(tools)ro.observe(tools);if(pnl)ro.observe(pnl);var oc=document.getElementById('objchips');if(oc)ro.observe(oc);}catch(e){window.addEventListener('resize',chipStick);}
    var bgp=document.getElementById('bgpanel'), bfs=bgp&&bgp.closest('fieldset');
    if(bgp&&bfs&&bfs.parentNode){var hold=document.createElement('div');hold.className='bghold';hold.appendChild(bgp);bfs.parentNode.insertBefore(hold,bfs.nextSibling);}
    /* PRTG's device tree (1.22.0: out of PRTG Server Objects; 1.22.1: in its own column right of the canvas, shown in the Design step,
       folded away and back with the Devices button on the right-hand bar, remembered in this browser): select an object on the
       canvas and click an entry, or drag an entry onto an object */
    var tgb=document.getElementById('tgtbox'), col=document.getElementById('dtree'), tbtn=document.getElementById('dtreebtn'), TKEY='prtgMapTool.treeFolded';
    if(tgb&&col){col.insertBefore(tgb,document.getElementById('dtreeoff'));}
    function treeFold(on,save){
      if(!col)return;
      col.classList.toggle('folded',on);
      if(tbtn)tbtn.setAttribute('aria-pressed',on?'false':'true');
      if(save)try{localStorage.setItem(TKEY,on?'1':'0');}catch(e){}
      try{window.dispatchEvent(new Event('resize'));}catch(e){}   /* the canvas fits itself to the room left */
    }
    var folded=false;try{folded=localStorage.getItem(TKEY)==='1';}catch(e){}
    treeFold(folded,false);
    if(tbtn)tbtn.addEventListener('click',function(e){e.stopPropagation();treeFold(!col.classList.contains('folded'),true);});
  })();
  var row=document.createElement('div');row.id='dtabs';row.setAttribute('role','tablist');
  DTABS.forEach(function(t){
    var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');
    b.innerHTML='<span class="dti">'+t[1]+'</span>'+t[2]+(t[0]==='add'?'<span class="dtn"></span>':'');
    b.addEventListener('click',function(){show(t[0]);});
    row.appendChild(b);btns[t[0]]=b;
  });
  mb.insertBefore(row,eb||null);
  /* steps unlock in order: Map after connecting, Design and Push once a map is chosen */
  var ORDER=DTABS.map(function(t){return t[0];});
  function pst(){return window.PRTGSTATE||{connected:false,map:false};}
  function allowed(k){return k==='map'||!!pst().map;}
  function refresh(){
    ORDER.forEach(function(k,i){
      var ok=allowed(k);
      btns[k].disabled=!ok;
      btns[k].classList.toggle('done',ok&&i<ORDER.indexOf(cur));
    });
  }
  function show(k){
    if(!panes[k]||!allowed(k))return;
    cur=k;
    document.body.setAttribute('data-dstep',k);   /* 1.22.1: the device tree column shows in the Design step */
    try{window.dispatchEvent(new Event('resize'));}catch(e){}
    DTABS.forEach(function(t){var on=t[0]===k;panes[t[0]].classList.toggle('on',on);btns[t[0]].classList.toggle('on',on);btns[t[0]].setAttribute('aria-selected',on?'true':'false');});
    refresh();
    if(window.SECAPI)try{document.dispatchEvent(new CustomEvent('secopen',{detail:{fs:panes[k]}}));}catch(e){}
  }
  document.addEventListener('prtgstate',function(){if(!allowed(cur))show('map');refresh();});
  [].forEach.call(document.querySelectorAll('#dashpanel [data-goto]'),function(b){b.addEventListener('click',function(){show(b.getAttribute('data-goto'));});});
  document.addEventListener('gotodashtab',function(e){var k=e&&e.detail;if(k&&panes[k])show(k);});
  /* 1.22.0: a tile for each of Map Studio's PRTG objects (templates/index.js), then Fence, Line and Map directory, then Background and
     Native PRTG Objects (PRTG's own object files). Frame and Connector are gone; canvases that have them still show them. */
  (function(){
    var grid=document.querySelector('#dashpanel .addgrid');
    if(!grid||!(window.MSTPL&&MSTPL.length))return;
    var ORDER=['table','graph','gauge','donut','sunburst','status','tile','icon','ind','geomap','links','text','shape'];
    var h=document.createElement('div');h.className='addsub';h.textContent='Double-click one to add it, or drag it onto the canvas. Click it on the canvas to change it with its bar.';grid.insertBefore(h,grid.firstChild);
    MSTPL.filter(function(T){return !T.own&&T.t!=='bg';}).sort(function(a,b){return ORDER.indexOf(a.t)-ORDER.indexOf(b.t);}).forEach(function(T){
      var b=document.createElement('button');b.className='btn ghost';b.type='button';b.setAttribute('data-add','tpl:'+T.t);
      b.setAttribute('data-tip',(T.kinds.length?'A '+T.title.toLowerCase()+' that shows live data from PRTG.':(T.t==='text'?'Words, a button with a link, or a banner.':(T.t==='shape'?'A box, arrow, flowchart shape, callout or line.':'How the links between objects look.')))+' Click it on the canvas to change it with its bar, the one its gear opens on the map. Double-click to add it, or drag it onto the canvas.');
      b.textContent=T.title;grid.appendChild(b);
    });
    /* 1.34.0: Camera, a Tile already set to its Camera kind (the camera was kept when the Object builder tab went) */
    if(MSTPL.some(function(T){return T.t==='tile'&&!T.own;})){
      var cb=document.createElement('button');cb.className='btn ghost';cb.type='button';cb.setAttribute('data-add','tpl:tile:camera');
      cb.setAttribute('data-tip','A picture from a camera, refreshed, framed in the colour of the camera’s sensor (for example its Ping). It is a Tile set to Camera: click it on the canvas to give it the camera’s address with its bar.');
      cb.textContent='Camera';grid.appendChild(cb);
    }
    ['fence','fline','mapdir'].forEach(function(k){var b=grid.querySelector('[data-add="'+k+'"]');if(b)grid.appendChild(b);});
    ['mapbgbtn','showexisting'].forEach(function(k){var b=document.getElementById(k);if(b&&b.parentNode===grid)grid.appendChild(b);});
    /* 1.30.0: the tiles under three headings (nothing hidden): what shows PRTG's data, words and drawings, and what works on the whole map.
       A tile in the two right columns opens its tip to the left (tipr), so it never sticks out of the panel */
    var GROUPS=[['Live data',['tpl:table','tpl:graph','tpl:gauge','tpl:donut','tpl:sunburst','tpl:status','tpl:tile','tpl:icon','tpl:ind','tpl:geomap','fence','fline','tpl:tile:camera']],
      ['Text and shapes',['tpl:text','tpl:shape']],['Map tools',['tpl:links','mapdir','#mapbgbtn','#showexisting']]], used=[];
    GROUPS.forEach(function(G){
      var bs=G[1].map(function(k){return k.charAt(0)==='#'?document.getElementById(k.slice(1)):grid.querySelector('[data-add="'+k+'"]');}).filter(function(b){return b&&b.parentNode===grid;});
      if(!bs.length)return;
      var hd=document.createElement('div');hd.className='addsub addgh';hd.textContent=G[0];grid.appendChild(hd);
      bs.forEach(function(b,i){grid.appendChild(b);b.classList.add(i%4>=2?'tipr':'tipl');used.push(b);});
    });
    [].forEach.call(grid.querySelectorAll('.btn'),function(b){if(used.indexOf(b)<0&&!b.classList.contains('tplt')){grid.appendChild(b);}});   /* any tile not named above stays, at the end */
  })();
  /* the same line icons the Objects tab uses, on the Build buttons */
  (function(){
    function sv(p){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+p+'</svg>';}
    var IC={
      frame:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
      label:'<path d="M5 6h14M12 6v13M9 19h6"/>',
      button:'<rect x="3" y="8" width="18" height="9" rx="4.5"/><path d="M8 12.5h8"/>',
      bg:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 17l9-9M8 12l4-4M13 17l4-4"/>',
      shape:'<path d="M3 9.5h10V6l8 6-8 6v-3.5H3z"/>',
      connector:'<circle cx="4" cy="6" r="2"/><circle cx="20" cy="18" r="2"/><path d="M6 6h5a3 3 0 0 1 3 3v3a3 3 0 0 0 3 3h3"/>',
      banner:'<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 12h12"/>',
      fence:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M8 3v2M16 3v2M21 8h-2M21 16h-2M3 8h2M3 16h2"/>',
      fline:'<path d="M3 18c4 0 4-6 9-6s5-6 9-6"/>',
      mapdir:'<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 17.5h7M18 14.5l3 3-3 3"/>',
      tpls:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><path d="M14 9l3-5 3 5M13.5 17.5h7"/><circle cx="6.75" cy="17.25" r="3.5"/>',
      existing:'<rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/><path d="M8 7h.01M8 17h.01"/>',
      'tpl:table':'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11"/>',
      'tpl:graph':'<path d="M3 20h18"/><path d="M4 16l5-6 4 3 7-8"/>',
      'tpl:gauge':'<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',
      'tpl:donut':'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 4v4.5"/>',
      'tpl:sunburst':'<circle cx="12" cy="12" r="3"/><path d="M12 4a8 8 0 0 1 8 8M4 12a8 8 0 0 1 5-7.4M12 20a8 8 0 0 1-7.4-5"/>',
      'tpl:status':'<rect x="3" y="6" width="5" height="12" rx="1.5"/><rect x="9.5" y="6" width="5" height="12" rx="1.5"/><rect x="16" y="6" width="5" height="12" rx="1.5"/>',
      'tpl:tile':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15l3-6 3 6M16 9v6"/>',
      'tpl:icon':'<circle cx="12" cy="12" r="8"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
      'tpl:ind':'<path d="M3 20V10l5 3V10l5 3V6h4v14z"/><path d="M3 20h18"/>',
      'tpl:geomap':'<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
      'tpl:text':'<path d="M5 6h14M12 6v13M9 19h6"/>',
      'tpl:shape':'<path d="M3 9.5h10V6l8 6-8 6v-3.5H3z"/>',
      'tpl:tile:camera':'<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
      'tpl:links':'<circle cx="5" cy="17" r="2"/><circle cx="19" cy="7" r="2"/><path d="M7 16c6 0 4-8 10-8" stroke-dasharray="2 2.5"/>'
    };
    [].forEach.call(document.querySelectorAll('#dashpanel .addgrid .btn'),function(b){
      var k=b.getAttribute('data-add')||(b.id==='showtpl'?'tpls':'existing');
      if(b.classList.contains('bgpick')){b.insertAdjacentHTML('afterbegin',sv(IC.bg));return;}
      if(IC[k])b.innerHTML=sv(IC[k])+'<span>'+b.textContent+'</span>';
    });
  })();
  /* the Native PRTG Objects section (PRTG's own object files) is shown by its tile */
  (function(){
    var fs=document.getElementById('objfs'), btn=document.getElementById('showexisting');
    if(!fs||!btn)return;
    fs.classList.add('folded');
    btn.addEventListener('click',function(){
      var open=fs.classList.contains('folded');
      fs.classList.toggle('folded',!open);btn.classList.toggle('on',open);btn.setAttribute('aria-expanded',open?'true':'false');
      if(open){try{document.dispatchEvent(new CustomEvent('secopen',{detail:{fs:fs}}));fs.scrollIntoView({block:'nearest'});}catch(e){}}
    });
  })();
  /* Build tiles: one click arms a tile and the next click on the canvas places it; a double-click adds it at the default spot; a tile can also be dragged onto the canvas */
  (function(){
    var grid=document.querySelector('#dashpanel .addgrid'), wrapEl=document.getElementById('dwrap');
    if(!grid||!wrapEl||!window.DASHAPI||!DASHAPI.addAt)return;
    var NAMES={frame:'frame',label:'label',button:'button',banner:'banner',bg:'background',shape:'shape',connector:'connector',fence:'fence',fline:'line',mapdir:'map directory'}, armed=null, tiles=[].slice.call(grid.querySelectorAll('[data-add]'));
    (window.MSTPL||[]).forEach(function(T){NAMES['tpl:'+T.t]=T.title.toLowerCase();});NAMES['tpl:tile:camera']='camera';
    var hint=document.createElement('p');hint.id='addhint';hint.className='note pst';
    var base='';   /* the tiles' own tooltips explain how to add; the line shows only while a tile is armed */
    hint.textContent=base;hint.hidden=true;grid.parentNode.insertBefore(hint,grid.nextSibling);
    function arm(type){
      armed=type;
      tiles.forEach(function(t){t.classList.toggle('armed',t.getAttribute('data-add')===type);});
      wrapEl.classList.toggle('placing',!!type);
      hint.classList.toggle('on',!!type);
      hint.hidden=!type;
      hint.textContent=type?('Click on the canvas to place the '+NAMES[type]+'. Esc cancels.'):base;
    }
    function added(){try{document.dispatchEvent(new CustomEvent('builditemadded'));}catch(e){}}
    /* choosing any tile other than Native PRTG Objects closes that section */
    function hideExisting(){var fs=document.getElementById('objfs'), bt=document.getElementById('showexisting');if(fs&&!fs.classList.contains('folded')){fs.classList.add('folded');if(bt){bt.classList.remove('on');bt.setAttribute('aria-expanded','false');}}}
    /* the Background tile shows the color choices for the map's own background, and any other tile closes them */
    var bgBtn=document.getElementById('mapbgbtn'), bgPanel=document.getElementById('bgpanel');
    function bgShow(on){if(!bgBtn||!bgPanel)return;bgPanel.hidden=!on;bgBtn.classList.toggle('on',on);bgBtn.setAttribute('aria-expanded',on?'true':'false');}
    if(bgBtn)bgBtn.addEventListener('click',function(e){e.stopPropagation();arm(null);hideExisting();bgShow(bgPanel.hidden);});
    /* 1.25.0: the Background object (one per map): added, or selected when the canvas has it already */
    var bgo=document.getElementById('bgobjadd');
    function bgoSync(){if(!bgo)return;var has=!!(window.DASHAPI&&DASHAPI.findTpl&&DASHAPI.findTpl('bg'));bgo.textContent=has?'Select the Background object':'Add the Background object';
      bgo.hidden=!(window.MSTPL||[]).some(function(T){return T.t==='bg';});}
    if(bgo){bgo.addEventListener('click',function(e){e.stopPropagation();var id=DASHAPI.findTpl&&DASHAPI.findTpl('bg');if(id)DASHAPI.select(id);else{DASHAPI.add('tpl:bg');added();}bgoSync();});
      bgoSync();document.addEventListener('dashselect',bgoSync);}
    var exBtn2=document.getElementById('showexisting');if(exBtn2)exBtn2.addEventListener('click',function(){bgShow(false);});
    /* capture on the grid so the tool's own one-click add does not also run */
    grid.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('[data-add]');if(!b||!grid.contains(b))return;
      e.stopPropagation();
      var type=b.getAttribute('data-add');
      hideExisting();bgShow(false);
      if(e.detail>=2){arm(null);fromCanvas=0;DASHAPI.add(type);added();return;}   /* the second click of a double-click */
      arm(armed===type?null:type);
    },true);
    /* the next press on the canvas places the armed item, even on top of another item */
    wrapEl.addEventListener('mousedown',function(e){
      if(!armed||e.button!==0)return;
      e.preventDefault();e.stopPropagation();
      var type=armed;arm(null);
      fromCanvas=0;   /* placing is not selecting: stay on the Add tab */
      DASHAPI.addAt(type,e.clientX,e.clientY);added();
    },true);
    document.addEventListener('keydown',function(e){if(armed&&e.key==='Escape')arm(null);});
    ['dtabs'].forEach(function(id){var n=document.getElementById(id);if(n)n.addEventListener('click',function(ev){if(ev.target.closest&&ev.target.closest('button'))arm(null);});});   /* 1.34.0: the Object builder tab is gone */
    /* drag a tile onto the canvas */
    var MIME='application/x-build-item';
    tiles.forEach(function(t){
      t.draggable=true;
      t.addEventListener('dragstart',function(e){
        hideExisting();arm(null);
        try{e.dataTransfer.setData(MIME,t.getAttribute('data-add'));e.dataTransfer.setData('text/plain',NAMES[t.getAttribute('data-add')]);e.dataTransfer.effectAllowed='copy';}catch(x){}
      });
    });
    function isBuild(e){var ty=e.dataTransfer&&e.dataTransfer.types;return !!ty&&[].indexOf.call(ty,MIME)>=0;}
    wrapEl.addEventListener('dragover',function(e){if(!isBuild(e))return;e.preventDefault();try{e.dataTransfer.dropEffect='copy';}catch(x){}wrapEl.classList.add('dropping');});
    wrapEl.addEventListener('dragleave',function(e){if(isBuild(e)&&(!e.relatedTarget||!wrapEl.contains(e.relatedTarget)))wrapEl.classList.remove('dropping');});
    wrapEl.addEventListener('drop',function(e){
      if(!isBuild(e))return;
      e.preventDefault();wrapEl.classList.remove('dropping');
      var type=e.dataTransfer.getData(MIME);if(!NAMES[type])return;
      fromCanvas=0;
      DASHAPI.addAt(type,e.clientX,e.clientY);added();
    });
  })();
  /* the Selected bar is gone: the selected item's settings sit under the Build tiles, headed by the item's own name, and only while something is selected */
  (function(){
    var sf=bars['Selected'];if(!sf)return;
    sf.classList.add('nobar');sf.hidden=true;
    var of2=document.getElementById('objfs'), obt=document.getElementById('showexisting'), fromCv=false;
    /* the list of Native PRTG Objects and the selected item's settings never show together: opening the list hides the settings,
       and picking an item on the canvas closes the list. 1.22.0: an object changed with its own bar on the canvas has nothing here */
    function sync(){var s=null;try{s=window.DASHAPI&&DASHAPI.selected&&DASHAPI.selected();}catch(e){}sf.hidden=!s||!!(of2&&!of2.classList.contains('folded'))||!!(s&&(DASHAPI.barOnly||DASHAPI.gearItem)&&(DASHAPI.barOnly||DASHAPI.gearItem)(s.id));}
    function closeList(){if(of2&&!of2.classList.contains('folded')){of2.classList.add('folded');if(obt){obt.classList.remove('on');obt.setAttribute('aria-expanded','false');}}}
    var cvw=document.getElementById('dwrap');
    if(cvw)cvw.addEventListener('mousedown',function(){fromCv=true;setTimeout(function(){fromCv=false;},400);},true);
    document.addEventListener('dashselect',function(){
      var s=null;try{s=window.DASHAPI&&DASHAPI.selected&&DASHAPI.selected();}catch(e){}
      if(fromCv&&s)closeList();
      sync();
    });
    if(of2)try{new MutationObserver(sync).observe(of2,{attributes:true,attributeFilter:['class']});}catch(e){}
    sync();
  })();
  /* Build has no title bar (the tiles say what they are); Native PRTG Objects shows a plain title like the other items do */
  (function(){
    var bf=bars['Build'];if(bf)bf.classList.add('nobar');
    var of=bars['Native PRTG Objects'];
    if(of){
      of.classList.add('nobar');
      var t=document.createElement('h4');t.className='ftitle';t.textContent='Native PRTG Objects';
      var bar=of.querySelector(':scope > .advbar');of.insertBefore(t,bar?bar.nextSibling:of.firstChild);
    }
  })();
  /* the Canvas section is a button at the top of the canvas that unfolds its three parts */
  (function(){
    var cv=bars['Canvas'], head=document.querySelector('#dashstage .undoredo'), det=cv?[].slice.call(cv.querySelectorAll('details.subsec')):[];
    if(!cv||!head||!det.length)return;
    var pop=document.createElement('div');pop.id='dcanvaspop';pop.hidden=true;
    det.forEach(function(d){pop.appendChild(d);});
    cv.style.display='none';   /* its note still counts the items for the Design tab */
    ['mousedown','click','dblclick','keydown'].forEach(function(ev){pop.addEventListener(ev,function(e){e.stopPropagation();});});
    var btn=document.createElement('button');btn.type='button';btn.id='dcanvasbtn';btn.className='ico txt';btn.setAttribute('data-tip','Canvas size, zoom, items and saved layouts');
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14"/></svg><span>Canvas</span><small id="dcanvassize"></small>';
    head.insertBefore(btn,head.firstChild);head.appendChild(pop);
    var szEl=btn.querySelector('#dcanvassize');
    function szSync(w,h){
      if(!(w>0&&h>0)){w=parseInt(document.getElementById('dw').value,10);h=parseInt(document.getElementById('dh').value,10);}
      if(w>0&&h>0){szEl.textContent=w+' \u00D7 '+h;btn.title='Canvas size: '+w+' \u00D7 '+h+' px';}
    }
    document.addEventListener('dsize',function(e){szSync(e.detail.w,e.detail.h);});szSync();
    function close(){pop.hidden=true;btn.classList.remove('on');}
    btn.addEventListener('click',function(e){
      e.stopPropagation();
      if(pop.hidden){pop.hidden=false;btn.classList.add('on');if(!pop.querySelector('details[open]')&&det[1])det[1].open=true;}else close();
    });
    document.addEventListener('mousedown',function(e){if(!pop.hidden&&!pop.contains(e.target)&&!btn.contains(e.target))close();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!pop.hidden)close();});
  })();
  show(cur);refresh();
  /* sections without a fold are opened once and cannot be closed */
  Object.keys(bars).forEach(function(title){
    if(FOLD[title])return;
    var bar=bars[title].querySelector(':scope > .advbar');
    if(bar&&!bar.classList.contains('open'))bar.click();
  });
  /* count badge on Layers, taken from the "Items on the canvas" note */
  (function(){
    var note=bars['Canvas']&&bars['Canvas'].querySelector('.secnote'), badge=btns.add.querySelector('.dtn');
    if(!note||!badge)return;
    function sync(){var m=/^(\d+)/.exec(note.textContent);badge.textContent=m?m[1]:'';}
    new MutationObserver(sync).observe(note,{childList:true,characterData:true,subtree:true});sync();
  })();
  /* clicking an item on the canvas opens the Selected tab */
  var fromCanvas=0, lastSel=null, stage=document.getElementById('dashstage');
  if(stage)stage.addEventListener('pointerdown',function(){fromCanvas=Date.now();},true);
  document.addEventListener('dashselect',function(){
    var s=null;try{s=window.DASHAPI&&DASHAPI.selected&&DASHAPI.selected();}catch(e){}
    var id=s?s.id:null;
    if(id!==null&&id!==lastSel&&Date.now()-fromCanvas<DT.canvasClickMs){show('add');setTimeout(function(){try{bars['Selected'].scrollIntoView({block:'nearest'});}catch(e){}},0);}
    lastSel=id;
  });
  var pg=document.getElementById('pushgo');if(pg&&pg.parentNode)pg.parentNode.classList.add('stickyfoot');   /* Push stays in view at the bottom of the panel */
  /* the Review changes strip opens the Add tab, where the changes to items already on the map are reviewed (the Existing PRTG maps section) */
  var rev=document.getElementById('exbarrev');
  if(rev)rev.addEventListener('click',function(){show('map');},true);
}catch(err){if(window.console)console.error('dashboard tabs',err);}
})();
/* @endregion: dashtabs */
