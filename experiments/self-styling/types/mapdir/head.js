  /* ---------- Map directory (1.18.0): Map Studio's own shared file for the links to every map, with a gear. Its settings are its
     drawing's own (style, title, groups, colours, and a copy of the map list for pages that cannot ask PRTG), kept in the item's
     HTML Before as <i class="msd-cfg"> just as Map Studio writes them. ---------- */
  /*__PRE__*/
  var FONTS=[['Roboto','Roboto',1]];
  /* 1.19.0: Map Studio's 13 looks. Picking one writes its colours into the settings (Map Studio's own Map directory editor reads
     colours, not looks) */
  var LOOKS=__LOOKS__;
  var LOOKNAMES=__LOOKNAMES__;
  function lookCols(L){return {bg:L.card?L.bg:'#FFFFFF',card:L.hover||L.bg,text:L.text,muted:L.muted,line:L.line,accent:L.accent,onAcc:inkOn(L.accent)};}
  var NAVS=[['show','The map itself, full screen'],['map','The map’s page in PRTG (with its tabs)'],['new','The map in the new interface']];
  var COLKEYS=['bg','card','text','muted','line','accent','onAcc'];
  function clean(o){
    var c={}, v;
    if(!o||typeof o!=='object')return c;
    function put(k,x){if(x!==undefined)c[k]=x;}
    put('style',has(MDSTYLES,o.style)?o.style:undefined);put('look',lookByName(o.look)?o.look:undefined);put('nav',has(NAVS,o.nav)?o.nav:undefined);
    v=txt(o.title,80);if(v!==undefined)put('title',v);
    v=txt(o.group,20);if(v!==undefined)put('group',v);
    v=txt(o.hide,200);if(v!==undefined)put('hide',v);
    put('fs',int(o.fs,8,60));
    ['showCur','bgOn','newtab','publicGear'].forEach(function(k){put(k,bool(o[k]));});
    COLKEYS.forEach(function(k){put(k,hex(o[k]));});
    if(Array.isArray(o.snap))put('snap',o.snap.slice(0,500).map(function(m){return m&&typeof m==='object'?{id:int(m.id,0,99999999)||0,name:txt(m.name,120)||''}:null;}).filter(function(m){return m&&m.id;}));
    return c;
  }
  function eff(d){return mix(CFG0,d||{});}
  function themeOf(e){var k, out='';for(k in MDTHEMES)if(MDTHEMES[k].bg===e.bg&&MDTHEMES[k].card===e.card)out=k;return out;}
  /* the list of maps is asked once; a change in the bar draws again from it a moment later */
  var DT=null;
  function apply(d){
    var C=mix(CFG0,clean(d));
    clearTimeout(DT);
    if(!root.__mdOnce){root.__mdOnce=1;mdRuntime(root,C,mdMarkup);return;}
    DT=setTimeout(function(){mdRuntime(root,C,mdMarkup);},150);
  }
