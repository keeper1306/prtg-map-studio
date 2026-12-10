/* Status icon (Map Studio's own icons, drawn with CSS from PRTG's state class: no script needed to draw).
   Options as in Map Studio's Icon menu. PRTG's stock icons are left out (they are PRTG's own drawings). */
module.exports={
  mstype:'icon', build:'buildIcon', blank:'blankI', pfx:'msic.', noun:'icon', title:'Icon',
  noLooks:['PRTG default'],
  expose:['DPGROUPS','DEVPICS','dpArt'],
  site:'device',   /* 2.33.0: a Device picture with a tag shows the device with that PRTG tag in the chosen site (common/site.js) */
  spec:{
    style:['enum',['led','dot','glow','orb','ring','pulse','badge','glyph','tile','shield','square','diamond','hexagon','corner','rbar','sign',
      'bars','server','beacon','flag','traffic','tlout','tlh','ledstrip','sbar','heart','pill','device']],
    palette:['enum',['look','prtg']],
    text:['enum',['none','name','word','both']],
    npos:['enum',['side','below']],
    animate:['bool'],
    card:['bool'],
    /* 2.14.0: the Device picture style: which drawing, outline or two-tone, light or dark, and how it shows the status */
    site:['bool',null,null,true], stag:['text',40],   /* 2.33.0: the tag of the device to show in the chosen site; blank = always its own device */
    dp:['text',40], dpv:['enum',['two-tone','outline']], dpt:['enum',['auto','light','dark']], dpb:['enum',['badge','glow','both']]
  }
};
module.exports.extra='extra.js';
