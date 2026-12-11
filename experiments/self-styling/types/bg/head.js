  /* ---------- Background (1.25.0): the map's own background in PRTG (Map settings: Background Color and Background Image),
     changed from the map with this object's gear. Like the Link style it shows nothing on the map: over its spot, a thin dashed
     outline and the gear; a small picture only in PRTG's Map Designer and previews.
     Measured on PRTG 26.4 (a new test map, deleted afterwards): a script in the map's page can read the map's settings form
     (/controls/objectdata.htm) and send it back (/editsettings, the anti-csrf-token header), colour and picture (upfile_,
     usebgimage_); the map is drawn on #mapview with the colour and the picture as its inline style; PRTG keeps one picture file per
     map and gives its address a new cache-breaker each time, and its own refresh showed a new colour or picture after about 14 s
     without reloading the page. Only someone signed in who may change the map's settings can do this: not on public links. ---------- */
  /*__PRE__*/
  var FONTS=[['Roboto','Roboto',1]];
  var PLACES=[['fill','Fill'],['fit','Fit'],['stretch','Stretch'],['orig','As it is']];
  var BASE={place:'fill',last:'',publicGear:false};
  function clean(o){
    var c={};
    if(!o||typeof o!=='object')return c;
    if(has(PLACES,o.place))c.place=o.place;
    var l=txt(o.last,60);if(l!==undefined)c.last=l.replace(/["]/g,'');
    if(bool(o.publicGear)!==undefined)c.publicGear=o.publicGear;
    /* 2.17.0: where the picture came from (map:<id> for the Maps menu, file for a picture from this computer) and where Move and
       zoom put it: its top left in map pixels and its scale in thousandths (1000 = its own size) */
    var s=txt(o.src,40);if(s!==undefined&&/^(map:[a-z-]+|file)?$/.test(s))c.src=s;
    if(int(o.px,-20000,20000)!==undefined)c.px=int(o.px,-20000,20000);
    if(int(o.py,-20000,20000)!==undefined)c.py=int(o.py,-20000,20000);
    if(int(o.pz,1,100000)!==undefined)c.pz=int(o.pz,1,100000);
    return c;
  }
  function eff(d){return mix(BASE,d||{});}
  /* ---- the map's settings form, read and sent back whole (PRTG saves the whole form at once) ---- */
  function mapForm(){
    return api('/controls/objectdata.htm?objecttype=map&id='+encodeURIComponent(MAP)).then(function(t){
      var d=new DOMParser().parseFromString(t,'text/html'), f=d.querySelector('form[action="/editsettings"]')||d.querySelector('form'), p={};
      if(!f)throw new Error('PRTG did not send this map\u2019s settings: your PRTG account may not change them.');
      [].forEach.call(f.querySelectorAll('input,select,textarea'),function(e){
        var n=e.getAttribute('name'), ty=(e.getAttribute('type')||'').toLowerCase(), o;
        if(!n||e.disabled||ty==='file'||ty==='submit'||ty==='button')return;
        if(ty==='radio'||ty==='checkbox'){if(e.hasAttribute('checked'))p[n]=e.getAttribute('value')==null?'on':e.getAttribute('value');return;}
        if(e.tagName==='SELECT'){o=e.querySelector('option[selected]')||e.options[0];if(o)p[n]=o.getAttribute('value')!=null?o.getAttribute('value'):o.textContent;return;}
        p[n]=(e.tagName==='TEXTAREA')?e.value:(e.getAttribute('value')||'');
      });
      if(!('bgcolor_' in p))throw new Error('This PRTG version has no background setting for maps.');
      p.id=String(MAP);
      return p;
    });
  }
  function sendForm(p,file){
    return token().then(function(tk){
      var fd=new FormData(), k;
      for(k in p)fd.append(k,p[k]);
      if(file)fd.append('upfile_',file);
      return api('/editsettings',{method:'POST',headers:{'anti-csrf-token':tk},body:fd});
    });
  }
  function hexOf(c){c=String(c||'').trim();var m=/^#([0-9a-f]{3})$/i.exec(c);if(m)c='#'+m[1].replace(/./g,function(x){return x+x;});return /^#[0-9a-f]{6}$/i.test(c)?c.toUpperCase():'';}
  /* what the map shows now, as PRTG draws it: its colour, and its picture's address if it has one */
  function mapView(){
    return api('/controls/mapview.htm?id='+encodeURIComponent(MAP)).then(function(t){
      var c=/background-color\s*:\s*([^;"']+)/i.exec(t), u=/background-image\s*:\s*url\(\s*["']?([^"')]+)/i.exec(t);
      return {color:hexOf(c&&c[1]),url:u?u[1].replace(/&amp;/g,'&'):''};
    });
  }
  /* the map on this page, changed at once (PRTG's own refresh shows the same a little later) */
  function liveShow(color,url){
    var mv=document.getElementById('mapview');if(!mv)return;
    if(color)mv.style.backgroundColor=color;
    if(url===''){mv.style.backgroundImage='none';}
    else if(url){mv.style.backgroundImage='url("'+String(url).replace(/["\\]/g,'')+'")';mv.style.backgroundRepeat='no-repeat';}
  }
  /* one change at a time; each one reads the form again, so nothing else in the map's settings is lost */
  var Q=Promise.resolve();
  function job(fn){var r=Q.then(fn,fn);Q=r.then(function(){},function(){});return r;}
  function setColor(c){
    return job(function(){
      return mapForm().then(function(p){p.bgcolor_=c;p.usebgimage_='0';return sendForm(p);}).then(mapForm).then(function(p){
        if(hexOf(p.bgcolor_)!==c)throw new Error('PRTG did not keep the new colour: your PRTG account may not change this map\u2019s settings.');
        liveShow(c,'');return {color:c,url:''};
      });
    });
  }
  function setPicture(blob,name,color){
    return job(function(){
      return mapForm().then(function(p){
        if(color)p.bgcolor_=color;
        p.usebgimage_='1';
        return sendForm(p,new File([blob],name,{type:blob.type||'image/png'}));
      }).then(mapView).then(function(v){
        if(!v.url)throw new Error('PRTG did not keep the picture: your PRTG account may not change this map\u2019s settings.');
        liveShow(v.color,v.url);return v;
      });
    });
  }
  function noPicture(){
    return job(function(){
      /* 3.2.5: checked in the map's settings, as setColor checks the colour: PRTG's map page can still show the old picture for a moment */
      return mapForm().then(function(p){p.usebgimage_='0';return sendForm(p);}).then(mapForm).then(function(p){
        if(p.usebgimage_==='1')throw new Error('PRTG still shows a picture: your PRTG account may not change this map\u2019s settings.');
        var v={color:hexOf(p.bgcolor_),url:''};liveShow(v.color,'');return v;
      });
    });
  }
  /* the map's size, from its settings: a picture is made exactly that big, as PRTG draws it at its own size from the top left */
  function mapSize(p){return {w:Math.max(50,Math.min(8000,parseInt(p.width_,10)||1200)),h:Math.max(50,Math.min(8000,parseInt(p.height_,10)||800))};}
  function toBlob(cv,type){return new Promise(function(ok,no){cv.toBlob(function(b){if(b)ok(b);else no(new Error('Chrome could not make the picture.'));},type,0.9);});}
  /* one of Map Studio's backgrounds (a pattern or a gradient, drawn with CSS) as a picture of the map's size */
  function patternBlob(b,w,h){
    var css=bgCss(b).replace(/"/g,"'");
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:'+w+'px;height:'+h+'px;background:'+css+'"></div></foreignObject></svg>';
    return new Promise(function(ok,no){
      var im=new Image();
      im.onload=function(){var cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0);toBlob(cv,'image/png').then(ok,no);};
      im.onerror=function(){no(new Error('Chrome could not draw that background.'));};
      im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    });
  }
  /* a picture from this computer, placed on the map's size: Fill (covers, cut to fit), Fit (all of it, the colour round it),
     Stretch, or As it is (its own size from the top left) */
  function placedBlob(file,place,w,h,fill){
    return new Promise(function(ok,no){
      var u=URL.createObjectURL(file), im=new Image();
      im.onload=function(){
        URL.revokeObjectURL(u);
        var iw=im.naturalWidth, ih=im.naturalHeight, cv=document.createElement('canvas'), x=cv.getContext('2d'), s, dw, dh;
        if(!iw||!ih){no(new Error('That file has no picture in it.'));return;}
        cv.width=w;cv.height=h;x.fillStyle=fill||'#FFFFFF';x.fillRect(0,0,w,h);
        if(place==='stretch')x.drawImage(im,0,0,w,h);
        else if(place==='orig')x.drawImage(im,0,0);
        else{s=(place==='fit')?Math.min(w/iw,h/ih):Math.max(w/iw,h/ih);dw=iw*s;dh=ih*s;x.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);}
        toBlob(cv,'image/jpeg').then(ok,no);
      };
      im.onerror=function(){URL.revokeObjectURL(u);no(new Error('Chrome cannot open that file as a picture. Use a JPG, PNG, GIF, WebP or BMP file.'));};
      im.src=u;
    });
  }
  /* ---- Undo: the map's background as it was when the bar was opened, its picture included (kept on the top page, R) ---- */
  function remember(){
    R.bg0=null;R.bgDirty=false;
    return Promise.all([mapForm(),mapView()]).then(function(a){
      var o={color:hexOf(a[0].bgcolor_)||a[1].color||'#FFFFFF',use:a[0].usebgimage_==='1'&&!!a[1].url,blob:null};
      if(!o.use){R.bg0=o;return o;}
      return fetch(a[1].url,{credentials:'same-origin'}).then(function(r){return r.ok?r.blob():null;}).then(function(b){o.blob=b;R.bg0=o;return o;},function(){R.bg0=o;return o;});
    });
  }
  function restore(){
    var o=R.bg0;if(!o)return Promise.resolve();
    R.bgDirty=false;
    if(o.use&&o.blob)return setPicture(o.blob,'map-background.'+(/png/.test(o.blob.type)?'png':'jpg'),o.color);
    return setColor(o.color);
  }
  /* ---- the item itself: nothing on the map, a small picture in the designer and previews ---- */
  var LAST=null;
  function apply(d){
    LAST=d;
    var chip=root.querySelector('.msb-chip');
    if(chip&&!chip.firstChild)chip.textContent='Map background: change it with the gear in View Map';
    /* the bar's Undo brings back the settings it was opened with: then the map's background goes back too */
    if(R.open&&R.bgDirty&&R.undo&&JSON.stringify(clean(d))===JSON.stringify(R.undo.c)&&typeof bgUndo==='function')bgUndo();
  }
