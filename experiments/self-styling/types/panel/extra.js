  /* after a resize: Flexible sizes the words again, and the graphs are drawn (or asked, signed in) at the box's new size */
  if(window.ResizeObserver&&!(typeof ED==='object'&&ED)){
    var pW=0, pH=0;
    new ResizeObserver(function(){
      var w=root.clientWidth, h=root.clientHeight;if(!w||!h||(Math.abs(w-pW)<10&&Math.abs(h-pH)<10))return;pW=w;pH=h;
      if(LAST!==null)apply(LAST);
    }).observe(root);
  }
