  /* ---------- the Link style: its drawing code is page-wide (PRTG's lines), not drawn inside the item ----------
     Map Studio's file runs mlsRuntime(settings) once. Here it runs again whenever the settings change (it stops the one before
     itself: one Link style per page, the last one to run wins), and the chip's picture follows the settings. */
  /* 1.24.0: kit.js's cleanSpec, with one more kind of setting: texts, each line's own text keyed "from_to" (the two items' subids).
     The Link style is the only type with it, so the shared code (and every other type's file) stays as it was: in one script the
     later declaration of a function wins. */
  function cleanSpec(o,c){
    Object.keys(SPEC).forEach(function(k){
      var s=SPEC[k], v=o[k], r;
      if(s[0]==='enum')r=(s[1].indexOf(v)>=0)?v:undefined;
      else if(s[0]==='int')r=int(v,s[1],s[2]);
      else if(s[0]==='bool')r=bool(v);
      else if(s[0]==='text'){r=txt(v,s[1]);if(r!==undefined)r=r.replace(/["]/g,'').trim();}
      else if(s[0]==='list'){if(Array.isArray(v)){r=[];v.forEach(function(x){if(s[1].indexOf(x)>=0&&r.indexOf(x)<0)r.push(x);});if(!r.length&&!s[2])r=undefined;}}
      else if(s[0]==='hex')r=hex(v);
      else if(s[0]==='texts'&&v&&typeof v==='object'&&!Array.isArray(v)){
        r={};
        Object.keys(v).slice(0,300).forEach(function(q){var t=txt(v[q],s[1]);if(/^\d+_\d+$/.test(q)&&t!==undefined){t=t.replace(/["]/g,'').trim();if(t)r[q]=t;}});
      }
      if(r!==undefined)c[k]=r;
    });
    return c;
  }
  function markupApply(m,t){
    var chip=root.querySelector('.mls-chip'), sv=chip&&chip.querySelector('svg'), ms=/<span class="mls-chip">(<svg[\s\S]*?<\/svg>)/.exec(t);
    if(sv&&ms&&sv.outerHTML!==ms[1]){var tmp=document.createElement('div');tmp.innerHTML=ms[1];if(tmp.firstChild)chip.replaceChild(tmp.firstChild,sv);}
    var c=EXP.lkCfg(m), s=JSON.stringify(c);
    if(root.__lkCfg===s&&window.__mls)return;
    root.__lkCfg=s;
    try{RT.mlsRuntime(c);}catch(e){if(window.console)console.warn('Map Studio test object:',e);}
  }
