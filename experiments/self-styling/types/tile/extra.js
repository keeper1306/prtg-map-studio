  /* ---------- 1.34.0: the Camera kind (the owner kept it when the Object builder tab went) ----------
     Map Studio's own camera tile draws a picture box where the other kinds draw their value. The file is the Stat tile's, so the
     box is put in here: after the value's place, which is hidden while the kind is Camera. Its drawing code (camRuntime, Map
     Studio's own) refreshes the picture with a timer; the timers of the last run are stopped before it runs again or the kind
     changes, so a camera left behind asks for no more pictures. The address is kept in the item's HTML Before, which every PRTG
     user who can see the map can read: the menu says so. */
  var CAMT=[];
  function camStop(){CAMT.forEach(function(t){clearInterval(t);});CAMT=[];}
  if(RT.camRuntime){
    var camRun=RT.camRuntime;
    RT.camRuntime=function(r,c){
      var si=window.setInterval;camStop();
      window.setInterval=function(){var t=si.apply(window,arguments);CAMT.push(t);return t;};
      try{camRun(r,c);}finally{window.setInterval=si;}
    };
  }
  function markupApply(m){
    var body=root.querySelector('.tbody'), cam=root.querySelector('.cam-box'), on=(m.kind==='camera'), K, sig, tmp, nb;
    if(body)body.style.display=on?'none':'';
    if(!on){camStop();if(cam)cam.parentNode.removeChild(cam);return;}
    if(!body)return;
    K=EXP.camNorm(m);sig=JSON.stringify(K);
    if(cam&&cam.getAttribute('data-k')===sig)return;
    camStop();
    tmp=document.createElement('div');tmp.innerHTML=EXP.camBoxHtml(K);nb=tmp.firstChild;nb.setAttribute('data-k',sig);
    if(cam)cam.parentNode.replaceChild(nb,cam);else body.parentNode.insertBefore(nb,body.nextSibling);
  }
