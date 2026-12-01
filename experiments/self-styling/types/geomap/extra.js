  /* ---------- the Geo map: the colours are one setting per state (c_up, c_warn, ...), and the card is the look's card ---------- */
  var GMS=EXP.GMSTATES;
  function gmState(id){var r=null;GMS.forEach(function(s){if(s.id===id)r=s;});return r;}
  /* the colour a state has now: its own when the colours are custom, else PRTG's (as Map Studio's gmColor) */
  function gmCol(e,id){var s=gmState(id);return (e.palette==='custom'&&e['c_'+id])||(s?s.col:'#888888');}
  function modelTweak(m,c){
    var cols={};
    GMS.forEach(function(s){cols[s.id]=c['c_'+s.id]||s.col;});
    m.cols=cols;
    m.look.card=!!c.card;
  }
