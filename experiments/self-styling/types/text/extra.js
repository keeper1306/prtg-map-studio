  /* nothing to watch: the text is drawn from its settings only */
  /* 1.33.0: on the map, double-click the words to type them, as on Map Studio's canvas (the owner's request). Enter keeps them,
     Shift+Enter starts a new line, Escape leaves them as they were. The words go into the bar's own Words box, so they are saved for
     everyone like any change made in the bar (its Undo takes them back); a bar that was not open is closed again once they are
     saved. Only where the gear is (not in PRTG's preview, not on a public link without the gear); not in PRTG's Map Designer,
     where PRTG lays its own layer over every item; not on a text with a link, whose click opens the link. PRTG loads the map's page
     again about every 30 s: words still being typed then are lost with the old page. */
  var TYPING=null;
  function typeWords(e){
    var g=root.querySelector('.mst-gear'), box=root.querySelector('.msxt-b'), was, c, r, cs, ta, tip, old, done=false, w, h, fs, x, y;
    if(TYPING||!g||!box||inPreview()||inDesigner()||g.contains(e.target))return;
    c=eff(clean(R.draft||savedRaw()));
    if(linkOf(c))return;
    e.preventDefault();e.stopPropagation();
    was=!!barHost();
    old=String(c.txt==null?'':c.txt);
    cs=getComputedStyle(root.querySelector('.msxt-t')||box);r=root.getBoundingClientRect();
    w=Math.max(180,r.width);h=Math.max(44,r.height);fs=Math.max(12,Math.min(40,Math.round(parseFloat(cs.fontSize)||20)));
    x=Math.round(r.left+r.width/2-w/2);y=Math.round(r.top+r.height/2-h/2);
    ta=document.createElement('textarea');ta.value=old;ta.maxLength=400;ta.setAttribute('aria-label','The words of this text');ta.setAttribute('spellcheck','false');
    ta.style.cssText='position:fixed;z-index:100003;box-sizing:border-box;left:'+x+'px;top:'+y+'px;width:'+Math.round(w)+'px;height:'+Math.round(h)+'px;'+
      'margin:0;padding:6px 10px;resize:none;overflow:auto;font-family:'+cs.fontFamily+';font-size:'+fs+'px;font-weight:'+cs.fontWeight+';font-style:'+cs.fontStyle+
      ';line-height:1.25;text-transform:'+cs.textTransform+';text-align:'+c.align+';color:#0f172a;background:#fff;border:2px solid #2f80ed;border-radius:6px;'+
      'outline:none;box-shadow:0 4px 14px rgba(15,23,42,.25)';
    tip=document.createElement('div');tip.textContent='Enter: done · Shift+Enter: new line · Esc: cancel';
    tip.style.cssText='position:fixed;z-index:100003;left:'+x+'px;top:'+(y+Math.round(h)+4)+'px;font:12px/1.4 Roboto,"Segoe UI",Arial,sans-serif;color:#fff;'+
      'background:rgba(15,23,42,.85);padding:2px 8px;border-radius:4px;white-space:nowrap;pointer-events:none';
    function end(save){
      if(done)return;done=true;TYPING=null;
      var v=ta.value.replace(/\r/g,''), hb, sr, mb, area;
      [ta,tip].forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n);});
      if(!save||v===old)return;
      if(!barHost())openBar();
      hb=barHost();sr=hb&&hb.shadowRoot;if(!sr)return;
      mb=[].filter.call(sr.querySelectorAll('button.t'),function(b){return /^Text\b/.test(b.textContent);})[0];if(!mb)return;
      mb.click();   /* the bar's Text menu: its Words box is the first text area */
      area=mb.parentNode.querySelector('.pop textarea');
      if(area){area.value=v;area.dispatchEvent(new Event('change'));}
      mb.click();   /* and closed again */
      if(!was&&hb.__close)hb.__close();   /* saves now and closes the bar opened for it */
    }
    ['mousedown','click','dblclick','keyup','keypress'].forEach(function(ev){ta.addEventListener(ev,function(k){k.stopPropagation();});});
    ta.addEventListener('keydown',function(k){k.stopPropagation();if(k.key==='Enter'&&!k.shiftKey){k.preventDefault();end(true);}else if(k.key==='Escape'){k.preventDefault();end(false);}});
    ta.addEventListener('blur',function(){end(true);});
    document.body.appendChild(ta);document.body.appendChild(tip);TYPING={end:end};
    ta.focus();ta.select();
  }
  root.addEventListener('dblclick',typeWords);
