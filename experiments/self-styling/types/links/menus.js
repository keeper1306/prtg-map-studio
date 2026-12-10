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
    U.menu(U.r1,'Colors',function(pop){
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
    /* 1.24.0: a text in the middle of each line. With this bar open on the map, every line can be clicked (the runtime adds a place
       to click on each, window.__mlsEd); the clicked one is marked and its text is typed here. */
    var LSEL=null, onMap=!!document.getElementById('mapsvg')&&!inDesigner(), tin=null;
    function subName(s){
      var e=null;[].some.call(document.querySelectorAll('[id^="mapelement_"]'),function(x){if(x.id.split('_').pop()===s){e=x;return true;}return false;});
      var t=e&&e.querySelector('.gtitle,.mst-title'), n=t?String(t.textContent||'').replace(/\s+/g,' ').trim():'';
      return n?n.slice(0,30):'item '+s;
    }
    var tb=U.menu(U.r1,'Text',function(pop){
      pfPics(U,pop,'Text in the middle of each line',[['none','No text'],['pill','Pill'],['solid','Filled'],['plain','Text only']],function(id){return lkPicBox(EXP.lblThumb(id));},'lbl');
      U.pfRange(pop,'Text size','lsize',8,30);showWhen(U,pop.lastChild,function(e){return e.lbl!=='none';});
      var w=U.pf(pop,'Each line\u2019s own text'), info=el('div','note','');w.appendChild(info);
      tin=el('input','ps');tin.type='text';tin.maxLength=60;tin.placeholder='Text for this line, e.g. 10 Gbps';w.appendChild(tin);
      var rm=el('button','b','Remove this line\u2019s text');rm.type='button';w.appendChild(rm);
      function put(v){
        if(!LSEL)return;
        var t=JSON.parse(JSON.stringify(U.E().texts||{}));v=String(v||'').replace(/["<>\\]/g,'').slice(0,60);
        if(v.trim())t[LSEL]=v;else delete t[LSEL];
        U.d.texts=t;if(v.trim()&&U.E().lbl==='none')U.d.lbl='pill';   /* typing a text shows it */
        U.change();
      }
      tin.addEventListener('input',function(){put(tin.value);});
      tin.addEventListener('change',function(){U.sync();});
      rm.addEventListener('click',function(){tin.value='';put('');U.sync();});
      U.syncs.push(function(){
        var T=U.E().texts||{}, n=Object.keys(T).length, ab=LSEL?LSEL.split('_'):null;
        info.textContent=LSEL?('The marked line, from '+subName(ab[0])+' to '+subName(ab[1])+'.'):
          (onMap?'Click a line on the map to give it its own text.':'In Map Studio, double-click a line to give it its own text box (an ordinary Text, easier to see and change). Texts set here are for lines clicked on the map in PRTG.')+
          (n?' '+n+(n===1?' line has':' lines have')+' a text.':'');
        tin.style.display=rm.style.display=LSEL?'':'none';
        if(LSEL&&tin.getRootNode().activeElement!==tin)tin.value=T[LSEL]||'';
      });
    });
    if(onMap){
      var ME={sel:null,host:U.host,pick:function(k){
        ME.sel=LSEL=k;if(window.__mls&&window.__mls.redraw)window.__mls.redraw();
        if(tb.nextSibling.hidden)tb.click();
        U.sync();setTimeout(function(){if(tin){tin.focus();tin.select();}},0);
      }};
      window.__mlsEd=ME;if(window.__mls&&window.__mls.redraw)window.__mls.redraw();
      var iv=setInterval(function(){   /* the bar is closed: the lines are no longer clickable */
        if(U.host.isConnected)return;
        clearInterval(iv);if(window.__mlsEd===ME){window.__mlsEd=null;if(window.__mls&&window.__mls.redraw)window.__mls.redraw();}
      },400);
    }
    /* 2.24.0: Motion always shows (the owner missed it: before, it was hidden while the look could not move, e.g. a solid line).
       Ticking Animate on a plain solid line makes it dashed, so it can flow; another look that cannot move says which can */
    U.menu(U.r1,'Motion',function(pop){
      var cb=U.pfCheck(pop,'Animate: it flows along the line','flow');
      cb.addEventListener('change',function(){
        var e=U.E();
        if(cb.checked&&!EXP.lkAnimOk(e)&&lkIsPlain(e)){U.d.dash='dashed';U.change();U.sync();}
      });
      U.note(pop,'Only a dashed or dotted line, or the Beads, Chevron or Dash sweep look, can flow. Animate makes a solid line dashed; for another look pick one of those in Look.');
      showWhen(U,pop.lastChild,function(e){return !EXP.lkAnimOk(e);});
      showWhen(U,U.pfSelect(pop,'Speed',[['0.8','Fast'],['1.4','Normal'],['3','Slow']],'flowSec').parentNode,function(e){return !!e.flow&&EXP.lkAnimOk(e);});
      showWhen(U,U.pfCheck(pop,'Pause it when the system asks for reduced motion','calm').parentNode,function(e){return !!e.flow&&EXP.lkAnimOk(e);});
    });
  }
  function barQuick(U){
    U.numBox(U.r2,'Width','width',1,16);
    U.note(U.r2,'Every line on this map. PRTG’s Map Designer keeps showing PRTG’s own lines.');
  }
  function typeMenus(){}
