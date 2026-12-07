  /* ---------- the bar of the new types: Looks, Colors, the type's own menu, Title; quick settings as in Map Studio's bar ---------- */
  var DETAILKEYS=['font','size','tsize','radius','shadow','border','ts','talign','ov'];
  /* as in Map Studio's bar: title controls only for objects with a title, Fixed | Flexible only for the types it makes flexible */
  var HASTITLE=('titleMode' in M0), CANFLEX=!!KIT.FLEXT[M0.type];
  /* a text box in a menu: the value is kept when the box loses focus or Enter is pressed (clean() checks it) */
  function pfText(U,pop,text,key,ph,max){
    var w=U.pf(pop,text), i=el('input','ps');i.type='text';i.maxLength=max||80;if(ph)i.placeholder=ph;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return w;
  }
  /* a grid of pictures (Map Studio's own), one per choice */
  function pfPics(U,pop,text,list,pic,key,onPick){
    var w=U.pf(pop,text), g=el('div','shots');w.appendChild(g);
    list.forEach(function(f){
      var b=el('button','shot','<i>'+pic(f[0])+'</i><span>'+esc(f[1])+'</span>');b.type='button';b.setAttribute('data-v',f[0]);b.title=f[1];
      b.addEventListener('click',function(){if(onPick)onPick(f[0]);else U.d[key]=f[0];U.change();U.sync();});
      g.appendChild(b);
    });
    U.syncs.push(function(){var v=String(U.E()[key]);[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===v);});});
    return g;
  }
  /* parts of a menu shown only for some choices */
  function showWhen(U,node,test){U.syncs.push(function(){node.style.display=test(U.E())?'':'none';});return node;}
  /* 2.2.0: the Colours menu's quick sets (each sets the look's colours at once; cardBg 'none' is see-through) and its parts */
  var QSETS=[['','Look’s own',null],
    ['light','Light',{cardBg:'#FFFFFF',border:'#D9DADE',text:'#1F2233',muted:'#5E5D62',titleText:'#1F2233',titleBg:'#F2F4F7',titleColor:'#1F2233',accent:'#007DB8'}],
    ['dark','Dark',{cardBg:'#1E293B',border:'#334155',text:'#F1F5F9',muted:'#A9B7CA',titleText:'#F1F5F9',titleBg:'#0F172A',titleColor:'#F1F5F9',accent:'#38BDF8'}],
    ['seel','See-through light',{cardBg:'none',text:'#1F2233',muted:'#5E5D62',titleText:'#1F2233',titleBg:'#F2F4F7',titleColor:'#1F2233',accent:'#007DB8'}],
    ['seed','See-through dark',{cardBg:'none',text:'#F1F5F9',muted:'#CBD5E1',titleText:'#F1F5F9',titleBg:'#1E293B',titleColor:'#F1F5F9',accent:'#38BDF8'}],
    ['navy','Brand navy',{cardBg:'#0A1742',border:'#1B2B63',text:'#E6ECF8',muted:'#8C9AC2',titleText:'#E6ECF8',titleBg:'#050F34',titleColor:'#E6ECF8',accent:'#00AEEF'}]];
  function qsSame(a,b){var k=Object.keys(a), j=Object.keys(b);if(k.length!==j.length)return false;for(var i=0;i<k.length;i++)if(a[k[i]]!==b[k[i]])return false;return true;}
  function titleOn(e){return HASTITLE&&e.showTitle!==false;}
  var KPARTS=[['cardBg','Background','box'],['border','Border','box'],
    ['titleText','Title','title',function(e){return titleOn(e)&&e.ts!=='bar';}],
    ['titleBg','Title bar','title',function(e){return titleOn(e)&&e.ts==='bar';}],
    ['titleColor','Title bar text','title',function(e){return titleOn(e)&&e.ts==='bar';}],
    ['text','Numbers and words','body'],['muted','Small text and labels','body'],['accent','Highlights','body']];
  /* the part a Colours row stands for, outlined on the object while the mouse is over the row */
  function partMark(which,on){
    try{
      var r=liveRoot(), t=(which==='title'?r.querySelector('.gtitle'):r.querySelector('.gbox'))||r;
      if(on){t.__msol=t.style.outline;t.__msoo=t.style.outlineOffset;t.style.outline='2px dashed #E24B4A';t.style.outlineOffset='2px';}
      else{t.style.outline=t.__msol||'';t.style.outlineOffset=t.__msoo||'';}
    }catch(e){}
  }
  function barMenus(U){
    var d=U.d, E=U.E, sync=U.sync, change=U.change, syncs=U.syncs, r1=U.r1, host=U.host, menu=U.menu, pf=U.pf, pfRange=U.pfRange,
      pfCheck=U.pfCheck, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    var lb=LOOKNAMES.length&&menu(r1,'Looks',function(pop){
      var g=el('div','looks');pop.appendChild(g);
      LOOKNAMES.forEach(function(n){
        var L=lookOf(n), b=el('button','lk');b.type='button';b.setAttribute('data-v',n);
        var bg=(L.mode==='prtg')?'#FFFFFF':(L.card?L.cardBg:'#F2F4F7'), top=(L.titleStyle==='bar'&&L.mode!=='prtg')?L.titleBg:bg;
        b.innerHTML='<i style="background:'+bg+'"><b style="background:'+top+'"></b><u style="top:13px;background:'+L.line+'"></u>'+
          '<u style="top:19px;background:'+(L.accent||L.link)+';right:45%"></u></i><span>'+esc(n)+'</span>';
        b.addEventListener('click',function(){DETAILKEYS.forEach(function(k){delete d[k];});d.look=n;change();sync();});
        g.appendChild(b);
      });
      syncs.push(function(){[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===E().look);});});
      pfSelect(pop,'Shadow',KSHADOWS,'shadow');
      pfCheck(pop,'Border round the card','border');
    },'wide');
    if(lb&&typeof lookShown==='function')syncs.push(function(){lb.parentNode.style.display=lookShown(E())?'':'none';});
    menu(r1,'Colors',function(pop){
      /* 2.2.0: quick colour sets first, then each part by the name of what it colours (hover a row: the part is outlined on the
         object), then the status colours */
      pop.appendChild(el('div','ph','Quick colours'));
      var q=el('div','qs');pop.appendChild(q);
      QSETS.forEach(function(s){
        var o=s[2]||{}, see=o.cardBg==='none', b=el('button','');b.type='button';b.setAttribute('data-v',s[0]);
        b.innerHTML='<i class="'+(see?'chk':'')+'" style="'+(see?'':'background:'+(o.cardBg||'#FFFFFF')+';')+'color:'+(o.text||'#383B47')+'">Aa</i>'+esc(s[1]);
        b.addEventListener('click',function(){if(s[2])d.ov=mix(s[2]);else delete d.ov;change();sync();});
        q.appendChild(b);
      });
      syncs.push(function(){var cur=E().ov||{};[].forEach.call(q.children,function(b,i){b.classList.toggle('on',qsSame(cur,QSETS[i][2]||{}));});});
      pop.appendChild(el('div','ph','Fine-tune'));
      KPARTS.forEach(function(p){
        var w=pfColor(pop,p[1],function(){var e=E(), L=lookBase(e.look), v=e.ov&&e.ov[p[0]];return (v&&v!=='none')?v:(/^#[0-9a-fA-F]{6}$/.test(L[p[0]]||'')?L[p[0]]:'#FFFFFF');},
          function(v){d.ov=mix(d.ov);d.ov[p[0]]=v;},function(){if(d.ov){d.ov=mix(d.ov);delete d.ov[p[0]];}});
        if(p[0]==='cardBg'){
          var c=el('label','see','<input type="checkbox"> See-through'), ci=c.querySelector('input');w.insertBefore(c,w.querySelector('input'));
          ci.addEventListener('change',function(){d.ov=mix(d.ov);if(ci.checked)d.ov.cardBg='none';else delete d.ov.cardBg;change();sync();});
          syncs.push(function(){ci.checked=!!(E().ov&&E().ov.cardBg==='none');});
        }
        if(p[3])showWhen(U,w,p[3]);
        w.addEventListener('mouseenter',function(){partMark(p[2],true);});w.addEventListener('mouseleave',function(){partMark(p[2],false);});
      });
      pop.appendChild(el('div','ph','Status colours'));
      pfSelect(pop,'Up, warning, down and the other states',KSETS.map(function(s){return [s[0],s[1]];}),'set');
    },'wide');
    typeMenus(U);
    if(HASTITLE)menu(r1,'Title',function(pop){
      var w=pf(pop,'Text'), i=el('input','ps');i.type='text';i.maxLength=80;i.placeholder='The object’s name';w.appendChild(i);
      i.addEventListener('input',function(){d.title=i.value;change();});syncs.push(function(){if(TOPDOC.activeElement!==host)i.value=E().title||'';});
      pfSeg(pop,'Style',KTS,'ts');
      pfSeg(pop,'Align',[['','As the look has it'],['left','Left'],['center','Centre'],['right','Right']],'talign');
      pfRange(pop,'Size','tsize',8,60);
      pfCheck(pop,'Title grows and shrinks with a Flexible object','tflex');
    });
  }
  function barQuick(U){
    var r2=U.r2, lab=U.lab, sel=U.sel, numBox=U.numBox, toggle=U.toggle, sep=U.sep;
    lab(r2,'Font',sel(FONTS.map(function(f){return [f[0],f[1]];}),'font','s'));
    numBox(r2,'Text','size',8,40);
    if(HASTITLE)numBox(r2,'Title','tsize',8,60);
    numBox(r2,'Corners','radius',0,40);
    sep(r2);
    if(CANFLEX){
      U.flexSeg(r2,'Keeps its size: a smaller box shows less room for the drawing',
        'Text and drawing grow and shrink with the box; the title keeps its size. The size it has now counts as normal');
      sep(r2);
    }
    if(HASTITLE)toggle(r2,'Title','showTitle','Show the title');
    if(typeof typeQuick==='function')typeQuick(U);
  }

