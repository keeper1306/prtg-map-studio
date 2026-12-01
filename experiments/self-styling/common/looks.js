  /* ---------- the Looks menu of the hand-written objects (Text, Shape, Map directory, Fence): Map Studio's 13 looks (LOOKS and
     LOOKNAMES, from types/looks13.json), shown as the other objects show them. Picking one clears the colours chosen one by one
     (clear); an object with no look chosen keeps the look it had before 1.19.0. ---------- */
  function looksMenu(U,clear,extra,pick){   /* pick(name): a type that must keep the look's colours in its settings sets them here */
    return U.menu(U.r1,'Looks',function(pop){
      var g=el('div','looks');pop.appendChild(g);
      LOOKNAMES.forEach(function(n){
        var L=LOOKS[n], b=el('button','lk'), bg=L.card?L.bg:'#F2F4F7', top=L.ts==='bar'?L.tbg:bg;
        b.type='button';b.setAttribute('data-v',n);
        b.innerHTML='<i style="background:'+bg+'"><b style="background:'+top+'"></b><u style="top:13px;background:'+L.line+'"></u>'+
          '<u style="top:19px;background:'+(L.accent||L.link)+';right:45%"></u></i><span>'+esc(n)+'</span>';
        b.addEventListener('click',function(){clear.forEach(function(k){delete U.d[k];});U.d.look=n;if(pick)pick(n);U.change();U.sync();});
        g.appendChild(b);
      });
      U.syncs.push(function(){var v=U.E().look;[].forEach.call(g.children,function(b){b.classList.toggle('on',b.getAttribute('data-v')===v);});});
      if(extra)extra(pop);
    },'wide');
  }
  function lookByName(n){return (n&&Object.prototype.hasOwnProperty.call(LOOKS,n))?LOOKS[n]:null;}
  /* black or white words on a colour */
  function inkOn(h){var n=parseInt(String(h||'#000000').slice(1),16);return ((n>>16&255)*0.299+(n>>8&255)*0.587+(n&255)*0.114)>150?'#1B1E24':'#FFFFFF';}
  function lookShadow(L){return L.shadow===true?'soft':(L.shadow||'none');}
  /* Fixed | Flexible for a yes/no setting (Text's Fit) */
  function fitSeg(U,key,tipFixed,tipFlex){
    var w=el('span','seg2');
    [[false,'Fixed',tipFixed],[true,'Flexible',tipFlex]].forEach(function(o){
      var b=el('button','t',esc(o[1]));b.type='button';b.title=o[2];
      b.addEventListener('click',function(){U.d[key]=o[0];U.change();U.sync();});
      U.syncs.push(function(){b.classList.toggle('on',!!U.E()[key]===o[0]);});
      w.appendChild(b);
    });
    U.r2.appendChild(w);return w;
  }
