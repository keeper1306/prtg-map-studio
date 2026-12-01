  /* ---------- start: draw with the saved settings, then the gear (not in PRTG's hover preview) ---------- */
  /* in Map Studio's Map designer (see openBar): only the docked bar, nothing drawn */
  if(typeof ED==='object'&&ED){ED.cfg=clean(ED.cfg);return openBar(ED);}
  R.apply=apply;R.openFn=openBar;
  /* 1.21.0: PRTG's View Map loads the map's page again about every 30 to 60 s (measured on 26.4): it loads the new page first and
     removes the old one a moment later. With the old page go its timers and calls to PRTG, and the bar it left on the top page no
     longer answers clicks. So the new run takes over once the old page is gone: an open bar is opened again (with its menu), and a
     save that was waiting or under way is made again. A page still showing (View Map while PRTG's Map Designer tab runs) is left
     alone. */
  var oldDoc=(R.doc&&R.doc!==document&&!inPreview())?R.doc:null;
  if(!inPreview())R.doc=document;
  function docGone(dc){try{return !dc.defaultView;}catch(e){return true;}}
  function takeOver(late){
    var busy=!!(R.saving||R.saveT), oh=barHost();R.saving=null;R.saveT=null;R.again=false;
    if(oh){try{if(oh.__stop)oh.__stop();}catch(e){}oh.remove();}
    if(R.open&&R.where&&placeOf(root)!==R.where){R.open=false;R.undo=null;R.menu=null;root.classList.remove('mst-open');selRemove();}
    if(R.open){if(late)openBar();return;}   /* not late: opened below, after the gear */
    if(busy&&R.draft){
      var pend=R.draft;
      R.saving=saveShared(pend).then(function(){R.saving=null;R.draft=null;R.size=null;R.size0=null;R.savedSig=null;apply(savedRaw());return true;},
        function(){R.saving=null;R.draft=null;sizeRevert();apply(savedRaw());return false;});
    }
  }
  if(oldDoc&&(R.open||R.saving||R.saveT)){
    if(docGone(oldDoc))takeOver(false);
    else{var tries=0, iv=setInterval(function(){
      if(!document.documentElement.contains(root)||R.doc!==document||++tries>60){clearInterval(iv);return;}
      if(docGone(oldDoc)){clearInterval(iv);takeOver(true);}
    },500);}
  }
  apply(R.draft||savedRaw());   /* the bar's settings while it is open, or while closing still saves them */
  incompatNote();
  if(typeof previewHeight!=='function')previewTall();
  /* PRTG writes "Incompatible object type. This object only supports: Sensor." as plain text at the top of an object on the wrong
     kind of target: it is hidden, and said again inside the object, in plain words */
  function incompatNote(){
    var i, n, t, m=null, k, e;
    for(i=0;i<root.childNodes.length;i++){
      n=root.childNodes[i];t=n.nodeType===3?n.nodeValue:((n.nodeType===1&&!n.querySelector('.mst-incompat'))?n.textContent:'');
      if(t&&/Incompatible object type/i.test(t)&&t.length<300){m=/supports:?\s*([A-Za-z ,]+)/i.exec(t)||[];break;}
    }
    if(!m||root.querySelector('.mst-incompat'))return;
    k=String(m[1]||'another kind of object').trim().toLowerCase().replace(/probenode/g,'probe').split(/\s*,\s*/).filter(Boolean);
    k=k.length>1?k.slice(0,-1).join(', ')+' or '+k[k.length-1]:k[0];
    if(n.nodeType===3)n.nodeValue='';else n.style.display='none';
    e=document.createElement('div');e.className='mst-incompat';
    e.textContent='This '+NOUN+' shows '+(/^[aeiou]/.test(k)?'an ':'a ')+k+'. Choose one as its object in PRTG’s Map Designer.';
    e.style.cssText='position:absolute;left:8px;right:8px;bottom:8px;z-index:4;box-sizing:border-box;padding:8px 10px;border-radius:8px;'+
      'background:#FFF7ED;color:#7C2D12;border:1px solid #FDBA74;font:12px/1.35 Roboto,"Segoe UI",Arial,sans-serif;text-align:left';
    root.appendChild(e);
  }
  /* PRTG's preview gives an object a width but no height: objects without a drawing of their own height get their normal one */
  function previewTall(){
    if(!inPreview()||root.offsetHeight>=20)return;
    var iw=parseInt(root.getAttribute('initialwidth'),10)||300, ih=parseInt(root.getAttribute('initialheight'),10)||200, pw;
    if(root.offsetWidth<20){pw=(root.parentNode&&root.parentNode.clientWidth)||iw;root.style.width=Math.min(iw,pw)+'px';}   /* the fence has no width of its own there either */
    root.style.height=Math.round(ih*(root.offsetWidth||iw)/iw)+'px';
  }
  if(typeof onMutate==='function'&&window.MutationObserver){
    var mq=false, mo=new MutationObserver(function(){
      if(mq)return;mq=true;
      setTimeout(function(){mq=false;if(!document.documentElement.contains(root)){mo.disconnect();return;}onMutate();},300);
    });
    mo.observe(root,{childList:true,subtree:true});
  }
  if(inPreview())return;   /* 1.20.0: the gear shows in PRTG's Map Designer too (not in its preview) */
  if(isPublic()&&!readShared().publicGear)return;
  var g=el('button','mst-gear',GEAR,document);g.type='button';g.title='Change how this '+NOUN+' looks';g.setAttribute('aria-label','Change how this '+NOUN+' looks');
  ['mousedown','dblclick'].forEach(function(ev){g.addEventListener(ev,function(e){e.stopPropagation();});});
  g.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();var h=barHost();if(h){if(h.__close)h.__close();else{closeBar(false);apply(savedRaw());}}else openBar();});
  root.appendChild(g);
  if(R.open&&R.size)sizeApply();
  if(R.open&&!barHost())openBar();
  else if(R.open){root.classList.add('mst-open');if(!isPublic()&&!inDesigner())selShow();}
})();
