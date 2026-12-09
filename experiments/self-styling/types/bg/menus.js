  /* ---------- the Background bar: Color, Patterns (Map Studio's backgrounds), Picture; below, what the map has and what happened ----------
     Each choice is sent to PRTG's map settings at once (not saved in the item like the other objects' looks). The item's own
     settings only keep the last choice and where a picture goes, so the bar's Undo knows something changed. */
  var ST=null;
  /* PRTG reloads the map's page every 30 to 60 s and the newest page takes the bar over: say it in the bar that is on screen */
  function bgSay(t,k){var h=barHost(), n=(h&&h.shadowRoot&&h.shadowRoot.querySelector('.msb-st'))||ST;if(n){n.textContent=t;n.className='note msb-st'+(k?' '+k:'');}}
  function bgUndo(){
    bgSay('Putting the map’s background back…','');
    restore().then(function(){bgSay('The map’s background is back to how it was when you opened this bar.','ok');},
      function(e){bgSay((e&&e.message)||'PRTG did not take it.','err');});
  }
  var BGCSS='.msb-sw{display:grid;grid-template-columns:repeat(5,34px);gap:6px}'+
    '.msb-sw button{width:34px;height:26px;border-radius:6px;border:1px solid rgba(0,0,0,.18);cursor:pointer;padding:0}'+
    '.msb-pt{display:grid;grid-template-columns:repeat(3,96px);gap:8px}'+
    '.msb-pt button{display:flex;flex-direction:column;gap:4px;align-items:stretch;border:1px solid #D0D5DD;border-radius:8px;background:#fff;padding:4px;cursor:pointer;font:11px Roboto,"Segoe UI",Arial,sans-serif;color:#344054}'+
    '.msb-pt i{display:block;height:44px;border-radius:5px}'+
    '.msb-st{max-width:520px}.msb-st.ok{color:#1E7B34}.msb-st.err{color:#B42318}'+
    '.msb-row{display:flex;gap:8px;flex-wrap:wrap}';
  function barMenus(U){
    var r1=U.r1, menu=U.menu, pf=U.pf, ed=(typeof ED==='object'&&!!ED);
    var cs=el('style');cs.textContent=BGCSS;if(U.host.shadowRoot)U.host.shadowRoot.appendChild(cs);
    if(ed||U.pub)return;   /* in Map Studio and on public links nothing here can reach the map's settings: barQuick says so */
    if(!R.undo)remember().then(function(o){bgSay('The map has '+o.color+(o.use?' and a picture':'')+'. A change here is for everyone.','');},
      function(e){bgSay((e&&e.message)||'Could not read this map’s settings.','err');});
    function act(label,run){
      U.d.last=(label+' '+Date.now()).slice(0,60);R.bgDirty=true;U.change();U.sync();
      bgSay('Changing the map’s background…','');
      return run().then(function(){bgSay('Done. Other screens show it after PRTG’s next refresh (about 30 s).','ok');},
        function(e){bgSay((e&&e.message)||'PRTG did not take it.','err');});
    }
    menu(r1,'Color',function(pop){
      var w=pf(pop,'Map Studio’s colours'), g=el('div','msb-sw');w.appendChild(g);
      BGSOLID.forEach(function(s){
        var b=el('button');b.type='button';b.title=s[0]+' '+s[1];b.setAttribute('aria-label',s[0]);b.style.background=s[1];
        b.addEventListener('click',function(){act('color '+s[1],function(){return setColor(s[1]);});});g.appendChild(b);
      });
      var w2=pf(pop,'Another colour'), ci=el('input');ci.type='color';ci.value=(R.bg0&&R.bg0.color)||'#FFFFFF';w2.appendChild(ci);
      ci.addEventListener('change',function(){var c=hexOf(ci.value);if(c)act('color '+c,function(){return setColor(c);});});
      U.note(pop,'A colour takes the picture off the map.');
    });
    menu(r1,'Patterns',function(pop){
      var w=pf(pop,'Map Studio’s backgrounds, made into a picture of the map’s size'), g=el('div','msb-pt');w.appendChild(g);
      BGPRE.forEach(function(b){
        var x=el('button','','<i></i><span>'+esc(b.name)+'</span>');x.type='button';x.title=b.name;
        x.querySelector('i').style.background=bgCss(b);
        x.addEventListener('click',function(){
          act('pattern '+b.id,function(){
            return mapForm().then(function(p){var s=mapSize(p);return patternBlob(b,s.w,s.h);}).then(function(bl){return setPicture(bl,'map-studio-'+b.id+'.png',hexOf(b.base));});
          });
        });
        g.appendChild(x);
      });
    },'wide');
    /* 2.16.0: the world and region maps of the owner's icon pack (BGMAPS, extra.js), made into a picture of the map's size */
    menu(r1,'Maps',function(pop){
      var w=pf(pop,'A world or region map as the background'), g=el('div','msb-pt');w.appendChild(g);
      BGMAPS.forEach(function(m){
        var x=el('button','','<i></i><span>'+esc(m[1])+'</span>');x.type='button';x.title=m[1];x.setAttribute('data-v',m[0]);
        var i=x.querySelector('i');i.style.background=m[2]+' url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(bgMapSvg(m)).replace(/'/g,'%27')+'") center/contain no-repeat';
        x.addEventListener('click',function(){
          act('map '+m[0],function(){
            var f=new File([bgMapSvg(m)],m[0]+'.svg',{type:'image/svg+xml'});
            return mapForm().then(function(p){var s=mapSize(p);return placedBlob(f,eff(U.d).place,s.w,s.h,m[2]);}).then(function(bl){return setPicture(bl,'map-studio-'+m[0]+'.jpg',m[2]);});
          });
        });
        g.appendChild(x);
      });
      U.pfSeg(pop,'Place it',PLACES,'place');
      U.note(pop,'Fit shows the whole map with its own colour round it; Fill covers the map and cuts what is over. Devices go on top in PRTG’s Map Designer or with Map Studio.');
    },'wide');
    menu(r1,'Picture',function(pop){
      U.pfSeg(pop,'Place it',PLACES,'place');
      U.note(pop,'Fill covers the map and cuts what is over; Fit shows all of it with the map’s colour round it.');
      var row=el('div','msb-row'), fi=el('input');fi.type='file';fi.accept='image/*';fi.style.display='none';
      var pick=el('button','b','Choose a picture…');pick.type='button';
      var rm=el('button','b','Remove the picture');rm.type='button';
      row.appendChild(pick);row.appendChild(rm);row.appendChild(fi);pop.appendChild(row);
      pick.addEventListener('click',function(){fi.value='';fi.click();});
      fi.addEventListener('change',function(){
        var f=fi.files&&fi.files[0];if(!f)return;
        if(f.size>20*1024*1024){bgSay('That file is larger than 20 MB, which PRTG does not take.','err');return;}
        act('picture',function(){
          return mapForm().then(function(p){var s=mapSize(p);return placedBlob(f,eff(U.d).place,s.w,s.h,hexOf(p.bgcolor_)||'#FFFFFF');})
            .then(function(bl){return setPicture(bl,'map-background.jpg');});
        });
      });
      rm.addEventListener('click',function(){act('no picture',noPicture);});
    });
  }
  function barQuick(U){
    var ed=(typeof ED==='object'&&!!ED);
    ST=el('div','note msb-st');U.r2.appendChild(ST);
    if(ed)bgSay('This object changes the PRTG map’s own background, with its gear on the map in PRTG. Here in Map Studio, change it with the Background tile (Open Background).','');
    else if(U.pub)bgSay('Only someone signed in to PRTG can change the map’s background.','');
    else if(R.bg0)bgSay('Changes here are for everyone: the map’s own background in PRTG.','');
    else bgSay('Reading the map’s background…','');
  }
