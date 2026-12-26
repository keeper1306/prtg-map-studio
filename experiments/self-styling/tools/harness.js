/* The stand-in check for a self-styling object: a fake PRTG map page with sample data (no real PRTG).
   node tools/harness.js <type> [--shots]     Prints PASS/FAIL lines; screenshots go to the scratch folder given by SHOTS=... */
const fs=require('fs'), path=require('path');
const REPO=path.join(__dirname,'..','..','..');
const {chromium}=require(path.join(REPO,'tests','node_modules','playwright'));
const CFGC=({fence:'msf-cfg',mapdir:'msd-cfg'})[process.argv[2]]||'mst-cfg';   /* the settings tag of this type */
const TYPE=process.argv[2], FILE=path.join(__dirname,'..',({fence:'map-studio-fence.htm',mapdir:'map-studio-map-directory.htm'})[TYPE]||('map-studio-object-'+TYPE+'.htm'));
const SHOTS=process.env.SHOTS||'';
const raw=fs.readFileSync(FILE,'utf8');
const results=[];
const e0=()=>0;
function check(name,ok,detail){results.push(ok);console.log((ok?'PASS ':'FAIL ')+name+(ok?'':'  '+JSON.stringify(detail)));}

/* sample PRTG data */
const ST=[['Up',3,'sg'],['Down',5,'sr'],['Warning',4,'sy'],['Up',3,'sg'],['Paused',7,'sb'],['Up',3,'sg'],['Unusual',10,'so'],['Down (Acknowledged)',13,'sr']];
const SENS=ST.map((s,i)=>({objid:2000+i,name:'Sensor '+i,sensor:'Sensor '+i,device:'device-'+i,status:s[0],status_raw:s[1],lastvalue:(10*i+3)+' %',lastvalue_raw:10*i+3,
  priority:3,message:'OK',group:'Group',probegroupdevice:'Probe > Group > device-'+i,basetype:'device',totalsens:3,upsens:2,downsens:i%2,warnsens:0,pausedsens:0,
  unusualsens:0,undefinedsens:0,partialdownsens:0,downacksens:0}));
