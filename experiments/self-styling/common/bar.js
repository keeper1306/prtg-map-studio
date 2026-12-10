  /* ---------- the floating bar (built like Map Studio's): shared frame, saving and placement; each type adds its own menus ---------- */
  var GEAR=__GEAR__;
  var BCSS=__BCSS__;
  /* the bar goes on the top page, so the map's frame cannot cut it off */
  var TOPDOC;try{TOPDOC=window.top.document;TOPDOC.body.appendChild;}catch(e){TOPDOC=document;}
  function el(tag,cls,html,doc){var e=(doc||TOPDOC).createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function barHost(){return TOPDOC.querySelector('[data-mst-bar="'+KEY+'"]');}
  function liveRoot(){return document.getElementById(root.id)||root;}
  function applyLive(c){if(R.apply)R.apply(c);else apply(c);}
  function closeBar(keepDraft){
    var h=barHost();if(h){if(h.__stop)h.__stop();h.remove();}
    R.open=false;R.undo=null;if(!keepDraft){R.draft=null;sizeRevert();}selRemove();
    var r=liveRoot();if(r)r.classList.remove('mst-open');
  }
  /* 2.9.0: on the map, double-click the title to type a new one (as a Text's words since 1.33.0). Enter keeps it, Escape leaves it
     as it was. It goes into the bar's own Title box, so it is saved for everyone like any change made in the bar; a bar that was not
     open is closed again once it is saved. Only where the gear is; not in PRTG's preview or Map Designer. */
  var TTYPE=null;
  function titleTyping(sel){
    if(typeof ED==='object'&&ED)return;
    root.addEventListener('dblclick',function(e){
      var g=root.querySelector('.mst-gear'), t=e.target&&e.target.closest&&e.target.closest(sel), was, r, cs, inp, tip, old, done=false, w, h;
      if(TTYPE||!g||!t||!root.contains(t)||inPreview()||inDesigner()||root.classList.contains('mst-pick'))return;
      e.preventDefault();e.stopPropagation();
      was=!!barHost();old=String(t.textContent||'').replace(/\s+/g,' ').trim();
      cs=getComputedStyle(t);r=t.getBoundingClientRect();w=Math.max(180,r.width);h=Math.max(30,r.height+6);
      inp=document.createElement('input');inp.type='text';inp.value=old;inp.maxLength=80;inp.setAttribute('aria-label','The title of this object');inp.setAttribute('spellcheck','false');
      inp.style.cssText='position:fixed;z-index:100003;box-sizing:border-box;left:'+Math.round(r.left)+'px;top:'+Math.round(r.top+r.height/2-h/2)+'px;width:'+Math.round(w)+'px;height:'+Math.round(h)+'px;'+
        'margin:0;padding:2px 8px;font-family:'+cs.fontFamily+';font-size:'+Math.max(12,Math.min(40,Math.round(parseFloat(cs.fontSize)||14)))+'px;font-weight:'+cs.fontWeight+
        ';color:#0f172a;background:#fff;border:2px solid #2f80ed;border-radius:6px;outline:none;box-shadow:0 4px 14px rgba(15,23,42,.25)';
      tip=document.createElement('div');tip.textContent='Enter: done · Esc: cancel';
      tip.style.cssText='position:fixed;z-index:100003;left:'+Math.round(r.left)+'px;top:'+Math.round(r.top+r.height/2+h/2+4)+'px;font:12px/1.4 Roboto,"Segoe UI",Arial,sans-serif;color:#fff;'+
        'background:rgba(15,23,42,.85);padding:2px 8px;border-radius:4px;white-space:nowrap;pointer-events:none';
      function end(save){
        if(done)return;done=true;TTYPE=null;
        var v=inp.value.replace(/\s+/g,' ').trim(), hb, sr, mb, box;
        [inp,tip].forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n);});
        if(!save||v===old)return;
        if(!barHost())openBar();
        hb=barHost();sr=hb&&hb.shadowRoot;if(!sr)return;
        mb=[].filter.call(sr.querySelectorAll('button.t'),function(b){return /^Title\b/.test(b.textContent);})[0];if(!mb)return;
        mb.click();   /* the bar's Title menu: its first box is the title's text */
        box=mb.parentNode.querySelector('.pop input[type=text]');
        if(box){box.value=v;box.dispatchEvent(new Event('input'));}
        mb.click();   /* and closed again */
        if(!was&&hb.__close)hb.__close();   /* saves now and closes the bar opened for it */
      }
      ['mousedown','click','dblclick','keyup','keypress'].forEach(function(ev){inp.addEventListener(ev,function(k){k.stopPropagation();});});
      inp.addEventListener('keydown',function(k){k.stopPropagation();if(k.key==='Enter'){k.preventDefault();end(true);}else if(k.key==='Escape'){k.preventDefault();end(false);}});
      inp.addEventListener('blur',function(){end(true);});
      document.body.appendChild(inp);document.body.appendChild(tip);TTYPE={end:end};
      inp.focus();inp.select();
    });
  }
  /* where the object is on the top page */
  function topRect(el){
    var r=(el||liveRoot()).getBoundingClientRect(), x=r.left, y=r.top, w=window, fe;
    try{while(w!==w.top&&(fe=w.frameElement)){var f=fe.getBoundingClientRect();x+=f.left+fe.clientLeft;y+=f.top+fe.clientTop;w=w.parent;}}catch(e){}
    return {left:x,top:y,right:x+r.width,bottom:y+r.height,width:r.width,height:r.height};
  }
  /* where the object is shown: View Map, PRTG's Map Designer or its preview (a bar closes when its object is no longer where it
     was opened: PRTG's Map Designer tab has an element with the same id) */
  function placeOf(r){return (r.closest&&r.closest('#mapeditor'))?'designer':((r.closest&&r.closest('.previewloading'))?'preview':'map');}
  /* the top of the map's own area: a bar is kept below PRTG's tabs */
  function areaTop(){var p=liveRoot().offsetParent;return p?Math.max(8,topRect(p).top):8;}
  /* ED (Map Studio's Map designer): the same bar, docked in Map Studio's side panel (ED.host), editing ED.cfg; each change goes to
     ED.change. No Save menu (Map Studio's Push publishes), no outline, nothing drawn on a map. */
  var DOCKCSS='.bar{position:static;box-shadow:none;border:0;padding:0;width:auto;max-width:none;background:transparent}'+
    '.m{display:contents}.pop{position:static;order:99;flex:1 0 100%;width:auto!important;max-height:none!important;margin:4px 0 6px;box-shadow:none}'+
    '.shots{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}.s{width:110px}';
  /* 1.22.0: ED.float: the bar floats over Map Studio's canvas next to the selected item, as the gear opens it on the map (ED.host is
     inside Map Studio's own floating box, which places it); ED.extra(U) adds Map Studio's own buttons, × calls ED.close */
  var FLOATCSS='.bar{position:static;max-width:min(880px,calc(100vw - 16px))}';
  function openBar(ED){
    if(!ED&&barHost())return;
    if(!ED){R.open=true;if(!R.draft)R.draft=savedRaw();}
    var d=ED?ED.cfg:R.draft, pub=ED?false:isPublic(), view=TOPDOC.defaultView||window;
    if(!ED){liveRoot().classList.add('mst-open');if(!pub&&!inDesigner())selShow();}   /* PRTG's Map Designer has its own size handles */
    /* one bar at a time: another object's bar closes (saving what it has not saved yet) */
    if(!ED)[].forEach.call(TOPDOC.querySelectorAll('[data-mst-bar]'),function(h){if(h.__close)h.__close();else h.remove();});
    var host=el('div'), where=ED?'':placeOf(liveRoot());if(!ED)R.where=where;
    if(ED)ED.host.appendChild(host);else{host.setAttribute('data-mst-bar',KEY);TOPDOC.body.appendChild(host);}
    var sh=host.attachShadow({mode:'open'});
    var FL=!!(ED&&ED.float), stl=el('style');stl.textContent=BCSS+(ED?(FL?FLOATCSS:DOCKCSS):'');sh.appendChild(stl);
    var bar=el('div','bar');sh.appendChild(bar);
    var r1=el('div','r'), r2=el('div','r');bar.appendChild(r1);bar.appendChild(r2);
    var syncs=[];
    function E(){return eff(d);}
    function sync(){syncs.forEach(function(f){f();});dirtyShow();}
    function change(){if(ED)ED.change(clean(d));else applyLive(d);dirtyShow();}
    function sep(row){row.appendChild(el('span','sep'));}

    /* ---- small controls ---- */
    function lab(row,text,ctl){var w=el('label','lab');w.appendChild(el('b','',esc(text)));w.appendChild(ctl);row.appendChild(w);return w;}
    function numBox(row,text,key,min,max){
      var i=el('input','n');i.type='number';i.min=min;i.max=max;
      function show(){i.value=E()[key];}
      i.addEventListener('change',function(){var n=int(i.value,min,max);if(n===undefined){show();return;}d[key]=n;change();sync();});
      syncs.push(show);lab(row,text,i);return i;
    }
    function toggle(row,text,key,tip){
      var b=el('button','t',esc(text));b.type='button';if(tip)b.title=tip;
      b.addEventListener('click',function(){d[key]=!E()[key];change();sync();});
      syncs.push(function(){b.classList.toggle('on',!!E()[key]);});row.appendChild(b);return b;
    }
    /* 1.34.0: an option that is on or off, as a checkbox with its words (the owner found a button with only a name unclear) */
    function check(row,text,key,tip){
      var w=el('label','t ck'), i=el('input');i.type='checkbox';w.appendChild(i);w.appendChild(el('span','',esc(text)));if(tip)w.title=tip;
      i.addEventListener('change',function(){d[key]=i.checked;change();sync();});
      syncs.push(function(){i.checked=!!E()[key];});row.appendChild(w);return w;
    }
    function sel(opts,key,cls){
      var s=el('select',cls||'s');
      opts.forEach(function(o){var op=el('option');op.value=o[0];op.textContent=o[1];s.appendChild(op);});
      s.addEventListener('change',function(){d[key]=s.value;change();sync();});
      syncs.push(function(){s.value=String(E()[key]);});return s;
    }

    /* ---- menus ---- */
    var openPop=null, menuBtns=[];
    function closePops(){pickStop();if(openPop){openPop.hidden=true;openPop.__btn.classList.remove('open');openPop=null;}if(!ED)R.menu=null;}
    function menu(row,text,build,cls){
      var m=el('span','m'), b=el('button','t'+(cls?' '+cls:''),esc(text)+' <i>▾</i>'), pop=el('div','pop'), mi=menuBtns.length;menuBtns.push(b);
      b.type='button';pop.hidden=true;pop.__btn=b;m.appendChild(b);m.appendChild(pop);row.appendChild(m);
      var built=false;
      b.addEventListener('click',function(e){
        e.stopPropagation();
        if(openPop===pop){closePops();return;}
        closePops();
        if(!built){build(pop);if(text==='Colors')backBtn(pop);built=true;sync();}
        pop.hidden=false;b.classList.add('open');openPop=pop;if(!ED||FL)placePop(pop,b);if(!ED)R.menu=mi+1;
        pickStart(pop);
      });
      return b;
    }
    function placePop(pop,b){
      pop.classList.remove('up');pop.style.left='0px';pop.style.maxHeight='';
      var vh=view.innerHeight, vw=view.innerWidth, br=b.getBoundingClientRect(), below=vh-br.bottom-14, above=br.top-14;
      if(below<260&&above>below){pop.classList.add('up');pop.style.maxHeight=Math.max(160,above)+'px';}
      else pop.style.maxHeight=Math.max(160,below)+'px';
      var pr=pop.getBoundingClientRect();
      if(pr.right>vw-8)pop.style.left=Math.round(vw-8-pr.right)+'px';
    }
    function pf(pop,text){var w=el('div','pf');if(text)w.appendChild(el('div','pl',esc(text)));pop.appendChild(w);return w;}
    function pfRange(pop,text,key,min,max,unit){
      var w=pf(pop,text), g=el('div','rg','<input type="range" min="'+min+'" max="'+max+'" step="1"><output></output>');w.appendChild(g);
      var i=g.querySelector('input'), o=g.querySelector('output'), u=unit==null?' px':unit;
      function show(){i.value=E()[key];o.textContent=E()[key]+u;}
      i.addEventListener('input',function(){d[key]=parseInt(i.value,10);o.textContent=d[key]+u;change();});
      syncs.push(show);
    }
    function pfCheck(pop,text,key){
      var w=el('label','pc','<input type="checkbox"><span>'+esc(text)+'</span>'), c=w.querySelector('input');
      c.addEventListener('change',function(){d[key]=c.checked;change();sync();});
      syncs.push(function(){c.checked=!!E()[key];});pop.appendChild(w);return c;
    }
    function pfSeg(pop,text,opts,key){
      var w=pf(pop,text), g=el('div','seg');w.appendChild(g);
      opts.forEach(function(o){var b=el('button','',esc(o[1]));b.type='button';b.setAttribute('data-v',o[0]);
        b.addEventListener('click',function(){d[key]=o[0];change();sync();});g.appendChild(b);});
      syncs.push(function(){[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===String(E()[key]));});});
      return g;
    }
    function pfSelect(pop,text,opts,key){var w=pf(pop,text), s=sel(opts,key,'ps');w.appendChild(s);return s;}
    /* 2.9.0: a part's colour: its name and a swatch; a click opens 8 colour dots (the look's own colours first, then common ones),
       More colours (the full picker) and ↺ (back to the look's colour). One part open at a time. */
    var COMMONDOTS=['#FFFFFF','#F2F4F7','#CBD5E1','#64748B','#1F2233','#0F172A','#007DB8','#38BDF8','#B8C419','#E30613'];
    function lookCols(){
      try{
        var e=E(), L;
        if(typeof lookBase==='function'){L=lookBase(e.look);return [L.cardBg,L.text,L.muted,L.titleBg,L.accent,L.line];}
        if(typeof LOOKS!=='undefined'&&e.look&&LOOKS[e.look]){L=LOOKS[e.look];return [L.bg,L.text,L.muted,L.tbg,L.accent||L.link,L.line];}
      }catch(x){}
      return [];
    }
    function dotCols(){
      var out=[];
      lookCols().concat(COMMONDOTS).forEach(function(c){c=String(c||'').toUpperCase();if(/^#[0-9A-F]{6}$/.test(c)&&out.indexOf(c)<0&&out.length<8)out.push(c);});
      return out;
    }
    function pfColor(pop,text,get,set,reset){
      var w=el('div','co','<div class="coh"><i class="sw"></i><span>'+esc(text)+'</span><b class="slot"></b>'+
        '<button type="button" class="cp" title="Back to the look’s colour" aria-label="Back to the look’s colour">↺</button></div><div class="dots"></div>');
      var h=w.firstChild, sw=h.querySelector('.sw'), dt=w.lastChild, mo=el('label','more','<input type="color"><span>More colours</span>'), i=mo.querySelector('input'), dl=[];
      for(var k=0;k<8;k++){
        var b=el('button','dt');b.type='button';
        b.addEventListener('click',function(){set(this.getAttribute('data-v'));change();sync();});
        dt.appendChild(b);dl.push(b);
      }
      dt.appendChild(mo);
      w.__open=function(){[].forEach.call(pop.querySelectorAll('.co.open'),function(x){if(x!==w)x.classList.remove('open');});w.classList.add('open');};
      h.addEventListener('click',function(e){
        if(e.target.closest&&e.target.closest('.cp,.slot'))return;
        if(w.classList.contains('open'))w.classList.remove('open');else w.__open();
      });
      i.addEventListener('input',function(){set(i.value);sw.style.background=i.value;change();});
      h.querySelector('.cp').addEventListener('click',function(){reset();change();sync();});
      syncs.push(function(){
        var v=String(get()), c=dotCols();i.value=v;sw.style.background=v;
        dl.forEach(function(b,j){var x=c[j]||'#FFFFFF';b.setAttribute('data-v',x);b.style.background=x;b.title=x;b.classList.toggle('on',x===v.toUpperCase());});
      });
      w.__get=get;w.__reset=reset;(pop.__rows||(pop.__rows=[])).push(w);
      pop.appendChild(w);return w;
    }
    /* the bottom of a Colours menu: every part back to the look's colour (pop.__back: what else a type clears) */
    function backBtn(pop){
      if(!pop.__rows||pop.__rows.length<2)return;
      var b=el('button','b back','↺ Back to the look’s colours');b.type='button';
      b.addEventListener('click',function(){pop.__rows.forEach(function(w){w.__reset();});if(pop.__back)pop.__back();change();sync();});
      pop.appendChild(b);
    }
    /* 2.3.0: the Colours menu's quick sets (s: name, see, fg, bg; 2.9.0: mu, ac, tb, drawn as a small card); a set with no colours is
       the look's own, drawn in the look's colours */
    function qpic(s){
      var own=!s.see&&!s.bg&&!s.fg, L=own?lookCols():[], bg=s.bg||L[0]||'#FFFFFF', fg=s.fg||L[1]||'#383B47', mu=s.mu||L[2]||fg, tb=s.tb||L[3]||'', ac=s.ac||L[4]||fg;
      return '<i class="qp'+(s.see?' chk':'')+'" style="'+(s.see?'':'background:'+bg)+'"><b style="background:'+(tb||'transparent')+'"></b>'+
        '<u style="top:13px;background:'+fg+';right:28%"></u><u style="top:19px;background:'+mu+';right:48%"></u><s style="background:'+ac+'"></s></i>';
    }
    function pfQuick(pop,sets,isOn,apply){
      pop.appendChild(el('div','ph','Colour sets'));var q=el('div','qs');pop.appendChild(q);
      sets.forEach(function(s){
        var b=el('button','');b.type='button';
        b.innerHTML=qpic(s)+'<span>'+esc(s.name)+'</span>';
        b.addEventListener('click',function(){apply(s);change();sync();});q.appendChild(b);
      });
      syncs.push(function(){[].forEach.call(q.children,function(b,i){
        b.classList.toggle('on',!!isOn(sets[i]));
        var s=sets[i];if(!s.see&&!s.bg&&!s.fg)b.firstChild.outerHTML=qpic(s);
      });});
    }
    /* 2.9.0: the status colour sets as rows of their six colours (list: [key, name, [up, warning, down, unusual, paused, unknown]]); the
       set the look has anyway is not kept in the settings */
    var SETNAMES={prtg:'PRTG standard',safe:'Colour-blind safe',fresh:'Soft',vivid:'Vivid',bright:'Bright, for dark cards'}, SETORDER=['prtg','safe','fresh','vivid','bright'];
    function pfSets(pop,list,key){
      var g=el('div','sets');
      list=list.slice().sort(function(a,b){var x=SETORDER.indexOf(a[0]), y=SETORDER.indexOf(b[0]);return (x<0?99:x)-(y<0?99:y);});
      list.forEach(function(s){
        var b=el('button','set','<span>'+esc(SETNAMES[s[0]]||s[1])+'</span>'+(s[2]?'<em>'+s[2].map(function(c){return '<i style="background:'+c+'"></i>';}).join('')+'</em>':''));
        b.type='button';b.setAttribute('data-v',s[0]);
        b.addEventListener('click',function(){delete d[key];if(String(E()[key]||'prtg')!==s[0])d[key]=s[0];change();sync();});g.appendChild(b);
      });
      syncs.push(function(){var v=String(E()[key]||'prtg');[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===v);});});
      pop.appendChild(g);return g;
    }
    /* a row's part outlined on the object while the mouse is over the row; 2.9.0: and, while the menu is open, a click on that part
       of the object opens the row (pickStart) */
    function pickEl(w){var r=liveRoot();return (w.__sel&&r.querySelector(w.__sel))||r;}
    function markPart(w,sel){
      function mk(on){
        try{var t=pickEl(w);
          if(on){t.__msol=t.style.outline;t.__msoo=t.style.outlineOffset;t.style.outline='2px dashed #E24B4A';t.style.outlineOffset='2px';}
          else{t.style.outline=t.__msol||'';t.style.outlineOffset=t.__msoo||'';}}catch(e){}
      }
      w.__sel=sel||'';
      var p=w.parentNode;if(p)(p.__parts||(p.__parts=[])).push(w);
      w.addEventListener('mouseenter',function(){mk(true);});w.addEventListener('mouseleave',function(){mk(false);});
    }
    var PK=null;
    function rgbOf(s){var m=/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(s||'');return (!m||m[4]==='0')?null:[+m[1],+m[2],+m[3]];}
    function hexRgb(h){var m=/^#([0-9a-f]{6})$/i.exec(h||'');if(!m)return null;var n=parseInt(m[1],16);return [n>>16,(n>>8)&255,n&255];}
    /* the row for what is under the mouse: the rows whose part holds it, the smallest part first; parts shared by several rows
       (words, small text and highlights in one card) go by the colour that is closest to what is under the mouse */
    function pickFind(t){
      var best=[], bd=-1, r=liveRoot();
      if(!t||t.nodeType!==1||(t.closest&&t.closest('.mst-gear')))return null;
      PK.pop.__parts.forEach(function(w){
        if(w.style.display==='none')return;
        var e=pickEl(w), dep=0, x=e;if(!e.contains(t))return;
        while(x&&x!==r){dep++;x=x.parentNode;}
        if(dep>bd){bd=dep;best=[w];}else if(dep===bd)best.push(w);
      });
      if(best.length<2)return best[0]||null;
      var cs=getComputedStyle(t), txt=[].some.call(t.childNodes,function(n){return n.nodeType===3&&/\S/.test(n.nodeValue);});
      var cols=[(txt&&!(t instanceof SVGElement))?cs.color:'',cs.backgroundColor,cs.fill,cs.stroke].map(rgbOf).filter(Boolean), pick=best[0], md=1e9;
      best.forEach(function(w){
        var c=hexRgb(w.__get&&w.__get());if(!c)return;
        cols.forEach(function(k){var dd=Math.abs(c[0]-k[0])+Math.abs(c[1]-k[1])+Math.abs(c[2]-k[2]);if(dd<md){md=dd;pick=w;}});
      });
      return pick;
    }
    function pkMark(w){
      if(PK.w===w)return;
      if(PK.w){var o=PK.el;o.style.outline=o.__pko||'';o.style.outlineOffset=o.__pkoo||'';PK.w.classList.remove('hot');}
      PK.w=w;PK.el=w?pickEl(w):null;
      if(w){var n=PK.el;n.__pko=n.style.outline;n.__pkoo=n.style.outlineOffset;n.style.outline='2px dashed #E24B4A';n.style.outlineOffset='2px';w.classList.add('hot');}
    }
    function pkOver(e){if(PK)pkMark(pickFind(e.target));}
    function pkLeave(){if(PK)pkMark(null);}
    function pkStop(e){if(e.target.closest&&e.target.closest('.mst-gear'))return;e.stopPropagation();e.preventDefault();}
    function pkClick(e){
      if(!PK||(e.target.closest&&e.target.closest('.mst-gear')))return;
      e.stopPropagation();e.preventDefault();
      var w=pickFind(e.target);if(w&&w.__open){w.__open();try{w.scrollIntoView({block:'nearest'});}catch(x){}}
    }
    var PKEV=[['mouseover',pkOver,true],['mouseleave',pkLeave,false],['click',pkClick,true],['dblclick',pkStop,true],['mousedown',pkStop,true]];
    function pickStart(pop){
      if(PK||!pop.__parts||!pop.__parts.length)return;
      /* 2.10.0: in Map Studio the object is drawn in a sealed frame: Map Studio asks the frame what is where (ED.pick) */
      if(ED){
        if(!ED.pick)return;
        PK={pop:pop,ed:true,w:null};
        var on=ED.pick.start(function(){return pop.__parts.map(function(w){return {sel:w.__sel,col:String((w.__get&&w.__get())||''),on:w.style.display!=='none'};});},
          function(kind,i){
            if(!PK||PK.pop!==pop)return;
            var w=i>=0?pop.__parts[i]:null;
            if(PK.w&&PK.w!==w)PK.w.classList.remove('hot');
            PK.w=w;if(w)w.classList.add('hot');
            if(kind==='pick'&&w){w.__open();try{w.scrollIntoView({block:'nearest'});}catch(x){}}
          });
        if(!on)PK=null;
        return;
      }
      var r;try{r=liveRoot();}catch(x){return;}
      if(!r||!r.addEventListener||inPreview()||inDesigner())return;
      PK={pop:pop,root:r,w:null,el:null,cur:r.style.cursor};
      r.style.cursor='crosshair';r.classList.add('mst-pick');
      PKEV.forEach(function(v){r.addEventListener(v[0],v[1],v[2]);});
    }
    function pickStop(){
      if(!PK)return;
      if(PK.ed){if(PK.w)PK.w.classList.remove('hot');PK=null;if(ED.pick)ED.pick.stop();return;}
      pkMark(null);var r=PK.root;r.style.cursor=PK.cur;r.classList.remove('mst-pick');
      PKEV.forEach(function(v){r.removeEventListener(v[0],v[1],v[2]);});
      PK=null;
    }
    function note(pop,text){pop.appendChild(el('div','note',esc(text)));}
    /* Fixed | Flexible: Flexible remembers the size the item has now as its normal size */
    function flexSeg(row,tipFixed,tipFlex,keys){
      keys=keys||{on:'flex',w:'fw',h:'fh'};
      var w=el('span','seg2');
      [['fixed','Fixed',tipFixed],['flex','Flexible',tipFlex]].forEach(function(o){
        var b=el('button','t',esc(o[1]));b.type='button';b.title=o[2];b.setAttribute('data-v',o[0]);
        b.addEventListener('click',function(){
          if(o[0]==='flex'){var lr=ED?ED.size():liveRoot();d[keys.on]=true;d[keys.w]=(ED?lr.w:lr.clientWidth)||400;d[keys.h]=(ED?lr.h:lr.clientHeight)||300;}
          else{d[keys.on]=false;delete d[keys.w];delete d[keys.h];}
          change();sync();
        });
        w.appendChild(b);
      });
      syncs.push(function(){[].forEach.call(w.children,function(b){b.classList.toggle('on',(b.getAttribute('data-v')==='flex')===!!E()[keys.on]);});});
      row.appendChild(w);return w;
    }
    var U={d:d,E:E,sync:sync,change:change,syncs:syncs,r1:r1,r2:r2,host:host,view:view,pub:pub,sep:sep,lab:lab,numBox:numBox,toggle:toggle,sel:sel,
      menu:menu,pf:pf,pfRange:pfRange,pfCheck:pfCheck,pfSeg:pfSeg,pfSelect:pfSelect,pfColor:pfColor,note:note,flexSeg:flexSeg,pfQuick:pfQuick,markPart:markPart,pfSets:pfSets};

    /* ---- row 1: the type's menus, then Undo, Show the gear on public links, what was saved, and close ----
       1.21.0: there is no Save menu. Every change is saved for everyone by itself (in the item's HTML Before), once the changes
       have paused for SAVEMS: one call to PRTG per pause, not one per step of a slider or a drag. On a public link nothing can be
       saved in PRTG, so a visitor's changes are kept on their own screen (this browser) only. Undo goes back to how the object
       was when the bar was opened, and saves that. */
    barMenus(U);
    if(FL){
      sep(r1);if(ED.extra)ED.extra(U);
      check(r1,'Show the gear on public links','publicGear','Allow styling on public links (changes stay on their screen)');
      var fx=el('button','t x','×');fx.type='button';fx.title='Close';r1.appendChild(fx);
      fx.addEventListener('click',function(){closePops();if(ED.close)ED.close();});
      /* typing in the bar is not one of Map Studio's shortcuts (Delete, Ctrl+Z); Escape closes an open menu */
      host.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Escape'&&openPop){closePops();e.preventDefault();}});
    }
    var stEl=null, undoBtn=null, SAVEMS=1000;
    if(!ED){
      sep(r1);
      if(!R.undo){   /* the bar is opened (not drawn again after PRTG's refresh): Undo goes back to this, and this is what is saved */
        R.undo={c:clean(d),size:R.size0?mix(R.size0):null};
        if(!R.saving&&!R.saveT)R.savedSig=sig(savedRaw());
      }
      undoBtn=el('button','t','Undo');undoBtn.type='button';undoBtn.title='Back to how it was when you opened this bar';r1.appendChild(undoBtn);
      undoBtn.addEventListener('click',function(){
        var u=R.undo;if(!u)return;
        Object.keys(d).forEach(function(k){delete d[k];});Object.keys(u.c).forEach(function(k){d[k]=u.c[k];});
        if(u.size&&R.size){R.size=mix(u.size);sizeApply();selPlace();}
        closePops();change();sync();
      });
      if(!pub)check(r1,'Show the gear on public links','publicGear','Allow styling on public links (changes stay on their screen)');
      /* 2.31.0 (owner): say that this is the real map, so a change here is a change for everyone (not on a public link: there it stays on that screen) */
      if(!pub){var lv=el('span','lv','Editing live map · changes save for everyone');lv.title='This is the map itself, not a copy: what you change here is saved on PRTG for everyone who opens it. Map Studio can open the map too.';r1.appendChild(lv);}
      stEl=el('span','st');stEl.setAttribute('aria-live','polite');r1.appendChild(stEl);
      stEl.addEventListener('click',function(){if(R.err){R.err=null;saveNow();}});   /* after a refusal: try again */
      var x=el('button','t x','×');x.type='button';x.title='Close';r1.appendChild(x);
      x.addEventListener('click',function(){doneBar();});
      host.__close=doneBar;
    }

    /* ---- row 2: the type's quick settings ---- */
    barQuick(U);

    function sig(c){return JSON.stringify(clean(c));}
    if(!ED&&R.savedSig==null)R.savedSig=sig(savedRaw());
    if(!ED)R.onSize=function(){queueSave();};
    function sizeSame(a,b){return (!a&&!b)||!!(a&&b&&a.l===b.l&&a.t===b.t&&a.w===b.w&&a.h===b.h);}
    function unsaved(){return sig(d)!==R.savedSig||sizeDirty();}
    /* what the bar says about saving; Undo is available once something changed since the bar was opened */
    function stShow(){
      if(!stEl)return;
      var u=R.undo, cur=R.size||R.size0;undoBtn.disabled=!u||(sig(d)===sig(u.c)&&!(u.size&&cur&&!sizeSame(cur,u.size)));
      var t, k='';
      if(pub){t='Only on your screen';stEl.title='Visitors of a public link change only their own screen.';}
      else if(R.err){t='Not saved';k='err';stEl.title=R.err+' Click to try again.';}
      else if(R.saving||R.saveT){t='Saving…';stEl.title='';}
      else if(unsaved()){t='Not saved';k='err';stEl.title='';}
      else{t='Saved';k='ok';stEl.title='Saved for everyone. Other screens show it after PRTG’s next refresh (about 30 s).';}
      stEl.textContent=t;stEl.className='st'+(k?' '+k:'');
    }
    function dirtyShow(){if(!ED)queueSave();}
    function queueSave(){
      if(ED)return;
      clearTimeout(R.saveT);R.saveT=null;
      if(pub){var mine=clean(d);delete mine.publicGear;writeLocal(mine);stShow();return;}
      if(!unsaved()&&!R.saving){R.err=null;stShow();return;}
      R.saveT=setTimeout(saveNow,SAVEMS);stShow();
    }
    /* saves what the bar shows; the promise says whether PRTG kept it (true) or refused (false) */
    function saveNow(){
      clearTimeout(R.saveT);R.saveT=null;
      if(pub)return Promise.resolve(true);
      if(R.saving){R.again=true;return R.saving;}
      if(!unsaved()){stShow();return Promise.resolve(true);}
      var c=clean(d), sent=sig(d), s1=R.size?mix(R.size):null;R.err=null;
      R.saving=saveShared(c).then(function(){
        R.saving=null;R.savedSig=sent;
        if(s1&&!sizeSame(R.size,s1))R.size0=s1;   /* dragged again while saving: that size is still to be saved */
        if(readLocal())writeLocal(null);   /* an older "only on this browser" look would hide the shared one */
        if(R.again||unsaved()){R.again=false;return saveNow();}
        stShow();return true;
      },function(err){
        R.saving=null;R.again=false;
        var t=String(err&&err.message||err);
        if(err&&(err.status===401||err.status===403))t='PRTG did not allow it: your account may not change this map. The change shows only on this screen until the bar is closed.';
        R.err=t;stShow();return false;
      });
      stShow();
      return R.saving;
    }
    /* closing: what is not saved yet is saved now, and the object keeps showing it; if PRTG refuses, the object goes back to
       what PRTG has */
    function doneBar(){
      if(pub){queueSave();closeBar(true);R.draft=null;R.size=null;R.size0=null;applyLive(savedRaw());return;}
      if(R.err&&unsaved()){closeBar(false);R.err=null;applyLive(savedRaw());return;}
      if(!R.saveT&&!R.saving&&!unsaved()){closeBar(false);applyLive(savedRaw());return;}
      closeBar(true);
      saveNow().then(function(ok){
        if(R.open)return;   /* opened again meanwhile */
        R.draft=null;R.err=null;if(ok){R.size=null;R.size0=null;}else sizeRevert();
        applyLive(savedRaw());
      });
    }
    sync();
    /* docked in Map Studio: it hands back what Map Studio needs; the settings can be replaced from outside (Undo, another item) */
    if(ED)return {clean:clean,tag:cfgTag,sync:sync,closePops:closePops,
      set:function(c){Object.keys(d).forEach(function(k){delete d[k];});c=clean(c);Object.keys(c).forEach(function(k){d[k]=c[k];});closePops();sync();},
      destroy:function(){host.remove();}};

    /* keep the bar next to the object: above it, or below it, or over it when neither has room */
    function place(){
      if(!host.isConnected)return;
      var rt=topRect(), vw=view.innerWidth, vh=view.innerHeight, bw=bar.offsetWidth, bh=bar.offsetHeight, y, xx;
      var gb=document.getElementById(selId())?38:10;   /* leave the size label under the outline free */
      var at=areaTop();
      if(rt.top-bh-10>=at)y=rt.top-bh-10;else if(rt.bottom+gb+bh<=vh-8)y=rt.bottom+gb;else y=Math.max(at,rt.top+8);
      xx=Math.min(Math.max(8,rt.left),Math.max(8,vw-bw-8));
      bar.style.left=Math.round(xx)+'px';bar.style.top=Math.round(y)+'px';
    }
    place();
    if(R.menu&&menuBtns[R.menu-1])menuBtns[R.menu-1].click();   /* taken over after PRTG's refresh: the menu that was open */
    var tick=setInterval(function(){
      if(!host.isConnected){clearInterval(tick);return;}
      if(!document.documentElement.contains(liveRoot())&&!R.apply){closeBar(true);return;}
      if(placeOf(liveRoot())!==where){doneBar();return;}   /* another PRTG tab: closed (what is not saved yet is saved), and not opened again by itself */
      if(!openPop)place();selPlace();
    },300);
    /* a click elsewhere or Escape closes an open menu: on the top page and on the map's own page (View Map shows the map in a frame) */
    var DOCS=(document===TOPDOC)?[TOPDOC]:[TOPDOC,document];
    host.__stop=function(){clearInterval(tick);DOCS.forEach(function(dc){dc.removeEventListener('mousedown',outside,true);dc.removeEventListener('keydown',keys,true);});};
    function outside(e){if(PK&&PK.root.contains(e.target))return;if(openPop&&!(e.composedPath&&e.composedPath().indexOf(host)>=0))closePops();}
    function keys(e){if(e.key==='Escape'&&openPop){closePops();e.stopPropagation();}}
    DOCS.forEach(function(dc){dc.addEventListener('mousedown',outside,true);dc.addEventListener('keydown',keys,true);});
    ['mousedown','click','dblclick','keydown','wheel'].forEach(function(ev){host.addEventListener(ev,function(e){e.stopPropagation();});});
  }

