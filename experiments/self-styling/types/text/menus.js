  /* ---------- the Text bar, as every object's: Looks, Colors, Text; below: font, size, corners, Fixed | Flexible ---------- */
  /* a text box (several lines when tall): kept when it loses focus */
  function txArea(U,pop,label,key,rows,max){
    var w=U.pf(pop,label), i=el(rows>1?'textarea':'input','ps');
    if(rows>1){i.rows=rows;i.style.height='auto';i.style.padding='6px';i.style.resize='vertical';}else i.type='text';
    i.maxLength=max;w.appendChild(i);
    i.addEventListener('change',function(){U.d[key]=i.value;U.change();U.sync();});
    U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==i)i.value=U.E()[key]==null?'':String(U.E()[key]);});
    return i;
  }
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pfRange=U.pfRange, pfCheck=U.pfCheck, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    looksMenu(U,DETAILKEYS,function(pop){
      pfSelect(pop,'Shadow',SHADOWS,'shadow');
      pfRange(pop,'Border','bw',0,12);
    });
    menu(r1,'Colors',function(pop){
      var XQ=[{name:'Look’s own'},{name:'See-through light',see:1,fg:'#1F2233',v:{fillA:0,color:'#1F2233'}},{name:'See-through dark',see:1,fg:'#F1F5F9',v:{fillA:0,color:'#F1F5F9'}}];
      U.pfQuick(pop,XQ,function(s){var e=E();return s.v?(e.fillA===0&&e.color===s.v.color):(d.color==null&&d.fill==null&&d.fillA==null&&d.bcolor==null);},
        function(s){['color','fill','fillA','bcolor'].forEach(function(k){delete d[k];});if(s.v)Object.keys(s.v).forEach(function(k){d[k]=s.v[k];});});
      pop.appendChild(el('div','ph','Fine-tune'));
      pfColor(pop,'Words',function(){return E().color;},function(v){d.color=v;},function(){delete d.color;});
      pfColor(pop,'Fill',function(){return E().fill;},function(v){d.fill=v;if(!(E().fillA>0))d.fillA=100;},function(){delete d.fill;delete d.fillA;});
      pfRange(pop,'Fill strength','fillA',0,100,' %');
      pfColor(pop,'Border',function(){return E().bcolor;},function(v){d.bcolor=v;if(!(E().bw>0))d.bw=1;},function(){delete d.bcolor;});
      note(pop,'Fill strength 0 % is see-through. Picking a look again starts from its own colours.');
    },'wide');
    menu(r1,'Text',function(pop){
      var sg=pfSeg(pop,'Kind',KINDS,'kind');
      [].forEach.call(sg.children,function(b){b.addEventListener('click',function(){
        var k=b.getAttribute('data-v'), t=E().txt;
        if(k==='banner'&&(!t||t==='Text'||t==='Open the map'))d.txt='Banner headline';
        if(k==='button'&&(!t||t==='Text'||t==='Banner headline'))d.txt='Open the map';
        if(k==='plain'&&(t==='Banner headline'||t==='Open the map'))d.txt='Text';
        ['fill','fillA','color','radius','shadow','bw'].forEach(function(x){delete d[x];});
      },true);});
      txArea(U,pop,'Words (Enter starts a new line)','txt',3,400);
      txArea(U,pop,'Second line, smaller (optional)','sub',1,200);
      pfSeg(pop,'Across',ALIGNS,'align');
      pfSeg(pop,'Up and down',VALIGNS,'valign');
      pfSelect(pop,'Weight',WEIGHTS,'weight');
      pfCheck(pop,'Italic','italic');pfCheck(pop,'Capital letters','upper');
      pfRange(pop,'Room round the words','pad',0,60);
      pop.appendChild(el('div','ph','Link'));
      pfSeg(pop,'A click opens',[['map','A map of this PRTG'],['url','A web address']],'linktype');
      txArea(U,pop,'Map number or web address (empty: no link)','link',1,300);
      pfCheck(pop,'Open it in a new tab','newtab');
      note(pop,'A map number is the number after id= in the map’s address in PRTG.');
    },'wide');
  }
  function barQuick(U){
    var r2=U.r2, lab=U.lab, sel=U.sel, numBox=U.numBox, sep=U.sep;
    lab(r2,'Font',sel(FONTS.map(function(f){return [f[0],f[1]];}),'font','s'));
    numBox(r2,'Text','size',6,240);
    numBox(r2,'Corners','radius',0,200);
    sep(r2);
    fitSeg(U,'fit','The words keep their size','The words grow and shrink with the box');
  }
