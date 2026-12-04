  /* 1.41.0: "Updated 17 s ago": when PRTG last checked the sensor (<#objectstatus name="lastcheck">, which PRTG writes as
     "date [17 s ago]"); PRTG sends the map again about every 30 s, so the time stays fresh without a timer */
  function luDraw(m){
    var b=root.querySelector('.tlu'), lc=root.querySelector('.tlu-lc')||root.querySelector('.eqs-lc'), on=!!m.lu&&m.kind!=='camera'&&m.kind!=='equip', t, mm, g;
    if(!on||!lc){if(b)b.parentNode.removeChild(b);return;}
    t=String(lc.textContent||'').replace(/\s+/g,' ').trim();mm=/\[([^\]]+)\]/.exec(t);
    if(!b){b=document.createElement('div');b.className='tlu';root.appendChild(b);}
    g=root.querySelector('.gsub')||root.querySelector('.gbox')||root;
    b.style.cssText='position:absolute;right:8px;bottom:4px;z-index:2;font:500 10.5px/1.3 Roboto,"Segoe UI",Arial,sans-serif;opacity:.75;pointer-events:none;white-space:nowrap;color:'+getComputedStyle(g).color;
    b.textContent=mm?'Updated '+mm[1]:(t?'Updated '+t:'Not checked yet');
    b.title=t.replace(/\s*\[[^\]]*\]\s*/,'').trim();
  }
  function markupApply(m){luDraw(m);}
