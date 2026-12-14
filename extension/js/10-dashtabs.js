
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
    var ORDER=['table','graph','gauge','donut','sunburst','status','tile','panel','icon','ind','geomap','links','text','shape','gif','site'];
    var h=document.createElement('div');h.className='addsub';h.textContent='Double-click one to add it, or drag it onto the canvas. Click it on the canvas to change it with its bar.';grid.insertBefore(h,grid.firstChild);
    MSTPL.filter(function(T){return !T.own&&T.t!=='bg';}).sort(function(a,b){return ORDER.indexOf(a.t)-ORDER.indexOf(b.t);}).forEach(function(T){
      var b=document.createElement('button');b.className='btn ghost';b.type='button';b.setAttribute('data-add','tpl:'+T.t);
      b.setAttribute('data-tip',(T.t==='panel'?'One sensor at a glance: its status, value, graphs and its top talkers or channels.':T.kinds.length?'A '+T.title.toLowerCase()+' that shows live data from PRTG.':(T.t==='text'?'Words, a button with a link, or a banner.':(T.t==='shape'?'A box, arrow, flowchart shape, callout or line.':(T.t==='gif'?'An animated GIF or a picture, from a web address or a small file kept in the map.':T.t==='site'?'A row of buttons, one per PRTG group or probe: choose a site in View Map and Status counts, Donut and Sunburst show that site. A click on a number lists the sensors behind it.':'How the links between objects look.'))))+' Click it on the canvas to change it with its bar, the one its gear opens on the map. Double-click to add it, or drag it onto the canvas.');
      b.textContent=T.title;grid.appendChild(b);
    });
    ['fence','fline','mapdir'].forEach(function(k){var b=grid.querySelector('[data-add="'+k+'"]');if(b)grid.appendChild(b);});
    ['mapbgbtn','showexisting'].forEach(function(k){var b=document.getElementById(k);if(b&&b.parentNode===grid)grid.appendChild(b);});
    /* 1.30.0: the tiles under three headings (nothing hidden): what shows PRTG's data, words and drawings, and what works on the whole map.
       A tile in the two right columns opens its tip to the left (tipr), so it never sticks out of the panel */
    var GROUPS=[['Live data',['tpl:table','tpl:graph','tpl:gauge','tpl:donut','tpl:sunburst','tpl:status','tpl:tile','tpl:panel','tpl:icon','#devpicbtn','tpl:ind','tpl:geomap','fence','fline']],
      ['Text and shapes',['tpl:text','tpl:shape','tpl:gif']],['Map tools',['tpl:links','tpl:site','mapdir','#mapbgbtn','#showexisting']]], used=[];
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
      devpics:'<rect x="3" y="7" width="18" height="9" rx="2"/><path d="M7 11.5h.01M10 11.5h.01M13 11.5h.01"/><circle cx="18" cy="18" r="3"/>',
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
      'tpl:links':'<circle cx="5" cy="17" r="2"/><circle cx="19" cy="7" r="2"/><path d="M7 16c6 0 4-8 10-8" stroke-dasharray="2 2.5"/>'
    };
    /* 1.36.0: the Design tiles' own coloured pictures (Map Studio's own drawings, in PRTG's status colours where it fits), larger,
       as in the owner's dark mockup; any tile without one keeps its line icon */
    var CI={
      'tpl:table':'<rect x="4" y="6" width="24" height="20" rx="3" fill="#E8F4FB" stroke="#007DB8" stroke-width="1.8"/><path d="M4.9 12h22.2V9a2.1 2.1 0 0 0-2.1-2.1H7A2.1 2.1 0 0 0 4.9 9z" fill="#007DB8"/><path d="M5 19h22M13 12v13" stroke="#007DB8" stroke-width="1.5"/>',
      'tpl:graph':'<path d="M5 26.5h22" stroke="#8B93A3" stroke-width="2" stroke-linecap="round"/><path d="M6 22l6-7 5 4 9-10v15.5H6z" fill="#B8C419" fill-opacity=".3"/><path d="M6 22l6-7 5 4 9-10" fill="none" stroke="#8FA012" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
      'tpl:gauge':'<g fill="none" stroke-width="4"><path d="M5 23A11 11 0 0 1 10.5 13.47" stroke="#B8C419"/><path d="M10.5 13.47A11 11 0 0 1 21.5 13.47" stroke="#F5C500"/><path d="M21.5 13.47A11 11 0 0 1 27 23" stroke="#E30613"/></g><path d="M16 23l5.5-6.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="23" r="2.4" fill="currentColor"/>',
      'tpl:donut':'<g transform="rotate(-90 16 16)" fill="none" stroke-width="5"><circle cx="16" cy="16" r="10" stroke="#B8C419" stroke-dasharray="36 62.83"/><circle cx="16" cy="16" r="10" stroke="#F5C500" stroke-dasharray="11 62.83" stroke-dashoffset="-36"/><circle cx="16" cy="16" r="10" stroke="#E30613" stroke-dasharray="9 62.83" stroke-dashoffset="-47"/><circle cx="16" cy="16" r="10" stroke="#477EC0" stroke-dasharray="6.83 62.83" stroke-dashoffset="-56"/></g>',
      'tpl:sunburst':'<circle cx="16" cy="16" r="4.2" fill="#00AEEF"/><g transform="rotate(-90 16 16)" fill="none"><g stroke-width="3.6"><circle cx="16" cy="16" r="7.6" stroke="#B8C419" stroke-dasharray="26 47.75"/><circle cx="16" cy="16" r="7.6" stroke="#F5C500" stroke-dasharray="11 47.75" stroke-dashoffset="-26.6"/><circle cx="16" cy="16" r="7.6" stroke="#E30613" stroke-dasharray="9 47.75" stroke-dashoffset="-38.2"/></g><g stroke-width="3"><circle cx="16" cy="16" r="11.8" stroke="#B8C419" stroke-dasharray="18 74.14"/><circle cx="16" cy="16" r="11.8" stroke="#8FA012" stroke-dasharray="14 74.14" stroke-dashoffset="-19"/><circle cx="16" cy="16" r="11.8" stroke="#F5C500" stroke-dasharray="12 74.14" stroke-dashoffset="-41"/><circle cx="16" cy="16" r="11.8" stroke="#E30613" stroke-dasharray="9 74.14" stroke-dashoffset="-59"/></g></g>',
      'tpl:status':'<rect x="5" y="5" width="10" height="10" rx="2.2" fill="#B8C419"/><rect x="17" y="5" width="10" height="10" rx="2.2" fill="#F5C500"/><rect x="5" y="17" width="10" height="10" rx="2.2" fill="#E30613"/><rect x="17" y="17" width="10" height="10" rx="2.2" fill="#477EC0"/>',
      'tpl:tile':'<rect x="4" y="6" width="24" height="20" rx="3" fill="#F1F8E0" stroke="#8FA012" stroke-width="1.8"/><path d="M8 11h9" stroke="#8FA012" stroke-width="2" stroke-linecap="round"/><rect x="8" y="15" width="10" height="6.5" rx="1.6" fill="#B8C419"/><rect x="20" y="17.5" width="4" height="4" rx="1" fill="#8FA012"/>',
      'tpl:panel':'<rect x="5" y="3.5" width="22" height="25" rx="3" fill="#E8F4FB" stroke="#007DB8" stroke-width="1.8"/><circle cx="9.5" cy="8" r="1.8" fill="#B8C419"/><path d="M13 8h9" stroke="#007DB8" stroke-width="1.8" stroke-linecap="round"/><path d="M8 18l3.5-4 3 2.5 5-5.5 4.5 3.5V19H8z" fill="#00AEEF" fill-opacity=".35"/><path d="M8 18l3.5-4 3 2.5 5-5.5 4.5 3.5" fill="none" stroke="#007DB8" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 22.5h16M8 25.5h11" stroke="#8B93A3" stroke-width="1.6" stroke-linecap="round"/>',
      'tpl:icon':'<circle cx="16" cy="16" r="11" fill="#B8C419"/><path d="M11 16.5l3.5 3.5 7-7.5" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
      'tpl:ind':'<path d="M4 27V15l6 4v-4l6 4v-4l6 4V7h4.5v20z" fill="#5B7FA6"/><rect x="7" y="21" width="3" height="3" rx=".5" fill="#F5C500"/><rect x="13" y="21" width="3" height="3" rx=".5" fill="#F5C500"/><rect x="19" y="21" width="3" height="3" rx=".5" fill="#F5C500"/><path d="M3 27h26" stroke="#8B93A3" stroke-width="2" stroke-linecap="round"/>',
      'tpl:geomap':'<path d="M4 9.5l7.5-3 9 3 7.5-3v17l-7.5 3-9-3-7.5 3z" fill="#DCEFD0" stroke="#6E9B48" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 26.5s-6.2-6.2-6.2-11.2a6.2 6.2 0 0 1 12.4 0c0 5-6.2 11.2-6.2 11.2z" fill="#E30613"/><circle cx="16" cy="15.2" r="2.4" fill="#FFFFFF"/>',
      'fence':'<path d="M11.5 5h9l6.5 6.5v9L20.5 27h-9L5 20.5v-9z" fill="#B8C419" fill-opacity=".2" stroke="#8FA012" stroke-width="2" stroke-dasharray="3.2 2.2" stroke-linejoin="round"/><circle cx="16" cy="16" r="3" fill="#8FA012"/>',
      'fline':'<path d="M5.5 24c5 0 6-9 10.5-9s5.5-8 10.5-8" fill="none" stroke="#2F80ED" stroke-width="2.6" stroke-linecap="round"/><circle cx="5.5" cy="24" r="2.8" fill="#2F80ED"/><circle cx="26.5" cy="7" r="2.8" fill="#2F80ED"/>',
      'tpl:text':'<path d="M6 6h20v6.5h-2.6l-1-3.5H18.5v15H22V27H10v-3h3.5V9H9.6l-1 3.5H6z" fill="#00AEEF"/>',
      'tpl:shape':'<path d="M4 12.5h13V7l11 9-11 9v-5.5H4z" fill="#8E7CFF"/>',
      'tpl:gif':'<rect x="4" y="6" width="24" height="20" rx="3" fill="#FDF1D6" stroke="#F59C00" stroke-width="1.8"/><circle cx="11" cy="12" r="2.6" fill="#F5C500"/><path d="M5 24.2l7-7 4.5 4.5 3-3 7.5 6.3v.2a1.9 1.9 0 0 1-1.9 1.9H6.9A1.9 1.9 0 0 1 5 24.2z" fill="#B8C419"/><path d="M19 9.5v6.5l5-3.25z" fill="#F59C00"/>',
      'tpl:site':'<rect x="3" y="10" width="8" height="12" rx="3" fill="#007DB8"/><rect x="12.5" y="10" width="8" height="12" rx="3" fill="#E8F4FB" stroke="#007DB8" stroke-width="1.4"/><rect x="22" y="10" width="7" height="12" rx="3" fill="#E8F4FB" stroke="#007DB8" stroke-width="1.4"/><circle cx="16.5" cy="16" r="1.8" fill="#E30613"/><circle cx="25.5" cy="16" r="1.8" fill="#B8C419"/><circle cx="7" cy="16" r="1.8" fill="#FFFFFF"/>',
      'tpl:links':'<path d="M9 16l14-7.5M9 16l14 7.5" stroke="#00AEEF" stroke-width="2.2"/><circle cx="8" cy="16" r="4.2" fill="#007DB8"/><circle cx="24" cy="8.5" r="3.6" fill="#00AEEF"/><circle cx="24" cy="23.5" r="3.6" fill="#00AEEF"/>',
      'mapdir':'<path d="M4 9a2 2 0 0 1 2-2h6l2.5 3H26a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#F5C500"/><path d="M16 15v2.5M11 20.5V17.5h10v3" fill="none" stroke="#7A5A12" stroke-width="1.6"/><rect x="14" y="12.3" width="4" height="3" rx=".6" fill="#7A5A12"/><rect x="9" y="20.3" width="4" height="3" rx=".6" fill="#7A5A12"/><rect x="19" y="20.3" width="4" height="3" rx=".6" fill="#7A5A12"/>',
      bg:'<rect x="4" y="6" width="24" height="20" rx="3" fill="#D6ECFA" stroke="#007DB8" stroke-width="1.8"/><circle cx="11" cy="12.5" r="2.6" fill="#F5C500"/><path d="M5 24.2l7.5-7.5 5 5 4-4 5.6 5.6v.8a1.9 1.9 0 0 1-1.9 1.9H6.9A1.9 1.9 0 0 1 5 24.2z" fill="#2E9E5B"/>',
      devpics:'<rect x="3.5" y="8" width="23" height="12" rx="3" fill="#E8F4FB" stroke="#17344C" stroke-width="2"/><path d="M3.5 12.5h23" stroke="#17344C" stroke-width="1.6"/><rect x="7" y="14.5" width="3" height="3" rx=".6" fill="#147F9D"/><rect x="12" y="14.5" width="3" height="3" rx=".6" fill="#147F9D"/><rect x="17" y="14.5" width="3" height="3" rx=".6" fill="#147F9D"/><circle cx="24.5" cy="23.5" r="5" fill="#B8C419" stroke="#FFFFFF" stroke-width="1.5"/><path d="M22.4 23.6l1.6 1.6 2.7-3" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
      existing:'<path d="M6 8v5c0 1.9 4.5 3.5 10 3.5s10-1.6 10-3.5V8c0 1.9-4.5 3.5-10 3.5S6 9.9 6 8z" fill="#8FA012"/><path d="M6 13.6v5c0 1.9 4.5 3.5 10 3.5s10-1.6 10-3.5v-5c0 1.9-4.5 3.5-10 3.5s-10-1.6-10-3.5z" fill="#2E9E8F"/><path d="M6 19.2v5c0 1.9 4.5 3.5 10 3.5s10-1.6 10-3.5v-5c0 1.9-4.5 3.5-10 3.5s-10-1.6-10-3.5z" fill="#007DB8"/><ellipse cx="16" cy="8" rx="10" ry="3.5" fill="#B8C419"/>'
    };
    function cv(p){return '<svg class="ci" viewBox="0 0 32 32" aria-hidden="true" focusable="false">'+p+'</svg>';}
    [].forEach.call(document.querySelectorAll('#dashpanel .addgrid .btn'),function(b){
      var k=b.getAttribute('data-add')||(b.id==='showtpl'?'tpls':(b.id==='devpicbtn'?'devpics':'existing'));
      if(b.classList.contains('bgpick')){b.insertAdjacentHTML('afterbegin',CI.bg?cv(CI.bg):sv(IC.bg));return;}
      if(CI[k])b.innerHTML=cv(CI[k])+'<span>'+b.textContent+'</span>';
      else if(IC[k])b.innerHTML=sv(IC[k])+'<span>'+b.textContent+'</span>';
    });
  })();
  /* 1.41.0: a search box over the Design tiles: typing keeps the tiles whose name or usual words match; with none, it offers PRTG's own objects */
  (function(){
    var grid=document.querySelector('#dashpanel .addgrid');if(!grid)return;
    var KW={'tpl:table':'list sensors rows channels netflow flow ipfix sflow jflow sniffer top list toplist top talkers connections protocols','tpl:graph':'chart history trend line bars limit','tpl:gauge':'dial meter speedometer needle','tpl:donut':'pie ring chart',
      'tpl:sunburst':'rings tree hierarchy','tpl:status':'counts summary up down tiles','tpl:tile':'stat value kpi number camera chips interface traffic string bar',
      'tpl:icon':'status dot symbol light','tpl:ind':'ot industrial plc pump motor valve fan conveyor tank silo lamp lamps ups breaker drive process value countdown',
      'tpl:geomap':'map location world country','tpl:panel':'netflow flow ipfix sflow jflow sniffer top talkers connections protocols channels sensor overview card snmp trap syslog','tpl:text':'label words button banner link title heading','tpl:shape':'arrow box line flowchart callout rectangle circle',
      'tpl:gif':'gif picture image animation animated photo logo','tpl:links':'lines connections links style','tpl:site':'site sites location branch customer group probe filter choose select drill down switch','fence':'area zone outline','fline':'line path pipe cable',
      'devpics':'device devices icon icons picture pictures switch router server firewall plc rtu hmi scada camera printer',
      'mapdir':'navigation directory buttons maps menu','bgpick':'background colour color picture wallpaper','existing':'prtg own native objects'};
    var box=document.createElement('div');box.className='addsearch';
    box.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="addq" placeholder="Search the objects" spellcheck="false" aria-label="Search the objects">';
    var none=document.createElement('div');none.className='addnone';none.hidden=true;
    none.innerHTML='<span></span> <button type="button" class="btn ghost sm" id="addqprtg">Search PRTG\u2019s own objects</button>';
    var sub=grid.querySelector('.addsub');grid.insertBefore(box,sub?sub.nextSibling:grid.firstChild);
    var q=box.querySelector('input');
    function keyOf(b){return b.getAttribute('data-add')||(b.classList.contains('bgpick')?'bgpick':(b.id==='showexisting'?'existing':(b.id==='devpicbtn'?'devpics':'')));}
    function run(){
      var v=q.value.trim().toLowerCase(), words=v.split(/\s+/).filter(Boolean), shown=0, kids=[].slice.call(grid.children), head=null, headN=0;
      kids.forEach(function(n){
        if(n===box||n===none||(n.classList.contains('addsub')&&!n.classList.contains('addgh')))return;
        if(n.classList.contains('addgh')){if(head)head.hidden=!!v&&!headN;head=n;headN=0;return;}
        if(!n.classList.contains('btn'))return;
        var hay=(n.textContent+' '+(KW[keyOf(n)]||'')).toLowerCase(), ok=words.every(function(w){return hay.indexOf(w)>=0;});
        n.hidden=!ok;if(ok){shown++;headN++;}
      });
      if(head)head.hidden=!!v&&!headN;
      none.hidden=!v||shown>0;none.firstChild.textContent='No Map Studio object matches \u201C'+q.value.trim()+'\u201D.';
      if(!none.parentNode)grid.insertBefore(none,box.nextSibling);
    }
    q.addEventListener('input',run);
    q.addEventListener('keydown',function(e){if(e.key==='Escape'&&q.value){e.preventDefault();q.value='';run();}});
    none.querySelector('button').addEventListener('click',function(){
      var fs=document.getElementById('objfs'), btn=document.getElementById('showexisting'), os=document.getElementById('objsearch');
      if(fs&&btn&&fs.classList.contains('folded'))btn.click();
      if(os&&!os.disabled){os.value=q.value.trim();os.dispatchEvent(new Event('input',{bubbles:true}));}
    });
    window.ADDSEARCH={run:run};
  })();
  /* 2.7.0: "What do you want to show?" at the top of the Design step: eight things people show, each suggesting 2 or 3 objects
     already set up and one template. Objects go to what is picked in the device tree (a sensor of the right kind is looked for under
     a picked device), otherwise to the stand-in a new object gets. After an Add the panel folds to one line (kept in this browser);
     the Start your map card opens it again. */
  (function(){
    var pane=document.getElementById('dpane-add'), build=pane&&pane.querySelector(':scope > .secfs');
    if(!pane||!build||!window.DASHAPI||!DASHAPI.addSuggest)return;
    var FKEY='prtgMapTool.wantFolded';
    var FLOW=/netflow|ipfix|sflow|jflow|sniffer|flow/i, ALARMS={cols:['status','device','sensor','message','downtimesince'],statuses:['down','warning','unusual'],sortBy:'downtimesince',sortDir:'desc',count:12,showTitle:true};
    function al(t){var o={},k;for(k in ALARMS)o[k]=Array.isArray(ALARMS[k])?ALARMS[k].slice():ALARMS[k];o.title=t;return o;}
    function bars(t,n){return {kind:'bars',bsrc:'sensors',sname:n,blab:'sensor',bcolor:'limits',bmax:5,bord:'high',showTitle:true,title:t};}
    /* need: s = a sensor (find: which sensor under a picked device), g = what is under a device, group or probe, any = the pick itself */
    /* 2.12.0: the topics of the owner's dashboard guide (a spreadsheet, 2026-12-08): browse by Devices or by Monitoring goals;
       each topic has words a search finds it by (device kinds, sensor types, what is measured) */
    var TRAF=/traffic|bandwidth/i, RESP=/http|web|url|ping|response|dns|ssl|smtp|imap|pop3|sql|query/i;
    var W=[
      {g:'Devices',k:'net',n:'Network & Security',sc:'Routers, switches, wireless, firewalls and VoIP',tmpl:'WAN site map',
       kw:'router switch firewall wireless wlan access point ap controller vpn tunnel voip sip qos jitter snmp traffic uplink port wan',
       ic:'<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M6.5 12h.01M9.5 12h.01M12.5 12h.01M15.5 12h.01"/>',s:[
        {t:'icon',d:'Status of the device, with its name',need:'any',w:240,h:56,cfg:{text:'both'}},
        {t:'tile',d:'Uplink traffic in and out (type the link speed for a percentage)',need:'s',find:TRAF,w:360,h:170,cfg:{kind:'interface',showTitle:true,title:'Uplink traffic'}},
        {t:'graph',d:'Busiest ports (bars, by traffic)',need:'g',w:480,h:280,cfg:bars('Busiest ports','Traffic')}]},
      {g:'Devices',k:'server',n:'Compute & Storage',sc:'Servers, Windows, Linux, hypervisors, storage and backup',tmpl:'Server and virtualization',
       kw:'server windows linux unix vm virtual hypervisor vmware esxi hyper-v proxmox storage nas san raid backup veeam replication disk cpu memory wmi hardware',
       ic:'<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 7.5h.01M8 16.5h.01"/>',s:[
        {t:'gauge',d:'CPU load (gauge)',need:'s',find:[/cpu (load|usage)/i,/\bcpu\b|processor/i],w:260,h:230,cfg:{showTitle:true,title:'CPU load'}},
        {t:'gauge',d:'Memory (gauge)',need:'s',find:[/physical memory/i,/memory|\bram\b/i],w:260,h:230,cfg:{showTitle:true,title:'Memory'}},
        {t:'tile',d:'Free disk space, red under 10 %',need:'s',find:[/disk free|free disk/i,/\bdisk\b|free space|volume/i],w:260,h:170,cfg:{kind:'stat',tgt:'10',tgtGood:'high',tgtNear:'5',showTitle:true,title:'Free disk space'}}]},
      {g:'Devices',k:'web',n:'Applications & Data',sc:'Websites, databases, services, cloud and mail',tmpl:'Executive SLA scorecard',
       kw:'website web http https ssl tls certificate dns database sql oracle mysql postgres service application cloud aws azure mail smtp imap pop3 exchange dicom hl7',
       ic:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16"/>',s:[
        {t:'tile',d:'Response time, yellow near 500 ms, red over it',need:'s',find:RESP,w:260,h:170,cfg:{kind:'stat',tgt:'500',tgtGood:'low',tgtNear:'200',showTitle:true,title:'Response time'}},
        {t:'graph',d:'Response time, last 2 days',need:'s',find:RESP,w:520,h:280,cfg:{kind:'sensor',period:1,showTitle:true,title:'Response time, 2 days'}},
        {t:'icon',d:'Up or down, with its name',need:'any',w:240,h:56,cfg:{text:'both'}}]},
      {g:'Devices',k:'ot',n:'Industrial & Facilities',sc:'OT, IoT, cameras, UPS, rooms and racks',tmpl:'Process overview (OT)',
       kw:'ot industrial plant machine plc scada modbus opc mqtt iot iiot camera ups power battery temperature humidity room rack environment facilities',
       ic:'<path d="M3 20V10l5 3v-3l5 3v-3l5 3V5h3v15z"/>',s:[
        {t:'ind',d:'A machine symbol (pump) in its state',need:'s',find:/./,w:280,h:230,cfg:{kind:'equip',eq:'pump',showTitle:true,title:'Pump'}},
        {t:'tile',d:'Temperature, red over 27 °C',need:'s',find:/temp/i,w:260,h:170,cfg:{kind:'stat',tgt:'27',tgtGood:'low',tgtNear:'2',showTitle:true,title:'Temperature'}},
        {t:'status',d:'Every device as a tile, in its state',need:'g',w:480,h:240,cfg:{show:'devices',order:'name',showTitle:true,title:'Devices'}}]},
      {g:'Devices',k:'enduser',n:'End-user Devices',sc:'Printers',tmpl:'',
       kw:'printer toner paper supplies queue print',
       ic:'<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="1.5"/><path d="M7 14h10v6H7z"/>',s:[
        {t:'icon',d:'Status of the printer, with its name',need:'any',w:240,h:56,cfg:{text:'both'}},
        {t:'tile',d:'Supplies (toner, paper) as chips',need:'s',find:[/toner|supply|supplies|paper|cartridge/i,/printer/i],w:420,h:170,cfg:{kind:'chipsfit',showTitle:true,title:'Supplies'}},
        {t:'table',d:'Its sensors, worst first',need:'g',w:620,h:300,cfg:{showTitle:true,title:'Printers'}}]},
      {g:'Monitoring goals',k:'avail',n:'Availability',sc:'Is it up? Works for every kind of device',tmpl:'NOC wallboard',
       kw:'availability up down reachability ping uptime status sla online',
       ic:'<circle cx="12" cy="12" r="8"/><path d="M8.5 12.5l2.3 2.3 4.7-5"/>',s:[
        {t:'status',d:'Every device as a tile, in its state',need:'g',w:480,h:240,cfg:{show:'devices',order:'worst',showTitle:true,title:'Availability'}},
        {t:'status',d:'Sensors by status (counts)',need:'g',w:480,h:180,cfg:{tiles:['down','warning','unusual','up','paused'],cap:'of',showTitle:true,title:'Sensors by status'}},
        {t:'icon',d:'Up or down, with its name',need:'any',w:240,h:56,cfg:{text:'both'}}]},
      {g:'Monitoring goals',k:'traffic',n:'Traffic & flow',sc:'Interfaces, VPN, NetFlow, IPFIX and sFlow',tmpl:'Traffic analysis',
       kw:'traffic bandwidth flow netflow ipfix sflow jflow sniffer interface link vpn top talkers qos throughput',
       ic:'<path d="M4 9h13l-3-3M20 15H7l3 3"/>',s:[
        {t:'graph',d:'Traffic of a link, in and out',need:'s',find:[TRAF,FLOW],w:520,h:280,cfg:{kind:'sensor',period:0,showTitle:true,title:'Traffic'}},
        {t:'tile',d:'In and out now (type the link speed for a percentage)',need:'s',find:TRAF,w:360,h:170,cfg:{kind:'interface',showTitle:true,title:'Link'}},
        {t:'donut',d:'Top talkers of a flow sensor (top 10 and Other)',need:'s',find:FLOW,w:380,h:260,cfg:{top:1,showTitle:true,title:'Top talkers'}}]},
      {g:'Monitoring goals',k:'perf',n:'Performance',sc:'What is slower, hotter or busier than it should be',tmpl:'Server and virtualization',
       kw:'performance cpu load memory latency response time slow busy hot top busiest',
       ic:'<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',s:[
        {t:'graph',d:'Busiest CPUs (bars)',need:'g',w:480,h:280,cfg:bars('Busiest CPUs','CPU')},
        {t:'gauge',d:'CPU load (gauge)',need:'s',find:[/cpu (load|usage)/i,/\bcpu\b|processor/i],w:260,h:230,cfg:{showTitle:true,title:'CPU load'}},
        {t:'graph',d:'Response time, last 2 days',need:'s',find:RESP,w:520,h:280,cfg:{kind:'sensor',period:1,showTitle:true,title:'Response time, 2 days'}}]},
      {g:'Monitoring goals',k:'cap',n:'Capacity & deadlines',sc:'Free space, certificates, licenses and backup age',tmpl:'',
       kw:'capacity free space disk storage headroom certificate ssl expiry expire days left license backup age deadline',
       ic:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',s:[
        {t:'graph',d:'Least free disk space (bars, lowest first)',need:'g',w:480,h:280,cfg:{kind:'bars',bsrc:'sensors',sname:'Disk',blab:'sensor',bcolor:'limits',bmax:5,bord:'low',showTitle:true,title:'Least free disk space'}},
        {t:'tile',d:'Days until the certificate expires, red under 14',need:'s',find:[/ssl certificate|certificate/i],w:260,h:170,cfg:{kind:'stat',tgt:'14',tgtGood:'high',tgtNear:'16',showTitle:true,title:'Certificate'}},
        {t:'tile',d:'Free disk space, red under 10 %',need:'s',find:[/disk free|free disk/i,/\bdisk\b|free space|volume/i],w:260,h:170,cfg:{kind:'stat',tgt:'10',tgtGood:'high',tgtNear:'5',showTitle:true,title:'Free disk space'}}]},
      {g:'Monitoring goals',k:'site',n:'Inventory & topology',sc:'Sites, groups, racks and how they hang together',tmpl:'Network topology',
       kw:'inventory topology site group hierarchy tree customer location dependency map directory',
       ic:'<rect x="9" y="3.5" width="6" height="5" rx="1"/><rect x="3" y="15.5" width="6" height="5" rx="1"/><rect x="15" y="15.5" width="6" height="5" rx="1"/><path d="M12 8.5v3.5M6 15.5V12h12v3.5"/>',s:[
        {t:'sunburst',d:'Every group and device in one picture',need:'g',w:420,h:440,cfg:{showTitle:true,title:'Status of all groups and devices'}},
        {t:'status',d:'Every device as a tile, in its state',need:'g',w:480,h:240,cfg:{show:'devices',order:'name',showTitle:true,title:'Devices'}},
        {t:'donut',d:'Sensor states (donut)',need:'g',w:380,h:240,cfg:{mode:'all',showTitle:true,title:'Sensor states'}}]},
      {g:'Monitoring goals',k:'alarms',n:'Alarms & incidents',sc:'What needs action now, in the picked group or all of PRTG',tmpl:'NOC wallboard',
       kw:'alarm alarms incident warning down error acknowledged noc problems',
       ic:'<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5h.01"/>',s:[
        {t:'table',d:'Unacknowledged alarms, oldest first',need:'g',w:680,h:360,cfg:al('Unacknowledged alarms, oldest first')},
        {t:'status',d:'Down, warning and unusual (counts)',need:'g',w:420,h:160,cfg:{tiles:['down','warning','unusual'],cap:'of',showTitle:true,title:'Alarms'}},
        {t:'donut',d:'Alarms by state (donut)',need:'g',w:380,h:240,cfg:{mode:'alarms',showTitle:true,title:'Alarms by state'}}]}
    ];
    function tplT(t){return (window.MSTPL||[]).filter(function(T){return T.t===t;})[0]||null;}
    var KIND={sensor:'s',device:'d',group:'g',probe:'p'};
    window.WANTAPI={W:W,tplT:tplT,targetFor:function(s,p,cache){return targetFor(s,p,cache);}};   /* 3.1.0: the topics and the way to find their sensors, readable from other parts of Map Studio */
    function sv(p){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+p+'</svg>';}
    var box=document.createElement('section');box.id='wantbox';box.setAttribute('aria-label','Choose what to monitor');
    box.innerHTML='<button type="button" class="wb-h" aria-expanded="true"><span>Choose what to monitor</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>'+
      '<div class="wb-body"><input type="search" class="wb-q" placeholder="Search: router, SQL, certificate, toner ..." aria-label="Search the topics"><div class="wb-grid"></div><div class="wb-none" hidden>No topic matches. Try a device kind or a sensor type.</div><div class="wb-sug" hidden></div></div>';
    pane.insertBefore(box,build);
    var head=box.querySelector('.wb-h'), body=box.querySelector('.wb-body'), grid=box.querySelector('.wb-grid'), qin=box.querySelector('.wb-q'), none=box.querySelector('.wb-none'), sug=box.querySelector('.wb-sug'), cur=null, busy=false;
    function fold(on,save){box.classList.toggle('folded',on);head.setAttribute('aria-expanded',on?'false':'true');body.hidden=on;if(save)try{localStorage.setItem(FKEY,on?'1':'0');}catch(e){}}
    var f0=false;try{f0=localStorage.getItem(FKEY)==='1';}catch(e){}
    fold(f0,false);
    head.addEventListener('click',function(){fold(!box.classList.contains('folded'),true);});
    /* a tile below is used: the panel makes room (the tiles stay pinned under the header, and what a tile opens is under them) */
    var ag=build.querySelector('.addgrid');
    if(ag)ag.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.btn')&&!box.classList.contains('folded'))fold(true,false);},true);
    var lastG=null;
    W.forEach(function(w){
      if(w.g!==lastG){lastG=w.g;var gh=document.createElement('div');gh.className='wb-g';gh.setAttribute('data-g',w.g);gh.textContent=w.g;grid.appendChild(gh);}
      var b=document.createElement('button');b.type='button';b.className='wb-c';b.setAttribute('data-want',w.k);b.setAttribute('data-g',w.g);b.title=w.sc;
      b.innerHTML=sv(w.ic)+'<span></span>';b.querySelector('span').textContent=w.n;
      b.addEventListener('click',function(){
        cur=(cur===w)?null:w;
        if(cur)try{DASHAPI.deselect();}catch(e){}   /* so a click in the device tree picks where they go, and changes no object on the canvas */
        draw();
      });
      grid.appendChild(b);
    });
    /* the search: every word typed must be found in the topic's name, scope or its words */
    qin.addEventListener('input',function(){
      var ws=qin.value.toLowerCase().split(/\s+/).filter(Boolean), shown={}, n=0;
      W.forEach(function(w){
        var hay=(w.n+' '+w.sc+' '+w.kw).toLowerCase(), ok=ws.every(function(x){return hay.indexOf(x)>=0;}), b=grid.querySelector('.wb-c[data-want="'+w.k+'"]');
        b.hidden=!ok;if(ok){shown[w.g]=1;n++;}
      });
      [].forEach.call(grid.querySelectorAll('.wb-g'),function(h){h.hidden=!shown[h.getAttribute('data-g')];});
      none.hidden=n>0;
      if(n===1&&ws.length){var one=W.filter(function(w){return !grid.querySelector('.wb-c[data-want="'+w.k+'"]').hidden;})[0];if(cur!==one){cur=one;draw();}}
    });
    function picked(){try{return window.PUSHAPI&&PUSHAPI.treePicked?PUSHAPI.treePicked():null;}catch(e){return null;}}
    function whereText(){
      var p=picked();
      return p?('Goes to: '+p.name+' (picked in the device tree)'):'No device picked in the device tree: counts and lists show all of PRTG, the others start on a stand-in until you choose. Pick a device first to set them up on it.';
    }
    function draw(){
      [].forEach.call(grid.children,function(b){b.classList.toggle('on',!!cur&&b.getAttribute('data-want')===cur.k);b.setAttribute('aria-pressed',cur&&b.getAttribute('data-want')===cur.k?'true':'false');});
      sug.hidden=!cur;sug.innerHTML='';
      if(!cur)return;
      var sc=document.createElement('div');sc.className='wb-sc';sc.textContent=cur.n+': '+cur.sc;sug.appendChild(sc);
      var h=document.createElement('div');h.className='wb-where';h.textContent=whereText();sug.appendChild(h);
      cur.s.forEach(function(s){
        var T=tplT(s.t), r=document.createElement('div'), ad=document.createElement('button');
        if(!T)return;
        r.className='wb-s';
        r.innerHTML='<span class="wb-i"></span><span class="wb-t"><b></b><small></small></span>';
        var tile=document.querySelector('#dashpanel .addgrid [data-add="tpl:'+s.t+'"] svg');
        if(tile)r.querySelector('.wb-i').appendChild(tile.cloneNode(true));
        r.querySelector('b').textContent=T.title;r.querySelector('small').textContent=s.d;
        ad.type='button';ad.className='btn ghost sm';ad.textContent='Add to the map';
        ad.addEventListener('click',function(){addSome([s]);});
        r.appendChild(ad);sug.appendChild(r);
      });
      var row=document.createElement('div');row.className='wb-foot';
      var all=document.createElement('button');all.type='button';all.className='btn sm';all.textContent='Add all '+cur.s.length;
      all.addEventListener('click',function(){addSome(cur.s);});
      row.appendChild(all);
      if(cur.tmpl){var tl=document.createElement('button');tl.type='button';tl.className='wb-tmpl';tl.textContent='Or start from the template “'+cur.tmpl+'” →';
        tl.addEventListener('click',function(){if(DASHAPI.applyTemplate&&DASHAPI.applyTemplate(cur.tmpl))fold(true,true);});row.appendChild(tl);}
      sug.appendChild(row);
    }
    document.addEventListener('treepick',function(){var h=sug.querySelector('.wb-where');if(h&&cur)h.textContent=whereText();});
    /* where one suggestion goes: the pick itself, the first entry above it of a kind the object takes, or a sensor found under it */
    function targetFor(s,p,cache){
      var T=tplT(s.t), ks=(T&&T.kinds)||[], chain, i, k;
      if(!p)return Promise.resolve(null);
      if(s.need==='s'){
        if(p.type==='sensor')return Promise.resolve({id:p.id,name:p.name});
        if(!window.PUSHAPI||!PUSHAPI.sensorsUnder)return Promise.resolve(null);
        if(!cache[p.id])cache[p.id]=PUSHAPI.sensorsUnder(p.id).catch(function(){return [];});
        return cache[p.id].then(function(L){
          var used=cache.used, F=[].concat(s.find), hit=[], j;   /* the first rule that matches wins: Physical memory before any memory */
          for(j=0;j<F.length&&!hit.length;j++)hit=L.filter(function(x){return F[j].test(x.sname+' '+x.type);});
          var m=hit.filter(function(x){return !used[x.id];})[0]||hit[0];   /* two gauges on one server: CPU and memory are different sensors anyway */
          if(m)used[m.id]=1;
          return m?{id:m.id,name:m.name}:null;
        });
      }
      chain=[p].concat(p.up||[]);
      for(i=0;i<chain.length;i++){k=chain[i].id===0?'g':KIND[chain[i].type];if(ks.indexOf(k)>=0&&(s.need!=='g'||chain[i].type!=='sensor'))return Promise.resolve({id:chain[i].id,name:chain[i].name});}
      return Promise.resolve(null);
    }
    function addSome(list){
      if(busy)return;busy=true;
      var p=picked(), cache={used:{}}, done=0, std=[];
      Promise.all(list.map(function(s){return targetFor(s,p,cache);})).then(function(tgs){
        list.forEach(function(s,i){
          var T=tplT(s.t), tg=tgs[i], lab=s.d.replace(/\s*\([^)]*\)$/,'')+(s.need==='s'?' (a sensor)':' (a probe, group or device)');
          if(!tg&&s.need!=='s'&&!p)tg={id:0,name:'Root',dflt:true};   /* counts and lists show all of PRTG until you choose, as in the templates */
          if(DASHAPI.addSuggest({t:s.t,cfg:s.cfg,w:s.w,h:s.h,label:lab},tg)!=null){done++;if(!tg)std.push(T?T.title:s.t);}
        });
        busy=false;
        if(done)fold(true,true);
        try{document.dispatchEvent(new CustomEvent('builditemadded'));}catch(e){}
        var msg=done+(done===1?' object':' objects')+' added'+(p?' for '+p.name:'')+'. ';
        msg+=std.length?('Choose what '+(std.length===1?'it':'they')+' should show ('+std.join(', ')+'): click it on the canvas, then a device or sensor in the device tree.'):'Click one on the canvas to change it with its bar.';
        try{if(DASHAPI.toast)DASHAPI.toast(msg);}catch(e){}
      }).catch(function(){busy=false;});
    }
    /* the Start your map card's button opens it */
    document.addEventListener('openwant',function(){
      try{document.dispatchEvent(new CustomEvent('gotodashtab',{detail:'add'}));}catch(e){}
      fold(false,true);try{var pn=box.closest('#panel')||document.getElementById('panel');if(pn)pn.scrollTop=0;else box.scrollIntoView({block:'nearest'});}catch(e){}   /* the top of the panel: scrolling the box to the top put it under the sticky header */
      box.classList.remove('deflash');void box.offsetWidth;box.classList.add('deflash');setTimeout(function(){box.classList.remove('deflash');},1800);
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
    (window.MSTPL||[]).forEach(function(T){NAMES['tpl:'+T.t]=T.title.toLowerCase();});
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
    if(bgBtn)bgBtn.addEventListener('click',function(e){e.stopPropagation();arm(null);hideExisting();dpShow(false);bgShow(bgPanel.hidden);});
    /* 2.23.0: Device icons: its own panel of pictures; a click on one puts it on the canvas at once and the panel stays open */
    var dpBtn=document.getElementById('devpicbtn'), dpPanel=document.getElementById('devpicpanel'), dpBuilt=false;
    function dpBuild(){
      if(dpBuilt||!window.OBJAPI||!OBJAPI.devPics)return;dpBuilt=true;
      var q=document.getElementById('devpicq'), g=document.getElementById('devpicg'), gr=document.getElementById('devpicgrid'), none=document.getElementById('devpicnone'), P=OBJAPI.devPics, btns;
      [['','All groups']].concat(P.groups.map(function(n,i){return [String(i),n];})).forEach(function(o){var op=document.createElement('option');op.value=o[0];op.textContent=o[1];g.appendChild(op);});
      btns=P.list().map(function(p){
        var b=document.createElement('button');b.type='button';b.title=p.name;b.setAttribute('aria-label','Add '+p.name);b.setAttribute('data-dp',p.id);
        b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+P.art(p.id)+'</svg>';
        b.__k=(p.id+' '+p.name+' '+(P.groups[p.group]||'')+' '+(p.words||'')).toLowerCase();b.__g=String(p.group);
        b.addEventListener('click',function(){
          var id=DASHAPI.addDevicePic&&DASHAPI.addDevicePic(p.id);if(!id)return;added();
          btns.forEach(function(x){x.classList.remove('just');});b.classList.add('just');
          try{if(DASHAPI.toast)DASHAPI.toast(p.name+' added. Drag a device from the tree onto it to show its status.');}catch(e){}
        });
        gr.appendChild(b);return b;
      });
      function filter(){var t=q.value.toLowerCase().split(/\s+/).filter(Boolean), gv=g.value, n=0;btns.forEach(function(b){var ok=(!gv||b.__g===gv)&&t.every(function(x){return b.__k.indexOf(x)>=0;});b.hidden=!ok;if(ok)n++;});none.hidden=n>0;}
      q.addEventListener('input',filter);g.addEventListener('change',filter);filter();
    }
    function dpShow(on){if(!dpBtn||!dpPanel)return;if(on)dpBuild();dpPanel.hidden=!on;dpBtn.classList.toggle('on',on);dpBtn.setAttribute('aria-expanded',on?'true':'false');}
    if(dpBtn)dpBtn.addEventListener('click',function(e){e.stopPropagation();arm(null);hideExisting();bgShow(false);dpShow(dpPanel.hidden);if(!dpPanel.hidden)try{dpPanel.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(x){}});
    /* 1.25.0: the Background object (one per map): added, or selected when the canvas has it already */
    var bgo=document.getElementById('bgobjadd');
    function bgoSync(){if(!bgo)return;var has=!!(window.DASHAPI&&DASHAPI.findTpl&&DASHAPI.findTpl('bg'));bgo.textContent=has?'Select the Background object':'Add the Background object';
      bgo.hidden=!(window.MSTPL||[]).some(function(T){return T.t==='bg';});}
    if(bgo){bgo.addEventListener('click',function(e){e.stopPropagation();var id=DASHAPI.findTpl&&DASHAPI.findTpl('bg');if(id)DASHAPI.select(id);else{DASHAPI.add('tpl:bg');added();}bgoSync();});
      bgoSync();document.addEventListener('dashselect',bgoSync);}
    var exBtn2=document.getElementById('showexisting');if(exBtn2)exBtn2.addEventListener('click',function(){bgShow(false);dpShow(false);});
    /* capture on the grid so the tool's own one-click add does not also run */
    grid.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('[data-add]');if(!b||!grid.contains(b))return;
      e.stopPropagation();
      var type=b.getAttribute('data-add');
      hideExisting();bgShow(false);dpShow(false);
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
  /* the Review changes strip opens the Add tab, where the changes to items already on the map are reviewed (the Existing PRTG maps section) */
  var rev=document.getElementById('exbarrev');
  if(rev)rev.addEventListener('click',function(){show('map');},true);
}catch(err){if(window.console)console.error('dashboard tabs',err);}
})();
/* @endregion: dashtabs */
