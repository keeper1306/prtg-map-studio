/* Tile (one sensor: what it reports, in the colour of its state). Options as in Map Studio's Tile menu and side panel.
   Camera (1.34.0): the address is kept in the item's HTML Before, readable by everyone who can see the map; the menu says so.
   The String tile reads the sensor's message from a hidden line the other kinds do not have; this file always carries it. */
module.exports={
  mstype:'tile', build:'buildTile', blank:'blankTL', pfx:'mstl.', noun:'tile', title:'Tile',
  noLooks:['PRTG default'],
  expose:['tKindSvg','TKINDS','camNorm','camBoxHtml'],
  extra:'extra.js',
  defaults:function(m){m.camMode='snap';m.camSec=5;m.camFit='cover';m.camRec=true;m.camClock=true;return m;},
  site:'sensor',   /* 2.22.0: follows the Site picker: the same sensor in the chosen site (common/site.js) */
  spec:{
    site:['bool',null,null,true],   /* 2.22.0: Follow the site picker */
    kind:['enum',['stat','string','bar','interface','chips','chipsfit','camera']],
    channel:['text',60],
    min:['text',20], max:['text',20], warn:['text',20], error:['text',20],
    cap:['text',20],
    tgt:['text',20], tgtGood:['enum',['high','low']], tgtNear:['text',20],
    strip:['text',80], okW:['text',80], infoW:['text',80], warnW:['text',80], errW:['text',80],
    hide:['text',120], only:['text',120],
    chipw:['int',60,400],
    cols:['text',4], ratio:['text',8],
    camUrl:['text',300], camMode:['enum',['snap','stream']], camSec:['int',1,3600], camFit:['enum',['cover','contain']],
    camRec:['bool'], camClock:['bool'], camGray:['bool'], camLabel:['text',60], lu:['bool']
  },
  tweakEvery:true,
  /* 1.41.0: and when the sensor was last checked, for the "Updated" badge */
  fileTweak:function(file){
    const at='<div class="tbody"></div>';
    if(file.indexOf(at)<0)throw new Error('tile: no .tbody in the file');
    let add='';
    if(!/class="tmsg"/.test(file))add+='\n    <div class="tmsg" style="display:none"><#objectstatus name="message" id="<@objectid>"></div>';
    add+='\n    <div class="tlu-lc" style="display:none"><#objectstatus name="lastcheck" id="<@objectid>"></div>';
    return file.replace(at,at+add);
  }
};
