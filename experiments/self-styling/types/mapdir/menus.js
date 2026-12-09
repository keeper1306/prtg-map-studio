  /* ---------- the Map directory bar, as every object's: Looks, Colors, Maps, Title; below: text size, background ---------- */
  function txBox(U,pop,label,key,max,ph){
    var w=U.pf(pop,label), i=el('input','ps');i.type='text';i.maxLength=max;if(ph)i.placeholder=ph;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==i)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return w;
  }
  /* 2.18.0: your own groups: a name and the words that put a map in it (the first group whose word is in the map's name wins) */
  function grpBox(U,pop){
    var w=U.pf(pop,'Your groups: a name, then words found in the map names'), box=el('div');w.appendChild(box);
    function list(){var g=U.E().grp;return Array.isArray(g)?g.map(function(x){return {n:String(x.n||''),w:String(x.w||'')};}):[];}
    function save(a){U.d.grp=a;U.change();U.sync();}
    function inp(v,ph,max,on){var i=el('input','ps');i.type='text';i.value=v;i.placeholder=ph;i.maxLength=max;i.addEventListener('change',function(){on(i.value);});return i;}
    function draw(){
      box.innerHTML='';
      list().forEach(function(g,k){
        var r=el('div'), x=el('button','t','×');r.style.cssText='display:flex;gap:6px;align-items:center;margin:0 0 6px';
        var a=inp(g.n,'Group name',60,function(v){var b=list();b[k].n=v;save(b);}), c=inp(g.w,'words, for example: NOC, wall',200,function(v){var b=list();b[k].w=v;save(b);});
        a.style.flex='1';c.style.flex='2';x.type='button';x.title='Remove this group';
        x.addEventListener('click',function(){var b=list();b.splice(k,1);save(b);draw();});
        r.appendChild(a);r.appendChild(c);r.appendChild(x);box.appendChild(r);
      });
      if(8>list().length){var ad=el('button','t','+ Add a group');ad.type='button';ad.addEventListener('click',function(){var b=list();b.push({n:'Group '+(b.length+1),w:''});save(b);draw();});box.appendChild(ad);}
      box.appendChild(el('div','note','Maps in none of your groups show under Other maps.'));
    }
    draw();
    U.syncs.push(function(){var a=box.ownerDocument.activeElement;if(!(a&&box.contains(a)))draw();});
    return w;
  }
  /* a choice not saved yet shows its default as chosen (the Cards settings are written only when not the default) */
  function def(g,key,v){U0.syncs.push(function(){if(U0.E()[key]==null)[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===v);});});}
  var U0=null;
  function barMenus(U){
    U0=U;
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pfRange=U.pfRange, pfCheck=U.pfCheck, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    looksMenu(U,COLKEYS,function(pop){
      pfCheck(pop,'Solid background','bgOn');
    },function(n){var c=lookCols(LOOKS[n]);COLKEYS.forEach(function(k){d[k]=c[k];});});
    menu(r1,'Colors',function(pop){
      /* 2.3.1: quick sets (the look's own colours, or no background with dark or light words), then the parts */
      var own=function(){return lookCols(LOOKS[E().look]||LOOKS[LOOKNAMES[0]]);};
      U.pfQuick(pop,[{name:'Look’s own'},{name:'See-through light',see:1,fg:'#1F2233',v:{bgOn:false,text:'#1F2233',muted:'#5E5D62'}},{name:'See-through dark',see:1,fg:'#F1F5F9',v:{bgOn:false,text:'#F1F5F9',muted:'#CBD5E1'}}],
        function(s){var e=E(), c=own();if(s.v)return e.bgOn===false&&e.text===s.v.text&&e.muted===s.v.muted;return e.bgOn!==false&&COLKEYS.every(function(k){return e[k]===c[k];});},
        function(s){var c=own();COLKEYS.forEach(function(k){d[k]=c[k];});delete d.bgOn;if(s.v)Object.keys(s.v).forEach(function(k){d[k]=s.v[k];});});
      pop.appendChild(el('div','ph','Parts'));
      [['bg','Background'],['card','Link buttons'],['text','Words'],['muted','Group names'],['line','Lines'],['accent','The map it is on']].forEach(function(o){
        var w=pfColor(pop,o[1],function(){return E()[o[0]];},function(v){d[o[0]]=v;if(o[0]==='accent')d.onAcc=inkOn(v);},function(){delete d[o[0]];if(o[0]==='accent')delete d.onAcc;});
        if(o[0]==='bg'){
          var c=el('label','see','<input type="checkbox"> See-through'), ci=c.querySelector('input');w.querySelector('.slot').appendChild(c);
          ci.addEventListener('change',function(){if(ci.checked)d.bgOn=false;else delete d.bgOn;U.change();U.sync();});
          U.syncs.push(function(){ci.checked=E().bgOn===false;});
        }
      });
      note(pop,'The look’s colours, changed one by one. Picking a look again starts from its own.');
    },'wide');
    menu(r1,'Maps',function(pop){
      pfSeg(pop,'Shown as',MDSTYLES,'style');
      def(pfSeg(pop,'Group maps by',GMODES,'gmode'),'gmode','name');
      var gs=txBox(U,pop,'Group by the text before','group',20,'empty: no groups'), go=grpBox(U,pop);
      U.syncs.push(function(){var m=U.E().gmode||'name';gs.hidden=m!=='name';go.hidden=m!=='own';});
      txBox(U,pop,'Hide maps whose name contains','hide',200,'for example: test, backup');
      pfSelect(pop,'A click opens',NAVS,'nav');
      pfCheck(pop,'Open maps in a new tab','newtab');
      pfCheck(pop,'Mark the map it is on','showCur');
      var cw=el('div');pop.appendChild(cw);
      def(pfSeg(cw,'Cards: the preview',PREVS,'prev'),'prev','sketch');
      def(pfSeg(cw,'Cards: size',CSZS,'csz'),'csz','m');
      def(pfSeg(cw,'Cards: order',SORTS,'sort'),'sort','name');
      var lv=pfCheck(cw,'Cards: the map itself, live, under the mouse','live');
      U.syncs.push(function(){if(U.E().live==null)lv.checked=true;});
      U.syncs.push(function(){cw.hidden=U.E().style!=='cards';});
      note(pop,'The list comes from PRTG each time the map opens, so new maps appear by themselves.');
    });
    menu(r1,'Title',function(pop){
      txBox(U,pop,'Text (empty: no title)','title',80);
    });
  }
  function barQuick(U){
    U.numBox(U.r2,'Text','fs',8,60);
    U.sep(U.r2);
    U.toggle(U.r2,'Background','bgOn','A solid background behind the links');
  }