/* 2.23.2: following the Site picker: the calls made, the map's tag filter, a failing site, a sensor text with HTML in it */
const SITEQ=[], SITE={fail:'',mtag:'',evil:false,mtfail:false,slow:'',devnone:false};
function tableJson(attrs){
  const content=(/content=['"](\w+)['"]/.exec(attrs)||[])[1]||'sensors';
  if(SITE.evil&&content==='sensors')return JSON.stringify({sensors:SENS.map(s=>Object.assign({},s,{message:'<img src=x onerror="window.top.__pwn=1">bad',lastcheck:'<img src=x onerror="window.top.__pwn=2">12/9/2026 [5 s ago]'}))});
  if(content==='channels')return JSON.stringify({channels:[{name:'Traffic In',lastvalue:'12 Mbit/s',lastvalue_raw:12},{name:'Traffic Out',lastvalue:'3 Mbit/s',lastvalue_raw:3},{name:'Downtime',lastvalue:'0 %',lastvalue_raw:0}]});
  if(content==='devices'||content==='groups')return JSON.stringify({[content]:SENS.slice(0,5).map((s,i)=>Object.assign({},s,{name:'Item '+i,group:'Item '+i,downsens_raw:i%2,parentid:'50',warnsens:i===2?'<a href="/sensors.htm?id=2002&filter_status=4">2</a>':'',downsens:i%2?'<a href="/sensors.htm?id=200'+i+'&filter_status=5">1</a>':''}))});
  return JSON.stringify({sensors:SENS});
}
const LABEL={status:'Status',device:'Device',sensor:'Sensor',group:'Group',message:'Message',lastvalue:'Last Value',minigraph:'Graph',downtimesince:'Down since',uptime:'Uptime',priority:'Priority',favorite:'Fav',probegroupdevice:'Probe / Group / Device'};
function tableHtml(q){
  const cols=(q.get('columns')||'status,device,sensor').split(','), n=+(q.get('count')||50);
  const rows=SENS.slice(0,n), url='/controls/table.htm?'+q.toString();
  return `<div class="table-wrapper" refreshurl="${url}"><form><div class="tabletitle">${q.get('tabletitle')||'Sensors'}</div><table class="table"><thead><tr>${cols.map(c=>`<th class="col-${c}">${LABEL[c]||c}</th>`).join('')}</tr></thead><tbody>`+
    rows.map((r,i)=>`<tr class="${i%2?'even':'odd'} ${ST[i][2]}">${cols.map(c=>`<td class="col-${c}">${c==='device'||c==='sensor'?'<a href="#">'+r[c]+'</a>':(r[c]==null?'':r[c])}</td>`).join('')}</tr>`).join('')+`</tbody></table></form></div>`;
}
/* 3.6.0: the Table's query for public links, as PRTG 26.4 answers it (measured): rows on a public page, nothing when signed in */
const FEEDQ=[];
function feedEval(before,pub){
  return String(before||'').replace(/(<template class=["']mst-feed["'][^>]*>)([\s\S]*?)<\/template>/,(m,open,inner)=>{
    if(!pub)return open+(/output='json'/.test(inner)?'<!--{}-->':'')+'</template>';
    if(/output='json'/.test(inner)){   /* 3.7.0: the Graph's bars */
      const q=new URLSearchParams();for(const y of /<#table([\s\S]*?)>-->/.exec(inner)[1].matchAll(/(\w+)='([^']*)'/g))q.append(y[1],decodeURIComponent(y[2]));
      FEEDQ.push(q);const st=q.getAll('filter_status');
      return open+'<!--'+(/else='channels'/.test(inner)?tableJson("content='channels'"):JSON.stringify({sensors:SENS.filter(s=>st.includes(String(s.status_raw)))}))+'--></template>';
    }
    const out=[...inner.matchAll(/<#table([^>]*)>/g)].map(x=>{
      const q=new URLSearchParams();for(const y of x[1].matchAll(/(\w+)='([^']*)'/g))q.append(y[1],decodeURIComponent(y[2]));
      FEEDQ.push(q);if(q.get('tableid')!=='mstf1')return '';
      const st=q.getAll('filter_status'), cols=q.get('columns').split(','), rows=SENS.map((s,i)=>[s,i]).filter(z=>!st.length||st.includes(String(z[0].status_raw))).slice(0,+q.get('count'));
      return '<div class="table-wrapper"><form><table class="table" id="table_mstf1"><thead><tr>'+cols.map(c=>'<th class="col-'+c+'">'+(LABEL[c]||c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((z,n)=>'<tr class="'+(n%2?'even':'odd')+' '+ST[z[1]][2]+'">'+cols.map(c=>'<td class="col-'+c+'">'+
        (c==='sensor'?'<a id="'+z[0].objid+'" onclick="window.__clicked=1" href="sensor.htm?id='+z[0].objid+'">'+z[0].sensor+'</a>':c==='priority'?'<a class="favstar" onclick="window.__clicked=1"></a>':c==='minigraph'?'<span class="sparkline" data-graph="[0,5,2,9]"></span>':z[0][c]||'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></form></div>';
    }).join('');
    return open+out+'</template>';
  });
}
function render(itemid,subid,before,opt){
  opt=opt||{};
  let h=raw.replace(/^<!--.*-->\n/,'');
  const w=+(/initialwidth="(\d+)"/.exec(h)||[0,400])[1], hh=+(/initialheight="(\d+)"/.exec(h)||[0,300])[1];
  const W=opt.w||w, H=opt.h||hh;
  h=h.replace(/<@itemid>/g,itemid).replace(/<@subid>/g,subid).replace(/<@objectid>/g,'50').replace(/<@editmode>/g,opt.edit?'1':'0')
    .replace(/<@tagfilterstring>/g,'').replace(/<@width>/g,String(W)).replace(/<@height>/g,String(H));
  h=h.replace(/<#mapobject type="coordinates"[^>]*>/,`position:absolute;left:40px;top:60px;width:${W}px;height:${H}px;`);
  h=h.replace(/<#mapobject type="htmlbefore"[^>]*>/,()=>feedEval(before,opt.pub));
  h=h.replace(/<#objectproperty name="Name"[^>]*>/g,'Core switch');
  /* a Geo map: four markers in the shape PRTG gives them (a div.map-marker with the state as a class, a link inside) */
  h=h.replace(/<#selectionlist content="locationlist"[^>]*>/,()=>['up','down','warn','paused'].map((s,i)=>
    `<div class="map-marker ${s}" style="position:absolute;left:${60+i*70}px;top:120px;width:20px;height:20px;border:2px solid #999;background:#fff"><a href="#" style="position:absolute;left:2px;top:2px;width:16px;height:16px"></a></div>`).join(''));
  h=h.replace(/<#table([\s\S]*?)>/g,(m,attrs)=>{
    if(/output=['"]json['"]/.test(attrs))return tableJson(attrs);
    const q=new URLSearchParams();const re=/(\w+)="([^"]*)"/g;let x;while((x=re.exec(attrs)))q.set(x[1],x[2]);
    return q.get('content')==='channels'?'<div class="table-wrapper" refreshurl="/controls/table.htm?'+q+'"><table class="table"><tbody><tr><td>-</td></tr></tbody></table></div>':tableHtml(q);
  });
  return h.replace(/<#[^>]*>/g,'');
}
let store, posts=[];
/* 1.25.0: the map's own settings, for the Background object: PRTG's form, /editsettings (multipart, a picture in upfile_) and the
   map as PRTG draws it (#mapview with the colour and the picture's address, a new cache-breaker each time) */
const MS={bgcolor:'#FFFFFF',use:'0',pic:null,picType:'',cb:0,sends:0};
function mapFormHtml(){
  return `<form action="/editsettings" method="post"><input name="name_" value="Test map"><input type="hidden" name="comments" value="*********">`+
    `<input name="width_" value="1200"><input name="height_" value="700"><input name="bgcolor_" value="${MS.bgcolor}">`+
    `<input type="radio" name="usebgimage_" value="1"${MS.use==='1'?' checked':''}><label>Use a background image</label>`+
    `<input type="radio" name="usebgimage_" value="0"${MS.use==='0'?' checked':''}><label>Do not use a background image</label>`+
    `<input type="file" name="upfile_"><input type="hidden" name="id" value="2252"></form>`;
}
function multipart(buf,ct){
  const bd=(/boundary=([^;]+)/.exec(ct)||[])[1], out={};if(!bd||!buf)return out;
  const s=buf.toString('latin1');
  s.split('--'+bd).forEach(part=>{
    const i=part.indexOf('\r\n\r\n');if(i<0)return;
    const head=part.slice(0,i), body=part.slice(i+4).replace(/\r\n$/,''), n=(/name="([^"]*)"/.exec(head)||[])[1], fn=/filename="/.test(head);
    if(!n)return;
    out[n]=fn?{file:Buffer.from(body,'latin1'),type:(/Content-Type:\s*([^\r\n]+)/i.exec(head)||[])[1]||''}:Buffer.from(body,'latin1').toString('utf8');
  });
  return out;
}
function reset(before){store={left:40,top:60,width:+(/initialwidth="(\d+)"/.exec(raw)||[0,400])[1],height:+(/initialheight="(\d+)"/.exec(raw)||[0,300])[1],zindex:3,externallink:'',htmlbefore:before==null?"<b class='keep'>Hello</b>":before,htmlafter:''};posts=[];}

(async()=>{
  reset();
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:950}});
  const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errs.push(m.text());});
  let mode='view';
  const camHits=[];   /* 1.34.0: the pictures a Camera tile asked for */
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.pathname.startsWith('/cam/')){camHits.push(u.pathname);return u.pathname==='/cam/ok.png'?r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')}):r.fulfill({status:404,body:'no'});}
    const pub=u.pathname.startsWith('/public');
    if(/\/(public\/)?mapshow\.htm$/.test(u.pathname)){
      const inner=(pub?'/public':'/controls')+'/maponly.htm?id=2252';
      return r.fulfill({contentType:'text/html',body:`<!doctype html><html><body style="margin:0;background:#fff"><div style="height:60px;background:#0B1F3A"></div><iframe id="mf" src="${inner}" style="margin-left:60px;width:1200px;height:${TYPE==='panel'?880:700}px;border:0"></iframe></body></html>`});
    }
    if(/maponly\.htm$|mapdesigner\.htm$/.test(u.pathname)){
      const it=render('mapitem_7','7',store.htmlbefore,{edit:mode==='designer',pub:pub});
      const body=mode==='designer'?`<div id="mapeditor">${it}</div>`:mode==='preview'?`<div class="previewloading" style="position:relative;width:600px;height:500px">${it}</div>`:`<div id="map">${it}</div>`;
      /* PRTG's lines between map items (#mapsvg, one with a gradient, one in one colour), for the Link style */
      const svg=TYPE!=='links'||mode==='preview'?'':`<svg id="mapsvg" style="position:absolute;left:0;top:0;width:1200px;height:700px;pointer-events:none"><defs><linearGradient id="lg1"><stop offset="0" stop-color="#B8C419"/><stop offset="1" stop-color="#E30613"/></linearGradient></defs>`+
        `<line class="elmfrom2 elmto4 connectionline" id="connection_2_4" fromsubid="2" tosubid="4" x1="600" y1="150" x2="950" y2="420" stroke="url(#lg1)" stroke-width="2"/><line class="elmfrom5 elmto7 connectionline" id="connection_5_7" fromsubid="5" tosubid="7" x1="600" y1="500" x2="1000" y2="250" stroke="#B8C419" stroke-width="2"/></svg>`;   /* as PRTG 26.4 names them (1.24.0) */
      return r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta name="csrf-token" content="TOK123"></head><body style="margin:0;background:#EEF1F5">${svg}${TYPE==='bg'&&mode!=='preview'?'<div id="mapview" style="position:absolute;left:0;top:0;width:1200px;height:700px;background-color:#FFFFFF"></div>':''}${body}
        <script>window.reloadItem=function(h){var m=document.getElementById('map');m.innerHTML=h;[].forEach.call(m.querySelectorAll('script'),function(s){var n=document.createElement('script');if(s.src)n.src=s.src;else n.textContent=s.textContent;s.replaceWith(n);});};</script></body></html>`});
    }
    if(u.pathname==='/controls/table.htm'){if(pub)return r.fulfill({status:401,body:'no'});if(SITE.slow&&u.searchParams.get('id')===SITE.slow)await new Promise(ok=>setTimeout(ok,1500));return r.fulfill({contentType:'text/html',body:'<div class="prtg-plugin">'+tableHtml(u.searchParams)+'</div>'});}
    if(u.pathname==='/api/table.json'){
      SITEQ.push(u.search);
      if(SITE.anon)return r.fulfill({status:401,body:'no'});
      if(SITE.fail&&u.searchParams.get('id')===SITE.fail)return r.fulfill({status:500,body:'no'});
      if(SITE.slow&&u.searchParams.get('id')===SITE.slow)await new Promise(ok=>setTimeout(ok,1500));   /* 2.31.2: a site PRTG is slow to answer */
      /* 3.4.0: Status counts by tag: devices with a tag (switch: two, core: one of the same, anything else: none) */
      const ftg=/^@tag\((.*)\)$/.exec(u.searchParams.get('filter_tags')||'');
      if(TYPE==='status'&&ftg&&u.searchParams.get('content')==='devices'){
        const A={objid:901,upsens:4490,downsens:3,partialdownsens:0,downacksens:0,warnsens:2,unusualsens:0,pausedsens:0,undefinedsens:0}, B=Object.assign({},A,{objid:902,upsens:5,downsens:0,warnsens:0});
        return r.fulfill({contentType:'application/json',body:JSON.stringify({devices:ftg[1]==='switch'?[A,B]:(ftg[1]==='core'?[A]:[])})});
      }
      if(SITE.devnone&&u.searchParams.get('content')==='devices')return r.fulfill({contentType:'application/json',body:'{"devices":[]}'});   /* 2.33.0: no device with the tag */
      if(SITE.list401&&/^(groups|probes)$/.test(u.searchParams.get('content')||''))return r.fulfill({status:401,body:'no'});
      return r.fulfill({contentType:'application/json',body:tableJson("content='"+(u.searchParams.get('content')||'sensors')+"'")});
    }
    if(u.pathname==='/api/getobjectproperty.htm'&&u.searchParams.get('name')==='tagfilter')
      return SITE.mtfail?r.fulfill({status:500,body:'no'}):r.fulfill({contentType:'text/xml',body:'<?xml version="1.0" encoding="UTF-8" ?><prtg><version>26.4</version><result>'+SITE.mtag+'</result></prtg>'});
    if(u.pathname==='/welcome.htm')return r.fulfill({contentType:'text/html',body:'<html><head><meta name="csrf-token" content="TOK123"></head></html>'});
    if(u.pathname==='/api/mapsettings.htm'){if(pub)return r.fulfill({status:401,body:'no'});return r.fulfill({contentType:'application/json',body:JSON.stringify(store)});}
    if(u.pathname==='/api/editmapobject.htm'){
      const hd=r.request().headers(), q=new URLSearchParams(r.request().postData());posts.push(Object.fromEntries(q));
      if(hd['anti-csrf-token']!=='TOK123')return r.fulfill({status:403,body:'bad'});
      /* PRTG turns raw quotes in HTML Before into apostrophes */
      store=Object.assign({},store,{htmlbefore:q.get('htmlbefore_').replace(/"/g,"'"),htmlafter:q.get('htmlafter_'),width:+q.get('width'),height:+q.get('height'),left:+q.get('left'),top:+q.get('top')});
      return r.fulfill({contentType:'text/html',body:'ok'});
    }
    if(u.pathname==='/controls/objectdata.htm'){if(pub)return r.fulfill({status:401,body:'no'});return r.fulfill({contentType:'text/html',body:mapFormHtml()});}
    if(u.pathname==='/editsettings'){
      if(pub)return r.fulfill({status:401,body:'no'});
      if(r.request().headers()['anti-csrf-token']!=='TOK123')return r.fulfill({status:403,body:'bad'});
      const f=multipart(r.request().postDataBuffer(),r.request().headers()['content-type']||'');MS.sends++;
      if(/^#[0-9a-f]{6}$/i.test(f.bgcolor_||''))MS.bgcolor=f.bgcolor_.toUpperCase();
      if(f.usebgimage_==='0'||f.usebgimage_==='1')MS.use=f.usebgimage_;
      if(f.upfile_&&f.upfile_.file&&f.upfile_.file.length){MS.pic=f.upfile_.file;MS.picType=f.upfile_.type;MS.cb++;}
      return r.fulfill({contentType:'text/html',body:'<html>ok</html>'});
    }
    if(u.pathname==='/controls/mapview.htm')return r.fulfill({contentType:'text/html',body:`<div id="mapview" style="width:1200px;height:700px; background-color: ${MS.bgcolor};${MS.use==='1'&&MS.pic?' background-image:url(/mapbackground/abc.png?id=2252&cachebreaker='+MS.cb+');':''} background-repeat:no-repeat;"></div>`});
    if(u.pathname.startsWith('/mapbackground/'))return MS.pic?r.fulfill({contentType:MS.picType||'image/png',body:MS.pic}):r.fulfill({status:404,body:''});
    if(/googleapis|gstatic/.test(u.host))return r.fulfill({contentType:'text/css',body:''});
    /* the shared code files, as PRTG serves webroot\javascript\ (to anyone, signed in or not) */
    if(u.pathname.startsWith('/javascript/mapstudio/obj/')){const f=path.join(__dirname,'..',...u.pathname.split('/').filter(Boolean));
      return fs.existsSync(f)?r.fulfill({contentType:'application/javascript',body:fs.readFileSync(f,'utf8')}):r.fulfill({status:404,body:''});}
    return r.fulfill({status:404,body:''});
  });
  const frame=()=>p.frame({url:/maponly/})||p.mainFrame();
  async function S(){return frame().evaluate((CFGC)=>{const r=document.getElementById('mapitem_7');if(!r)return null;const cs=getComputedStyle(r);
    const css=r.querySelector('style.mss-css');const box=r.querySelector('.gbox')||r;
    return {cls:r.className,gear:!!r.querySelector('.mst-gear'),css:css?css.textContent.length+':'+css.textContent.slice(0,0):null,cssText:css?css.textContent:'',
      bg:getComputedStyle(box).backgroundColor,font:getComputedStyle(box).fontFamily,scale:r.getAttribute('data-scale'),mss:r.style.getPropertyValue('--mss'),msz:(()=>{const e=[r].concat([].slice.call(r.querySelectorAll('*'))).find(x=>x.style&&x.style.getPropertyValue('--ms-size'));return e?e.style.getPropertyValue('--ms-size'):'';})(),
      w:r.offsetWidth,h:r.offsetHeight,html:r.innerHTML.length,svg:r.querySelectorAll('svg path,svg circle').length,
      cfg:(r.querySelector('.'+CFGC)||{}).outerHTML||'',
      mk:(()=>{const m=r.querySelector('.map-marker.down');if(!m)return '';const c=getComputedStyle(m);return [c.width,c.height,c.borderRadius,c.backgroundColor,c.backgroundImage.slice(0,60),c.borderTopColor].join('|');})(),
      mls:(()=>{const g=document.querySelector('#mapsvg g.mls-g');return g?[].map.call(g.querySelectorAll('path'),p=>(p.getAttribute('d')||'').slice(0,40)+p.getAttribute('stroke-width')).join(';'):'';})(),
      prtgLines:(()=>{const l=document.querySelector('#mapsvg line.connectionline');return l?getComputedStyle(l).visibility:'';})(),
      chip:(()=>{const c=r.querySelector('.mls-chip');return c?getComputedStyle(c).display:'';})()};},CFGC);}
  const bar=()=>p.evaluateHandle(()=>{const h=document.querySelector('[data-mst-bar]');return h&&h.shadowRoot;});
  async function inBar(fn,arg){return p.evaluate(([f,a])=>{const sh=document.querySelector('[data-mst-bar]').shadowRoot;return (new Function('sh','a',f))(sh,a);},[fn,arg]);}
  async function openMenu(name){await inBar("var b=[].find.call(sh.querySelectorAll('.r .t'),function(x){return x.textContent.replace(/\\s*\\u25BE/,'').trim()===a;});if(!b)throw new Error('no menu '+a);b.click();",name);}

  /* 1: View Map */
  await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(700);
  let s0=await S();
  check('draws on View Map with no errors',s0&&errs.length===0,{errs,s0:s0&&s0.cls});
  check('gear is there',s0&&s0.gear);
  await frame().hover(TYPE==='fence'?'#mapitem_7 .mst-gear':'#mapitem_7',{force:TYPE==='fence'});await frame().click('#mapitem_7 .mst-gear');await p.waitForTimeout(300);
  const menus=await inBar("return [].map.call(sh.querySelectorAll('.r .t'),function(b){return b.textContent.replace(/\\s*\\u25BE/,'').trim();}).join('|');");
  check('bar opens: '+menus,!!menus&&!/Save/.test(menus)&&/\|Undo\|Show the gear on public links\|/.test(menus));
  const stTxt=()=>inBar("var s=sh.querySelector('.st');return s?s.textContent:'';");
  check('the bar says it is saved ('+(await stTxt())+'), Undo off',(await stTxt())==='Saved'&&await inBar("return [].find.call(sh.querySelectorAll('.t'),function(x){return x.textContent==='Undo';}).disabled;"));
  check('size outline shows',await frame().evaluate(()=>!!document.querySelector('.mst-sel')));
  if(SHOTS)await p.screenshot({path:path.join(SHOTS,TYPE+'-1-bar.png')});
  /* 2: a look */
  let looks=0;
  if(/Looks/.test(menus)){
    await openMenu('Looks');
    looks=await inBar("var l=sh.querySelectorAll('.lk');var b=[].find.call(l,function(x){return /dark|Indigo|Neon/i.test(x.textContent)&&!x.classList.contains('on');});b.click();return b.textContent;");
    await p.waitForTimeout(400);
    const s1=await S();
    check('a look changes it ('+looks+')',s1.cssText!==s0.cssText||s1.bg!==s0.bg||s1.cls!==s0.cls,{bg0:s0.bg,bg1:s1.bg});
  }
  /* the type's own menu: every control once, no errors */
  const own=menus.split('|').filter(m=>!/^(Looks|Colors|Title|Save|Undo|Show the gear on public links|Ã—|Fixed|Flexible|Text|Corners)$/.test(m)&&!/^[A-Z][a-z]+$/.test('')).filter(m=>m&&m.length>1&&!['Title','Legend','Axis','Grid','Header','Stripes','Lines','Tint'].includes(m));
  for(const m of own.slice(0,6)){
    if(/Save|Looks|Colors|^Title$/.test(m))continue;
    await openMenu(m);await p.waitForTimeout(150);
    const n=await inBar("var pop=[].find.call(sh.querySelectorAll('.pop'),function(x){return !x.hidden;});if(!pop)return 0;var k=0;"+
      "[].forEach.call(pop.querySelectorAll('select'),function(s){if(s.options.length>1){s.selectedIndex=(s.selectedIndex+1)%s.options.length;s.dispatchEvent(new Event('change'));k++;}});"+
      "[].forEach.call(pop.querySelectorAll('input[type=checkbox]'),function(c,i){if(i<4){c.click();k++;}});"+
      "[].forEach.call(pop.querySelectorAll('.seg button:not(.on)'),function(b,i){if(i<1){b.click();k++;}});"+
      "var sh2=[].filter.call(pop.querySelectorAll('.shots .shot:not(.on)'),function(b){return b.offsetParent;});if(sh2.length){sh2[sh2.length>1?1:0].click();k++;}return k;");
    await p.waitForTimeout(300);
    check('menu '+m+': '+n+' controls changed, no errors',errs.length===0,errs);
  }
  if(SHOTS)await p.screenshot({path:path.join(SHOTS,TYPE+'-2-changed.png')});
  if(TYPE==='geomap'){
    const s2=await S();
    check('the markers are restyled by Map Studio’s CSS at the start ('+s0.mk+')',/24px\|24px|28px\|36px|22px/.test(s0.mk)||s0.mk.indexOf('rgb(227, 6, 19)')>=0,s0.mk);
    check('the menus change the markers ('+s2.mk+')',s2.mk!==s0.mk,{s0:s0.mk,s2:s2.mk});
  }
  if(TYPE==='status'){   /* 1.26.0: Shows: a tile per device, each coloured by its worst sensor, worst first */
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    await openMenu('Tiles');await inBar("var b=[].find.call(sh.querySelectorAll('.seg button'),function(x){return x.getAttribute('data-v')==='devices';});b.click();");await p.waitForTimeout(500);
    const tg=await frame().evaluate(()=>{const r=document.getElementById('mapitem_7');return [].map.call(r.querySelectorAll('.stile.sg'),t=>t.querySelector('.sl').textContent+'|'+t.getAttribute('data-st')+'|'+t.querySelector('.sc').textContent+'|'+getComputedStyle(t).backgroundColor).join(' ; ');});
    await inBar("var b=[].find.call(sh.querySelectorAll('.seg button'),function(x){return x.getAttribute('data-v')==='counts';});b.click();");await p.waitForTimeout(500);
    const back=await frame().evaluate(()=>document.querySelectorAll('#mapitem_7 .stile.sg').length+'/'+document.querySelectorAll('#mapitem_7 .stile').length);
    check('Status counts: a tile per device, worst first, then back to counts ('+tg.slice(0,120)+' / '+back+')',/^Item 1\|down\|Down: \d+ sensors?\|/.test(tg)&&tg.split(' ; ').length===5&&/Item 2\|warning\|Warning: 2 sensors/.test(tg)&&/^0\/\d+$/.test(back),{tg,back});
    /* 3.4.0: only the devices with these tags: their counts, each device once, the call under the object's own target; a tag
       with no device says so; a number too wide for a narrow tile gets smaller letters or is written short, never cut */
    const setTag=async(v)=>{await inBar("var i=sh.querySelector('input[placeholder=\"server, application\"]');if(!i)throw new Error('no tag box');i.value=a;i.dispatchEvent(new Event('change'));",v);await p.waitForTimeout(900);};
    await inBar("[].forEach.call(sh.querySelectorAll('label.pc'),function(l){var t=l.textContent.trim(),c=l.querySelector('input');if(/^(Up|Down|Warning)$/.test(t)&&!c.checked)c.click();});");await p.waitForTimeout(300);
    const q0=SITEQ.length;
    await setTag('switch, core');await p.waitForTimeout(1500);
    const tc=await frame().evaluate(()=>[].map.call(document.querySelectorAll('#mapitem_7 .stile'),t=>(t.querySelector('.sl')||{}).textContent+'='+(t.querySelector('.sn')||{}).getAttribute('data-v')).join(','));
    const tq=SITEQ.slice(q0).filter(x=>/filter_tags/.test(x)).map(x=>decodeURIComponent(x));
    const saved=decodeURIComponent(((new RegExp(CFGC+"'[^>]*data-c='([^']*)'").exec(store.htmlbefore)||[])[1]||'').replace(/\s+/g,''));
    check('Status counts by tag: only devices tagged switch or core, each once ('+tc+'); one call per tag under its own target; saved ('+tq.length+' calls)',
      /Up=4495/.test(tc)&&/Down=3/.test(tc)&&/Warning=2/.test(tc)&&tq.length===2&&tq.every(x=>/content=devices/.test(x)&&/[?&]id=50(&|$)/.test(x))&&tq.some(x=>/@tag\(switch\)/.test(x))&&tq.some(x=>/@tag\(core\)/.test(x))&&/"dtag":"switch, ?core"/.test(saved),{tc,tq,saved:saved.slice(0,300)});
    const W0=await frame().evaluate(()=>{const r=document.getElementById('mapitem_7');const o=[r.style.width,r.style.height];r.style.width='260px';return o;});
    await p.waitForTimeout(700);
    const fit=await frame().evaluate(()=>[].map.call(document.querySelectorAll('#mapitem_7 .stile'),t=>{const n=t.querySelector('.sn'),cs=getComputedStyle(t);return {v:n.textContent,full:n.getAttribute('data-v'),tip:n.title,fs:parseFloat(getComputedStyle(n).fontSize),fits:n.scrollWidth<=t.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)+0.5,w:t.clientWidth};}));
    const big=fit.find(x=>x.full==='4495')||{};
    check('Status counts: 4495 fits a narrow tile ('+JSON.stringify(big)+')',fit.length>0&&fit.every(x=>x.fits)&&(big.v==='4495'||(big.v==='4.5k'&&big.tip==='4495')),fit);
    await frame().evaluate((o)=>{const r=document.getElementById('mapitem_7');r.style.width=o[0];r.style.height=o[1];},W0);await p.waitForTimeout(400);
    const wide=await frame().evaluate(()=>{const n=[].find.call(document.querySelectorAll('#mapitem_7 .stile .sn'),e=>e.getAttribute('data-v')==='4495');return n?{v:n.textContent,fs:parseFloat(getComputedStyle(n).fontSize),fits:n.scrollWidth<=n.parentNode.clientWidth}:{};});
    check('Status counts: wider again, bigger letters again ('+JSON.stringify(wide)+')',wide.v==='4495'&&wide.fs>big.fs&&wide.fits,wide);
    await setTag('nothing');
    const nd=await frame().evaluate(()=>(document.querySelector('#mapitem_7 .snone')||{}).textContent||'');
    check('Status counts by tag: "'+nd+'" when no device has the tag',nd==='No device with tag nothing',nd);
    await setTag('');
    const off=await frame().evaluate(()=>document.querySelectorAll('#mapitem_7 .stile').length);
    check('Status counts: an empty tag box counts every sensor again ('+off+' tiles)',off>0&&!SITEQ.slice(q0).some(x=>false),off);
  }
  if(TYPE==='bg'){   /* 1.25.0: Color, Patterns and Undo change the map's own settings, and the map on this page at once */
    const live=()=>frame().evaluate(()=>{const m=document.getElementById('mapview');return m?[m.style.backgroundColor,m.style.backgroundImage.slice(0,40)].join('|'):'';});
    const say=()=>inBar("var n=sh.querySelector('.msb-st');return n?n.textContent:'';");
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    await openMenu('Color');await inBar("var b=sh.querySelector('.msb-sw button');b.click();");await p.waitForTimeout(1200);
    const c1={color:MS.bgcolor,use:MS.use,live:await live(),say:await say()};
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    await openMenu('Patterns');await inBar("var b=sh.querySelector('.msb-pt button');b.click();");await p.waitForTimeout(2500);
    const pw=MS.pic?MS.pic.readUInt32BE(16):0, ph=MS.pic?MS.pic.readUInt32BE(20):0;
    const c2={use:MS.use,type:MS.picType,size:pw+'x'+ph,color:MS.bgcolor,live:await live(),say:await say()};
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    await inBar("var b=[].find.call(sh.querySelectorAll('.t'),function(x){return x.textContent==='Undo';});b.click();");await p.waitForTimeout(2000);
    const c3={color:MS.bgcolor,use:MS.use,live:await live(),say:await say()};
    check('Background: a colour sent to the map\u2019s settings and shown at once ('+c1.color+', '+c1.live+')',c1.color==='#14163A'&&c1.use==='0'&&/rgb\(20, 22, 58\)/.test(c1.live)&&/^Done/.test(c1.say),c1);
    check('Background: a pattern sent as a picture of the map\u2019s size ('+c2.type+' '+c2.size+'), shown at once',c2.use==='1'&&c2.type==='image/png'&&c2.size==='1200x700'&&/url\(/.test(c2.live)&&/^Done/.test(c2.say),c2);
    check('Background: Undo puts the map\u2019s background back ('+c3.color+', picture '+(c3.use==='1'?'on':'off')+')',c3.color==='#FFFFFF'&&c3.use==='0'&&/rgb\(255, 255, 255\)/.test(c3.live)&&/back to how it was/.test(c3.say),c3);
  }
  if(TYPE==='links'){
    const s2=await S();
    check('View Map: the item itself shows nothing (chip '+s0.chip+')',s0.chip==='none');
    check('View Map: PRTG’s lines are restyled ('+s0.mls.split(';').length+' paths, PRTG’s lines '+s0.prtgLines+')',!!s0.mls&&s0.prtgLines==='hidden',s0);
    check('the menus change the lines',!!s2.mls&&s2.mls!==s0.mls,{s0:s0.mls,s2:s2.mls});
    check('one drawing on the page, not two',await frame().evaluate(()=>document.querySelectorAll('#mapsvg g.mls-g').length===1));
    /* 1.24.0: with the bar open each line can be clicked; its text is typed in the Text menu and drawn in the middle of that line only */
    const hits=await frame().evaluate(()=>[].map.call(document.querySelectorAll('#mapsvg .mls-hit'),x=>x.getAttribute('data-k')).join(','));
    await frame().evaluate(()=>{const h=document.querySelector('#mapsvg .mls-hit[data-k="2_4"]');h.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));h.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
    await p.waitForTimeout(300);
    const typed=await inBar("var i=sh.querySelector('input[placeholder^=\"Text for this line\"]');if(!i||i.offsetParent===null)return 'no box';i.value='10 Gbps';i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));return [].find.call(sh.querySelectorAll('.note'),function(n){return /marked line/.test(n.textContent);})?'ok':'no note';");
    await p.waitForTimeout(1800);
    const lb=await frame().evaluate(()=>[].map.call(document.querySelectorAll('#mapsvg .mls-lbl'),g=>g.textContent+'|'+(g.querySelector('rect')?'rect':'')).join(','));
    const tc=decodeURIComponent(((new RegExp(CFGC+"'[^>]*data-c='([^']*)'").exec(store.htmlbefore)||[])[1]||'').replace(/\s+/g,''));
    check('Text: each line clickable ('+hits+'); the clicked one gets its text ('+lb+'), saved ('+tc.slice(tc.indexOf('texts'),tc.indexOf('texts')+30)+')',
      hits==='2_4,5_7'&&typed==='ok'&&lb==='10 Gbps|rect'&&/"lbl":"pill"/.test(tc)&&/"texts":\{"2_4":"10 Gbps"\}/.test(tc),{hits,typed,lb,tc});
    /* 2.24.0: Motion is always in the bar; on a plain solid line Animate makes it dashed, so it flows */
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    await openMenu('Look');await inBar("var b=[].find.call(sh.querySelectorAll('[data-v=\"plain\"],button'),function(x){return x.getAttribute('data-v')==='plain';});if(b)b.click();");await p.waitForTimeout(300);
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    await openMenu('Line');await inBar("var b=[].find.call(sh.querySelectorAll('[data-v]'),function(x){return x.getAttribute('data-v')==='solid';});if(b)b.click();");await p.waitForTimeout(300);
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    await openMenu('Motion');await p.waitForTimeout(200);
    const mo=await inBar("var c=[].find.call(sh.querySelectorAll('label.pc'),function(l){return /Animate/.test(l.textContent);});if(!c)return 'no box';var i=c.querySelector('input');if(i.checked)i.click();i.click();return i.checked?'ok':'off';");
    await p.waitForTimeout(1500);
    const mc=decodeURIComponent(((new RegExp(CFGC+"'[^>]*data-c='([^']*)'").exec(store.htmlbefore)||[])[1]||'').replace(/\s+/g,''));
    check('Motion: always in the bar; Animate on a solid line makes it dashed and flowing ('+mc.slice(0,120)+')',mo==='ok'&&/"flow":true/.test(mc)&&/"dash":"dashed"/.test(mc),{mo,mc});
  }
  await p.keyboard.press('Escape');await p.waitForTimeout(100);   /* close the open menu, as a user would before dragging */
  /* 3: Flexible */
  const hasFlex=await inBar("var b=[].find.call(sh.querySelectorAll('.seg2 .t'),function(x){return x.textContent==='Flexible';});if(b)b.click();return !!b;");
  await p.waitForTimeout(300);
  if(!hasFlex)console.log('  (no Fixed | Flexible for this type, as in Map Studio)');
  await frame().evaluate(()=>{const r=document.getElementById('mapitem_7');r.style.width=Math.round(r.offsetWidth*1.5)+'px';r.style.height=Math.round(r.offsetHeight*1.5)+'px';});
  await p.waitForTimeout(500);
  const sf=await S();
  if(hasFlex&&TYPE==='text'){   /* Text's Flexible: the words grow with the box */
    const fs=await frame().evaluate(()=>parseFloat(document.querySelector('#mapitem_7 .msxt-b').style.fontSize)||0);
    check('Flexible: the words grow with the box ('+fs+' px)',fs>20,fs);
  }else if(hasFlex&&TYPE==='panel'){   /* the Sensor panel's Flexible: the words and spacing grow with the box (--ms-size) */
    check('Flexible: the words grow with the box ('+s0.msz+' -> '+sf.msz+')',parseFloat(sf.msz)>parseFloat(s0.msz)*1.2,{s0:s0.msz,sf:sf.msz});
  }else if(hasFlex)check('Flexible grows with the box (scale '+(sf.scale||sf.mss)+')',parseFloat(sf.scale||sf.mss)>1.2,sf);
  const title=()=>frame().evaluate(()=>{const t=document.querySelector('#mapitem_7 .tabletitle,#mapitem_7 .gtitle');return t?getComputedStyle(t).fontSize:'';});
  const tBig=await title();
  await frame().evaluate(()=>{const r=document.getElementById('mapitem_7');r.style.width=Math.round(r.offsetWidth/1.5)+'px';r.style.height=Math.round(r.offsetHeight/1.5)+'px';});
  await p.waitForTimeout(400);
  const tNorm=await title();
  check('Flexible: the title keeps its size ('+tNorm+' at normal size, '+tBig+' when bigger)',tBig===tNorm,{tBig,tNorm});
  if(TYPE==='table'){
    await frame().evaluate(()=>{const r=document.getElementById('mapitem_7');r.style.width=Math.round(r.offsetWidth/3)+'px';r.style.height=Math.round(r.offsetHeight/3)+'px';});
    await p.waitForTimeout(400);
    const small=await frame().evaluate(()=>{const r=document.getElementById('mapitem_7');const td=r.querySelector('.ms-sens tbody td');return {scale:r.getAttribute('data-scale'),td:td&&getComputedStyle(td).fontSize,ov:getComputedStyle(r).overflow};});
    check('Flexible table at a third of its size: text stays 12 px or more ('+small.td+', scale '+small.scale+', '+small.ov+')',parseFloat(small.td)>=11.9&&/auto|scroll/.test(small.ov),small);
  }
  const s0d=TYPE==='bg'&&s0.h<120?{w:320,h:200}:{w:s0.w,h:s0.h};   /* bg: 48 x 48 lies under its own bar (placed over it: no room above or below); a real background is large */
  await frame().evaluate(([w,h])=>{const r=document.getElementById('mapitem_7');r.style.width=w+'px';r.style.height=h+'px';},[s0d.w,s0d.h]);
  await p.waitForTimeout(400);
  /* 4: the outline: drag the bottom-right handle 60 px */
  const hb=await frame().evaluate(()=>{const i=document.querySelectorAll('.mst-sel i')[4];const r=i.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
  const fo=await p.evaluate(()=>{const f=document.getElementById('mf').getBoundingClientRect();return {x:f.left,y:f.top};});
  await frame().evaluate(()=>{window.__pe=[];['pointerdown','pointermove','pointerup'].forEach(t=>document.addEventListener(t,e=>window.__pe.push(t+':'+e.target.tagName),true));});
  await p.mouse.move(fo.x+hb.x,fo.y+hb.y);await p.mouse.down();await p.mouse.move(fo.x+hb.x+60,fo.y+hb.y+40,{steps:5});await p.mouse.up();
  await p.waitForTimeout(200);
  const sd=await S();
  if(process.env.DEBUGDRAG)console.log('  events',JSON.stringify(await frame().evaluate(()=>window.__pe.slice(0,8))),'fo',JSON.stringify(fo),'hb',JSON.stringify(hb));
  if(process.env.DEBUGDRAG)console.log('  top page at that point:',await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);const sh=document.querySelector('[data-mst-bar]');
    return (e&&e.tagName+'#'+e.id+'.'+e.className)+' | open pops '+(sh?[].filter.call(sh.shadowRoot.querySelectorAll('.pop'),x=>!x.hidden).length:'-')+' | bar '+(sh?JSON.stringify(sh.shadowRoot.querySelector('.bar').getBoundingClientRect()):'-');},[fo.x+hb.x,fo.y+hb.y]));
  if(process.env.DEBUGDRAG)console.log('  (drag debug: at handle',JSON.stringify(await frame().evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e&&(e.tagName+'.'+e.className+' '+(e.parentNode&&e.parentNode.className));},[hb.x,hb.y])),')');
  /* 5: every change is saved for everyone by itself, once the changes pause (1.21.0) */
  const stMid=await stTxt();
  await p.waitForTimeout(1600);
  const msg=await stTxt();
  const last=posts[posts.length-1]||{};
  check('saved by itself: "'+stMid+'" then "'+msg+'" ('+posts.length+' saves for all the changes so far)',/Saving|Saved/.test(stMid)&&msg==='Saved'&&posts.length>=1&&posts.length<=8,{stMid,msg,n:posts.length});
  check('saved in HTML Before, other content kept',new RegExp(CFGC).test(last.htmlbefore_||'')&&/keep/.test(last.htmlbefore_||''),last.htmlbefore_);
  check('the outline changed the size by 60 x 40 ('+s0d.w+' x '+s0d.h+' -> '+sd.w+' x '+sd.h+')',sd.w===s0d.w+60&&sd.h===s0d.h+40,{s0:[s0d.w,s0d.h],sd:[sd.w,sd.h]});
  check('new size sent ('+last.width+' x '+last.height+')',+last.width===sd.w&&+last.height===sd.h,{sent:[last.width,last.height],now:[sd.w,sd.h]});
  const cssSaved=(await S()).cssText;
  /* 5b: Public links is its own switch, saved by itself; Undo goes back to how it was when the bar was opened, and saves that */
  const before5=store.htmlbefore, n5=posts.length;
  await inBar("sh.querySelector('.ck input').click();");
  await p.waitForTimeout(1600);
  const cfgOf=()=>decodeURIComponent(((new RegExp(CFGC+"'[^>]*data-c='([^']*)'").exec(store.htmlbefore)||[])[1]||'').replace(/\s+/g,''));
  const pg=cfgOf();
  check('Public links switch saved ('+pg.slice(0,60)+')',/"publicGear":true/.test(pg)&&posts.length===n5+1,{pg,n:posts.length-n5});
  await inBar("[].find.call(sh.querySelectorAll('.t'),function(x){return x.textContent==='Undo';}).click();");
  await p.waitForTimeout(1600);
  check('Undo: the look and size as when the bar was opened, saved ('+store.width+' x '+store.height+')',
    store.width===s0.w&&store.height===s0.h&&!/publicGear/.test(cfgOf())&&(await stTxt())==='Saved'&&(await S()).w===s0.w,{w:store.width,h:store.height,st:await stTxt()});
  /* 5c: PRTG loads the map's page again (View Map, about every 30 s) while a save is waiting: the new page takes the bar over,
     makes the save, and the bar answers clicks again; the same just after closing the bar (1.21.0) */
  const reloadFrame=async()=>{await p.evaluate(()=>document.getElementById('mf').contentWindow.location.reload());await p.waitForTimeout(2600);};
  const pickLook=async()=>{if(!/Looks/.test(menus))return false;await openMenu('Looks');return inBar("var b=[].find.call(sh.querySelectorAll('.lk'),function(x){return !x.classList.contains('on');});b.click();return b.textContent;");};
  const lk1=await pickLook();
  if(lk1){
    await reloadFrame();
    const menuOk=await inBar("var b=[].find.call(sh.querySelectorAll('.r .t'),function(x){return /^Colors|^Looks/.test(x.textContent);});b.click();b.click();return [].some.call(sh.querySelectorAll('.pop'),function(x){return !x.hidden;});");
    check('page loaded again with a save waiting: saved ('+cfgOf().slice(0,40)+'), bar "'+(await stTxt())+'", its menus answer',cfgOf().indexOf(lk1)>=0&&(await stTxt())==='Saved'&&menuOk,{cfg:cfgOf(),st:await stTxt(),menuOk});
    const lk2=await pickLook();
    await inBar("sh.querySelector('.x').click();");
    await reloadFrame();
    check('closed, then the page loaded again: saved ('+cfgOf().slice(0,40)+'), bar gone',cfgOf().indexOf(lk2)>=0&&!(await p.evaluate(()=>!!document.querySelector('[data-mst-bar]'))),{cfg:cfgOf()});
    await frame().hover(TYPE==='fence'?'#mapitem_7 .mst-gear':'#mapitem_7',{force:TYPE==='fence'});await frame().click('#mapitem_7 .mst-gear');await p.waitForTimeout(300);
  }
  /* back to the saved look of step 5, for the refresh check */
  store=Object.assign({},store,{htmlbefore:before5,width:sd.w,height:sd.h});
  /* 6: closing keeps what is saved; PRTG's refresh draws the item again from what PRTG stored */
  const n6=posts.length;
  await inBar("sh.querySelector('.x').click();");
  await p.waitForTimeout(300);
  check('closing with nothing new sends nothing',posts.length===n6,posts.length-n6);
  await frame().evaluate(h=>window.reloadItem(h),render('mapitem_7','7',store.htmlbefore,{w:store.width,h:store.height}));
  await p.waitForTimeout(800);
  const sr=await S();
  check('after PRTG\'s refresh the saved look is back',sr.cssText===cssSaved||(!sr.cssText&&sr.bg===sd.bg),{len:[sr.cssText.length,cssSaved.length]});
  check('no errors so far',errs.length===0,errs);
  if(SHOTS)await p.screenshot({path:path.join(SHOTS,TYPE+'-3-saved.png')});
  /* 7: a crafted setting is ignored */
  reset("<i class='"+CFGC+"' data-c='"+encodeURIComponent(JSON.stringify({look:'x</style><script>window.__bad=1</script>',font:'x;}body{display:none',ov:{cardBg:'red;background:url(http://evil)',text:'#12345'},
    title:'<img src=x onerror=window.__bad=1>',size:999,mode:'x',thick:'40;x',caption:'</style><script>window.__bad=1</script>',cols:['x{}'],kind:'<b>'}))+"'></i>");
  await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(700);
  const sc=await S();
  const bad=await frame().evaluate(()=>({bad:!!window.__bad,body:getComputedStyle(document.body).display,imgs:document.querySelectorAll('#mapitem_7 img').length,
    evil:/evil|body\{display:none|<\/style>|<script/.test(((document.querySelector('#mapitem_7 style.mss-css')||{}).textContent||'')+((document.getElementById('mapitem_7')||{}).getAttribute('style')||''))}));
  check('crafted settings are ignored',!bad.bad&&bad.body!=='none'&&!bad.imgs&&!bad.evil&&errs.length===e0(),{bad,errs});
  /* 1.27.0: settings saved with the gear, as PRTG serves them: the tile's target line, the graph's top-N bars */
  const withCfg=async(c)=>{reset("<i class='"+CFGC+"' data-c='"+encodeURIComponent(JSON.stringify(c))+"'></i>");await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(900);};
  if(TYPE==='tile'){
    const tgt=async(c)=>{await withCfg(c);return frame().evaluate(()=>{const t=document.querySelector('#mapitem_7 .tl-tgt');return t?t.getAttribute('data-t')+'|'+t.textContent:'none';});};
    const t1=await tgt({kind:'stat',tgt:'10'}), t2=await tgt({kind:'stat',tgt:'10',tgtGood:'low'}), t3=await tgt({kind:'stat',tgt:'10',tgtNear:'5'}), t4=await tgt({kind:'stat',tgt:'15'}), t5=await tgt({kind:'stat'});
    check('Tile: target line ('+[t1,t2,t3,t4,t5].join(' / ')+')',t1==='up|target 10 Mbit/s'&&t2==='down|limit 10 Mbit/s, missed'&&t3==='warning|target 10 Mbit/s, close'&&t4==='down|target 15 Mbit/s, missed'&&t5==='none',{t1,t2,t3,t4,t5});
    /* 1.34.0: the Camera kind: no address yet; a picture, refreshed; one that cannot be reached; back to a Stat tile, which asks for no more pictures */
    const cam=async(c,ms)=>{await withCfg(c);await p.waitForTimeout(ms);return frame().evaluate(()=>{const r=document.querySelector('#mapitem_7'), b=r.querySelector('.cam-box'), i=r.querySelector('.cam-img'), k=r.querySelector('.cam-clk'),
      m=b?[].find.call(b.querySelectorAll('.cam-msg'),x=>getComputedStyle(x).display!=='none'):null;
      return {box:b?b.className:'none',body:getComputedStyle(r.querySelector('.tbody')).display,img:i?i.getAttribute('src'):'',clk:k?k.textContent:'',msg:m?m.textContent:'',lab:(r.querySelector('.cam-lab')||{}).textContent||''};});};
    const c1=await cam({kind:'camera'},1200), h0=camHits.length, c2=await cam({kind:'camera',camUrl:'http://prtg.test/cam/ok.png',camSec:1,camLabel:'GATE 1'},3200), h2=camHits.length-h0;
    const c3=await cam({kind:'camera',camUrl:'http://prtg.test/cam/none.jpg',camRec:false,camClock:false},1500), c4=await cam({kind:'stat'},300), h4=camHits.length;await p.waitForTimeout(2200);
    check('Tile: Camera ('+[c1.msg,c2.lab+' '+h2+' pictures',c3.msg,c4.box].join(' / ')+')',/cam-none/.test(c1.box)&&c1.body==='none'&&c1.msg==='No camera address yet'&&/^\d\d:\d\d:\d\d$/.test(c1.clk)&&
      c2.msg===''&&c2.lab==='GATE 1'&&c2.img.indexOf('http://prtg.test/cam/ok.png')===0&&h2>=3&&/can.t be reached/.test(c3.msg)&&c3.clk===''&&c4.box==='none'&&c4.body!=='none'&&camHits.length===h4,{c1,c2,c3,c4,h2,after:camHits.length-h4});
  }
  if(TYPE==='graph'){
    await withCfg({kind:'bars',bsrc:'sensors',blab:'device',bord:'low',bmax:3,bcolor:'limits'});await p.waitForTimeout(600);
    const bl=await frame().evaluate(()=>[].map.call(document.querySelectorAll('#mapitem_7 .brow1'),r=>r.querySelector('.blab').textContent+'|'+r.querySelector('.bval').textContent+'|'+getComputedStyle(r.querySelector('.bfill')).backgroundColor).join(' ; '));
    const rows=bl.split(' ; '), cols=rows.map(r=>r.split('|')[2]);
    check('Graph: top-N bars, named by device, lowest first, coloured by limits ('+bl+')',rows.length===3&&/^device-0\|3 %/.test(rows[0])&&/^device-1\|13 %/.test(rows[1])&&/^device-2\|23 %/.test(rows[2])&&
      cols[1]==='rgb(227, 6, 19)'&&cols[2]==='rgb(245, 197, 0)'&&cols[0]!==cols[1]&&cols[0]!==cols[2],{bl});
  }
  /* 8: public link: no gear unless the shared setting allows it, then no Save for everyone */
  reset();
  await p.goto('http://prtg.test/public/mapshow.htm?id=2252');await p.waitForTimeout(600);
  check('public link: no gear by default',!(await S()).gear);
  reset("<i class='"+CFGC+"' data-c='"+encodeURIComponent(JSON.stringify({publicGear:true}))+"'></i>");
  await p.goto('http://prtg.test/public/mapshow.htm?id=2252');await p.waitForTimeout(600);
  const sp=await S();
  let pubBtns='';
  const np=posts.length;
  if(sp.gear){await frame().hover(TYPE==='fence'?'#mapitem_7 .mst-gear':'#mapitem_7',{force:TYPE==='fence'});await frame().click('#mapitem_7 .mst-gear');await p.waitForTimeout(200);
    pubBtns=await inBar("return [].map.call(sh.querySelectorAll('.r .t'),function(b){return b.textContent.replace(/\s*\u25BE/,'').trim();}).join('|')+' / '+sh.querySelector('.st').textContent;");
    if(/Looks/.test(pubBtns)){await openMenu('Looks');await inBar("var b=[].find.call(sh.querySelectorAll('.lk'),function(x){return !x.classList.contains('on');});b.click();");await p.waitForTimeout(1500);}}
  check('public link with the option: gear, only this screen, nothing sent to PRTG ('+pubBtns+')',sp.gear&&!/Show the gear on public links/.test(pubBtns)&&/Only on your screen/.test(pubBtns)&&posts.length===np,{pubBtns,sent:posts.length-np});
  /* 3.6.0: the Table on a public link: the gear's save writes the item's query, PRTG fills it in for a visitor who is not signed in, and
     the object draws the rows from it; without one for these settings, PRTG's first rows, hidden where they do not fit (as before) */
  if(TYPE==='table'){
    const cfg={cols:['status','sensor','priority','minigraph'],statuses:['down','warning'],count:5}, tag="<i class='mst-cfg' data-c='"+encodeURIComponent(JSON.stringify(cfg))+"'></i>";
    const rowsNow=()=>frame().evaluate(()=>{const r=document.getElementById('mapitem_7'), v=[...r.querySelectorAll('.ms-sens tbody tr')].filter(x=>getComputedStyle(x).display!=='none'), as=[...r.querySelectorAll('a')], s=r.querySelector('.ms-sens .col-sensor a'), f=r.querySelector('.ms-sens .col-priority a');
      if(f)f.click();
      return {rows:v.map(x=>x.querySelector('.col-sensor').textContent.trim()),cols:[...r.querySelectorAll('.ms-sens thead th')].map(x=>x.textContent),noHref:as.filter(x=>!x.getAttribute('href')).length,href:s&&s.getAttribute('href'),on:r.querySelectorAll('.ms-sens [onclick]').length,clicked:!!window.__clicked,mini:r.querySelectorAll('svg.mst-mini path').length};});
    reset(tag+"<template class='mst-feed' data-k='old' data-id='50' data-mt='*'>\n\n</template><b class='keep'>Hello</b>");
    await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(700);
    await frame().hover('#mapitem_7');await frame().click('#mapitem_7 .mst-gear');await p.waitForTimeout(300);
    await openMenu('Looks');await inBar("var b=[].find.call(sh.querySelectorAll('.lk'),function(x){return !x.classList.contains('on');});b.click();");await p.waitForTimeout(1800);
    const hb=store.htmlbefore, nf=(hb.match(/<template class=.mst-feed/g)||[]).length;
    check('Table: saving with the gear writes one query for public links, for its own object and settings, and keeps the rest',nf===1&&/data-id='50'/.test(hb)&&!/data-k='old'/.test(hb)&&/filter_status='5' filter_status='4'/.test(hb)&&/keep/.test(hb)&&Math.max(...hb.split('\n').map(l=>l.length))<900,{nf,hb:hb.slice(0,900)});
    FEEDQ.length=0;await p.goto('http://prtg.test/public/mapshow.htm?id=2252');await p.waitForTimeout(700);
    const own=await rowsNow();
    check('Table on a public link: its own rows and columns, drawn from the page itself ('+own.rows.join(', ')+')',own.rows.join()==='Sensor 1,Sensor 2'&&own.cols.join()==='Status,Sensor,Priority,Graph'&&own.mini===4&&FEEDQ[0]&&FEEDQ[0].get('sortby')==='status',own);
    check('Table on a public link: every link has an address (PRTG shows the map only then), and none of PRTG’s click code is left',own.noHref===0&&own.href==='/sensor.htm?id=2001'&&own.on===0&&!own.clicked,own);
    store.htmlbefore=hb.replace(/data-k='[^']*'/,"data-k='other'");await p.goto('http://prtg.test/public/mapshow.htm?id=2252');await p.waitForTimeout(700);
    const oth=await rowsNow();
    check('Table on a public link: a query for other settings is not used',oth.mini===0&&oth.rows.join()==='Sensor 1,Sensor 2,Sensor 7',oth);
    reset();
  }
  /* 3.7.0: a Graph's Top list on a public link, where PRTG gives a visitor no data after the page (401): drawn from the item's own query */
  if(TYPE==='graph'){
    const tag=c=>"<i class='mst-cfg' data-c='"+encodeURIComponent(JSON.stringify(c))+"'></i>", top={kind:'bars',bsrc:'sensors',bmax:3,blab:'device',stag:'core'};
    const bars=()=>frame().evaluate(()=>{const r=document.getElementById('mapitem_7');return {names:[...r.querySelectorAll('.brow1 .blab')].map(x=>x.textContent),msg:(r.querySelector('.gmsg')||{}).textContent||''};});
    SENS.forEach((s,i)=>{s.tags=i%2?'core x':'edge';});
    reset(tag(top)+"<template class='mst-feed' data-k='gold' data-id='50' data-mt='*'><!--{}--></template><b class='keep'>Hello</b>");
    await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(700);
    await frame().hover('#mapitem_7');await frame().click('#mapitem_7 .mst-gear');await p.waitForTimeout(300);
    await openMenu('Looks');await inBar("var b=[].find.call(sh.querySelectorAll('.lk'),function(x){return !x.classList.contains('on');});b.click();");await p.waitForTimeout(1800);
    const hb=store.htmlbefore, nf=(hb.match(/<template class=.mst-feed/g)||[]).length, inn=await bars();
    check('Graph: saving with the gear writes one query for public links, and keeps the rest; signed in it asks PRTG as before',nf===1&&/data-id='50'/.test(hb)&&!/gold/.test(hb)&&/%40tag\(core\)/.test(hb)&&/keep/.test(hb)&&Math.max(...hb.split('\n').map(l=>l.length))<900&&inn.names.join()==='device-7,device-5,device-3',{nf,inn,hb:hb.slice(0,900)});
    SITE.anon=true;FEEDQ.length=0;const e1=errs.length;
    await p.goto('http://prtg.test/public/mapshow.htm?id=2252');await p.waitForTimeout(900);
    const own=await bars();
    check('Graph on a public link: the Top list shows the same bars ('+own.names.join(', ')+')',own.names.join()===inn.names.join()&&FEEDQ[0]&&FEEDQ[0].get('sortby')==='-lastvalue',{own,q:String(FEEDQ[0])});
    store.htmlbefore=hb.replace(/data-k='[^']*'/,"data-k='gx'");await p.goto('http://prtg.test/public/mapshow.htm?id=2252');await p.waitForTimeout(900);
    const oth=await bars();
    check('Graph on a public link: a query for other sensors is not used',!oth.names.length&&oth.msg==='No data',oth);
    errs.length=e1;SITE.anon=false;reset();
  }
  /* 9: Map Designer and hover preview: drawn, no gear */
  reset();mode='designer';
  await p.goto('http://prtg.test/controls/mapdesigner.htm?id=2252');await p.waitForTimeout(600);
  const sz=await S();
  check('Map Designer: drawn, with the gear (1.20.0)',sz&&sz.gear&&errs.length===0,{sz,errs});
  if(TYPE==='links')check('Map Designer: the Link style shows its picture ('+sz.chip+')',sz.chip&&sz.chip!=='none',sz.chip);
  mode='preview';
  await p.goto('http://prtg.test/controls/maponly.htm?id=2252');await p.waitForTimeout(600);
  const sv=await S();
  check('hover preview: drawn, no gear',sv&&!sv.gear&&errs.length===0,{errs});
  mode='view';
  /* 2.31.2: the Table follows the site with its own code (types/table/head.js): "Loading <site>..." while the rows are on their way,
     and none when PRTG's reload of the map builds the table again for the same site */
  if(TYPE==='table'){
    reset();await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(900);
    const tl=()=>frame().evaluate(()=>{const v=document.querySelector('#mapitem_7 .mss-load');return v?v.textContent:'';});
    SITE.slow='9002';
    await p.evaluate(()=>{const S=window.__mssite;S.id='9002';S.name='Site two';S.map='2252';S.cache={};S.subs.forEach(s=>{try{s.f();}catch(e){}});});
    await p.waitForTimeout(700);const t1=await tl();await p.waitForTimeout(1800);const t2=await tl();
    await p.evaluate(()=>document.getElementById('mf').contentWindow.location.reload());await p.waitForTimeout(700);   /* PRTG's reload: the map only, the top page keeps the site */
    const t3=await tl(), t3s=await p.evaluate(()=>window.__mssite.id);await p.waitForTimeout(1800);
    SITE.slow='';
    check('Table: Loading Site two… while its rows are on their way, gone after; none on a reload for the same site ('+t1+'|'+t2+'|'+t3+')',t1==='Loading Site two\u2026'&&t2===''&&t3===''&&t3s==='9002',{t1,t2,t3,t3s});
    await p.evaluate(()=>{const S=window.__mssite;S.id='';S.name='';S.subs.forEach(s=>{try{s.f();}catch(e){}});});await p.waitForTimeout(500);
  }
  /* 10 (2.23.2): an object that follows the Site picker. The picker is stood in for by setting the site on the top page and calling
     the followers, as types/site does */
  /* 2.33.0: a Device picture follows the site only by a tag (below), so the general checks are not for the Icon */
  if(TYPE==='icon'){
    const pick=async(id,name)=>{await p.evaluate(([id,name])=>{const S=window.__mssite;S.id=id;S.name=name;S.map='2252';S.cache={};S.subs.forEach(s=>{try{s.f();}catch(e){}});},[id,name]);await p.waitForTimeout(900);};
    const dv=()=>frame().evaluate(()=>{const r=document.getElementById('mapitem_7'), a=r.querySelector('a.pst'), b=r.querySelector('.pst-b');
      return {oid:r.getAttribute('objectid'),title:a&&a.getAttribute('title'),href:a&&a.getAttribute('href'),name:(r.querySelector('.pst-n')||{}).textContent,none:b&&b.getAttribute('data-none'),after:b?getComputedStyle(b,'::after').content:'',st:(r.className.match(/map_objectstate_\w+/g)||[]).join(' ')};});
    reset();await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(700);
    SITEQ.length=0;await pick('9001','Site one');const d0=await dv();
    check('Device picture without a tag: keeps its own device when a site is picked, asks PRTG nothing',d0.oid==='50'&&SITEQ.filter(q=>/content=devices/.test(q)).length===0,{d0,q:SITEQ});
    await pick('','');
    reset("<i class='mst-cfg' data-c='"+encodeURIComponent(JSON.stringify({style:'device',dp:'firewall',text:'both',npos:'below',stag:'firewall'}))+"'></i>");
    await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(900);const own=await dv();
    /* 2.33.2: a text field shows its saved value when its menu is opened by a real click (the focus is then inside the bar) */
    await frame().hover('#mapitem_7');await frame().click('#mapitem_7 .mst-gear');await p.waitForTimeout(300);
    const ib=await inBar("var b=[].find.call(sh.querySelectorAll('.r .t'),function(x){return x.textContent.replace(/\\s*\\u25BE/,'').trim()==='Icon';});var r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};");
    await p.mouse.click(ib.x,ib.y);await p.waitForTimeout(300);
    const tv=await inBar("var i=sh.querySelector('input[placeholder=firewall]');return i?i.value:null;");
    check('gear: the tag field shows the saved tag when the menu is opened by a real click ('+tv+')',tv==='firewall',tv);
    /* 3.0.1 (ChatGPT): the box is named "Device tag" for screen readers (not by its example), its sentence is its description */
    const ta=await inBar("var i=sh.querySelector('input[placeholder=firewall]');var d=i&&sh.getElementById(i.getAttribute('aria-describedby'));return {name:i&&i.getAttribute('aria-label'),desc:d?d.textContent:''};");
    check('gear: the tag field is named Device tag for screen readers, its sentence describes it ('+ta.name+')',ta.name==='Device tag'&&/PRTG tag in the chosen site/.test(ta.desc),ta);
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    SITEQ.length=0;await pick('9001','Site one');const d1=await dv(), q1=SITEQ.filter(q=>/content=devices/.test(q)&&/id=9001/.test(q)&&/filter_tags=%40tag\(firewall\)/.test(q));
    check('Device picture tagged firewall: shows the site’s device with that tag, worst first (name, link, target) ('+d1.name+')',q1.length===1&&d1.oid!=='50'&&/^device-\d$/.test(d1.name||'')&&d1.href==='/device.htm?id='+d1.oid&&d1.title===d1.name&&/^map_objectstate_sens[a-z]$/.test(d1.st),{d1,q1});
    SITE.devnone=true;await pick('9002','Site two');const d2=await dv();SITE.devnone=false;
    check('Device picture: no device with the tag in the site: grey, "No firewall in Site two"',d2.oid==='0'&&d2.none==='No firewall in Site two'&&/No firewall in Site two/.test(d2.after),d2);
    const pe=await frame().evaluate(()=>getComputedStyle(document.querySelector('#mapitem_7 a.pst')).pointerEvents);
    check('Device picture with no device: its link is off (no Root page, no Root tooltip) ('+pe+')',pe==='none',pe);
    /* 3.0.1 (ChatGPT): and for the keyboard: out of the Tab order, disabled for screen readers, Enter opens nothing */
    const kb=await frame().evaluate(()=>{const a=document.querySelector('#mapitem_7 a.pst');a.focus();return {ti:a.getAttribute('tabindex'),dis:a.getAttribute('aria-disabled'),url:location.href};});
    await p.keyboard.press('Enter');await p.waitForTimeout(400);
    const kbUrl=await frame().evaluate(()=>location.href);
    check('Device picture with no device: not reachable by Tab, disabled for screen readers, Enter opens nothing',kb.ti==='-1'&&kb.dis==='true'&&kbUrl===kb.url,{kb,kbUrl});
    await pick('','');const d3=await dv();
    check('Device picture: Default view gives its own device back (target, name, link)',d3.oid===own.oid&&d3.title===own.title&&d3.href===own.href&&!d3.none&&d3.st===own.st,{own,d3});
    const kb3=await frame().evaluate(()=>{const a=document.querySelector('#mapitem_7 a.pst');return {ti:a.getAttribute('tabindex'),dis:a.getAttribute('aria-disabled')};});
    check('Device picture with its device again: a normal link for the keyboard again',kb3.ti===null&&kb3.dis===null,kb3);
  }
  if(TYPE!=='icon'&&/function siteRun\(/.test(raw+fs.readdirSync(path.join(__dirname,'..','javascript','mapstudio','obj')).filter(f=>f.startsWith('ms-'+TYPE+'-')).map(f=>fs.readFileSync(path.join(__dirname,'..','javascript','mapstudio','obj',f),'utf8')).join(''))){
    const pick=async(id,name)=>{await p.evaluate(([id,name])=>{const S=window.__mssite;S.id=id;S.name=name;S.map='2252';S.cache={};S.subs.forEach(s=>{try{s.f();}catch(e){}});},[id,name]);await p.waitForTimeout(900);};
    const look=()=>frame().evaluate(()=>{const r=document.getElementById('mapitem_7'), n=r.querySelector('.mss-note'), t=r.querySelector('.gtitle');
      const hid=[].map.call(r.querySelectorAll('.tmsg,.eqs-msg,.tlu-lc,.eqs-lc'),e=>({imgs:e.querySelectorAll('img').length,text:e.textContent}));
      return {note:n?n.textContent:'',title:t?t.textContent:'',oid:r.getAttribute('objectid'),hid,pwn:window.top.__pwn||0};});
    reset();SITE.mtag='';SITE.fail='';SITE.evil=TYPE==='tile'||TYPE==='ind';
    await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(700);
    SITEQ.length=0;await pick('9001','Site one');
    const s1=await look(), q1=SITEQ.filter(q=>/id=9001/.test(q));
    check('site picker: follows the site ('+q1.length+' calls for it), no tag filter sent when the map has none',q1.length>0&&!q1.some(q=>/filter_tags/.test(q))&&!s1.note,{s1,q1});
    if(SITE.evil)check('site picker: another sensor’s texts are written as text (no picture made, nothing run)',s1.pwn===0&&s1.hid.length>0&&s1.hid.every(h=>h.imgs===0)&&s1.hid.some(h=>/5 s ago/.test(h.text)),s1);
    /* 2.31.2: while a new site's data is on its way, "Loading <site>..." over the site before; gone when the data is there */
    SITE.slow='9002';
    await p.evaluate(()=>{const S=window.__mssite;S.id='9002';S.name='Site two';S.map='2252';S.cache={};S.subs.forEach(s=>{try{s.f();}catch(e){}});});
    await p.waitForTimeout(700);
    const ld1=await frame().evaluate(()=>{const v=document.querySelector('#mapitem_7 .mss-load');return v?v.textContent:'';});
    await p.waitForTimeout(1800);
    const ld2=await frame().evaluate(()=>!!document.querySelector('#mapitem_7 .mss-load'));
    /* PRTG's reload of the map (the map only; the top page keeps the site): no label for the same site, even when PRTG is slow */
    await p.evaluate(()=>{const S=window.__mssite;Object.keys(S.cache).forEach(k=>{S.cache[k].t=0;S.cache[k].p=null;});document.getElementById('mf').contentWindow.location.reload();});
    await p.waitForTimeout(700);
    const ld3=await frame().evaluate(()=>!!document.querySelector('#mapitem_7 .mss-load'));
    await p.waitForTimeout(1800);
    SITE.slow='';
    /* and a site picked after that reload is followed: the old page (still on the picker's list, no window) does nothing (2.31.2) */
    SITEQ.length=0;await pick('9004','Site four');const ldq=SITEQ.filter(q=>/id=9004/.test(q)).length;
    check('site picker: Loading Site two… while the new site is on its way, gone when it is there, none after a reload; a site picked after a reload is followed ('+ld1+')',ld1==='Loading Site two\u2026'&&!ld2&&!ld3&&ldq>0,{ld1,ld2,ld3,ldq});
    /* 2.33.3 (owner, Codex): PRTG's automatic refresh draws the object again with its own data (all of PRTG) and the cache is past its
       25 s; the first painted frame must already show the chosen site, not PRTG's own data, and the site is asked for again behind it */
    {
      const txt="var r=document.getElementById('mapitem_7');if(!r)return '';var c=r.cloneNode(true);[].forEach.call(c.querySelectorAll('.mss-load,style,script'),function(x){x.remove();});return (c.textContent||'').replace(/\\s+/g,' ').trim()+'|'+r.getAttribute('objectid')+'|'+r.querySelectorAll('svg path,svg circle,svg rect').length;";
      await p.waitForTimeout(600);
      const tset=await frame().evaluate(new Function(txt));
      await p.evaluate(()=>{const S=window.__mssite;Object.keys(S.cache).forEach(k=>{S.cache[k].t=0;S.cache[k].p=null;});});
      /* the Graph draws its curve from a later call of its own: its first frame must already be on the site's sensor (objectid), the curve follows */
      SITE.slow='9004';SITEQ.length=0;
      const tf=await frame().evaluate(([h,t])=>new Promise(ok=>{window.reloadItem(h);requestAnimationFrame(()=>ok((new Function(t))()));}),[render('mapitem_7','7',store.htmlbefore),txt]);
      await p.waitForTimeout(2200);SITE.slow='';
      const tl=await frame().evaluate(new Function(txt)), again=SITEQ.filter(q=>/id=9004/.test(q)).length;
      /* the same, when another object on the map has already asked again (its answer still on its way): the old data at once too */
      await p.evaluate(()=>{const S=window.__mssite;Object.keys(S.cache).forEach(k=>{const e=S.cache[k];e.t=Date.now();e.ok=0;e.p=new Promise(()=>{});});});
      const tf2=await frame().evaluate(([h,t])=>new Promise(ok=>{window.reloadItem(h);requestAnimationFrame(()=>ok((new Function(t))()));}),[render('mapitem_7','7',store.htmlbefore),txt]);
      check('PRTG\u2019s automatic refresh while another object\u2019s call is on its way: the first painted frame shows the chosen site',tf2===tset||(TYPE==='graph'&&tf2.split('|')[1]===tset.split('|')[1]&&tset.split('|')[1]!=='50'),{tset:tset.slice(0,160),tf2:tf2.slice(0,160)});
      await p.evaluate(()=>{window.__mssite.cache={};});
      check('PRTG\u2019s automatic refresh: the first painted frame already shows the chosen site (not PRTG\u2019s own data), asked for again behind it ('+again+' calls)',(tf===tset||(TYPE==='graph'&&tf.split('|')[1]===tset.split('|')[1]&&tset.split('|')[1]!=='50'))&&tl===tset&&again>0,{tset:tset.slice(0,160),tf:tf.slice(0,160),tl:tl.slice(0,160),again});
    }
    SITE.mtag='demo';SITEQ.length=0;await pick('9003','Site three');
    const q3=SITEQ.filter(q=>/id=9003/.test(q)&&/filter_tags/.test(q));
    if(/<@tagfilterstring>/.test(raw))check('site picker: the map’s tag filter is kept in the site’s calls',q3.length>0&&q3.every(q=>/filter_tags=%40tag\(demo\)/.test(q)),{q3,all:SITEQ});
    SITE.mtag='';SITE.fail='9002';await pick('9002','Site two');
    const s2=await look();
    check('site picker: PRTG fails for a site: back to its own target with a note, not the site shown before',/could not be read/.test(s2.note)&&!/Site three|Site one/.test(s2.title)&&s2.oid==='50',s2);
    /* 2.23.5: the map's tag filter cannot be read: an object whose calls use it keeps its own data (before: the site without the filter) */
    SITE.fail='';SITE.mtfail=true;SITEQ.length=0;await pick('9004','Site four');
    const s4=await look(), q4=SITEQ.filter(q=>/id=9004/.test(q));
    if(/<@tagfilterstring>/.test(raw))check('site picker: map’s tag filter unreadable: its own target with a note, no call for the site',/tag filter could not be read/.test(s4.note)&&s4.oid==='50'&&!/Site four/.test(s4.title),{s4,q4});
    SITE.mtfail=false;SITE.fail='';SITE.evil=false;
  }
  /* 11 (2.24.0): the Site picker's Group index: Default view, search, sections from the author's words (the rest in Other), the chosen
     row marked with a check apart from the status colours, a match inside a folded section shown, Default view gives each object its
     own target back. The groups here: Item 0 to Item 4 */
  if(TYPE==='site'){
    const cfgIx={style:'index',sections:'Sites: item 1, item 2; Monitoring groups: item 3',deflabel:'Default view'};
    reset("<i class='"+CFGC+"' data-c='"+encodeURIComponent(JSON.stringify(cfgIx))+"'></i>");
    await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(1200);
    const ix=()=>frame().evaluate(()=>{const r=document.getElementById('mapitem_7'), b=r.querySelector('.msi-b');
      const vis=e=>e.offsetParent!==null;
      return {dir:getComputedStyle(b).flexDirection,secs:[].filter.call(r.querySelectorAll('.msi-sec'),s=>s.style.display!=='none').map(s=>s.getAttribute('data-sec')+':'+[].filter.call(s.querySelectorAll('.msi-r'),vis).length+(s.querySelector('.msi-g').style.display==='none'?'(folded)':'')),
        first:(r.querySelector('.msi-r')||{}).textContent,search:!!r.querySelector('input.msi-q'),on:[].map.call(r.querySelectorAll('.msi-r.on'),x=>x.textContent),
        onBg:(r.querySelector('.msi-r.on')||{style:{}}).style.background,badge:[].map.call(r.querySelectorAll('.msi-r b'),x=>x.textContent).join('|'),site:(window.top.__mssite||{}).id||''};});
    const i0=await ix();
    check('Group index: a column with Default view first, a search field, the author’s sections and Other ('+i0.secs.join(', ')+')',
      i0.dir==='column'&&/^Default view$/.test(i0.first.replace(/\s*✓/,''))&&i0.search&&i0.secs.join()==='Sites:2,Monitoring groups:1,Other:2'&&i0.on.length===1&&/Default view/.test(i0.on[0]),i0);
    await frame().evaluate(()=>{const r=document.getElementById('mapitem_7');[].find.call(r.querySelectorAll('.msi-r'),x=>/Item 1/.test(x.textContent)).click();});await p.waitForTimeout(600);
    const i1=await ix();
    check('Group index: a row chooses the site; it stays marked with a check and an accent, apart from the down badge ('+i1.badge+')',
      i1.site!==''&&i1.on.length===1&&/✓/.test(i1.on[0])&&/Item 1/.test(i1.on[0])&&/rgba/.test(i1.onBg)&&/\d+ down/.test(i1.badge),i1);
    await frame().evaluate(()=>{const r=document.getElementById('mapitem_7'), h=[].find.call(r.querySelectorAll('.msi-h'),x=>/Monitoring/.test(x.textContent));h.click();});await p.waitForTimeout(200);
    const i2=await ix();
    await frame().evaluate(()=>{const q=document.querySelector('#mapitem_7 .msi-q');q.value='item 3';q.dispatchEvent(new Event('input'));});await p.waitForTimeout(200);
    const i3=await ix();
    check('Group index: a section folds; a search shows the match inside it and hides the rest',i2.secs.indexOf('Monitoring groups:0(folded)')>-1&&i3.secs.join()==='Monitoring groups:1',{i2:i2.secs,i3:i3.secs});
    /* 2.31.4 (seen on the lab PRTG): after a search, the rows keep their layout and the status dots their size */
    const dots=await frame().evaluate(()=>{const q=document.querySelector('#mapitem_7 .msi-q');q.value='';q.dispatchEvent(new Event('input'));
      return [].filter.call(document.querySelectorAll('#mapitem_7 .msi-r'),r=>r.getClientRects().length>0).map(r=>({d:getComputedStyle(r).display,w:(r.querySelector('i')||{getBoundingClientRect:()=>({width:-1})}).getBoundingClientRect().width}));});
    check('Group index: after a search the rows stay flex and the status dots keep their size',dots.length>0&&dots.every(x=>x.d==='flex'&&x.w!==0),dots);
    await frame().evaluate(()=>{const q=document.querySelector('#mapitem_7 .msi-q');q.value='';q.dispatchEvent(new Event('input'));document.querySelector('#mapitem_7 .msi-r[data-id=""]').click();});await p.waitForTimeout(600);
    const i4=await ix();
    check('Group index: Default view gives the objects their own targets back',i4.site===''&&i4.on.length===1&&/Default view/.test(i4.on[0]),i4);
    SITE.list401=true;await p.evaluate(()=>{try{window.__mssite.cache={};}catch(e){}});
    reset("<i class='"+CFGC+"' data-c='"+encodeURIComponent(JSON.stringify({style:'index'}))+"'></i>");
    await p.goto('http://prtg.test/mapshow.htm?id=2252');await p.waitForTimeout(1200);
    const i5=await frame().evaluate(()=>(document.querySelector('#mapitem_7 .msi-n')||{}).textContent||'');
    SITE.list401=false;
    check('Site picker: PRTG refuses the list (not signed in): "Sign in to PRTG to switch sites."',/Sign in to PRTG to switch sites/.test(i5),i5);
  }
  console.log(results.every(Boolean)?'ALL PASS':'FAILED: '+results.filter(x=>!x).length);
  await b.close();
  process.exit(results.every(Boolean)?0:1);
})().catch(e=>{console.log('FAIL harness error',e);process.exit(2);});
