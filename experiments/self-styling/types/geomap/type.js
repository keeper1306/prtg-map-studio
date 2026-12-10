/* Geo map (PRTG draws the map and its markers; Map Studio's file restyles the markers with CSS). Options as in Map Studio's Geo map
   bar and side panel: marker shape, size, icon and symbol, shadow, status colours, and the card around the map.
   Left out: how many locations the legend lists. It is a value inside PRTG's own tag, which only a new file can change. */
const fs=require('fs'), path=require('path');
const K=require('../../tools/kitrun');
const k=K.make('geomap',['GMSTATES','GMSYMS','GMSHAPES']);
const SRC=require('../../tools/lf').readText(path.join(__dirname,'..','..','..','..','extension','js','09-objects.js'));
/* the shape pictures of Map Studio's Geo map bar (outside the builder code, so read on its own) */
const pic=/\n  function gmShapeSvg\(id,col\)\{[\s\S]*?\n  \}\n/.exec(SRC);
if(!pic)throw new Error('geomap: gmShapeSvg not found in 09-objects.js');
const spec={
  shape:['enum',k.GMSHAPES.map(s=>s[0])],
  size:['int',50,200],
  icon:['enum',['device','status','symbol']],
  sym:['enum',k.GMSYMS.map(s=>s[0])],
  palette:['enum',['prtg','custom']],
  shadow:['bool'],
  card:['bool']
};
k.GMSTATES.forEach(s=>{spec['c_'+s.id]=['hex'];});
module.exports={
  mstype:'geomap', build:'buildGeoMap', blank:'blankGM', pfx:'msgm.', noun:'geo map', title:'Geo map',
  pre:pic[0].replace(/^\n/,''),
  expose:['GMSTATES','GMSYMS','GMSHAPES','blend','gmShapeSvg'],
  extra:'extra.js',
  spec:spec,
  variants:[
    {patch:{shape:'pin',icon:'symbol',sym:'cloud',palette:'custom',cols:{up:'#00A86B',warn:'#FFB000',down:'#D7263D',downack:'#E98A97',unusual:'#FF7F11',paused:'#3C6E9F',unknown:'#7A7A7A'}}},
    {patch:{shape:'pulse',icon:'status',shadow:false,size:150}},
    {patch:{shape:'pinfill',icon:'device',size:60}},
    {patch:{shape:'ring',icon:'status',look:{mode:'custom',card:true,cardBg:'#0F172A',radius:12,bw:2,border:'#38BDF8',shadow:'strong'}}}
  ],
  /* the marker CSS sits before the object in Map Studio's file; here it goes inside, where the on-map code finds it (PRTG draws it
     the same in either place) */
  fileTweak:function(file){
    const m=/<style class="mss-css">[\s\S]*?<\/style>\n/.exec(file);
    if(!m)throw new Error('geomap: no style block');
    file=file.replace(m[0],'');
    const at='<#mapobject type="htmlbefore" subid="<@subid>">\n';
    if(file.indexOf(at)<0)throw new Error('geomap: no htmlbefore line');
    return file.replace(at,at+m[0]);
  }
};
