  /* the Icon menu, as in Map Studio's floating bar: the style (pictures drawn by the icon's own CSS in up, warning and down),
     the text next to it, animation; plus the card behind it and the colours, from the side panel */
  var ISTY=[['led','LED'],['dot','Dot'],['glow','Glow dot'],['orb','Soft orb'],['ring','Ring'],['pulse','Pulse'],['badge','Badge'],['glyph','Line icon'],
    ['tile','Tile'],['shield','Shield'],['square','Square'],['diamond','Diamond'],['hexagon','Hexagon'],['corner','Corner tab'],['rbar','Rounded bar'],
    ['sign','Warning sign'],['bars','Signal bars'],['server','Server'],['beacon','Beacon'],['flag','Flag'],['traffic','Traffic light'],
    ['tlout','Outlined traffic light'],['tlh','Horizontal traffic light'],['ledstrip','LED strip'],['sbar','Status bar'],['heart','Heartbeat'],['pill','Status pill'],
    ['device','Device picture']];
  /* 2.14.0: the Device picture style's own choices: a drawing from the pack (search, groups), its kind, light or dark, and how the
     status shows (a badge in the corner in the status colour, a glow round the drawing, or both) */
  function dpPicker(U,pop){
    var w=U.pf(pop,'Picture'), top=el('div'), q=el('input','ps'), g=el('select','ps'), grid=el('div'), none=el('div','pl','No picture matches.');
    top.style.cssText='display:flex;gap:6px;margin-bottom:6px';q.type='search';q.placeholder='Search, e.g. switch, PLC, SQL';q.style.flex='1 1 auto';
    g.style.flex='0 0 auto';g.style.width='auto';
    [['','All groups']].concat(EXP.DPGROUPS.map(function(n,i){return [String(i),n];})).forEach(function(o){var op=el('option');op.value=o[0];op.textContent=o[1];g.appendChild(op);});
    top.appendChild(q);top.appendChild(g);w.appendChild(top);
    grid.style.cssText='display:grid;grid-template-columns:repeat(6,58px);gap:4px;max-height:252px;overflow-y:auto;padding:2px';
    w.appendChild(grid);w.appendChild(none);
    var btns=EXP.DEVPICS.map(function(p){
      var b=el('button','shot');b.type='button';b.title=p[1];b.setAttribute('data-v',p[0]);
      b.style.cssText='width:58px;height:58px;padding:3px;display:flex;align-items:center;justify-content:center';
      b.innerHTML='<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">'+EXP.dpArt({dp:p[0],dpv:'two-tone'},false)+'</svg>';
      b.__k=(p[0]+' '+p[1]+' '+EXP.DPGROUPS[p[2]]+' '+p[3]).toLowerCase();b.__g=String(p[2]);
      b.addEventListener('click',function(){U.d.dp=p[0];U.change();U.sync();});
      grid.appendChild(b);return b;
    });
    function filter(){
      var t=q.value.toLowerCase().split(/\s+/).filter(Boolean), gv=g.value, n=0;
      btns.forEach(function(b){var ok=(!gv||b.__g===gv)&&t.every(function(x){return b.__k.indexOf(x)>=0;});b.style.display=ok?'':'none';if(ok)n++;});
      none.style.display=n?'none':'';
    }
    q.addEventListener('input',filter);g.addEventListener('change',filter);filter();
    U.syncs.push(function(){var v=String(U.E().dp||'');btns.forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===v);});});
    U.pfSeg(pop,'Drawing',[['two-tone','Two-tone'],['outline','Outline']],'dpv');
    U.pfSeg(pop,'Light or dark',[['auto','From the look'],['light','Light'],['dark','Dark']],'dpt');
    U.pfSeg(pop,'Status',[['badge','Badge'],['glow','Glow'],['both','Both']],'dpb');
    return w;
  }
  /* a picture of a style: Map Studio's own file for it, drawn in three states with its own CSS (as Map Studio's gallery does) */
  function iconPic(id){
    var m=modelOf(eff(mix(U0.d,{style:id,text:'none',card:false})));
    var t=BUILD(m), css=(/<style>([\s\S]*?)<\/style>/.exec(t)||[])[1]||'', sv=(/<svg class="pst-ic"[\s\S]*?<\/svg>/.exec(t)||[''])[0];
    /* Status bar and Status pill are a word in a coloured box, not a drawing: three small ones, one under the other */
    var word=!sv;
    if(word){sv=(/<span class="pst-(?:pill|sbar)">[\s\S]*?<\/span><\/span>/.exec(t)||[''])[0];css+='\n.pstpic_'+id+' .pst-'+id+'{font-size:7px !important;}';}
    /* the icon's CSS is keyed on its own class (pst_status_dot, not pst_obj): each picture gets a class of its own instead, so its
       rules colour the three states of the picture and nothing else (not the icon on the map, not the other pictures) */
    var own=(BASECLS.filter(function(c){return /^pst_/.test(c)&&c!=='pst_obj';})[0]||'pst_x'), cls='pstpic_'+id, gid='pic'+id;
    css=css.replace(new RegExp('\\.'+own+'(?![\\w-])','g'),'.'+cls);
    var cell=function(k){return '<span class="map_object '+cls+' map_objectstate_'+k+'" style="position:relative;'+(word?'display:block;width:76px;height:11px;margin:1px auto':'display:inline-block;width:26px;height:26px;margin:0 1px')+'">'+
      '<a class="pst">'+sv.replace(/<@itemid>/g,gid+k)+'</a></span>';};
    return '<span style="display:block;height:100%;background:#fff"><style>'+css.replace(/<\/style/gi,'')+'</style>'+cell('sensg')+cell('sensy')+cell('sensr')+'</span>';
  }
  var U0={d:{}};
  function typeMenus(U){
    U0=U;
    U.menu(U.r1,'Icon',function(pop){
      pfPics(U,pop,'Style',ISTY,iconPic,'style');
      var dpw=el('div');pop.appendChild(dpw);dpPicker(U,dpw);
      showWhen(U,dpw,function(e){return e.style==='device';});
      /* 2.33.0: follow the Site picker by a PRTG tag: the device in the chosen site with this tag (the worst, if several) */
      var stw=el('div');pop.appendChild(stw);
      pfText(U,stw,'Follow the site picker: the device with this PRTG tag in the chosen site (blank = always this device)','stag','firewall',40,'Device tag');
      showWhen(U,stw,function(e){return e.style==='device';});
      U.pfSelect(pop,'Text next to it',[['none','Icon only'],['name','Icon and object name'],['word','Icon and status word'],['both','Icon, name and status word']],'text');
      var npw=el('div');pop.appendChild(npw);U.pfSelect(npw,'Text',[['side','Beside the icon'],['below','Below the icon (lines meet the picture)']],'npos');   /* 2.27.0 */
      showWhen(U,npw,function(e){return e.text&&e.text!=='none'&&e.style!=='pill'&&e.style!=='sbar';});
      U.pfCheck(pop,'Animate','animate');
      U.pfCheck(pop,'A card behind it (then Looks set the card)','card');
      U.pfSelect(pop,'Colours',[['look','The look’s status colours'],['prtg','PRTG’s own']],'palette');
    },'shotsw');
  }
