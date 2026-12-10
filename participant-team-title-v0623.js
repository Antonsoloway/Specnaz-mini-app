/* Fit membership titles without changing CRM text, links or emblem ownership. */
(() => {
  'use strict';
  const selector='.membership-pill.team-link > span';
  const widths=new WeakMap();
  let queued=false;
  function fit(title){
    if(!title.isConnected)return;
    title.style.fontSize='';
    const width=title.clientWidth;
    if(!width)return;
    let size=parseFloat(getComputedStyle(title).fontSize);
    const fixed=[...title.querySelectorAll('img')].reduce((sum,image)=>{
      const style=getComputedStyle(image);
      return style.display==='none'?sum:sum+image.getBoundingClientRect().width+(parseFloat(style.marginLeft)||0)+(parseFloat(style.marginRight)||0);
    },0);
    for(let attempt=0;attempt<5&&title.scrollWidth>width;attempt++){
      size*=Math.max(1,width-fixed-1)/Math.max(1,title.scrollWidth-fixed);
      title.style.fontSize=size+'px';
    }
  }
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries){
      if(!target.isConnected){resize.unobserve(target);continue;}
      if(widths.get(target)===contentRect.width)continue;
      widths.set(target,contentRect.width);fit(target);
    }
  });
  function refresh(){
    queued=false;
    document.querySelectorAll(selector).forEach(title=>{fit(title);resize?.observe(title);});
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(refresh);}}
  const panel=document.getElementById('panel');
  if(panel)new MutationObserver(schedule).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['class','src','hidden']});
  for(const event of ['load','error'])document.addEventListener(event,e=>{if(e.target?.closest?.('.membership-pill.team-link'))schedule();},true);
  document.fonts?.ready?.then(schedule);
  document.fonts?.addEventListener?.('loadingdone',schedule);
  schedule();
})();
