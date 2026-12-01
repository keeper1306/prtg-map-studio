  /* ---------- Shape (1.17.0): Map Studio's shapes (boxes, block arrows, flowchart, callouts) and lines, arrows and flowing arrows,
     drawn by this script to fit the item's box. It shows no PRTG data, so it needs no target. ---------- */
  /*__PRE__*/
  var FONTS=[['Roboto','Roboto',1],['Inter','Inter',1],['Open Sans','Open Sans',1],['Lato','Lato',1],['Montserrat','Montserrat',1],
    ['Source Sans 3','Source Sans 3',1],['Segoe UI','Segoe UI',0],['Arial','Arial',0],['Verdana','Verdana',0],['Georgia','Georgia',0],['Consolas','Consolas',0]];
  var KINDIDS=SHAPES.map(function(x){return x[0];});
  var DIRS=[['right','Right'],['left','Left'],['down','Down'],['up','Up']];
  var WEIGHTS=[['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold']];
  var SHADOWS=[['none','None'],['soft','Soft'],['strong','Strong']];
  var ALIGNS=[['left','Left'],['center','Centre'],['right','Right']];
  var VALIGNS=[['top','Top'],['middle','Middle'],['bottom','Bottom']];
  var DASHES=[['solid','Solid'],['dashed','Dashed'],['dotted','Dotted'],['dashdot','Dash and dot']];
  var HEADS=[['none','None'],['arrow','Arrow'],['open','Open arrow'],['dot','Dot']];
  var BASE={kind:'round',dir:'right',fill:'#007DB8',fillA:100,bw:0,bcolor:'#005A87',radius:8,shadow:'none',txt:'',font:'Roboto',size:16,
    weight:'600',tcolor:'#FFFFFF',talign:'center',tvalign:'middle',pad:8,thick:6,color:'#007DB8',dash:'solid',ha:'none',hb:'none',anim:false,publicGear:false};
  /* 1.19.0: Map Studio's 13 looks. Without a look the shape keeps the colours it had; with one, the look's title-bar colour (or
     its accent) fills it, and its border, corners, shadow, font and line colour follow */
  var LOOKS=__LOOKS__;
  var LOOKNAMES=__LOOKNAMES__;
  var DETAILKEYS=['fill','bw','bcolor','radius','shadow','tcolor','color','font'];
  function lookPart(L){
    var fill=L.ts==='bar'?L.tbg:L.accent, o={fill:fill,tcolor:inkOn(fill),bcolor:L.border,bw:+L.bw||0,radius:Math.min(+L.radius||0,30),shadow:lookShadow(L),color:L.accent};
    if(has(FONTS,L.font))o.font=L.font;
    return o;
  }
  function isLineKind(k){return k==='line'||k==='arrow'||k==='flow';}
  function mtxt(v,max){if(typeof v!=='string')return undefined;return v.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F<>\\]/g,'').slice(0,max);}
  function clean(o){
    var c={};
    if(!o||typeof o!=='object')return c;
    function put(k,x){if(x!==undefined)c[k]=x;}
    put('kind',KINDIDS.indexOf(o.kind)>=0?o.kind:undefined);put('look',lookByName(o.look)?o.look:undefined);put('dir',has(DIRS,o.dir)?o.dir:undefined);
    ['fill','bcolor','tcolor','color'].forEach(function(k){put(k,hex(o[k]));});
    put('fillA',int(o.fillA,0,100));put('bw',int(o.bw,0,20));put('radius',int(o.radius,0,80));put('pad',int(o.pad,0,60));
    put('size',int(o.size,6,120));put('thick',int(o.thick,1,40));
    put('shadow',has(SHADOWS,o.shadow)?o.shadow:undefined);put('weight',has(WEIGHTS,o.weight)?o.weight:undefined);
    put('talign',has(ALIGNS,o.talign)?o.talign:undefined);put('tvalign',has(VALIGNS,o.tvalign)?o.tvalign:undefined);
    put('font',has(FONTS,o.font)?o.font:undefined);put('txt',mtxt(o.txt,200));
    put('dash',has(DASHES,o.dash)?o.dash:undefined);put('ha',has(HEADS,o.ha)?o.ha:undefined);put('hb',has(HEADS,o.hb)?o.hb:undefined);
    put('anim',bool(o.anim));put('publicGear',bool(o.publicGear));
    return c;
  }
  /* an arrow points at its end and a flowing arrow moves, unless chosen otherwise */
  function eff(d){
    d=d||{};var k=KINDIDS.indexOf(d.kind)>=0?d.kind:BASE.kind, kb={};
    if(k==='arrow'||k==='flow')kb.hb='arrow';
    if(k==='flow'){kb.anim=true;kb.dash='dashed';}
    var L=lookByName(d.look);
    return mix(BASE,kb,L?lookPart(L):{},d);
  }
  function num(n){return String(Math.round(n*10)/10);}
  function rgbaOf(h,a){var n=parseInt(String(h||'#000000').slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}
  /* the outline of a box shape in w x h, and the room for its words */
  function outline(c,w,h){
    var k=c.kind, r;
    if(k==='rect'||k==='round'||k==='pill'){r=k==='rect'?0:(k==='pill'?Math.min(w,h)/2:c.radius);return {d:rpoly([[0,0],[w,0],[w,h],[0,h]],r),tb:[0,0,w,h]};}
    if(k==='circle')return {d:'M0 '+num(h/2)+'A'+num(w/2)+' '+num(h/2)+' 0 1 0 '+num(w)+' '+num(h/2)+'A'+num(w/2)+' '+num(h/2)+' 0 1 0 0 '+num(h/2)+'Z',tb:[w*0.15,h*0.15,w*0.85,h*0.85]};
    return shapeGeom(k,w,h,{radius:c.radius,dir:c.dir});
  }
  function dashOf(c){var t=c.thick;return c.dash==='dashed'?num(t*3)+' '+num(t*2):(c.dash==='dotted'?'0.1 '+num(t*2):(c.dash==='dashdot'?num(t*3)+' '+num(t*1.5)+' 0.1 '+num(t*1.5):''));}
  /* the head at point P, pointing along (ux, uy) */
  function head(kind,P,ux,uy,t,col){
    var L=Math.max(8,t*3), W=Math.max(6,t*2.2), bx=P[0]-ux*L, by=P[1]-uy*L, px=-uy, py=ux;
    if(kind==='arrow')return '<path d="M'+num(P[0])+' '+num(P[1])+'L'+num(bx+px*W/2)+' '+num(by+py*W/2)+'L'+num(bx-px*W/2)+' '+num(by-py*W/2)+'Z" fill="'+col+'"\x2f>';
    if(kind==='open')return '<path d="M'+num(bx+px*W/2)+' '+num(by+py*W/2)+'L'+num(P[0])+' '+num(P[1])+'L'+num(bx-px*W/2)+' '+num(by-py*W/2)+'" fill="none" stroke="'+col+'" stroke-width="'+num(Math.max(1.5,t*0.7))+'" stroke-linecap="round" stroke-linejoin="round"\x2f>';
    if(kind==='dot')return '<circle cx="'+num(P[0])+'" cy="'+num(P[1])+'" r="'+num(Math.max(3,t*1.1))+'" fill="'+col+'"\x2f>';
    return '';
  }
  /* a line across the box in its direction, its heads inside the box */
  function lineSvg(c,w,h){
    var t=c.thick, hz=(c.dir==='right'||c.dir==='left'), m=Math.max(4,t*1.6), A, B, ux, uy, cut=function(k){return k==='arrow'||k==='open'?Math.max(8,t*3)*0.85:0;}, da=dashOf(c), o;
    A=hz?[m,h/2]:[w/2,m];B=hz?[w-m,h/2]:[w/2,h-m];
    if(c.dir==='left'||c.dir==='up'){o=A;A=B;B=o;}
    ux=(B[0]-A[0]);uy=(B[1]-A[1]);o=Math.sqrt(ux*ux+uy*uy)||1;ux/=o;uy/=o;
    var a2=[A[0]+ux*cut(c.ha),A[1]+uy*cut(c.ha)], b2=[B[0]-ux*cut(c.hb),B[1]-uy*cut(c.hb)], s='';
    if(c.anim&&!da)da=num(t*3)+' '+num(t*2);
    s+='<path class="msh-ln" d="M'+num(a2[0])+' '+num(a2[1])+'L'+num(b2[0])+' '+num(b2[1])+'" fill="none" stroke="'+c.color+'" stroke-width="'+t+'" stroke-linecap="'+(c.dash==='dotted'?'round':'butt')+'"'+(da?' stroke-dasharray="'+da+'"':'')+'\x2f>';
    s+=head(c.ha,A,-ux,-uy,t,c.color)+head(c.hb,B,ux,uy,t,c.color);
    return {svg:s,period:da?da.split(' ').reduce(function(x,y){return x+parseFloat(y);},0):0};
  }
  var LAST=null, RO=null;
  function apply(d){
    var c=eff(clean(d)), box=root.querySelector('.msh-b'), w=Math.max(2,root.clientWidth||Math.round(parseFloat(root.style.width))||200),
      h=Math.max(2,root.clientHeight||Math.round(parseFloat(root.style.height))||120), s, g, tb, x0, x1, y0, y1, pad, t, ln;
    LAST=d;
    if(!box)return;
    loadFont(c.font);
    if(isLineKind(c.kind)){
      ln=lineSvg(c,w,h);
      s='<svg class="msh-svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+ln.svg+'</svg>';
      box.innerHTML=s;
      var p=box.querySelector('.msh-ln');
      if(c.anim&&p&&ln.period>0&&p.animate)p.animate([{strokeDashoffset:ln.period},{strokeDashoffset:0}],{duration:Math.max(300,ln.period*40),iterations:Infinity});
    }else{
      g=outline(c,w,h);tb=g.tb;pad=Math.min(c.pad,(tb[2]-tb[0])/3);
      x0=tb[0]+pad;x1=tb[2]-pad;y0=tb[1]+Math.min(c.pad,(tb[3]-tb[1])/4);y1=tb[3]-Math.min(c.pad,(tb[3]-tb[1])/4);
      s='<svg class="msh-svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"'+(SHF[c.shadow]?' style="filter:'+SHF[c.shadow]+'"':'')+'>'+
        '<path d="'+g.d+'"'+(g.tf?' transform="'+g.tf+'"':'')+' fill="'+c.fill+'" fill-opacity="'+(c.fillA/100)+'"'+
        (c.bw>0?' stroke="'+c.bcolor+'" stroke-width="'+c.bw+'"':'')+'\x2f></svg><span class="msh-t"></span>';
      box.innerHTML=s;
      t=box.querySelector('.msh-t');t.textContent=c.txt;
      var st=t.style;
      st.left=num(x0)+'px';st.top=num(y0)+'px';st.width=num(Math.max(0,x1-x0))+'px';st.height=num(Math.max(0,y1-y0))+'px';
      st.justifyContent=c.talign==='left'?'flex-start':(c.talign==='right'?'flex-end':'center');st.textAlign=c.talign;
      st.alignItems=c.tvalign==='top'?'flex-start':(c.tvalign==='bottom'?'flex-end':'center');
      st.fontFamily=fontStack(c.font);st.fontSize=c.size+'px';st.fontWeight=c.weight;st.color=c.tcolor;
    }
    if(!RO&&window.ResizeObserver){RO=new ResizeObserver(function(){if(LAST)apply(LAST);});RO.observe(root);}
  }
