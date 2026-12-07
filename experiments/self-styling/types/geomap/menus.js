  /* ---------- the Geo map's bar, as Map Studio's: the marker shapes as pictures, then Icon, Markers, Colors and Card ----------
     A Geo map has no Looks, font or title in Map Studio, so these two take the place of kitbar.js's barMenus and barQuick
     (in one script the later declaration of a function wins). The other objects' files stay exactly as they were. */
  function gmSetNow(e){
    var r='custom';
    if(e.palette!=='custom')return 'prtg';
    KSETS.forEach(function(x){
      var ok=true;
      GMS.forEach(function(st){if(st.id!=='downack'&&gmCol(e,st.id).toLowerCase()!==String(x[2][st.id==='warn'?'warning':st.id]).toLowerCase())ok=false;});
      if(ok&&r==='custom')r=x[0];
    });
    return r;
  }
  function gmSymPic(id){
    var p='';EXP.GMSYMS.forEach(function(s){if(s[0]===id)p=s[2];});
    return '<span style="display:flex;height:100%;align-items:center;justify-content:center;background:#fff">'+
      '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#1F3864" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg></span>';
  }
  function gmShapePic(id,e){
    return '<span style="display:flex;height:100%;align-items:center;justify-content:center;background:#F2F4F7">'+
      EXP.gmShapeSvg(id,gmCol(e,'up')).replace('width:24px;height:24px','width:30px;height:30px')+'</span>';
  }
  function barMenus(U){
    var d=U.d, E=U.E;
    U.menu(U.r1,'Markers',function(pop){
      pfPics(U,pop,'Shape',EXP.GMSHAPES,function(id){return gmShapePic(id,E());},'shape');
      U.pfRange(pop,'Marker size','size',50,200,' %');
      U.pfCheck(pop,'Shadow under each marker','shadow');
      U.note(pop,'PRTG draws the map and decides where each marker goes and what state it has. This restyles the markers.');
    },'shotsw');
    U.menu(U.r1,'Icon',function(pop){
      U.pfSelect(pop,'In each marker',[['device','The device’s own PRTG icon'],['status','A status icon that follows the state'],
        ['symbol','One symbol for every state']],'icon');
      pfPics(U,pop,'Symbol (picking one sets “One symbol”)',EXP.GMSYMS,gmSymPic,'sym',function(v){d.icon='symbol';d.sym=v;});
    },'shotsw');
    U.menu(U.r1,'Colors',function(pop){
      pop.appendChild(el('div','ph','Status colours'));   /* 2.3.1: a Geo map's colours are its markers' status colours */
      var w=U.pf(pop,'Up, warning, down and the other states'), s=el('select','ps');w.appendChild(s);
      KSETS.forEach(function(x){var o=el('option');o.value=x[0];o.textContent=x[1];s.appendChild(o);});
      var oc=el('option');oc.value='custom';oc.textContent='My own colours';s.appendChild(oc);
      s.addEventListener('change',function(){
        var set=null;KSETS.forEach(function(x){if(x[0]===s.value)set=x[2];});
        GMS.forEach(function(st){delete d['c_'+st.id];});
        if(s.value==='prtg'||!set)d.palette='prtg';
        else{
          d.palette='custom';
          GMS.forEach(function(st){d['c_'+st.id]=(st.id==='downack')?EXP.blend(set.down,'#FFFFFF',0.45):set[st.id==='warn'?'warning':st.id];});
        }
        U.change();U.sync();
      });
      U.syncs.push(function(){s.value=gmSetNow(E());});
      pop.appendChild(el('div','ph','Or pick each one'));
      GMS.forEach(function(st){
        U.pfColor(pop,st.label,function(){return gmCol(E(),st.id);},
          function(v){if(E().palette!=='custom'){GMS.forEach(function(x){d['c_'+x.id]=gmCol(E(),x.id);});d.palette='custom';}d['c_'+st.id]=v;},
          function(){delete d['c_'+st.id];});
      });
    },'wide');
    U.menu(U.r1,'Card',function(pop){
      U.pfCheck(pop,'A card around the map','card');
      var box=el('div');pop.appendChild(box);
      U.pfColor(box,'Fill',function(){var e=E();return (e.ov&&e.ov.cardBg)||lookBase(e.look).cardBg||'#FFFFFF';},
        function(v){d.ov=mix(d.ov);d.ov.cardBg=v;},function(){if(d.ov){d.ov=mix(d.ov);delete d.ov.cardBg;}});
      U.pfCheck(box,'Border','border');
      U.pfColor(box,'Border colour',function(){var e=E();return (e.ov&&e.ov.border)||lookBase(e.look).border||'#DDE1E8';},
        function(v){d.ov=mix(d.ov);d.ov.border=v;},function(){if(d.ov){d.ov=mix(d.ov);delete d.ov.border;}});
      U.pfRange(box,'Rounded corners','radius',0,40);
      U.pfSelect(box,'Shadow',KSHADOWS,'shadow');
      showWhen(U,box,function(e){return !!e.card;});
    });
  }
  /* the quick row: the shapes (as in Map Studio's bar) and the marker size */
  function barQuick(U){
    var r2=U.r2, E=U.E, d=U.d;
    EXP.GMSHAPES.forEach(function(x){
      var b=el('button','t');b.type='button';b.title=x[1]+' markers';b.setAttribute('aria-label',x[1]+' markers');b.style.padding='2px 5px';
      b.addEventListener('click',function(){d.shape=x[0];U.change();U.sync();});
      U.syncs.push(function(){b.innerHTML=EXP.gmShapeSvg(x[0],gmCol(E(),'up'));b.classList.toggle('on',E().shape===x[0]);});
      r2.appendChild(b);
    });
    U.sep(r2);
    U.numBox(r2,'Size %','size',50,200);
  }
  function typeMenus(){}
