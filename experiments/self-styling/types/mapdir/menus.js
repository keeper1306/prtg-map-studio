  /* ---------- the Map directory bar: Style, Colours, Maps ---------- */
  function txBox(U,pop,label,key,max,ph){
    var w=U.pf(pop,label), i=el('input','ps');i.type='text';i.maxLength=max;if(ph)i.placeholder=ph;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==i)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return w;
  }
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pfRange=U.pfRange, pfCheck=U.pfCheck, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    menu(r1,'Style',function(pop){
      pfSeg(pop,'Shown as',MDSTYLES,'style');
      txBox(U,pop,'Title (empty: no title)','title',80);
      pfRange(pop,'Text size','fs',8,60);
      pfCheck(pop,'Mark the map it is on','showCur');
      pfCheck(pop,'Solid background','bgOn');
    });
    menu(r1,'Colours',function(pop){
      var w=U.pf(pop,'Colours'), g=el('div','seg');w.appendChild(g);
      Object.keys(MDTHEMES).forEach(function(k){
        var T=MDTHEMES[k], b=el('button','',esc(T.label));b.type='button';b.setAttribute('data-v',k);
        b.addEventListener('click',function(){COLKEYS.forEach(function(c){if(c!=='onAcc')d[c]=T[c];});d.onAcc=readableOn(T.accent);U.change();U.sync();});
        g.appendChild(b);
      });
      U.syncs.push(function(){var t=themeOf(E());[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===t);});});
      pfColor(pop,'Accent',function(){return E().accent;},function(v){d.accent=v;d.onAcc=readableOn(v);},function(){var T=MDTHEMES[themeOf(E())]||MDTHEMES.light;d.accent=T.accent;d.onAcc=readableOn(T.accent);});
    });
    menu(r1,'Maps',function(pop){
      txBox(U,pop,'Group maps by the text before','group',20,'empty: no groups');
      txBox(U,pop,'Hide maps whose name contains','hide',200,'for example: test, backup');
      pfSelect(pop,'A click opens',NAVS,'nav');
      pfCheck(pop,'Open maps in a new tab','newtab');
      note(pop,'The list comes from PRTG each time the map opens, so new maps appear by themselves.');
    });
  }
  function barQuick(U){
    U.numBox(U.r2,'Text','fs',8,60);
    U.toggle(U.r2,'Background','bgOn','A solid background behind the links');
  }
