  /* ---------- the Shape bar: Shape (pictures), Fill and border, Text, Line; direction and font below ---------- */
  function vis(U,node,test){U.syncs.push(function(){node.style.display=test(U.E())?'':'none';});return node;}
  function txArea(U,pop,label,key,rows,max){
    var w=U.pf(pop,label), i=el(rows>1?'textarea':'input','ps');
    if(rows>1){i.rows=rows;i.style.height='auto';i.style.padding='6px';i.style.resize='vertical';}else i.type='text';
    i.maxLength=max;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==i)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return w;
  }
  /* a small picture of one shape, in Map Studio's blue */
  function thumb(it){
    var k=it[0], c=eff(mix({kind:k,dir:it[1]||'right',radius:6,thick:3},it[3]||{})), w=56, h=30, g;
    if(isLineKind(k))return '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+lineSvg(c,w,h).svg+'</svg>';
    g=outline(c,w,h);
    return '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" style="overflow:visible"><path d="'+g.d+'"'+(g.tf?' transform="'+g.tf+'"':'')+' fill="#007DB8"\x2f></svg>';
  }
  var LINEKEYS=['dash','ha','hb','anim'];
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pf=U.pf, pfRange=U.pfRange, pfCheck=U.pfCheck, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor;
    var boxy=function(e){return !isLineKind(e.kind);}, liney=function(e){return isLineKind(e.kind);};
    /* as every object's: Looks, Colors, then the shape's own menu */
    looksMenu(U,DETAILKEYS,function(pop){
      vis(U,pfSelect(pop,'Shadow',SHADOWS,'shadow').parentNode,boxy);
      U.pfRange(pop,'Border','bw',0,12);vis(U,pop.lastChild,boxy);
    });
    menu(r1,'Colors',function(pop){
      var box=el('div');pop.appendChild(box);vis(U,box,boxy);
      var HQ=[{name:'Look’s own'},{name:'See-through light',see:1,fg:'#1F2233',v:{fillA:0,tcolor:'#1F2233'}},{name:'See-through dark',see:1,fg:'#F1F5F9',v:{fillA:0,tcolor:'#F1F5F9'}}];
      U.pfQuick(box,HQ,function(s){var e=E();return s.v?(e.fillA===0&&e.tcolor===s.v.tcolor):(d.fill==null&&d.fillA==null&&d.bcolor==null&&d.tcolor==null);},
        function(s){['fill','fillA','bcolor','tcolor'].forEach(function(k){delete d[k];});if(s.v)Object.keys(s.v).forEach(function(k){d[k]=s.v[k];});});
      box.appendChild(el('div','ph','Fine-tune'));
      pfColor(box,'Fill',function(){return E().fill;},function(v){d.fill=v;},function(){delete d.fill;});
      pfRange(box,'Fill strength','fillA',0,100,' %');
      pfColor(box,'Border',function(){return E().bcolor;},function(v){d.bcolor=v;if(!(E().bw>0))d.bw=2;},function(){delete d.bcolor;});
      pfColor(box,'Words',function(){return E().tcolor;},function(v){d.tcolor=v;},function(){delete d.tcolor;});
      var ln=el('div');pop.appendChild(ln);vis(U,ln,liney);
      pfColor(ln,'Line',function(){return E().color;},function(v){d.color=v;},function(){delete d.color;});
      U.note(pop,'The look’s colours, changed one by one. Picking a look again starts from its own.');
    },'wide');
    menu(r1,'Shape',function(pop){
      SHPCAT.forEach(function(grp){
        var items=grp.items.filter(function(it){return !(it[3]&&it[3].lt);});   /* elbow and curved lines: only in Map Studio's own Connector */
        pop.appendChild(el('div','ph',esc(grp.g)));
        var g=el('div','shots');pop.appendChild(g);
        items.forEach(function(it){
          var b=el('button','shot','<i style="display:flex;align-items:center;justify-content:center;background:#fff">'+thumb(it)+'</i><span>'+esc(it[2])+'</span>');
          b.type='button';b.title=it[2];
          b.addEventListener('click',function(){
            d.kind=it[0];if(it[1])d.dir=it[1];
            LINEKEYS.forEach(function(k){delete d[k];});
            if(it[3])Object.keys(it[3]).forEach(function(k){if(LINEKEYS.indexOf(k)>=0)d[k]=it[3][k];});
            U.change();U.sync();
          });
          U.syncs.push(function(){var e=E();b.classList.toggle('on',e.kind===it[0]&&(!it[1]||e.dir===it[1])&&(!it[3]||Object.keys(it[3]).every(function(k){return e[k]===it[3][k];})));});
          g.appendChild(b);
        });
      });
      var w=el('div');pop.appendChild(w);vis(U,w,boxy);
      w.appendChild(el('div','ph','Words inside'));
      txArea(U,w,'Words (Enter starts a new line)','txt',3,200);
      pfSelect(w,'Weight',WEIGHTS,'weight');
      pfSeg(w,'Across',ALIGNS,'talign');
      pfSeg(w,'Up and down',VALIGNS,'tvalign');
      pfRange(w,'Room round the words','pad',0,40);
      var l=el('div');pop.appendChild(l);vis(U,l,liney);
      l.appendChild(el('div','ph','Line'));
      pfRange(l,'Width','thick',1,30);
      pfSeg(l,'Pattern',DASHES,'dash');
      pfSelect(l,'Start',HEADS,'ha');
      pfSelect(l,'End',HEADS,'hb');
      pfCheck(l,'Moving (the pattern flows towards the end)','anim');
    },'shotsw');
  }
  function barQuick(U){
    var r2=U.r2, lab=U.lab, sel=U.sel, numBox=U.numBox, sep=U.sep;
    var dirs=lab(r2,'Points',sel(DIRS,'dir','s short'));
    vis(U,dirs,function(e){return hasDir(e.kind);});
    var f=lab(r2,'Font',sel(FONTS.map(function(x){return [x[0],x[1]];}),'font','s'));vis(U,f,function(e){return !isLineKind(e.kind);});
    var z=numBox(r2,'Text','size',6,120);vis(U,z.parentNode,function(e){return !isLineKind(e.kind);});
    var c=numBox(r2,'Corners','radius',0,60);vis(U,c.parentNode,function(e){return !isLineKind(e.kind);});
  }
