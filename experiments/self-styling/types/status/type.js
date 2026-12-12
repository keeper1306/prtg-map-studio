/* Status counts (the sensors under a group, device or probe, counted by state; since 1.26.0 also one tile per device or group).
   Options as in Map Studio's Tiles menu. */
module.exports={
  mstype:'status', build:'buildStatus', blank:'blankSC', pfx:'msst.', noun:'status card', title:'Status counts',
  noLooks:['PRTG default'],   /* as in Map Studio's Looks menu for status counts */
  extra:'extra.js',
  site:'drill',   /* 2.19.0: follows the Site picker; a click lists the sensors behind a number (common/site.js) */
  spec:{
    site:['bool',null,null,true],   /* 2.19.0: Follow the site picker */
    tiles:['list',['up','warning','down','ack','paused','unusual','unknown','total','pctup']],
    cap:['enum',['of','none']],
    quiet:['bool'],
    boxH:['enum',['','small','medium','large'],null,''],
    bstyle:['enum',['','line'],null,''],   /* 2.29.0: '' filled boxes, 'line' cards with a coloured top line */
    show:['enum',['counts','devices','groups']],
    order:['enum',['worst','name']],
    calm:['bool'],
    dtag:['text',80]   /* 3.4.0: count only the devices with these PRTG tags (space or comma separated) */
  }
};
