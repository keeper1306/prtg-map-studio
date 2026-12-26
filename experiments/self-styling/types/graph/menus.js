  /* ---------- the Graph menu, as in Map Studio's floating bar: what it shows, then only the options that do something there ---------- */
  function grShowNow(e){return e.kind==='bars'?(e.bsrc==='channels'?'now':(e.bsrc==='sensors'?'snow':'status')):(({sensors:'each',multi:'multi'})[e.kind]||'hist');}
  function grPicBox(svg){return '<span style="display:block;height:100%;background:#fff">'+svg+'</span>';}
  function typeMenus(U){
    var d=U.d;
    U.menu(U.r1,'Graph',function(pop){
      U.pfCheck(pop,'Follow the site picker (the same sensor in the chosen site)','site');   /* 2.22.0 */
      /* Shows: Map Studio's six pictures; on a sensor the first two make sense, on a device, group or probe the other four */
      var shows=EXP.GRSHOWS.map(function(x){return [x[0],x[1]+(x[3]==='sn'?' (sensor)':' (device, group)')];});
      var g=pfPics(U,pop,'Shows',shows,function(k){return grPicBox(EXP.grPic('show',k));},'__show',function(k){
        var x=null;EXP.GRSHOWS.forEach(function(s){if(s[0]===k)x=s;});if(!x)return;
        d.kind=x[4];if(x[5])d.bsrc=x[5];if(x[5]==='status'&&d.bcolor==='cat')d.bcolor='status';
      });
      U.syncs.push(function(){var v=grShowNow(U.E());[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===v);});});
      var hist=function(e){var k=grShowNow(e);return k==='hist'||k==='each'||k==='multi';};
      showWhen(U,U.pfSelect(pop,'Period',EXP.GPERIODS.map(function(p){return [String(p[0]),p[1]];}),'period').parentNode,hist);
      var cs=pfPics(U,pop,'Chart style',EXP.GRSTYLES,function(k){return grPicBox(EXP.grStyleSvg(k));},'cstyle');
      showWhen(U,cs.parentNode,hist);
      [['Dots','dots'],['Grid lines','gridOn'],['Legend','legend'],['Axis','axis']].forEach(function(o){showWhen(U,U.pfCheck(pop,o[0],o[1]).parentNode,hist);});
      U.pfRange(pop,'Line width','lw',1,6);showWhen(U,pop.lastChild,hist);
      U.pfRange(pop,'Fill strength','fillA',0,80,' %');showWhen(U,pop.lastChild,hist);
      U.pfRange(pop,'Bar corner radius','bradius',0,12);showWhen(U,pop.lastChild,hist);
      U.pfRange(pop,'Most channels','maxCh',1,12,'');showWhen(U,pop.lastChild,function(e){return grShowNow(e)==='hist';});
      /* 1.41.0: a dashed limit line across the chart */
      var lim=function(e){var k=grShowNow(e);return (k==='hist'||k==='each'||k==='multi')&&['heatmap','ring','spark','mirror'].indexOf(e.cstyle)<0;};
      var lh=el('div','ph','Limit line');pop.appendChild(lh);showWhen(U,lh,lim);
      showWhen(U,pfText(U,pop,'At the value (blank = no line)','limV','80',20),lim);
      showWhen(U,pfText(U,pop,'Words on the line','limL','CPU limit',40),lim);
      showWhen(U,U.pfSeg(pop,'Colour',[['down','Red'],['warning','Yellow']],'limC').parentNode,lim);
      /* the bars */
      var bars=function(e){return e.kind==='bars';};
      showWhen(U,U.pfSeg(pop,'Direction',[['row','Rows'],['col','Columns']],'bdir').parentNode,bars);
      showWhen(U,U.pfSelect(pop,'Bar colours',[['status','By state'],['limits','By limits'],['cat','Colourful'],['one','One colour']],'bcolor').parentNode,function(e){return bars(e)&&e.bsrc!=='status';});
      var snow=function(e){return bars(e)&&e.bsrc==='sensors';};   /* 1.27.0: top-N bars */
      showWhen(U,U.pfSeg(pop,'Name each bar by',[['sensor','Sensor'],['device','Device'],['both','Both']],'blab').parentNode,snow);
      showWhen(U,U.pfSeg(pop,'Order',[['high','Highest first'],['low','Lowest first']],'bord').parentNode,snow);
      U.pfRange(pop,'Most bars shown','bmax',1,40,'');showWhen(U,pop.lastChild,function(e){return bars(e)&&e.bsrc!=='status';});
      showWhen(U,pfText(U,pop,'Only channels containing (comma separated)','chNames','Traffic'),function(e){return grShowNow(e)==='now';});
      /* which sensors, for the kinds that list the sensors below */
      var who=function(e){var k=grShowNow(e);return k==='multi'||k==='snow'||k==='status'||k==='each';};
      showWhen(U,pfText(U,pop,'Sensor name contains (comma separated; empty = all)','sname','Ping'),who);
      showWhen(U,pfText(U,pop,'Sensor tag (comma separated; empty = all)','stag','pingsensor'),who);
      showWhen(U,pfText(U,pop,'Channel (part of its name; empty = the main one)','mch','Ping Time',40),function(e){return grShowNow(e)==='multi';});
      U.pfRange(pop,'Most sensors shown','lmax',1,60,'');showWhen(U,pop.lastChild,function(e){var k=grShowNow(e);return k==='multi'||k==='each';});
    },'shotsw');
  }
  /* 3.7.0: Save for everyone writes the item's query for public links behind its settings (common/save.js, cfgTag), in place of the one before */
  var cfgTag0=cfgTag;
  cfgTag=function(c){return cfgTag0(c).replace(/data-c="[^"]*"/,function(m){return m.replace(/'/g,'%27');})+mstBars(eff(clean(c)),root.getAttribute('objectid'));};
  CFGRE=new RegExp(CFGRE.source+'(?:\\s*<template class=["\']mst-feed["\'][^>]*>[\\s\\S]*?<\\/template>)?','i');
