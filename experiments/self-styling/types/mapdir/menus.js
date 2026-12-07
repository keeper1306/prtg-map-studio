  /* ---------- the Map directory bar, as every object's: Looks, Colors, Maps, Title; below: text size, background ---------- */
  function txBox(U,pop,label,key,max,ph){
    var w=U.pf(pop,label), i=el('input','ps');i.type='text';i.maxLength=max;if(ph)i.placeholder=ph;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==i)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return w;
  }
  function barMenus(U){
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
      pop.appendChild(el('div','ph','Fine-tune'));
      [['bg','Background'],['card','Link buttons'],['text','Words'],['muted','Group names'],['line','Lines'],['accent','The map it is on']].forEach(function(o){
        var w=pfColor(pop,o[1],function(){return E()[o[0]];},function(v){d[o[0]]=v;if(o[0]==='accent')d.onAcc=inkOn(v);},function(){delete d[o[0]];if(o[0]==='accent')delete d.onAcc;});
        if(o[0]==='bg'){
          var c=el('label','see','<input type="checkbox"> See-through'), ci=c.querySelector('input');w.insertBefore(c,w.querySelector('input'));
          ci.addEventListener('change',function(){if(ci.checked)d.bgOn=false;else delete d.bgOn;U.change();U.sync();});
          U.syncs.push(function(){ci.checked=E().bgOn===false;});
        }
      });
      note(pop,'The look’s colours, changed one by one. Picking a look again starts from its own.');
    },'wide');
    menu(r1,'Maps',function(pop){
      pfSeg(pop,'Shown as',MDSTYLES,'style');
      txBox(U,pop,'Group maps by the text before','group',20,'empty: no groups');
      txBox(U,pop,'Hide maps whose name contains','hide',200,'for example: test, backup');
      pfSelect(pop,'A click opens',NAVS,'nav');
      pfCheck(pop,'Open maps in a new tab','newtab');
      pfCheck(pop,'Mark the map it is on','showCur');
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
