  /* the Donut menu, as in Map Studio's floating bar (plus the middle and the gap from its side panel) */
  function typeMenus(U){
    U.menu(U.r1,'Donut',function(pop){
      U.pfCheck(pop,'Follow the site picker','site');   /* 2.19.0 */
      U.pfSelect(pop,'Shows',[['all','All sensor states'],['alarms','Alarms only']],'mode');
      U.pfSelect(pop,'Legend',[['right','Right of the ring'],['below','Below the ring'],['none','No legend']],'legend');
      U.pfSelect(pop,'In the middle',[['total','Number of sensors'],['percentup','Percent up'],['none','Nothing']],'center');
      var w=U.pf(pop,'Caption under the number (empty = Map Studio’s)'), i=el('input','ps');i.type='text';i.maxLength=24;w.appendChild(i);
      i.addEventListener('change',function(){U.d.caption=i.value;U.change();});U.syncs.push(function(){i.value=U.E().caption||'';});
      U.pfRange(pop,'Ring thickness','thick',6,60,' %');
      U.pfRange(pop,'Gap between slices','gap',0,10,'');
      U.pfCheck(pop,'Hide states with zero','hideZero');
      U.pfCheck(pop,'Show the counts','showCounts');
    });
    U.menu(U.r1,'Top list',function(pop){   /* 2.6.0 */
      U.note(pop,'On a flow sensor (NetFlow, IPFIX, sFlow, jFlow, Packet Sniffer) the donut can show one of its top lists: the first ten places, and the rest as Other. On a device or group it shows the sensor states.');
      var w=U.pf(pop,'Shows'), g=el('div','seg'), info=el('div','note');w.appendChild(g);pop.appendChild(info);
      function mark(){[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===String(U.E().top||0));});}
      function fill(list){
        var have={}, cur=U.E(), opts=[[0,'Sensor states'],[1,'Top talkers'],[2,'Top connections'],[3,'Top protocols']];
        opts.forEach(function(o){have[o[0]]=1;});
        (list||[]).forEach(function(o){if(!have[o[0]]){have[o[0]]=1;opts.push(o);}});
        if(cur.top>3&&!have[cur.top])opts.push([cur.top,(cur.topName||('Top list '+cur.top))+(list?' (not on this sensor)':''),cur.topName||'']);
        g.textContent='';
        opts.forEach(function(o){var b=el('button','',esc(o[1]));b.type='button';b.setAttribute('data-v',String(o[0]));
          b.addEventListener('click',function(){U.d.top=o[0];if(o[0]>3)U.d.topName=o.length>2?o[2]:o[1];else delete U.d.topName;U.change();U.sync();});
          g.appendChild(b);});
        mark();
      }
      U.syncs.push(mark);fill(null);info.textContent='Reading the sensor’s top lists…';
      topLists(function(l){fill(l);info.textContent=!l?'The sensor’s own top lists could not be read here, so only PRTG’s three are shown.':(l.length?'':'This object has no top lists: the donut shows the sensor states.');});
    });
  }
