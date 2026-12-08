  /* ---------- Sensor panel (2.4.0): one sensor at a glance: its device and status, its name, its value, up to three of PRTG's
     graphs (Live, 2 days, 30 days) and at the bottom one of its top lists (flow sensors) or its channels. Everything comes from
     PRTG's tags, so it draws without a script and on public links; the script gives it the look, redraws the graphs in the look's
     colours and at the box's size (signed in), and builds the list. Made from the owner's brand panels (NetFlow, SNMP Trap,
     Syslog), without their passwords. ---------- */
  var FONTS=[['Roboto','Roboto',1],['Inter','Inter',1],['Open Sans','Open Sans',1],['Lato','Lato',1],['Montserrat','Montserrat',1],
    ['Source Sans 3','Source Sans 3',1],['Segoe UI','Segoe UI',0],['Arial','Arial',0],['Verdana','Verdana',0],['Georgia','Georgia',0],['Consolas','Consolas',0]];
  var LOOKS=__LOOKS__;
  var LOOKNAMES=__LOOKNAMES__;
  /* what the bottom shows: Automatic is the top talkers of a flow sensor (NetFlow, IPFIX, sFlow, jFlow, Packet Sniffer), the
     channels of any other sensor. The top lists 1, 2 and 3 are the three PRTG makes on every flow sensor (measured on 26.4) */
  var BOTS=[['auto','Automatic'],['t1','Top talkers'],['t2','Top connections'],['t3','Top protocols'],['ch','Channels'],['none','Nothing']];
  var BOTNAME={t1:'Top talkers',t2:'Top connections',t3:'Top protocols',ch:'Channels'};
  var GRAPHS=[['g0','Live'],['g1','2 days'],['g2','30 days']];
  var SHADOWS=[['none','None'],['soft','Soft'],['strong','Strong'],['glow','Glow']];
  var OV=['bg','border','text','muted','acc','line','inset','tbg','tfg'];
  var BASE={look:'Corporate blue',gsrc:'own',gch:'',g0:true,g1:true,g2:true,bot:'auto',rows:5,head:true,name:true,val:true,title:'',publicGear:false,flex:false};
  /* what picking a look clears: what was chosen one by one about its colours and box */
  var DETAILKEYS=['font','size','radius','shadow','border','ov'];
  /* PRTG's own status colours, for the channels (a channel's status number in PRTG's answer) */
  var CHST={3:'#B8C419',4:'#F5C500',5:'#E30613',13:'#E30613',14:'#E30613',10:'#F59C00',7:'#477EC0',8:'#477EC0',9:'#477EC0',12:'#477EC0'};
  function clean(o){
    var c={}, v;
    if(!o||typeof o!=='object')return c;
    function put(k,x){if(x!==undefined)c[k]=x;}
    put('look',lookByName(o.look)?o.look:undefined);
    put('font',has(FONTS,o.font)?o.font:undefined);
    put('size',int(o.size,10,24));put('radius',int(o.radius,0,40));put('rows',int(o.rows,1,10));
    put('shadow',has(SHADOWS,o.shadow)?o.shadow:undefined);put('bot',has(BOTS,o.bot)?o.bot:undefined);
    put('fw',int(o.fw,80,6000));put('fh',int(o.fh,50,6000));
    ['g0','g1','g2','head','name','val','border','publicGear','flex'].forEach(function(k){put(k,bool(o[k]));});
    put('title',txt(o.title,80));put('gch',txt(o.gch,80));
    put('gsrc',(o.gsrc==='own'||o.gsrc==='prtg')?o.gsrc:undefined);
    if(o.ov&&typeof o.ov==='object'){v={};OV.forEach(function(k){var h=(k==='bg'&&o.ov.bg==='none')?'none':hex(o.ov[k]);if(h)v[k]=h;});if(Object.keys(v).length)c.ov=v;}
    return c;
  }
  function lookPart(L){return {font:has(FONTS,L.font)?L.font:'Roboto',size:+L.size||13,radius:Math.min(+L.radius||0,40),shadow:lookShadow(L),border:+L.bw>0};}
  function eff(d){d=d||{};var L=lookByName(d.look)||LOOKS[BASE.look];return mix(BASE,lookPart(L),d);}
  function lookOfC(c){return lookByName(c.look)||LOOKS[BASE.look];}
  /* the colours the panel uses, from the look and what was chosen one by one (ov); bg 'none' is see-through */
  function colsOf(c){
    var L=lookOfC(c), ov=c.ov||{}, see=ov.bg==='none', box=!!L.card&&!see, card=box?(ov.bg||L.bg):'transparent';
    var text=ov.text||L.text, base=box?card:(L.card?L.bg:'#808080');
    return {box:box,see:see,card:card,border:ov.border||L.border,text:text,muted:ov.muted||L.muted,line:ov.line||L.line,acc:ov.acc||L.accent||L.link,
      inset:ov.inset||(box?'color-mix(in srgb,'+text+' 4%,'+card+')':'color-mix(in srgb,'+text+' 6%,transparent)'),
      tbg:ov.tbg||L.tbg,tfg:ov.tfg||L.tfg,ts:L.ts,base:base};
  }
  var LAST=null;
  /* Fixed | Flexible (2.4.1), as the other objects: Flexible makes the words and spacing grow and shrink with the box, measured
     against the size it had when Flexible was chosen; the text never goes under 9 px */
  function flexScale(c){
    if(!c.flex||!c.fw||!c.fh)return 1;
    var w=root.clientWidth, h=root.clientHeight;
    if(!w||!h)return 1;
    return Math.max(9/c.size,Math.min(4,Math.min(w/c.fw,h/c.fh)));
  }
  function apply(d){
    var c=eff(clean(d)), K=colsOf(c), st=root.style, cls=root.classList, nm=root.querySelector('.msp-nm');
    function v(n,x){st.setProperty(n,x);}
    LAST=d;
    loadFont(c.font);
    v('--ms-font',fontStack(c.font));v('--ms-size',(Math.round(c.size*flexScale(c)*10)/10)+'px');v('--ms-rad',c.radius+'px');
    v('--ms-bw',K.box&&c.border?'1px':'0px');v('--ms-pad',K.box?'12px':'4px');
    v('--c-card',K.card);v('--c-border',K.border);v('--c-text',K.text);v('--c-muted',K.muted);v('--c-line',K.line);v('--c-acc',K.acc);
    v('--c-inset',K.inset);v('--c-tbg',K.tbg);v('--c-tfg',K.tfg);v('--ms-shadow',K.box?shadowCss(c.shadow,K.acc):'none');
    cls.toggle('msp-tbar',K.box&&K.ts==='bar');cls.toggle('msp-tline',K.ts==='divider'||(!K.box&&K.ts==='bar'));
    cls.toggle('msp-nohead',!c.head);cls.toggle('msp-noname',!c.name);cls.toggle('msp-noval',!c.val);
    if(nm){if(nm.__orig==null)nm.__orig=nm.textContent;nm.textContent=c.title||nm.__orig;}
    [].forEach.call(root.querySelectorAll('.msp-g'),function(g){g.style.display=c['g'+g.getAttribute('data-g')]?'':'none';});
    bottom(c);
    graphsLater(c,K);
  }

  /* ---------- the graphs: PRTG's own pictures (chart.svg), redrawn in the look's colours ----------
     PRTG's tag gives each graph a picture address signed for this map (mapid, urlhash), which also works on a public link but
     only exactly as it is: one changed value and PRTG answers with its login page (measured on 26.4). Signed in, the address
     works without the signature, so there the picture is asked at the box's own size and with the look's text size. */
  var gT=null;
  function graphsLater(c,K){clearTimeout(gT);gT=setTimeout(function(){graphsNow(c,K);},250);}
  /* PRTG writes the sensor's name and group above each graph (the top 34 px, measured on 26.4): the panel shows them already, so
     the picture starts below them; and PRTG draws no graph in a picture under about 140 px high (only those two lines) */
  var GTOP=34, GMINH=140;
  function svgCol(svg,K){
    var tx=K.muted, ln=K.line, fr=K.border;
    svg=svg.replace(/viewBox=(['"])0 0 (\d+) (\d+)\1/,function(m,q,w,hh){return 'viewBox='+q+'0 '+GTOP+' '+w+' '+(hh-GTOP)+q;});
    return svg.replace(/(fill)=(['"])#575756\2/gi,'$1=$2'+tx+'$2').replace(/(stroke)=(['"])#d6d7d8\2/gi,'$1=$2'+ln+'$2')
      .replace(/(stroke)=(['"])#000000\2/gi,'$1=$2'+fr+'$2').replace(/(stroke)=(['"])#444444\2/gi,'$1=$2'+fr+'$2')
      .replace(/(fill)=(['"])#ffffff\2/gi,'$1=$2none$2');
  }
  function graphsNow(c,K){
    if(inPreview())return;
    var cv=onCanvas(), pub=!cv&&isPublic(), own=c.gsrc!=='prtg'&&!pub;
    [].forEach.call(root.querySelectorAll('.msp-g'),function(g){
      if(g.style.display==='none')return;
      var gi=g.querySelector('.msp-gi');
      /* on Map Studio's canvas PRTG's picture cannot load (no sign-in there): it is hidden at once, and a graph that cannot be had
         shows a sample line */
      if(cv)gi.classList.add('msp-own');
      function fall(){if(cv)paint(g,gi,c,K,sample(g.getAttribute('data-g')),'',false);else picture(gi,c,K,pub);}
      if(own)drawOwn(g,gi,c,K).catch(fall);
      else fall();
    });
  }
  function ownOff(gi){var s=gi.querySelector('svg.msp-sv');if(s)s.parentNode.removeChild(s);}
  function picture(gi,c,K,pub){
    var p=null, im, u, w, h, key;
    ownOff(gi);
    [].forEach.call(gi.querySelectorAll('img'),function(x){if(!x.classList.contains('msp-im')&&!p)p=x;});
    if(!p||!p.getAttribute('src')){gi.classList.remove('msp-own');return;}
    try{u=new URL(p.getAttribute('src'),location.href);}catch(e){return;}
    if(!/\/chart\.svg$/i.test(u.pathname))return;
    if(!pub){
      w=Math.max(160,Math.round(gi.clientWidth/10)*10);h=Math.max(GMINH,Math.round(gi.clientHeight/10)*10+GTOP);
      ['urlhash','mapid','myid'].forEach(function(k){u.searchParams.delete(k);});
      u.searchParams.set('width',String(w));u.searchParams.set('height',String(h));
      u.searchParams.set('graphstyling',"baseFontSize='"+Math.max(9,Math.round(c.size*0.85))+"' showLegend='0'");
    }
    key=u.href+'|'+[K.muted,K.line,K.border].join();
    if(gi.__k===key)return;
    gi.__k=key;
    fetch(u.href,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}).then(function(svg){
      if(gi.__k!==key)return;
      if(svg.indexOf('<svg')<0||/<html/i.test(svg))throw new Error('not a picture');
      im=gi.querySelector('img.msp-im');
      if(!im){im=document.createElement('img');im.className='msp-im';im.alt='';im.setAttribute('draggable','false');gi.appendChild(im);}
      im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgCol(svg,K));
      gi.classList.add('msp-own');
    }).catch(function(){if(gi.__k===key){gi.__k=null;gi.classList.remove('msp-own');var o=gi.querySelector('img.msp-im');if(o)o.parentNode.removeChild(o);}});
  }

  /* ---------- the graphs drawn by the panel itself (signed in): PRTG's history of one channel as an area in the look's colours ----------
     The history is kept on the top page between PRTG's refreshes and asked again only when it is old: Live after 1 minute, 2 days
     after 10 minutes, 30 days after an hour (each answer about 6 to 60 KB, measured on 26.4). */
  var PER={'0':{rng:7200,avg:0,ttl:60,lab:'2 h'},'1':{rng:172800,avg:900,ttl:600,lab:'2 days'},'2':{rng:2592000,avg:14400,ttl:3600,lab:'30 days'}};
  function pad2(n){return (10>n?'0':'')+n;}
  function dstr(d){return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+'-'+pad2(d.getHours())+'-'+pad2(d.getMinutes())+'-'+pad2(d.getSeconds());}
  /* 2.4.1: Map Studio's canvas shows the panel in a sealed frame (about:srcdoc) that cannot ask PRTG itself: there Map Studio
     asks for it (as for its Graph object, 'pm-hist'), and if that fails the graphs show sample lines, never PRTG's white pictures */
  function onCanvas(){return location.protocol==='about:';}
  function askTool(path,params){
    return new Promise(function(res,rej){
      var id='msp'+Math.random().toString(36).slice(2);
      function on(e){var d=e.data;if(!d||d.type!=='pm-hist-r'||d.id!==id)return;window.removeEventListener('message',on);if(d.ok)res(d.json);else rej(new Error('no'));}
      window.addEventListener('message',on);
      try{window.top.postMessage({type:'pm-hist',id:id,path:path,params:params},'*');}catch(e){rej(e);return;}
      setTimeout(function(){window.removeEventListener('message',on);rej(new Error('late'));},15000);
    });
  }
  function sample(gid){
    var n=60, out=[], i, s=+gid+1;
    for(i=0;n>i;i++)out.push(40+18*Math.sin(i/(4+s))+10*Math.sin(i*s/2.3)+(i%(7+s)===0?22:0));
    return out;
  }
  function hist(gid){
    var P=PER[gid], id=root.getAttribute('objectid'), ck='h:'+id+':'+gid, now=Date.now(), hit=R.cache[ck], q;
    if(hit&&(now-hit.t)/1000<P.ttl)return Promise.resolve(hit.rows);
    var p={id:id,avg:String(P.avg),sdate:dstr(new Date(now-P.rng*1000)),edate:dstr(new Date(now)),usecaption:'1'};
    q=Object.keys(p).map(function(k){return k+'='+encodeURIComponent(p[k]);}).join('&');
    return (onCanvas()?askTool('/api/historicdata.json',p):fetch('/api/historicdata.json?'+q,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}}).then(function(r){
      if(!r.ok)throw new Error(r.status);return r.json();
    })).then(function(j){var rows=(j&&j.histdata)||[];R.cache[ck]={t:now,rows:rows};return rows;});
  }
  /* which channel: the one chosen, else the sensor's own (the channel whose value is the one the panel shows), else the first */
  function chanKey(rows,c){
    var keys=[], k, want=c.gch||'', val=(root.querySelector('.msp-val')||{}).textContent||'', best=null;
    if(!rows.length)return null;
    for(k in rows[0])if(k!=='datetime'&&k!=='coverage'&&k!=='Downtime'&&k.indexOf('(RAW)')<0)keys.push(k);
    if(!want)chanRows().forEach(function(r){if(!want&&String(r.v).trim()===val.trim())want=r.name;});
    function pick(n){var m=keys.filter(function(x){return x===n||x.indexOf(n+' (')===0;});return m.filter(function(x){return /speed/i.test(x);})[0]||m[0]||null;}
    if(want)best=pick(want);
    return best||pick('Total')||keys[0]||null;
  }
  function drawOwn(g,gi,c,K){
    var gid=g.getAttribute('data-g');
    return hist(gid).then(function(rows){
      var key=chanKey(rows,c);
      if(!key)throw new Error('no channel');
      paint(g,gi,c,K,rows.map(function(r){var s=r[key];return (s===''||s==null||isNaN(+s))?null:+s;}),key,true);
    });
  }
  /* one graph: v the values (null: a gap), key the channel's name ('' for sample lines) */
  function paint(g,gi,c,K,v,key,real){
    var gid=g.getAttribute('data-g'), w=Math.max(40,gi.clientWidth), h=Math.max(30,gi.clientHeight), lo=null, hi=null, n, path='', area='', seg=[], i, x, y, sv, top=6, bot=4, none;
    v.forEach(function(x){if(x===null)return;if(lo===null||lo>x)lo=x;if(hi===null||x>hi)hi=x;});
    none=lo===null;
    if(none){lo=0;hi=1;}
    if(lo>0)lo=0;if(hi===lo)hi=lo+1;
    n=v.length;
    function flush(){if(seg.length){path+='M'+seg.join('L');area+='M'+seg[0].split(',')[0]+','+(h-bot)+'L'+seg.join('L')+'L'+seg[seg.length-1].split(',')[0]+','+(h-bot)+'Z';}seg=[];}
    for(i=0;n>i;i++){
      if(v[i]===null){flush();continue;}
      x=(n>1?i*(w-2)/(n-1):w/2)+1;y=top+(h-top-bot)*(1-(v[i]-lo)/(hi-lo));
      seg.push(x.toFixed(1)+','+y.toFixed(1));
    }
    flush();
    gi.__k='own';
    [].forEach.call(gi.querySelectorAll('img.msp-im'),function(o){o.parentNode.removeChild(o);});
    sv=gi.querySelector('svg.msp-sv');
    if(!sv){sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('class','msp-sv');gi.appendChild(sv);}
    sv.setAttribute('viewBox','0 0 '+w+' '+h);sv.setAttribute('preserveAspectRatio','none');
    sv.innerHTML='<path d="M0,'+(h-bot)+'H'+w+'" stroke="'+K.line+'" stroke-width="1" fill="none"></path>'+
      '<path d="'+area+'" fill="'+K.acc+'" fill-opacity=".16" stroke="none"></path>'+
      '<path d="'+path+'" fill="none" stroke="'+K.acc+'" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>'+
      (none?'<text x="'+(w/2)+'" y="'+(h/2+4)+'" text-anchor="middle" fill="'+K.muted+'" font-size="12" font-family="'+esc(c.font)+',Arial,sans-serif">No data yet</text>':'');
    gi.classList.add('msp-own');
    g.setAttribute('title',real?key.replace(/\s*\((speed|volume)\)$/i,'')+', last '+PER[gid].lab:'Sample line: the map in PRTG shows the sensor\u2019s history');
  }

  /* ---------- the bottom: a top list or the channels, from the JSON PRTG writes into the object ---------- */
  var DATA={};
  function dataOf(k){
    if(DATA.hasOwnProperty(k))return DATA[k];
    var e=root.querySelector('.msp-d[data-k="'+k+'"]'), n, j=null;
    if(e)for(n=e.firstChild;n;n=n.nextSibling){if(n.nodeType===8){try{j=JSON.parse(n.nodeValue);}catch(x){j=null;}}}
    return (DATA[k]=j);
  }
  function topRows(k){var j=dataOf(k);return ((j&&j.topdata)||[]).filter(function(r){return r&&typeof r==='object'&&typeof r.position==='number';});}
  function chanRows(){
    var j=dataOf('ch');
    return ((j&&j.channels)||[]).map(function(x){
      var d=(x.info&&x.info.data&&x.info.data[0])||{};
      return {id:+d.id,name:x.name||d.name||'',v:(d.lastvalue!==undefined&&d.lastvalue!=='')?d.lastvalue:'',st:+d.status};
    }).filter(function(r){return r.id!==-4&&r.name;}).sort(function(a,b){return a.id-b.id;});
  }
  function botOf(c){
    if(c.bot!=='auto')return c.bot;
    if(topRows('t1').length)return 't1';
    return chanRows().length?'ch':'none';
  }
  function hostLine(v,port){
    var s=String(v==null?'':v).trim(), m=/^(.*?)\s*\(([^)]+)\)$/.exec(s), p=(port!==undefined&&port!=='')?':'+esc(port):'';
    if(m&&m[1])return esc(m[1])+' <span class="msp-ip">'+esc(m[2])+p+'</span>';
    return esc(s.replace(/^\[|\]$/g,''))+(p?'<span class="msp-ip">'+p+'</span>':'');
  }
  function bytes(b){
    var u=['B','KB','MB','GB','TB'], i=0;b=+b||0;
    while(b>=1024&&u.length-1>i){b/=1024;i++;}
    return (i===0?Math.round(b):(10>b?b.toFixed(2):(100>b?b.toFixed(1):Math.round(b))))+'<small>'+u[i]+'</small>';
  }
  var PROTO={'1':'ICMP','6':'TCP','17':'UDP','47':'GRE','50':'ESP','58':'ICMPv6'};
  function sizeKey(r){return r.Size!==undefined?'Size':Object.keys(r).filter(function(k){return typeof r[k]==='number'&&k!=='position';})[0];}
  function bottom(c){
    var b=root.querySelector('.msp-bot'), list=root.querySelector('.msp-list'), lab=root.querySelector('.msp-bl'), k=botOf(c), rows, html, max;
    if(!b||!list)return;
    b.style.display=k==='none'?'none':'flex';
    if(k==='none')return;
    if(lab)lab.textContent=BOTNAME[k];
    if(k==='ch'){
      rows=chanRows();
      list.innerHTML=rows.length?'<div class="msp-chips">'+rows.map(function(r){
        var m=/^([<>]?\s*-?[\d.,]+)\s*(.*)$/.exec(String(r.v)), val=m?esc(m[1])+(m[2]?'<small>'+esc(m[2])+'</small>':''):esc(r.v||'–');
        return '<div class="msp-chip" style="--cc:'+(CHST[r.st]||'#878787')+'"><div class="msp-cn">'+esc(r.name)+'</div><div class="msp-cv">'+val+'</div></div>';
      }).join('')+'</div>':'<div class="msp-empty">No channels to show</div>';
      return;
    }
    rows=topRows(k).slice(0,c.rows);
    if(!rows.length){list.innerHTML='<div class="msp-empty">'+(dataOf(k)&&dataOf(k).topdata?'Nothing in the current interval':'This sensor has no top lists: choose Channels')+'</div>';return;}
    max=+rows[0][sizeKey(rows[0])]||1;
    html=rows.map(function(r,i){
      var sk=sizeKey(r), a, bl='', pct, tag=r.Protocol!==undefined&&r.Protocol!==''?'<span class="msp-tag">'+esc(PROTO[String(r.Protocol)]||('P'+r.Protocol))+'</span>':'';
      if(r.SourceIP!==undefined||r.DestinationIP!==undefined){
        a=hostLine(r.SourceIP,r.SourcePort)+tag;
        if(r.DestinationIP!==undefined&&r.DestinationIP!=='')bl='→ '+hostLine(r.DestinationIP,r.DestinationPort);
      }else a=Object.keys(r).filter(function(x){return x!=='position'&&x!==sk;}).map(function(x){return esc(r[x]);}).join(' · ')+tag;
      pct=Math.max(1,Math.min(100,100*(+r[sk]||0)/max));
      return '<div class="msp-r"><span class="msp-rk">'+(i+1)+'</span><div style="min-width:0"><div class="msp-wa">'+a+'</div>'+(bl?'<div class="msp-wb">'+bl+'</div>':'')+
        '</div><span class="msp-sz">'+bytes(r[sk])+'</span><div class="msp-bar"><i style="width:'+pct.toFixed(1)+'%"></i></div></div>';
    }).join('');
    list.innerHTML=html;
  }
