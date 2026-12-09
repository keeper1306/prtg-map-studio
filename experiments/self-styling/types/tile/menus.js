  /* the Tile menu: the kind as Map Studio's pictures, then what that kind needs (from Map Studio's side panel) */
  function typeMenus(U){
    U.menu(U.r1,'Tile',function(pop){
      U.pfCheck(pop,'Follow the site picker (the same sensor in the chosen site)','site');   /* 2.22.0 */
      pfPics(U,pop,'Kind',EXP.TKINDS,EXP.tKindSvg,'kind');
      function part(kinds){var w=el('div');pop.appendChild(w);showWhen(U,w,function(e){return kinds.indexOf(e.kind)>-1;});return w;}
      var a=part(['stat','bar']);
      pfText(U,a,'Channel (name or number; blank = the main channel)','channel','Traffic Total',60);
      var t=part(['stat']);   /* 1.27.0: the value against a target */
      pfText(U,t,'Target (blank = no target line)','tgt','99.9',20);
      U.pfSeg(t,'Better when the value is',[['high','Higher'],['low','Lower']],'tgtGood');
      pfText(U,t,'Yellow when this close to it (blank = no yellow)','tgtNear','',20);
      var b=part(['bar']);
      pfText(U,b,'Scale from','min','0',20);pfText(U,b,'to','max','automatic',20);
      pfText(U,b,'Warning from','warn','the channel’s limit',20);pfText(U,b,'Error from','error','the channel’s limit',20);
      var i=part(['interface']);
      pfText(U,i,'Link speed: in and out show their % of it (1 Gbit/s, or 100 for Mbit/s; blank = bars against the peak)','cap','1 Gbit/s',20);
      U.note(i,'PRTG does not tell objects how fast an interface is, so type it here.');
      var s=part(['string']);
      pfText(U,s,'Remove this text first','strip','^Status:\\s*',80);
      pfText(U,s,'Green when the message contains','okW','OK, Running',80);
      pfText(U,s,'Blue when it contains','infoW','Idle',80);
      pfText(U,s,'Amber when it contains','warnW','Slow',80);
      pfText(U,s,'Red when it contains','errW','Failed, Timeout',80);
      var c=part(['chips','chipsfit']);
      pfText(U,c,'Hide channels','hide','Downtime',120);
      pfText(U,c,'Show only these channels (blank = all)','only','',120);
      var cw=part(['chips']);U.pfRange(cw,'Chip width','chipw',60,400);
      var cf=part(['chipsfit']);pfText(U,cf,'Columns (blank = automatic)','cols','',4);pfText(U,cf,'Chip shape (wide : high)','ratio','2.4',8);
      var k=part(['camera']);k.style.maxWidth='482px';   /* 1.34.0: the camera, with the words of Map Studio's side panel (as wide as the pictures) */
      pfText(U,k,'Camera picture address','camUrl','https://camera/snapshot.jpg',300);
      U.note(k,'A web address that gives a picture (JPEG or PNG) or a picture stream (MJPEG). It is kept in the map, where every PRTG user who can see the map can read it: use one that needs no password. PRTG pages on https may block a camera on plain http.');
      U.pfSeg(k,'Picture',[['snap','A snapshot, refreshed'],['stream','A stream (MJPEG)']],'camMode');
      var ks=el('div');k.appendChild(ks);showWhen(U,ks,function(e){return e.camMode!=='stream';});   /* a stream refreshes itself */
      U.pfRange(ks,'Refresh every','camSec',1,60,' s');
      U.pfSeg(k,'Fit',[['cover','Fill the box (may crop)'],['contain','The whole picture']],'camFit');
      U.pfCheck(k,'REC mark','camRec');U.pfCheck(k,'Clock','camClock');U.pfCheck(k,'Night look (black and white)','camGray');
      pfText(U,k,'Label on the picture','camLabel','for example: PADDOCK 1',60);
      U.note(k,'Put it on the camera’s sensor in PRTG, for example a Ping or HTTP sensor: the frame takes its state’s colour, and while it is down the picture says NO SIGNAL.');
      var lu=part(['stat','string','bar','interface','chips','chipsfit']);U.pfCheck(lu,'Show when PRTG last checked it (\u201CUpdated 17 s ago\u201D)','lu');   /* 1.41.0 */
    },'shotsw');
  }
