/* Graph (Map Studio's own graph code, every kind it draws itself): a sensor's channels over time, its channels now (bars), and for
   a device, group or probe: each sensor's history, all in one chart, the sensors' current values (bars), how many are in each state.
   One file for all of them: it takes any object (no checkobjecttype), and the kind is a setting.
   Left out: PRTG's own graph picture ("draw: pic") and its toplists (undone on purpose in 1.8.5). PRTG's titles with period
   ("Graphs of X (Live data)") use PRTG tags, so the title here is the object's name, a text of its own, or none.
   (The hand-written graph of the first experiment is kept in types/graph-handmade-old, no longer built.) */
const K=require('../../tools/kitrun');
const k=K.make('graph',['GRPICK','GRSTYLES']);
const ids=l=>l.map(x=>x[0]);
module.exports={
  mstype:'graph', build:'buildGraph', blank:'blankGR', pfx:'msgr.', noun:'graph', title:'Graph',
  noLooks:['PRTG default'],
  expose:['GRSHOWS','GPERIODS','GRSTYLES','grPic','grStyleSvg','multiSrc'],
  extra:'extra.js',
  /* one file for every kind: no "sensor only" check, Map Studio's own drawing */
  defaults:function(m){m.check=false;m.draw='own';return m;},
  site:'sensor',   /* 2.22.0: follows the Site picker: the same sensor in the chosen site (common/site.js) */
  spec:{
    site:['bool',null,null,true],   /* 2.22.0: Follow the site picker */
    kind:['enum',['sensor','sensors','multi','bars']],
    bsrc:['enum',['status','channels','sensors']],
    period:['int',0,3],
    cstyle:['enum',ids(k.GRSTYLES)],
    dots:['bool'], lw:['int',1,6], fillA:['int',0,80], gridOn:['bool'], bradius:['int',0,12],
    legend:['bool'], axis:['bool'], maxCh:['int',1,12],
    bdir:['enum',ids(k.GRPICK.bdir)], bcolor:['enum',ids(k.GRPICK.bcolor)], bmax:['int',1,40], chNames:['text',80],
    blab:['enum',['sensor','device','both']], bord:['enum',['high','low']],
    sname:['text',80], stag:['text',80], mch:['text',40], lmax:['int',1,60],
    limV:['text',20], limL:['text',40], limC:['enum',['down','warning']]
  },
  /* what a graph script comes down to: its drawing functions and their settings */
  scriptKey:function(b){
    const fns=[...b.matchAll(/\(function (\w+)\(/g)].map(m=>m[1]).join(','), c=(/var CFG=(\{.*\});/.exec(b)||[])[1], x=(/var C=(\{w:\d+,h:\d+,tf:\d\});/.exec(b)||[])[1];
    if(!c&&!x)throw new Error('graph: a script without settings');
    return fns+'|'+(c||x);
  },
  variants:[
    {patch:{kind:'sensors',lmax:6,sname:'Ping'}},
    {patch:{kind:'multi',mch:'Ping Time',period:1,cstyle:'smooth'}},
    {patch:{kind:'bars',bsrc:'status',bdir:'col'}},
    {patch:{kind:'bars',bsrc:'channels',bcolor:'cat',chNames:'Traffic'}},
    {patch:{kind:'bars',bsrc:'sensors',bmax:12,stag:'ping'}},
    {patch:{cstyle:'heatmap',dots:true,lw:3,gridOn:false,legend:false}},
    {patch:{limV:'80',limL:'CPU limit',limC:'warning'}}
  ]
};
