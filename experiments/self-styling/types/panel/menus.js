  /* ---------- the Sensor panel's bar, as every object's: Looks, Colors, Panel; below: font, text size, corners, Fixed | Flexible ---------- */
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pf=U.pf, pfRange=U.pfRange, pfCheck=U.pfCheck, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    function K(){return colsOf(E());}
    function ovSet(k,v){d.ov=mix(d.ov||{});d.ov[k]=v;}
    function ovDel(k){if(!d.ov)return;d.ov=mix(d.ov);delete d.ov[k];if(!Object.keys(d.ov).length)delete d.ov;}
    function hx(v){return /^#[0-9a-fA-F]{6}$/.test(v||'')?v:'#FFFFFF';}
    looksMenu(U,DETAILKEYS,function(pop){
      pfSelect(pop,'Shadow',SHADOWS,'shadow');
      pfCheck(pop,'Border','border');
    });
    menu(r1,'Colors',function(pop){
      /* as the other objects' Colours menus: quick sets first, then each part by name, outlined on the panel under the mouse */
      var Q=[{name:'Look’s own'},{name:'See-through light',see:1,fg:'#1F2233',v:{bg:'none',text:'#1F2233',muted:'#475569'}},
        {name:'See-through dark',see:1,fg:'#F1F5F9',v:{bg:'none',text:'#F1F5F9',muted:'#CBD5E1'}}];
      U.pfQuick(pop,Q,function(s){var o=d.ov||{};return s.v?(o.bg==='none'&&o.text===s.v.text):!d.ov;},
        function(s){delete d.ov;if(s.v)d.ov=mix(s.v);});
      pop.appendChild(el('div','ph','Parts: pick one here, or click it on the object'));
      var bgw=pfColor(pop,'Background',function(){return hx(K().see?'#FFFFFF':K().card);},function(v){ovSet('bg',v);},function(){ovDel('bg');});
      var see=el('label','see','<input type="checkbox"> See-through'), sc=see.querySelector('input');bgw.querySelector('.slot').appendChild(see);
      sc.addEventListener('change',function(){if(sc.checked)ovSet('bg','none');else ovDel('bg');U.change();U.sync();});
      U.syncs.push(function(){sc.checked=K().see;});
      U.markPart(bgw,'.msp-b');
      [['border','Border','.msp-b'],['tbg','Title bar','.msp-name'],['tfg','Title bar text','.msp-name'],['text','Words','.msp-name'],
        ['acc','Value and highlights','.msp-val'],['muted','Small text and labels','.msp-top'],['line','Lines','.msp-list'],['inset','Graph background','.msp-gs']].forEach(function(p){
        var w=pfColor(pop,p[1],function(){return hx(K()[p[0]]);},function(v){ovSet(p[0],v);},function(){ovDel(p[0]);});
        U.markPart(w,p[2]);
      });
      pop.appendChild(el('div','ph','Status colours'));
      note(pop,'The status dot, word and channel boxes always use PRTG’s own status colours.');
    },'wide');
    menu(r1,'Panel',function(pop){
      pop.appendChild(el('div','ph','Show'));
      pfCheck(pop,'Device and status','head');pfCheck(pop,'Name','name');pfCheck(pop,'Value','val');
      var wt=pf(pop,'Title (empty: the sensor’s name)'), it=el('input','ps');it.type='text';it.maxLength=80;wt.appendChild(it);
      it.addEventListener('change',function(){d.title=it.value;U.change();U.sync();});
      U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==it)it.value=E().title||'';});
      pop.appendChild(el('div','ph','Graphs'));
      GRAPHS.forEach(function(g){pfCheck(pop,g[1],g[0]);});
      pfSeg(pop,'Drawn',[['own','Simple, in the look’s colours'],['prtg','PRTG’s own pictures']],'gsrc');
      var chs=[['','The sensor’s main channel']].concat(chanRows().map(function(r){return [r.name,r.name];}));
      if(E().gch&&!chs.some(function(x){return x[0]===E().gch;}))chs.push([E().gch,E().gch]);
      pfSelect(pop,'Channel (simple graphs)',chs,'gch');
      note(pop,'Simple graphs need a signed-in PRTG user; on a public link the panel shows PRTG’s own pictures.');
      pop.appendChild(el('div','ph','At the bottom'));
      pfSelect(pop,'Shows',BOTS,'bot');
      pfRange(pop,'Rows in a top list','rows',1,10,'');
      note(pop,'Top lists come from flow sensors (NetFlow, IPFIX, sFlow, jFlow, Packet Sniffer). Automatic shows the top talkers there and the channels on any other sensor.');
    },'wide');
  }
  function barQuick(U){
    var r2=U.r2, lab=U.lab, sel=U.sel, numBox=U.numBox;
    lab(r2,'Font',sel(FONTS.map(function(f){return [f[0],f[1]];}),'font','s'));
    numBox(r2,'Text','size',10,24);
    numBox(r2,'Corners','radius',0,40);
    U.sep(r2);
    U.flexSeg(r2,'The words keep their size','The words grow and shrink with the box');
  }
