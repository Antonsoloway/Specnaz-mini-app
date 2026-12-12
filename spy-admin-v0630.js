(() => {
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
 const endpoint='https://royal-crm-miniapp-api.tropical-spoon.workers.dev/admin-spy';
 let seq=0,cache=new Map();
 async function api(body){const token=window.RoyalAppV0600?.memberSession?.();if(!token||!window.RoyalAppV0600?.isChatAdmin?.())throw Error('Доступ администратора не подтверждён.');
  const cacheKey=token+':'+body.game;if(body.operation==='list'){const entry=cache.get(cacheKey);if(entry&&Date.now()-entry.at<10000)return entry.data;}else cache.clear();
  const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(token!==window.RoyalAppV0600?.memberSession?.())throw Error('Сессия изменилась.');if(!r.ok||!d.ok)throw Error(d.message||'Не удалось изменить публичное отслеживание.');if(body.operation==='list')cache.set(cacheKey,{at:Date.now(),data:d.data});return d.data;}
 function paint(host,watch){
  const {game,teamId}=host.dataset;host.innerHTML='<details><summary>Публичное отслеживание — «Шпион»</summary><p data-spy-admin-status>'+ (watch?'Включено · снимок: '+esc(watch.lastSuccessAt?new Date(watch.lastSuccessAt).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}):'ожидается'):'Не опубликовано')+'</p><label>Интервал публичных снимков, минуты<input type="number" min="1" max="10080" step="1" value="'+esc(watch?.intervalMinutes??60)+'" data-spy-public-interval></label><button type="button" data-spy-control="watch">'+(watch?'Сохранить публичный интервал':'Включить публичное отслеживание')+'</button>'+(watch?'<button type="button" data-spy-control="unwatch">Отключить публичное отслеживание</button>':'')+'<p class="muted">Публичные снимки собираются отдельно. Обычное отслеживание не меняется.</p></details>';
 }
 window.RoyalSpyAdmin={renderControls(game,teamId,teamName){const ticket=++seq;
  queueMicrotask(async()=>{const host=document.querySelector('[data-spy-admin-host]');if(!host||host.dataset.teamId!==teamId||host.dataset.game!==game||ticket!==seq)return;
   try{const d=await api({operation:'list',game});if(ticket===seq&&host.isConnected)paint(host,d.watches.find(w=>w.teamId===teamId));}
   catch{if(host.isConnected)host.innerHTML='<p>Публичные настройки не загрузились. <button type="button" data-spy-control="retry">Повторить</button></p>';}
  });
  return '<section data-spy-admin-host data-game="'+esc(game)+'" data-team-id="'+esc(teamId)+'" data-team-name="'+esc(teamName)+'"><p>Загружаем публичные настройки…</p></section>';
 }};
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-spy-control]');if(!button)return;e.preventDefault();e.stopPropagation();const host=button.closest('[data-spy-admin-host]');if(!host)return;
  const {game,teamId,teamName}=host.dataset;host.querySelectorAll('button,input').forEach(x=>x.disabled=true);
  try{
   const operation=button.dataset.spyControl;
   if(operation!=='retry'){const intervalMinutes=Number(host.querySelector('[data-spy-public-interval]')?.value||60);if(operation==='watch'&&(!Number.isInteger(intervalMinutes)||intervalMinutes<1||intervalMinutes>10080))throw Error('Интервал должен быть от 1 до 10080 минут.');await api({operation,game,teamId,...(operation==='watch'?{intervalMinutes,teamName}:{})});}
   const d=await api({operation:'list',game});if(host.isConnected)paint(host,d.watches.find(w=>w.teamId===teamId));
  }catch(err){let p=host.querySelector('[data-spy-admin-status]');if(!p){p=document.createElement('p');host.appendChild(p);}p.textContent=err.message;}
  finally{host.querySelectorAll('button,input').forEach(x=>x.disabled=false);}
 });
})();
