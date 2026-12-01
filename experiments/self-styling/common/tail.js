  /* ---------- start: draw with the saved settings, then the gear (not in PRTG's Map Designer or its hover preview) ---------- */
  /* in Map Studio's Map designer (see openBar): only the docked bar, nothing drawn */
  if(typeof ED==='object'&&ED){ED.cfg=clean(ED.cfg);return openBar(ED);}
  R.apply=apply;R.openFn=openBar;
  apply(R.open&&R.draft?R.draft:savedRaw());
  if(typeof onMutate==='function'&&window.MutationObserver){
    var mq=false, mo=new MutationObserver(function(){
      if(mq)return;mq=true;
      setTimeout(function(){mq=false;if(!document.documentElement.contains(root)){mo.disconnect();return;}onMutate();},300);
    });
    mo.observe(root,{childList:true,subtree:true});
  }
  if(inPreview()||inDesigner())return;
  if(isPublic()&&!readShared().publicGear)return;
  var g=el('button','mst-gear',GEAR,document);g.type='button';g.title='Change how this '+NOUN+' looks';g.setAttribute('aria-label','Change how this '+NOUN+' looks');
  ['mousedown','dblclick'].forEach(function(ev){g.addEventListener(ev,function(e){e.stopPropagation();});});
  g.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();if(barHost()){closeBar(false);apply(savedRaw());}else openBar();});
  root.appendChild(g);
  if(R.open&&R.size)sizeApply();
  if(R.open&&!barHost())openBar();
  else if(R.open){root.classList.add('mst-open');if(!isPublic())selShow();}
})();
