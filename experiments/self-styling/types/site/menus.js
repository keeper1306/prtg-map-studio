  /* ---------- the Site picker's bar, as every object's: Looks, Colors, Sites; below: corners and text size ---------- */
  function vis(U,node,test){U.syncs.push(function(){node.style.display=test(U.E())?'':'none';});return node;}
  function textBox(U,pop,label,key,max,ph){
    var w=U.pf(pop,label), i=el('input','ps');i.type='text';i.maxLength=max;if(ph)i.placeholder=ph;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(i.getRootNode().activeElement!==i)i.value=U.E()[key]||'';});
    return w;
  }
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pfRange=U.pfRange, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    looksMenu(U,DETAILKEYS,function(pop){
      pfSelect(pop,'Shadow',SHADOWS,'shadow');
      pfRange(pop,'Border','bw',0,12);
    });
    menu(r1,'Colors',function(pop){
      U.pfQuick(pop,[{name:'Look’s own'},{name:'See-through',see:1,fg:'#383B47',v:{fillA:0,bw:0}}],
        function(s){var e=E();return s.v?(e.fillA===0&&!(e.bw>0)):(d.fill==null&&d.fillA==null&&d.bcolor==null&&d.bw==null);},
        function(s){['fill','fillA','bcolor','bw'].forEach(function(k){delete d[k];});if(s.v)Object.keys(s.v).forEach(function(k){d[k]=s.v[k];});});
      pop.appendChild(el('div','ph','Parts'));
      pfColor(pop,'Background',function(){return E().fill;},function(v){d.fill=v;if(!(E().fillA>0))d.fillA=100;},function(){delete d.fill;delete d.fillA;});
      pfRange(pop,'Background strength','fillA',0,100,' %');
      pfColor(pop,'Words',function(){return E().text;},function(v){d.text=v;},function(){delete d.text;});
      pfColor(pop,'Buttons',function(){return E().chip;},function(v){d.chip=v;},function(){delete d.chip;});
      pfColor(pop,'Button outline',function(){return E().chipLine;},function(v){d.chipLine=v;},function(){delete d.chipLine;});
      pfColor(pop,'Chosen button',function(){return E().on;},function(v){d.on=v;d.onText=inkOn(v);},function(){delete d.on;delete d.onText;});
      note(pop,'Background strength 0 % is see-through. Picking a look again starts from its own colours.');
    },'wide');
    menu(r1,'Sites',function(pop){
      pfSeg(pop,'The sites are',SRCS,'src');
      note(pop,'Top-level groups: the groups right under each probe. A site is chosen for this browser tab only; everyone else keeps their own choice.');
      textBox(U,pop,'Only names with one of these words (comma between them)','only',200,'Leave empty for all');
      textBox(U,pop,'Leave out names with one of these words','hide',200,'');
      pfSeg(pop,'Shown as',STYLES,'style');
      var ix=function(e){return e.style==='index';};
      vis(U,textBox(U,pop,'Sections of the Group index (empty: one list)','sections',400,'Sites: site; Monitoring groups: monitoring, probe'),ix);
      note(pop,'A section: its name, a colon, then words (comma between them); a semicolon before the next one. A site goes in the first section with one of its words in its name, the rest in Other. Give the object a tall, narrow box beside the objects it changes.');vis(U,pop.lastChild,ix);
      textBox(U,pop,'Words before the buttons (empty: none)','label',40,'');
      note(pop,'Banner: these words are its title, with “Showing” and the chosen site under it. Put a Site picker of another kind on the map to choose the site.');
      textBox(U,pop,'The first button (each object’s own target)','deflabel',40,'Default');
      U.pfCheck(pop,'A dot in each site’s worst status colour','dots');
      U.pfCheck(pop,'The number of down sensors','alarms');
      note(pop,'Status counts, Donut, Sunburst, Gauge, Tile, Graph, Industrial, Table and Device pictures with a tag follow the chosen site in View Map (each has "Follow the site picker" in its own menu; Gauge, Tile, Graph and Industrial show the sensor of the same name in the site). PRTG’s Map Designer and its preview keep each object’s own target. On a public link the picker shows too, but what it can show depends on what PRTG gives visitors who are not signed in (a Table does not follow there). When PRTG does not answer, an object shows its own target and says why.');
    },'wide');
  }
  function barQuick(U){
    var r2=U.r2, numBox=U.numBox;
    numBox(r2,'Text','size',10,28);
    numBox(r2,'Corners','radius',0,40);
  }
