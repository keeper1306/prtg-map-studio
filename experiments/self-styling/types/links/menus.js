  /* ---------- the Link style's bar, as Map Studio's: Look, Shape, Line, Color, Ends, Motion; Width in the quick row ----------
     A Link style has no look, font or title in Map Studio, so these two take the place of kitbar.js's barMenus and barQuick
     (in one script the later declaration of a function wins). The other objects' files stay exactly as they were. */
  function lkPicBox(svg){return '<span style="display:flex;height:100%;align-items:center;justify-content:center;background:#F3F4F6">'+svg+'</span>';}
  function lkIsPlain(e){return EXP.lkLook(e)==='plain';}
  function barMenus(U){
    U.menu(U.r1,'Look',function(pop){
      pfPics(U,pop,'How every line on the map is drawn (the Connector looks)',EXP.LNLOOKS,function(id){return lkPicBox(EXP.lookThumb(id,72,34));},'lnlook');
    },'shotsw');
    U.menu(U.r1,'Shape',function(pop){
      pfPics(U,pop,'Line type',EXP.LKTYPES,function(id){return lkPicBox(EXP.lkPic('line',id));},'line');
      U.pfRange(pop,'Curve strength','bend',4,60,' %');showWhen(U,pop.lastChild,function(e){return e.line==='curve';});
      U.pfRange(pop,'Corner radius','radius',2,80);showWhen(U,pop.lastChild,function(e){return e.line==='relbow';});
    },'shotsw');
    U.menu(U.r1,'Line',function(pop){
      U.pfRange(pop,'Opacity','opacity',10,100,' %');
      showWhen(U,pfPics(U,pop,'Line style',EXP.LKDASH,function(id){return lkPicBox(EXP.lkPic('dash',id));},'dash').parentNode,lkIsPlain);
      showWhen(U,U.pfCheck(pop,'Soft glow','glow').parentNode,lkIsPlain);
      showWhen(U,U.pfCheck(pop,'Round line ends','round').parentNode,lkIsPlain);
      U.pfRange(pop,'Show PRTG’s own lines if this has not run after','wait',1,10,' s');
    },'shotsw');
    U.menu(U.r1,'Color',function(pop){
      U.pfSelect(pop,'Color',[['status','From the two items’ status (like PRTG)'],['custom','One color for every line']],'colorMode');
      U.pfColor(pop,'Line color',function(){var e=U.E();return /^#[0-9a-fA-F]{6}$/.test(e.color||'')?e.color:'#2f80ed';},
        function(v){U.d.color=v;},function(){delete U.d.color;});
      showWhen(U,pop.lastChild,function(e){return e.colorMode==='custom';});
    });
    U.menu(U.r1,'Ends',function(pop){
      pfPics(U,pop,'Start marker',EXP.LKENDS,function(id){return lkPicBox(EXP.lkPic('start',id));},'start');
      pfPics(U,pop,'End marker',EXP.LKENDS,function(id){return lkPicBox(EXP.lkPic('end',id));},'end');
      U.pfRange(pop,'Distance from the item centre','inset',0,150);showWhen(U,pop.lastChild,function(e){return e.start!=='none'||e.end!=='none';});
    },'shotsw');
    var mb=U.menu(U.r1,'Motion',function(pop){
      U.pfCheck(pop,'Animate: it flows along the line','flow');
      showWhen(U,U.pfSelect(pop,'Speed',[['0.8','Fast'],['1.4','Normal'],['3','Slow']],'flowSec').parentNode,function(e){return !!e.flow;});
      showWhen(U,U.pfCheck(pop,'Pause it when the system asks for reduced motion','calm').parentNode,function(e){return !!e.flow;});
    });
    showWhen(U,mb.parentNode,function(e){return EXP.lkAnimOk(e);});
  }
  function barQuick(U){
    U.numBox(U.r2,'Width','width',1,16);
    U.note(U.r2,'Every line on this map. PRTG’s Map Designer keeps showing PRTG’s own lines.');
  }
  function typeMenus(){}
