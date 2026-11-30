/* Which of Map Studio's own object-file scripts would PRTG's Map Designer break? Its jQuery (htmlPrefilter) turns any
   "<name ... />" shape into "<name ...></name>", inside scripts too. Lists the shipped functions (those put into files with
   .toString()) whose text has that shape.   node tools/jqscan.js */
const fs=require('fs'), path=require('path'), X=require('./extract');
const JQ_TAG=/<(?!area|br|col|embed|hr|img|input|link|meta|param)(([\w:]+)[^>]*)\/>/gi;
const src=fs.readFileSync(path.join(__dirname,'..','..','..','extension','js','09-objects.js'),'utf8');
const shipped=new Set();let m;const re=/(\w+)\.toString\(\)/g;while((m=re.exec(src)))shipped.add(m[1]);
let n=0;
X.blocks.forEach(b=>{
  const name=b.names[0];if(!name||!shipped.has(name))return;
  const hits=[...b.text.matchAll(JQ_TAG)];
  if(hits.length){n++;console.log(name+' (line '+b.start+'): '+hits.length+' place(s); first: '+JSON.stringify(hits[0][0].slice(0,90)));}
});
console.log('shipped functions:',[...shipped].join(' '));
console.log(n?n+' shipped functions have the shape':'none has the shape');
