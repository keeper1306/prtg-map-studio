/* Donut (Map Studio's ring donut: the states of the sensors under an object). Options as in Map Studio's Donut menu. */
module.exports={
  mstype:'donut', build:'buildDonut', blank:'blankD', pfx:'msdn.', noun:'donut', title:'Donut',
  noLooks:['PRTG default'],   /* as in Map Studio's Looks menu for a ring donut */
  site:'drill',   /* 2.19.0: follows the Site picker; a click lists the sensors behind a number (common/site.js) */
  spec:{
    site:['bool',null,null,true],   /* 2.19.0: Follow the site picker */
    mode:['enum',['all','alarms']],
    legend:['enum',['right','below','none']],
    center:['enum',['total','percentup','none']],
    caption:['text',24],
    thick:['int',6,60],
    gap:['int',0,10],
    hideZero:['bool'],
    showCounts:['bool'],
    top:['int',0,99],   /* 2.6.0: a flow top list (PRTG's number of the list), 0 = the sensor states */
    topName:['text',40]
  },
  extra:'extra.js'
};
