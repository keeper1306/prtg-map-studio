  /* ---------- the Link style: its drawing code is page-wide (PRTG's lines), not drawn inside the item ----------
     Map Studio's file runs mlsRuntime(settings) once. Here it runs again whenever the settings change (it stops the one before
     itself: one Link style per page, the last one to run wins), and the chip's picture follows the settings. */
  function markupApply(m,t){
    var chip=root.querySelector('.mls-chip'), sv=chip&&chip.querySelector('svg'), ms=/<span class="mls-chip">(<svg[\s\S]*?<\/svg>)/.exec(t);
    if(sv&&ms&&sv.outerHTML!==ms[1]){var tmp=document.createElement('div');tmp.innerHTML=ms[1];if(tmp.firstChild)chip.replaceChild(tmp.firstChild,sv);}
    var c=EXP.lkCfg(m), s=JSON.stringify(c);
    if(root.__lkCfg===s&&window.__mls)return;
    root.__lkCfg=s;
    try{RT.mlsRuntime(c);}catch(e){if(window.console)console.warn('Map Studio test object:',e);}
  }
