  /* the legend's place is a class on the donut's body (lg-right, lg-below, lg-none) */
  function markupApply(m){
    var b=root.querySelector('.dbody');if(!b)return;
    var lg=(['right','below','none'].indexOf(m.legend)>-1)?m.legend:'right';
    ['right','below','none'].forEach(function(x){b.classList.toggle('lg-'+x,x===lg);});
  }
  /* 2.6.0: a flow sensor's top lists by name (PRTG's own three and the ones added on the sensor), read from PRTG's sensor overview
     (about 70 KB: only when the Top list menu opens, and not on a public link). In Map Studio's Map designer Map Studio reads them
     (ED.tops). cb gets [[number,name],...], or null when they could not be read */
  var TOPLS=null;
  function topLists(cb){
    var p=null, id;
    if(typeof ED==='object'&&ED)p=ED.tops?ED.tops():null;
    else if(TOPLS){cb(TOPLS);return;}
    else{
      id=root.getAttribute('objectid');
      if(/^\d+$/.test(id||'')&&!isPublic()&&window.fetch)p=fetch('/controls/sensoroverview.htm?id='+id,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}})
        .then(function(r){if(!r.ok)throw new Error('PRTG answered '+r.status);return r.text();}).then(topParse);
    }
    if(!p){cb(null);return;}
    p.then(function(l){if(!(typeof ED==='object'&&ED))TOPLS=l||[];cb(l||[]);},function(){cb(null);});
  }
  function topParse(t){
    var d=new DOMParser().parseFromString(t,'text/html'), out=[];
    [].forEach.call(d.querySelectorAll('.toplistsettings[data-subid]'),function(s){
      var n=s.getAttribute('data-subid'), z=s.querySelector('.zoom'), nm=z&&z.getAttribute('title');
      if(/^\d{1,2}$/.test(n)&&nm)out.push([parseInt(n,10),nm.replace(/[\u0000-\u001F<>\\"]/g,'').slice(0,40)]);
    });
    return out;
  }
