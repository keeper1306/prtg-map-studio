  /* ---------- the Text bar: Style, Text, Box, Link; quick settings below ---------- */
  /* a text box (several lines when tall): kept when it loses focus */
  function txArea(U,pop,label,key,rows,max){
    var w=U.pf(pop,label), i=el(rows>1?'textarea':'input','ps');
    if(rows>1){i.rows=rows;i.style.height='auto';i.style.padding='6px';i.style.resize='vertical';}else i.type='text';
    i.maxLength=max;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==i)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return i;
  }
  function stylePick(U,c){
    var d=U.d;
    DETAILKEYS.forEach(function(k){delete d[k];});
    d.kind=c[1];Object.keys(c[2]).forEach(function(k){d[k]=c[2][k];});
    if(c[1]==='banner'&&(!d.txt||d.txt==='Text'||d.txt==='Open the map'))d.txt='Banner headline';
    if(c[1]==='button'&&(!d.txt||d.txt==='Text'||d.txt==='Banner headline'))d.txt='Open the map';
  }
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pf=U.pf, pfRange=U.pfRange, pfCheck=U.pfCheck, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    menu(r1,'Style',function(pop){
      var sg=pfSeg(pop,'Kind',KINDS,'kind');
      [].forEach.call(sg.children,function(b){b.addEventListener('click',function(){DETAILKEYS.forEach(function(k){delete d[k];});},true);});
      ['banner','button','plain'].forEach(function(k){
        pop.appendChild(el('div','ph',esc(k==='plain'?'Plain text':(k==='button'?'Buttons':'Banners'))));
        var g=el('div','looks');pop.appendChild(g);
        STYLES.filter(function(s){return s[1]===k;}).forEach(function(s){
          var c=mix(BASE,KINDBASE[k],s[2]), b=el('button','lk');b.type='button';b.setAttribute('data-v',s[0]);
          b.innerHTML='<i style="background:'+(c.fillA>0?c.fill:'#E9EDF2')+';'+(c.bw?'box-shadow:inset 0 0 0 '+c.bw+'px '+c.bcolor+';':'')+'display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:'+c.color+'">Aa</i><span>'+esc(s[0])+'</span>';
          b.addEventListener('click',function(){stylePick(U,s);U.change();U.sync();});
          g.appendChild(b);
        });
      });
    },'wide');
    menu(r1,'Text',function(pop){
      txArea(U,pop,'Words (Enter starts a new line)','txt',3,400);
      txArea(U,pop,'Second line, smaller (optional)','sub',1,200);
      pfSeg(pop,'Across',ALIGNS,'align');
      pfSeg(pop,'Up and down',VALIGNS,'valign');
      pfSelect(pop,'Weight',WEIGHTS,'weight');
      pfCheck(pop,'Italic','italic');pfCheck(pop,'Capital letters','upper');
      pfCheck(pop,'Fit: the words grow and shrink with the box','fit');
      pfColor(pop,'Text colour',function(){return E().color;},function(v){d.color=v;},function(){delete d.color;});
    });
    menu(r1,'Box',function(pop){
      pfColor(pop,'Fill',function(){return E().fill;},function(v){d.fill=v;if(!(E().fillA>0))d.fillA=100;},function(){delete d.fill;delete d.fillA;});
      pfRange(pop,'Fill strength','fillA',0,100,' %');
      pfRange(pop,'Border','bw',0,12);
      pfColor(pop,'Border colour',function(){return E().bcolor;},function(v){d.bcolor=v;if(!(E().bw>0))d.bw=1;},function(){delete d.bcolor;});
      pfRange(pop,'Corners','radius',0,60);
      pfRange(pop,'Room round the words','pad',0,60);
      pfSelect(pop,'Shadow',SHADOWS,'shadow');
    });
    menu(r1,'Link',function(pop){
      pfSeg(pop,'A click opens',[['map','A map of this PRTG'],['url','A web address']],'linktype');
      txArea(U,pop,'Map number or web address (empty: no link)','link',1,300);
      pfCheck(pop,'Open it in a new tab','newtab');
      note(pop,'A map number is the number after id= in the map’s address in PRTG.');
    });
  }
  function barQuick(U){
    var r2=U.r2, lab=U.lab, sel=U.sel, numBox=U.numBox, toggle=U.toggle, sep=U.sep;
    lab(r2,'Font',sel(FONTS.map(function(f){return [f[0],f[1]];}),'font','s'));
    numBox(r2,'Size','size',6,240);
    sep(r2);
    toggle(r2,'Fit','fit','The words grow and shrink with the box');
    toggle(r2,'Caps','upper','Capital letters');
  }
