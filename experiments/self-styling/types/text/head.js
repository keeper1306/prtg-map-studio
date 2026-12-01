  /* ---------- Text (1.17.0): plain text, a button with a link, or a banner. It shows no PRTG data, so it needs no target; what it
     says and how it looks are its settings, drawn by this script (without the script it shows the word "Text"). ---------- */
  var FONTS=[['Roboto','Roboto',1],['Inter','Inter',1],['Open Sans','Open Sans',1],['Lato','Lato',1],['Montserrat','Montserrat',1],
    ['Source Sans 3','Source Sans 3',1],['Segoe UI','Segoe UI',0],['Arial','Arial',0],['Verdana','Verdana',0],['Georgia','Georgia',0],['Consolas','Consolas',0]];
  var KINDS=[['plain','Plain text'],['button','Button'],['banner','Banner']];
  var WEIGHTS=[['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold']];
  var SHADOWS=[['none','None'],['soft','Soft'],['strong','Strong']];
  var ALIGNS=[['left','Left'],['center','Centre'],['right','Right']];
  var VALIGNS=[['top','Top'],['middle','Middle'],['bottom','Bottom']];
  /* what each kind starts with; a choice made in the bar wins */
  var BASE={kind:'plain',txt:'Text',sub:'',font:'Roboto',size:20,weight:'600',color:'#1D2433',italic:false,upper:false,align:'center',
    valign:'middle',fill:'#FFFFFF',fillA:0,bw:0,bcolor:'#CBD5E1',radius:0,shadow:'none',pad:6,fit:false,link:'',linktype:'map',newtab:false,publicGear:false};
  var KINDBASE={plain:{},
    button:{txt:'Open the map',fill:'#0F67FF',fillA:100,color:'#FFFFFF',size:16,radius:6,pad:10,shadow:'soft'},
    banner:{txt:'Banner headline',fill:'#0F172A',fillA:100,color:'#F8FAFC',size:30,weight:'700',radius:6,pad:16}};
  /* 1.19.0: Map Studio's 13 looks. Without a look the object keeps the colours it had (BASE and its kind); with one, the look
     sets the font, the words' colour, and for a banner or a button its fill, corners, border and shadow */
  var LOOKS=__LOOKS__;
  var LOOKNAMES=__LOOKNAMES__;
  /* what picking a look clears: the colours and box chosen one by one (the words, the kind and the link stay) */
  var DETAILKEYS=['font','color','fill','fillA','bw','bcolor','radius','shadow'];
  /* a text that may hold line breaks; nothing that could make HTML */
  function mtxt(v,max){if(typeof v!=='string')return undefined;return v.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F<>\\]/g,'').slice(0,max);}
  function clean(o){
    var c={}, v;
    if(!o||typeof o!=='object')return c;
    function put(k,x){if(x!==undefined)c[k]=x;}
    put('kind',has(KINDS,o.kind)?o.kind:undefined);put('look',lookByName(o.look)?o.look:undefined);
    put('txt',mtxt(o.txt,400));put('sub',mtxt(o.sub,200));
    put('font',has(FONTS,o.font)?o.font:undefined);put('weight',has(WEIGHTS,o.weight)?o.weight:undefined);
    put('size',int(o.size,6,240));put('fillA',int(o.fillA,0,100));put('bw',int(o.bw,0,20));put('radius',int(o.radius,0,200));put('pad',int(o.pad,0,80));
    ['color','fill','bcolor'].forEach(function(k){put(k,hex(o[k]));});
    put('shadow',has(SHADOWS,o.shadow)?o.shadow:undefined);put('align',has(ALIGNS,o.align)?o.align:undefined);put('valign',has(VALIGNS,o.valign)?o.valign:undefined);
    ['italic','upper','fit','newtab','publicGear'].forEach(function(k){put(k,bool(o[k]));});
    put('linktype',(o.linktype==='map'||o.linktype==='url')?o.linktype:undefined);
    v=txt(o.link,300);if(v!==undefined)put('link',v.replace(/["'\s]/g,''));
    return c;
  }
  function lookPart(L,k){
    var f=has(FONTS,L.font)?L.font:undefined, sh=lookShadow(L), card=L.card?L.bg:L.tbg, o;
    if(k==='button')o={fill:L.accent,fillA:100,color:inkOn(L.accent),radius:Math.min(+L.radius||0,10),shadow:sh,bw:0};
    else if(k==='banner')o={fill:L.ts==='bar'?L.tbg:card,fillA:100,color:L.ts==='bar'?L.tfg:(L.card?L.text:L.tfg),radius:+L.radius||0,shadow:sh,bw:+L.bw||0,bcolor:L.border};
    else o={color:L.text};
    if(f)o.font=f;
    return o;
  }
  function eff(d){d=d||{};var k=has(KINDS,d.kind)?d.kind:BASE.kind, L=lookByName(d.look);return mix(BASE,KINDBASE[k],L?lookPart(L,k):{},d);}
  /* where a click goes: a map of this PRTG by its number, or a web address (anything else gets https:// in front) */
  function linkOf(c){
    var l=String(c.link||'');if(!l)return '';
    if(c.linktype!=='url'){l=l.replace(/[^0-9]/g,'');return l?'/map.htm?id='+l:'';}
    return /^(https?:\/\/|\/|mailto:)/i.test(l)?l:'https://'+l;
  }
  function rgbaOf(h,a){var n=parseInt(String(h||'#000000').slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}
  /* Fit: the words grow and shrink with the box */
  function fitSize(c){
    var lines=String(c.txt||' ').split('\n'), longest=1, sub=c.sub?String(c.sub).split('\n').length:0, w, h, t;
    lines.forEach(function(x){longest=Math.max(longest,x.length);});
    w=Math.max(10,(root.clientWidth||300)-2*c.pad);h=Math.max(10,(root.clientHeight||80)-2*c.pad);
    t=Math.min(h/(lines.length*1.2+sub*0.6),w/(longest*0.56));
    return Math.max(8,Math.min(Math.floor(t*0.92),400));
  }
  var LAST=null, RO=null;
  function apply(d){
    var c=eff(clean(d)), box=root.querySelector('.msxt-b'), link=linkOf(c), nb, t, s, st, size, jc, ai;
    LAST=d;
    if(!box)return;
    loadFont(c.font);
    if(!!link!==(box.tagName==='A')){nb=document.createElement(link?'a':'span');nb.className='msxt-b';box.parentNode.replaceChild(nb,box);box=nb;}
    if(link){box.setAttribute('href',link);if(c.newtab){box.setAttribute('target','_blank');box.setAttribute('rel','noopener');}else{box.removeAttribute('target');box.removeAttribute('rel');}}
    size=c.fit?fitSize(c):c.size;
    box.textContent='';
    t=document.createElement('span');t.className='msxt-t';t.textContent=c.txt;box.appendChild(t);
    if(c.sub){s=document.createElement('span');s.className='msxt-s';s.textContent=c.sub;s.style.fontSize=Math.max(6,Math.round(size*0.5))+'px';box.appendChild(s);}
    jc=c.valign==='top'?'flex-start':(c.valign==='bottom'?'flex-end':'center');ai=c.align==='left'?'flex-start':(c.align==='right'?'flex-end':'center');
    st=box.style;
    st.fontFamily=fontStack(c.font);st.fontSize=size+'px';st.fontWeight=c.weight;st.color=c.color;
    st.fontStyle=c.italic?'italic':'normal';st.textTransform=c.upper?'uppercase':'none';
    st.justifyContent=jc;st.alignItems=ai;st.textAlign=c.align;
    st.background=rgbaOf(c.fill,c.fillA/100);st.border=c.bw>0?c.bw+'px solid '+c.bcolor:'0';st.borderRadius=c.radius+'px';
    st.boxShadow=shadowCss(c.shadow,c.fill);st.padding=c.pad+'px';st.cursor=link?'pointer':'default';
    root.classList.toggle('msxt-btn',c.kind==='button');
    if(c.fit&&!RO&&window.ResizeObserver){RO=new ResizeObserver(function(){if(LAST&&eff(clean(LAST)).fit)apply(LAST);});RO.observe(root);}
  }
