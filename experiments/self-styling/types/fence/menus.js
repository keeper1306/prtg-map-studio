  /* ---------- the Fence / line bar: Line, When it is down; the points stay in Map Studio's Map designer ---------- */
  function txBox(U,pop,label,key,max){
    var w=U.pf(pop,label), i=el('input','ps');i.type='text';i.maxLength=max;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==i)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return w;
  }
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pfRange=U.pfRange, pfCheck=U.pfCheck, pfSelect=U.pfSelect, pfSeg=U.pfSeg, note=U.note;
    /* as every object's: Looks first (here only the words' font: the colours are the sensor's state), then its own menus */
    looksMenu(U,[],function(pop){note(pop,'The line takes its colours from the sensor’s state. A look sets the font of the words at the break.');});
    menu(r1,'Line',function(pop){
      pfRange(pop,'Width','lw',1,40);
      pfSelect(pop,'Pattern',DASHES,'dash');
      pfCheck(pop,'Smooth curve','smooth');
      pfCheck(pop,'Posts at the points','posts');
      pfCheck(pop,'Glow','glow');
      pfCheck(pop,'White edge (stands out on any background)','edge');
      if(E().closed!==false)pfCheck(pop,'Tint inside the fence','tint');
      note(pop,'The points are moved in Map Studio’s Map designer. The colour comes from the sensor’s state.');
    });
    menu(r1,'When it is down',function(pop){
      var n=sides(E()), opts=[['0','No break']], i, s, w;
      for(i=1;i<=n;i++)opts.push([String(i),'Side '+i]);
      w=U.pf(pop,'Where it breaks');s=el('select','ps');w.appendChild(s);
      opts.forEach(function(o){var op=el('option');op.value=o[0];op.textContent=o[1];s.appendChild(op);});
      s.addEventListener('change',function(){var v=+s.value;if(v){d.gap=true;d.brk=v;}else d.gap=false;U.change();U.sync();});
      U.syncs.push(function(){var e=E();s.value=e.gap===false?'0':String(Math.min(n,e.brk||1));});
      pfSeg(pop,'Words at the break',LABELS,'label');
      txBox(U,pop,'My own words','words',120);
      pfCheck(pop,'Sparks and pulse','anim');
      pfCheck(pop,'Hide it while the sensor is up','hideUp');
    });
  }
  function barQuick(U){
    U.numBox(U.r2,'Width','lw',1,40);
    U.toggle(U.r2,'Glow','glow','A soft glow round the line');
    U.toggle(U.r2,'Posts','posts','A dot at each point');
  }
