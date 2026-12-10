/* Fence / line and Map directory (1.18.0): Map Studio's own shared files (map-studio-fence.htm, map-studio-map-directory.htm),
   built with the extension's own code, then given a gear. Their settings stay in their own tag in HTML Before (msf-cfg, msd-cfg),
   in the shape their drawing reads, so Map Studio's Map designer and the gear read and write the same thing.
   own(t) gives {name, file (the object file with its script taken out), cfgcls, pre (the code their head needs)}. */
const fs=require('fs'), path=require('path'), K=require('./kitrun'), {readText}=require('./lf');
const OBJ=path.join(__dirname,'..','..','..','extension','js','09-objects.js');
const SCRIPT=/\n<script>\n\(function\(\)\{\n  var root=document\.getElementById\("<@itemid>"\);\n  if\(!root\)return;\n[\s\S]*?\}\)\(\);\n<\/script>\n$/;
function fence(){
  const k=K.make('ind',['buildFence','fenceGenModel','fenceRuntime','fenceConfig','tEffLook']);
  const S=k.use(k.fenceGenModel()), file=k.buildFence(S,true), C=k.fenceConfig(S,k.tEffLook(S));
  if(!SCRIPT.test(file))throw new Error('fence: Map Studio’s file does not end with the script expected');
  return {name:'map-studio-fence.htm',cfgcls:'msf-cfg',file:file.replace(SCRIPT,'\n'),
    pre:'  var CFG0='+JSON.stringify(C)+';\n  '+k.fenceRuntime.toString()+'\n'};
}
/* the Map directory's code sits outside the region extract.js reads: its block (MD_FILE to buildMapDir) is copied as it is and run */
function mapdir(){
  const src=readText(OBJ), a=src.indexOf('  var MD_FILE='), b=src.indexOf('  var MDSAMPLE=',a);
  if(a<0||b<0)throw new Error('mapdir: the Map directory code was not found in 09-objects.js');
  const k=K.make('ind',['readableOn']), code=src.slice(a,b);
  const M=new Function('readableOn',code+'return {buildMapDir:buildMapDir,mdItemCfg:mdItemCfg,mdItemNew:mdItemNew,mdMarkup:mdMarkup,mdRuntime:mdRuntime,MDTHEMES:MDTHEMES,MDSTYLES:MDSTYLES};')(k.readableOn);
  const file=M.buildMapDir(), C=M.mdItemCfg(M.mdItemNew());
  if(!SCRIPT.test(file))throw new Error('mapdir: Map Studio’s file does not end with the script expected');
  return {name:'map-studio-map-directory.htm',cfgcls:'msd-cfg',file:file.replace(SCRIPT,'\n'),
    pre:'  var CFG0='+JSON.stringify(C)+';\n  var MDTHEMES='+JSON.stringify(M.MDTHEMES)+';\n  var MDSTYLES='+JSON.stringify(M.MDSTYLES)+';\n'+
      '  '+k.readableOn.toString()+'\n  '+M.mdMarkup.toString()+'\n  '+M.mdRuntime.toString()+'\n'};
}
module.exports={own:function(t){return t==='fence'?fence():mapdir();},types:['fence','mapdir']};
