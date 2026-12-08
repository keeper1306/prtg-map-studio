  /* the graphs are asked again at the box's new size (signed in) once a resize has settled */
  if(window.ResizeObserver&&!(typeof ED==='object'&&ED)){
    var pW=0, pH=0;
    new ResizeObserver(function(){
      var w=root.clientWidth, h=root.clientHeight;if(!w||!h||(Math.abs(w-pW)<10&&Math.abs(h-pH)<10))return;pW=w;pH=h;
      if(LAST!==null){var c=eff(clean(LAST));graphsLater(c,colsOf(c));}
    }).observe(root);
  }
