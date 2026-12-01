
buildPresets();
render();
/* 1.16.0: the page opens on the Map designer (the Object builder is the advanced way, one file per combination) */
if(window.DASHAPI&&DASHAPI.enter&&document.getElementById('mDash').style.display!=='none')DASHAPI.enter();