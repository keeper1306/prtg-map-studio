  /* ---------- the gauge: PRTG's dial or Map Studio's ring, whichever the face needs ---------- */
  function faceOf(e){return e.engine==='prtg'?(e.nstyle?'n-'+e.nstyle:'classic'):(e.style||'progress');}
  function modelTweak(m){
    /* PRTG's dial reads "all channels" (data-mapview) only when PRTG draws it, so on the dial the gauge shows the main channel */
    if(m.engine==='prtg')m.kind='sensor-primary';
    m.channel=String(m.channelName||'').trim()?'name':'primary';   /* 2.13.0 */
    if(String(m.cap||'').trim()&&m.engine==='prtg'){m.engine='ring';m.kind='sensor-primary';if(!m.style)m.style='progress';}   /* a percentage needs the ring */
    if(m.engine==='ring')m.nstyle='';
  }
  function markupApply(m){
    var pl=root.querySelector('[data-plugin="channelgauges"]'), gw=root.querySelector('.gwrap'), ring=(m.engine==='ring');
    if(pl)pl.style.display=ring?'none':'';
    if(gw)gw.style.display=ring?'':'none';
    if(ring&&pl&&!root.hasAttribute('data-primarychannel'))root.setAttribute('data-primarychannel',pl.getAttribute('data-primarychannel')||'');
    mainChannel(pl,gw,ring);
  }
  /* PRTG's Map Designer and hover preview send only the first 5 channels by name. When the sensor's main channel is not among them
     (Core Health: "Health" comes 10th), PRTG's dial draws nothing at all. The gauge then asks PRTG for every channel, once, keeps them
     in its own copy of the list and starts PRTG's dial again with them. On View Map the list is complete and nothing is asked. */
  function mainChannel(pl,gw,ring){
    if(!pl||!gw||root.__gfull)return;
    var cm=null,c,d=null,list,pid=String(pl.getAttribute('data-primarychannel')),i,inf;
    for(c=gw.firstChild;c;c=c.nextSibling)if(c.nodeType===8){cm=c;break;}
    if(!cm)return;
    try{d=JSON.parse(cm.nodeValue);}catch(e){return;}
    list=(d&&d.objects&&d.objects.channels)||[];
    if(!list.length)return;
    for(i=0;i< list.length;i++){inf=(list[i].info&&list[i].info.data&&list[i].info.data[0])||{};if(inf.primary||String(inf.id)===pid)return;}
    root.__gfull=1;
    api('/api/table.json?content=channels&id='+encodeURIComponent(pl.getAttribute('data-objectid')||'')+'&noraw=1&sortby=name&count=2500'
      +'&columns=name,info=treejson,minimum,maximum,condition,lastvalue').then(function(t){
      var full=JSON.parse(t), cur=root.querySelector('[data-plugin="channelgauges"]'), nu, k;
      if(!full||!full.channels||!(full.channels.length>list.length))return;
      cm.nodeValue=JSON.stringify({objects:full});
      if(ring||!cur||!window._Prtg||!_Prtg.initPlugins||!window.jQuery)return;
      nu=document.createElement('div');
      for(k=0;k< cur.attributes.length;k++)nu.setAttribute(cur.attributes[k].name,cur.attributes[k].value);
      nu.className='prtg-plugin';
      nu.appendChild(document.createComment(cm.nodeValue));
      cur.parentNode.replaceChild(nu,cur);
      _Prtg.initPlugins(jQuery(nu.parentNode));
    }).catch(function(){});
  }
