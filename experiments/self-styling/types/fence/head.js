  /* ---------- Fence / line (1.18.0): Map Studio's own shared file for the fences and lines drawn in the Map designer, with a gear.
     Its settings are its drawing's own (the points in % of the box, the line, where it breaks, the words), kept in the item's HTML
     Before as <i class="msf-cfg"> just as Map Studio writes them. The points are moved in Map Studio's Map designer; the gear
     changes the rest. ---------- */
  /*__PRE__*/
  var FONTS=[['Roboto','Roboto',1]];
  var LABELS=[['none','No words'],['words','My own words'],['message','What the sensor says']];
  var DASHES=[['never','Solid'],['notup','Dashed while it is not up'],['always','Always dashed']];
  function pt(p){
    if(!Array.isArray(p)||p.length!==2)return null;
    var x=+p[0], y=+p[1];if(!isFinite(x)||!isFinite(y))return null;
    return [Math.max(-20,Math.min(120,Math.round(x*10)/10)),Math.max(-20,Math.min(120,Math.round(y*10)/10))];
  }
  function clean(o){
    var c={}, v;
    if(!o||typeof o!=='object')return c;
    function put(k,x){if(x!==undefined)c[k]=x;}
    if(Array.isArray(o.pts)){v=o.pts.map(pt).filter(Boolean);if(v.length>=2&&v.length<=80)c.pts=v;}
    ['closed','smooth','posts','glow','tint','hideUp','gap','anim','edge','publicGear'].forEach(function(k){put(k,bool(o[k]));});
    put('lw',int(o.lw,1,40));put('brk',int(o.brk,1,80));
    put('dash',has(DASHES,o.dash)?o.dash:undefined);put('label',has(LABELS,o.label)?o.label:undefined);
    v=txt(o.words,120);if(v!==undefined)put('words',v.trim());
    return c;
  }
  function eff(d){return mix(CFG0,d||{});}
  function sides(e){var n=(e.pts||[]).length;return e.closed===false?Math.max(1,n-1):n;}
  function apply(d){fenceRuntime(root,mix(CFG0,clean(d)));}
