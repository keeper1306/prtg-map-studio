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
          act('map '+m[0],function(){return placeSrc(U,{kind:'map:'+m[0],blob:new Blob([bgMapSvg(m)],{type:'image/svg+xml'}),fill:m[2]},eff(U.d).place);});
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
        R.srcBlob=f;   /* 2.17.0: kept on this page for Move and zoom (a picture from this computer is not kept anywhere else) */
        act('picture',function(){return placeSrc(U,{kind:'file',blob:f,fill:null},eff(U.d).place);});
      });
      rm.addEventListener('click',function(){act('no picture',noPicture);});
    });
    /* 2.17.0: Move and zoom: the picture over the map, dragged and zoomed with the mouse, then saved as the map's background */
    var mz=el('button','t','Move and zoom');mz.type='button';mz.title='Move the picture and zoom it on the map';
    mz.addEventListener('click',function(e){e.stopPropagation();
      /* an open menu of the bar closes (as a click elsewhere closes it), so it does not cover the picture */
      try{TOPDOC.body.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));}catch(x){}
      bgEditor(U,act);});
    r1.insertBefore(mz,r1.children[4]||null);
  }
  /* ---------- 2.17.0: where the picture is on the map, and the editor that moves and zooms it ---------- */
  function loadImg(blob){
    return new Promise(function(ok,no){
      var u=URL.createObjectURL(blob), im=new Image();
      im.onload=function(){if(!im.naturalWidth){URL.revokeObjectURL(u);no(new Error('That file has no picture in it.'));return;}im.__u=u;ok(im);};
      im.onerror=function(){URL.revokeObjectURL(u);no(new Error('Chrome cannot open that file as a picture. Use a JPG, PNG, GIF, WebP or BMP file.'));};
      im.src=u;
    });
  }
  /* Fill, Fit or As it is as a place on the map: x, y of its top left and z its scale (Stretch is Fill here) */
  function geomFor(place,iw,ih,w,h){
    var z=(place==='fit')?Math.min(w/iw,h/ih):(place==='orig'?1:Math.max(w/iw,h/ih));
    return place==='orig'?{x:0,y:0,z:1}:{x:Math.round((w-iw*z)/2),y:Math.round((h-ih*z)/2),z:z};
  }
  function drawGeom(im,g,w,h,fill){
    var cv=document.createElement('canvas'), x=cv.getContext('2d');
    cv.width=w;cv.height=h;x.fillStyle=fill||'#FFFFFF';x.fillRect(0,0,w,h);
    x.drawImage(im,g.x,g.y,im.naturalWidth*g.z,im.naturalHeight*g.z);
    return toBlob(cv,'image/jpeg');
  }
  function keepGeom(U,kind,g){U.d.src=kind;U.d.px=Math.round(g.x);U.d.py=Math.round(g.y);U.d.pz=Math.max(1,Math.round(g.z*1000));U.change();U.sync();}
  /* a map or a picture placed on the map (Fill, Fit, Stretch, As it is) and sent; where it went is kept for Move and zoom */
  function placeSrc(U,S,place){
    var p0, im;
    return mapForm().then(function(p){p0=p;return loadImg(S.blob);}).then(function(i){
      im=i;var s=mapSize(p0), fill=S.fill||hexOf(p0.bgcolor_)||'#FFFFFF', g=geomFor(place,im.naturalWidth,im.naturalHeight,s.w,s.h);
      var made=(place==='stretch')?placedBlob(S.blob,'stretch',s.w,s.h,fill):drawGeom(im,g,s.w,s.h,fill);
      return made.then(function(bl){URL.revokeObjectURL(im.__u);return setPicture(bl,'map-background.jpg',S.fill||null);}).then(function(v){keepGeom(U,S.kind,g);return v;});
    });
  }
  /* what Move and zoom starts from: the map or the picture last chosen (with where it was put), or else the map's picture as it is */
  function srcNow(U){
    var e=eff(U.d), m=/^map:(.+)$/.exec(e.src||''), mp=null;
    if(m)BGMAPS.forEach(function(x){if(x[0]===m[1])mp=x;});
    if(mp)return Promise.resolve({kind:e.src,blob:new Blob([bgMapSvg(mp)],{type:'image/svg+xml'}),fill:mp[2],g:e.pz?{x:e.px||0,y:e.py||0,z:e.pz/1000}:null});
    if(e.src==='file'&&R.srcBlob)return Promise.resolve({kind:'file',blob:R.srcBlob,fill:null,g:e.pz?{x:e.px||0,y:e.py||0,z:e.pz/1000}:null});
    return mapView().then(function(v){
      if(!v.url)throw new Error('The map has no picture yet: choose a map or a picture first.');
      return fetch(v.url,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error('Could not read the map’s picture.');return r.blob();})
        .then(function(b){return {kind:'',blob:b,fill:null,g:{x:0,y:0,z:1}};});
    });
  }
  var EDCSS='#msb-ed{position:fixed;inset:0;z-index:2147482000;pointer-events:none}'+
    '#msb-ed .st{position:absolute;overflow:hidden;pointer-events:auto;cursor:grab;transform-origin:0 0;box-shadow:0 0 0 2px #2563EB,0 0 0 9999px rgba(15,23,42,.35)}'+
    '#msb-ed .st.drag{cursor:grabbing}#msb-ed .st img{position:absolute;left:0;top:0;max-width:none;user-select:none;-webkit-user-drag:none}'+
    '#msb-ed .tb{position:absolute;pointer-events:auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;max-width:calc(100vw - 24px);padding:6px 8px;background:#fff;border:1px solid #DDE1E8;border-radius:10px;box-shadow:0 4px 16px rgba(15,23,42,.18);font:12px/1.3 Roboto,"Segoe UI",Arial,sans-serif;color:#1F2233}'+
    '#msb-ed .tb button{font:inherit;padding:4px 9px;border:1px solid #D0D5DD;border-radius:7px;background:#fff;color:#1F2233;cursor:pointer}'+
    '#msb-ed .tb button.pri{background:#0B7DB8;border-color:#0B7DB8;color:#fff}#msb-ed .tb output{min-width:44px;text-align:center;font-weight:600}'+
    '#msb-ed .tb label{display:flex;align-items:center;gap:4px;cursor:pointer}';
  function bgEditor(U,act){
    var D=TOPDOC, view=D.defaultView||window;
    if(D.getElementById('msb-ed'))return;
    if(inDesigner()||!document.getElementById('mapview')){bgSay('Move and zoom works in View Map.','err');return;}
    bgSay('Getting the picture…','');
    var p0;
    Promise.all([mapForm(),srcNow(U)]).then(function(a){p0=a[0];var S=a[1];return loadImg(S.blob).then(function(im){return [S,im];});}).then(function(x){
      var S=x[0], im=x[1], sz=mapSize(p0), fill=S.fill||hexOf(p0.bgcolor_)||'#FFFFFF', iw=im.naturalWidth, ih=im.naturalHeight;
      var g=S.g||geomFor('fit',iw,ih,sz.w,sz.h), k=1, see=false, tm=null;
      var ov=el('div','',null,D);ov.id='msb-ed';
      var cs=el('style','',null,D);cs.textContent=EDCSS;ov.appendChild(cs);
      var st=el('div','st',null,D);st.style.width=sz.w+'px';st.style.height=sz.h+'px';st.style.background=fill;
      var pic=el('img','',null,D);pic.src=im.src;pic.alt='';pic.draggable=false;st.appendChild(pic);ov.appendChild(st);
      var tb=el('div','tb','<span>Drag the picture to move it; the mouse wheel zooms.</span><button type="button" data-a="out" title="Zoom out">−</button><output></output><button type="button" data-a="in" title="Zoom in">+</button>'+
        '<button type="button" data-a="fit">Fit</button><button type="button" data-a="fill">Fill</button><button type="button" data-a="one">100 %</button>'+
        '<label><input type="checkbox" data-a="see"> See the objects</label><button type="button" data-a="no">Cancel</button><button type="button" class="pri" data-a="ok">Save</button>',D);
      ov.appendChild(tb);D.body.appendChild(ov);
      function show(){pic.style.transform='translate('+g.x+'px,'+g.y+'px)';pic.style.width=(iw*g.z)+'px';pic.style.height=(ih*g.z)+'px';tb.querySelector('output').textContent=Math.round(g.z*100)+' %';st.style.opacity=see?'.55':'1';}
      /* over the map on this page, which PRTG replaces every 30 to 60 s: found again each time */
      function place(){
        var mv=document.getElementById('mapview');
        if(!mv){end();bgSay('The map is no longer on this page.','err');return;}
        var r=mv.getBoundingClientRect();k=(r.width/sz.w)||1;
        st.style.left=r.left+'px';st.style.top=r.top+'px';st.style.transform='scale('+k+')';
        tb.style.left=Math.max(8,r.left)+'px';tb.style.top=Math.max(8,r.top-tb.offsetHeight-6)+'px';
      }
      function zoomAt(f,cx,cy){var nz=Math.max(0.02,Math.min(50,g.z*f));g.x=cx-(cx-g.x)*nz/g.z;g.y=cy-(cy-g.y)*nz/g.z;g.z=nz;show();}
      function mid(){return [sz.w/2,sz.h/2];}
      function end(){clearInterval(tm);U.host.style.visibility='';D.removeEventListener('keydown',key,true);ov.remove();URL.revokeObjectURL(im.__u);}
      function key(e){if(e.key==='Escape'){e.stopPropagation();end();bgSay('Nothing was changed.','');}}
      st.addEventListener('wheel',function(e){e.preventDefault();var r=st.getBoundingClientRect();zoomAt(e.deltaY<0?1.1:1/1.1,(e.clientX-r.left)/k,(e.clientY-r.top)/k);},{passive:false});
      st.addEventListener('mousedown',function(e){
        if(e.button!==0)return;e.preventDefault();
        var sx=e.clientX, sy=e.clientY, gx=g.x, gy=g.y;st.classList.add('drag');
        function mv(ev){g.x=gx+(ev.clientX-sx)/k;g.y=gy+(ev.clientY-sy)/k;show();}
        function up(){D.removeEventListener('mousemove',mv,true);D.removeEventListener('mouseup',up,true);st.classList.remove('drag');}
        D.addEventListener('mousemove',mv,true);D.addEventListener('mouseup',up,true);
      });
      tb.addEventListener('click',function(e){
        var a=e.target.closest&&e.target.closest('[data-a]');if(!a)return;a=a.getAttribute('data-a');var c=mid();
        if(a==='in')zoomAt(1.25,c[0],c[1]);else if(a==='out')zoomAt(0.8,c[0],c[1]);
        else if(a==='fit'||a==='fill'){g=geomFor(a,iw,ih,sz.w,sz.h);show();}
        else if(a==='one')zoomAt(1/g.z,c[0],c[1]);
        else if(a==='see'){see=!!e.target.checked;show();}
        else if(a==='no'){end();bgSay('Nothing was changed.','');}
        else if(a==='ok'){
          var gg={x:g.x,y:g.y,z:g.z};
          act('moved',function(){
            return drawGeom(im,gg,sz.w,sz.h,fill).then(function(bl){end();return setPicture(bl,'map-background.jpg',S.fill||null);}).then(function(v){keepGeom(U,S.kind,gg);return v;});
          });
        }
      });
      D.addEventListener('keydown',key,true);
      U.host.style.visibility='hidden';   /* the bar would cover the picture's corner */
      show();place();tm=setInterval(place,250);
      bgSay('Move and zoom the picture on the map, then Save (Esc or Cancel: no change).','');
    },function(e){bgSay((e&&e.message)||'Could not get the picture.','err');});
  }
  function barQuick(U){
    var ed=(typeof ED==='object'&&!!ED);
    ST=el('div','note msb-st');U.r2.appendChild(ST);
    if(ed)bgSay('This object changes the PRTG map’s own background, with its gear on the map in PRTG. Here in Map Studio, change it with the Background tile (Open Background).','');
    else if(U.pub)bgSay('Only someone signed in to PRTG can change the map’s background.','');
    else if(R.bg0)bgSay('Changes here are for everyone: the map’s own background in PRTG.','');
    else bgSay('Reading the map’s background…','');
  }
  /* 2.17.0: in View Map the gear of this invisible object is hard to find (owner): a "Background" button sits by the map's top left
     corner, outside the map when the window has room on its left, else on the corner; it opens the same bar. One per page: PRTG's
     refresh runs this again, and the newest run's button replaces the old one. */
  setTimeout(function(){
    var g0=root.querySelector('.mst-gear');
    if(!g0||inDesigner()||inPreview()||!document.getElementById('mapview'))return;
    var old=document.getElementById('msb-pill');if(old)old.remove();
    var b=document.createElement('button');b.id='msb-pill';b.type='button';b.title='Change the map’s background';
    b.innerHTML=GEAR+'<span>Background</span>';
    b.style.cssText='position:fixed;z-index:100001;display:flex;align-items:center;gap:6px;padding:5px 10px 5px 7px;border:1px solid #C9D0DA;border-radius:8px;'+
      'background:#fff;color:#1F2233;font:600 12px/1.2 Roboto,"Segoe UI",Arial,sans-serif;box-shadow:0 2px 8px rgba(15,23,42,.18);cursor:pointer;white-space:nowrap';
    var sv=b.querySelector('svg');if(sv){sv.style.width='16px';sv.style.height='16px';sv.style.flex='0 0 auto';}
    b.addEventListener('mousedown',function(e){e.stopPropagation();});
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();var g=root.querySelector('.mst-gear');if(g)g.click();});
    document.body.appendChild(b);
    var tm=0;
    function place(){
      var mv=document.getElementById('mapview');
      if(!mv||!b.parentNode||!document.documentElement.contains(root)){clearInterval(tm);if(b.parentNode&&!document.documentElement.contains(root))b.remove();return;}
      var r=mv.getBoundingClientRect(), w=b.offsetWidth;
      if(r.left>=w+16){b.style.left=Math.round(r.left-w-8)+'px';b.style.top=Math.round(Math.max(r.top,4))+'px';}
      else{b.style.left=Math.round(r.left+8)+'px';b.style.top=Math.round(Math.max(r.top+8,4))+'px';}
      b.style.display=(r.bottom<20||r.top>innerHeight-20)?'none':'flex';
    }
    place();tm=setInterval(place,300);
  },0);
  /* 2.17.0: the bar opens by the Background button (above): this replaces the shared topRect of common/bar.js in this object only
     (the later declaration wins); with an element given, or without the button, it is the same as the shared one */
  function topRect(el){
    var pl=!el&&document.getElementById('msb-pill');
    var r=(el||(pl&&pl.style.display!=='none'?pl:liveRoot())).getBoundingClientRect(), x=r.left, y=r.top, w=window, fe;
    try{while(w!==w.top&&(fe=w.frameElement)){var f=fe.getBoundingClientRect();x+=f.left+fe.clientLeft;y+=f.top+fe.clientTop;w=w.parent;}}catch(e){}
    return {left:x,top:y,right:x+r.width,bottom:y+r.height,width:r.width,height:r.height};
  }
