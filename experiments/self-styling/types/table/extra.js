  /* PRTG refreshes the rows on its own: wrap the status words again, and where PRTG would not build the table again, hide again */
  function onMutate(){
    wrapStatus();
    if(dataOk===false)fallbackCss(eff(clean(R.open&&R.draft?R.draft:savedRaw())));
  }
  /* 3.6.0: Save for everyone writes the item's query for public links behind its settings (common/save.js, cfgTag), in place of the one before */
  var cfgTag0=cfgTag;
  cfgTag=function(c){c=clean(c);return cfgTag0(c).replace(/data-c="[^"]*"/,function(m){return m.replace(/'/g,'%27');})+mstFeed(c,root.getAttribute('objectid'),mapTags());};
  CFGRE=new RegExp(CFGRE.source+'(?:'+MSTFEEDRE.source+')?','i');
