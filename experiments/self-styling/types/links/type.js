/* Link style (restyles every line PRTG draws between the items of a map). Options as in Map Studio's Link style bar: the line look,
   shape, width, line, colour, ends and motion; since 1.24.0 also a text in the middle of each line (clicked on the map).
   As Map Studio's file: the item shows a small picture of the line only in PRTG's Map Designer, and nothing on the map itself.
   On the map its spot shows a thin dashed outline and the gear only while the mouse is over it, like the gear of the other objects. */
const fs=require('fs'), path=require('path');
const K=require('../../tools/kitrun');
const k=K.make('links',['LKTYPES','LKDASH','LKENDS']);
/* the Connector line looks (03-linkstyle.js, outside the builder code): the list, the drawer and the small pictures */
const LS=require('../../tools/lf').readText(path.join(__dirname,'..','..','..','..','extension','js','03-linkstyle.js'));
function part(re,what){const m=re.exec(LS);if(!m)throw new Error('links: '+what+' not found in 03-linkstyle.js');return m[0];}
const pre=[
  part(/^var LNLOOKS=.*$/m,'LNLOOKS'),
  part(/^function mkLook\(S\)\{[\s\S]*?\n\}$/m,'mkLook'),
  part(/^var LKTH=0;$/m,'LKTH'),
  part(/^function lookThumb\(look,W,H\)\{[\s\S]*?\n\}$/m,'lookThumb'),
  part(/^function lblThumb\(st\)\{[\s\S]*?\n\}$/m,'lblThumb')
].join('\n');
const LOOKIDS=(new Function(part(/^var LNLOOKS=.*$/m,'LNLOOKS')+';return LNLOOKS;'))().map(x=>x[0]);
const ids=l=>l.map(x=>x[0]);
module.exports={
  mstype:'links', build:'buildLinks', blank:'blankLK', pfx:'msls.', noun:'link style', title:'Link style',
  pre:pre,
  expose:['lkCfg','lkPic','lkAnimOk','lkLook','LKTYPES','LKDASH','LKENDS','LNLOOKS','lookThumb','lblThumb'],
  extra:'extra.js',
  spec:{
    lnlook:['enum',LOOKIDS],
    line:['enum',ids(k.LKTYPES)],
    dash:['enum',ids(k.LKDASH)],
    width:['int',1,16],
    opacity:['int',10,100],
    glow:['bool'], round:['bool'],
    colorMode:['enum',['status','custom']],
    color:['hex'],
    bend:['int',4,60], radius:['int',2,80],
    start:['enum',ids(k.LKENDS)], end:['enum',ids(k.LKENDS)],
    inset:['int',0,150],
    flow:['bool'],
    flowSec:['enum',['0.8','1.4','3']],
    calm:['bool'],
    wait:['int',1,10],
    /* 1.24.0: the text in the middle of each line: how it is shown, its size, and each line's own text (keyed "from_to" by the
       two items the line joins; cleaned by cleanSpec in extra.js) */
    lbl:['enum',['none','pill','solid','plain']],
    lsize:['int',8,30],
    texts:['texts',60]
  },
  /* Map Studio's file runs mlsRuntime(settings) with no root: compare files by those settings */
  scriptKey:function(b){const i=b.lastIndexOf(')({');if(i<0)throw new Error('links: no settings in the script');return b.slice(i+1).replace(/\}\)\(\);\s*$/,'').trim();},
  variants:[
    {patch:{line:'elbow',dash:'dashed',width:3,glow:false,round:false,start:'dot',end:'arrow',flow:true,flowSec:3}},
    {patch:{line:'relbow',radius:40,colorMode:'custom',color:'#00A3E0',opacity:70,wait:8,calm:true}},
    {patch:{line:'arc',dash:'dotted',flow:true,flowSec:0.8}}
  ],
  fileTweak:function(file){
    const m=/<style class="mss-css">[\s\S]*?<\/style>\n/.exec(file);
    if(!m)throw new Error('links: no style block');
    file=file.replace(m[0],'');
    const at='<#mapobject type="htmlbefore" subid="<@subid>">\n';
    if(file.indexOf(at)<0)throw new Error('links: no htmlbefore line');
    file=file.replace(at,at+m[0]);
    if(file.indexOf('<span>Drop anywhere on the map</span>')<0)throw new Error('links: chip text not found');
    file=file.replace('<span>Drop anywhere on the map</span>','<span>Link style: change it in View Map</span>');
    /* on the map: nothing to see; over its spot, a thin dashed outline and the gear */
    return file.replace(/\s*$/,'\n')+'<style>\n.mssk.map_links:hover,.mssk.map_links.mst-open{outline:1px dashed rgba(95,102,116,.55);outline-offset:-1px;border-radius:6px;}\n'+
      '#mapeditor .mssk.map_links:hover{outline:none;}\n</style>\n';
  }
};
