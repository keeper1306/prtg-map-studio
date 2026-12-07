  /* ---------- the GIF bar, as every object's: Looks, Colors, Picture; below: corners ---------- */
  function vis(U,node,test){U.syncs.push(function(){node.style.display=test(U.E())?'':'none';});return node;}
  function kb(n){return Math.max(1,Math.round(n/1024));}
  function barMenus(U){
    var d=U.d, E=U.E, r1=U.r1, menu=U.menu, pf=U.pf, pfRange=U.pfRange, pfSeg=U.pfSeg, pfSelect=U.pfSelect, pfColor=U.pfColor, note=U.note;
    looksMenu(U,DETAILKEYS,function(pop){
      pfSelect(pop,'Shadow',SHADOWS,'shadow');
      pfRange(pop,'Border','bw',0,12);
    });
    menu(r1,'Colors',function(pop){
      /* 2.3.1: as the other objects' Colours menus: quick sets, then the parts */
      U.pfQuick(pop,[{name:'Look’s own'},{name:'See-through',see:1,fg:'#383B47',v:{fillA:0,bw:0}}],
        function(s){var e=E();return s.v?(e.fillA===0&&!(e.bw>0)):(d.fill==null&&d.fillA==null&&d.bcolor==null&&d.bw==null);},
        function(s){['fill','fillA','bcolor','bw'].forEach(function(k){delete d[k];});if(s.v)Object.keys(s.v).forEach(function(k){d[k]=s.v[k];});});
      pop.appendChild(el('div','ph','Fine-tune'));
      pfColor(pop,'Background',function(){return E().fill;},function(v){d.fill=v;if(!(E().fillA>0))d.fillA=100;},function(){delete d.fill;delete d.fillA;});
      pfRange(pop,'Background strength','fillA',0,100,' %');
      pfColor(pop,'Border',function(){return E().bcolor;},function(v){d.bcolor=v;if(!(E().bw>0))d.bw=1;},function(){delete d.bcolor;});
      note(pop,'Background strength 0 % is see-through. Picking a look again starts from its own colours.');
    },'wide');
    menu(r1,'Picture',function(pop){
      pfSeg(pop,'Where it comes from',SRCS,'src');
      /* a web address */
      var wu=pf(pop,'Web address of the GIF or picture'), iu=el('input','ps');iu.type='text';iu.maxLength=1000;iu.placeholder='https://...';wu.appendChild(iu);
      iu.addEventListener('change',function(){d.url=iu.value;d.src='url';U.change();U.sync();});
      U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==iu)iu.value=E().url||'';});
      vis(U,wu,function(e){return e.src!=='file';});
      var nu=el('div','note','Every screen that shows the map must be able to open this address. A picture copied into PRTG’s webroot\\images folder can be given as /images/ and its name.');
      pop.appendChild(nu);vis(U,nu,function(e){return e.src!=='file';});
      /* a file kept in the map */
      var wf=pf(pop,'File (GIF, PNG, JPEG or WebP, at most '+MAXKB+' KB)'), fb=el('button','t','Choose a file…'), fi=TOPDOC.createElement('input'), st=el('div','note');
      fb.type='button';fi.type='file';fi.accept='image/gif,image/png,image/jpeg,image/webp';fi.style.display='none';
      wf.appendChild(fb);wf.appendChild(fi);wf.appendChild(st);
      fb.addEventListener('click',function(){fi.value='';fi.click();});
      fi.addEventListener('change',function(){
        var f=fi.files&&fi.files[0], r;
        if(!f)return;
        if(!/^image\/(gif|png|jpeg|webp)$/.test(f.type)){st.textContent='That is not a GIF, PNG, JPEG or WebP picture.';return;}
        if(f.size>MAXKB*1024){st.textContent=f.name+' is '+kb(f.size)+' KB: too big to keep in the map (at most '+MAXKB+' KB). Make it smaller, or put it on a web address.';return;}
        r=new FileReader();
        r.onload=function(){var v=String(r.result||'');if(!DATARE.test(v)||v.length>MAXDATA){st.textContent='This file could not be read as a picture.';return;}d.data=v;d.fname=f.name.slice(0,80);d.src='file';U.change();U.sync();};
        r.onerror=function(){st.textContent='This file could not be read.';};
        r.readAsDataURL(f);
      });
      U.syncs.push(function(){var e=E();st.textContent=e.data?((e.fname||'A picture')+', '+kb(e.data.length*3/4)+' KB, is kept in the map.'):'No file chosen yet.';});
      vis(U,wf,function(e){return e.src==='file';});
      var nf=el('div','note','The file goes into the map item itself, so it shows on every screen without a web address. PRTG sends it again each time the map refreshes, so keep it small.');
      pop.appendChild(nf);vis(U,nf,function(e){return e.src==='file';});
      pop.appendChild(el('div','ph','Fit'));
      pfSeg(pop,'In the box',FITS,'fit');
      pfRange(pop,'Room round the picture','pad',0,40);
      var wa=pf(pop,'Description (shown under the mouse)'), ia=el('input','ps');ia.type='text';ia.maxLength=200;wa.appendChild(ia);
      ia.addEventListener('change',function(){d.alt=ia.value;U.change();U.sync();});
      U.syncs.push(function(){if(TOPDOC.activeElement!==U.host&&document.activeElement!==ia)ia.value=E().alt||'';});
    },'wide');
  }
  function barQuick(U){
    var r2=U.r2, numBox=U.numBox;
    numBox(r2,'Corners','radius',0,200);
  }
