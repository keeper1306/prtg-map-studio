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
      [['bg','Background'],['card','Links'],['text','Words'],['muted','Group names'],['line','Lines'],['accent','The map it is on']].forEach(function(o){
        pfColor(pop,o[1],function(){return E()[o[0]];},function(v){d[o[0]]=v;if(o[0]==='accent')d.onAcc=inkOn(v);},function(){delete d[o[0]];if(o[0]==='accent')delete d.onAcc;});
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
