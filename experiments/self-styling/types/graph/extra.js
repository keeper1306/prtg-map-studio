  /* ---------- the graph's drawing code: a sensor's history is graphRuntime(root,C); "each sensor" is listRuntime(root,C,draw) with
     graphRuntime as its drawer; "all in one chart" is graphRuntime(root,C,multiSrc(root,C)). The bars are an ordinary runtime. ---------- */
  RT.__list=function(r,c){RT.listRuntime(r,c,RT.graphRuntime);};
  RT.__multi=function(r,c){RT.graphRuntime(r,c,EXP.multiSrc(r,c));};
  function jobsExtra(s,out){
    var c=/\n\s*var CFG=(\{.*\});\n/.exec(s), cfg;
    if(!c)return;
    try{cfg=JSON.parse(c[1]);}catch(e){return;}
    if(/\(function multiSrc\(/.test(s))out.push(['__multi',cfg]);
    else if(/\(function listRuntime\(/.test(s))out.push(['__list',cfg]);
    else if(/\(function graphRuntime\(/.test(s))out.push(['graphRuntime',cfg]);
  }
  /* PRTG's own title for "each sensor" ("Graphs of X (period)") needs PRTG's tags: here it is the object's name */
  function modelTweak(m){if(m.titleMode==='stock')m.titleMode='object';}
