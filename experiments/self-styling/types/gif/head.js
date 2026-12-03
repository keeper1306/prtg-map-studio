  /* ---------- GIF (1.40.0, the owner's request): an animated picture (or any picture) on the map. It comes from a web address, or
     it is a small file kept inside the map item itself (its settings, in HTML Before). It shows no PRTG data, so it needs no
     target. Without the script it shows a picture sign and the word GIF. ---------- */
  var SRCS=[['url','Web address'],['file','A file kept in the map']];
  var FITS=[['contain','Whole picture'],['cover','Fill the box'],['fill','Stretch']];
  var SHADOWS=[['none','None'],['soft','Soft'],['strong','Strong']];
  /* the largest file kept in the map: PRTG sends a map's items again on every refresh, so a big one costs every screen showing it */
  var MAXKB=150, MAXDATA=Math.ceil(MAXKB*1024*4/3)+40;
  var BASE={src:'url',url:'',data:'',fname:'',fit:'contain',alt:'',fill:'#FFFFFF',fillA:0,bw:0,bcolor:'#CBD5E1',radius:0,shadow:'none',pad:0,publicGear:false};
  /* Map Studio's looks: a look puts the picture on its card (background, border, corners, shadow) */
  var LOOKS=__LOOKS__;
  var LOOKNAMES=__LOOKNAMES__;
  var DETAILKEYS=['fill','fillA','bw','bcolor','radius','shadow'];
  function lookPart(L){return {fill:L.card?L.bg:L.tbg,fillA:100,bw:+L.bw||0,bcolor:L.border,radius:Math.min(+L.radius||0,30),shadow:lookShadow(L),pad:6};}
  var DATARE=/^data:image\/(gif|png|jpeg|webp);base64,[A-Za-z0-9+\/]+={0,2}$/;
  function clean(o){
    var c={}, v;
    if(!o||typeof o!=='object')return c;
    function put(k,x){if(x!==undefined)c[k]=x;}
    put('src',has(SRCS,o.src)?o.src:undefined);put('fit',has(FITS,o.fit)?o.fit:undefined);put('look',lookByName(o.look)?o.look:undefined);
    v=txt(o.url,1000);if(v!==undefined)put('url',v.replace(/["'\s]/g,''));
    if(typeof o.data==='string'&&(o.data===''||(o.data.length<=MAXDATA&&DATARE.test(o.data))))put('data',o.data);
    put('fname',txt(o.fname,80));put('alt',txt(o.alt,200));
    ['fill','bcolor'].forEach(function(k){put(k,hex(o[k]));});
    put('fillA',int(o.fillA,0,100));put('bw',int(o.bw,0,20));put('radius',int(o.radius,0,200));put('pad',int(o.pad,0,60));
    put('shadow',has(SHADOWS,o.shadow)?o.shadow:undefined);put('publicGear',bool(o.publicGear));
    return c;
  }
  function eff(d){d=d||{};var L=lookByName(d.look);return mix(BASE,L?lookPart(L):{},d);}
  /* a web address: anything that is not one gets https:// in front; a path on this PRTG (/images/...) stays as it is */
  function urlOf(u){u=String(u||'');if(!u)return '';return /^(https?:\/\/|\/)/i.test(u)?u:'https://'+u;}
  function picOf(c){return c.src==='file'?String(c.data||''):urlOf(c.url);}
  function rgbaOf(h,a){var n=parseInt(String(h||'#000000').slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}
  var LAST=null;
  function apply(d){
    var c=eff(clean(d)), box=root.querySelector('.msg-b'), pic=picOf(c), img, def, st, msg;
    LAST=d;
    if(!box)return;
    st=box.style;
    st.background=rgbaOf(c.fill,c.fillA/100);st.border=c.bw>0?c.bw+'px solid '+c.bcolor:'0';st.borderRadius=c.radius+'px';
    st.boxShadow=shadowCss(c.shadow,c.fill);st.padding=c.pad+'px';
    img=box.querySelector('img.msg-i');def=box.querySelector('.msg-def');
    if(!pic){
      if(img)img.parentNode.removeChild(img);
      if(def){def.style.display='';msg=def.querySelector('.msg-m');if(msg)msg.textContent=c.src==='file'?'Choose a file with the gear':'Enter its web address with the gear';}
      return;
    }
    if(!img){img=document.createElement('img');img.className='msg-i';img.setAttribute('draggable','false');box.appendChild(img);
      img.addEventListener('error',function(){var df=box.querySelector('.msg-def'), m;img.style.display='none';if(df){df.style.display='';m=df.querySelector('.msg-m');if(m)m.textContent='The picture could not be loaded';}});
      img.addEventListener('load',function(){var df=box.querySelector('.msg-def');img.style.display='';if(df)df.style.display='none';});}
    img.alt=c.alt||'';if(c.alt)img.title=c.alt;else img.removeAttribute('title');
    img.style.objectFit=c.fit;
    if(img.getAttribute('src')!==pic){img.style.display='none';img.setAttribute('src',pic);}
    else if(img.complete&&img.naturalWidth){img.style.display='';if(def)def.style.display='none';}
  }
