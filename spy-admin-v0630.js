(() => {
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
 const endpoint='https://royal-crm-miniapp-api.tropical-spoon.workers.dev/admin-spy';
 let seq=0,cache=new Map();
 async function api(body){const token=window.RoyalAppV0600?.memberSession?.();if(!token||!window.RoyalAppV0600?.isChatAdmin?.())throw Error('Доступ администратора не подтверждён.');
  const cacheKey=token+':'+body.game;if(body.operation==='list'){const entry=cache.get(cacheKey);if(entry&&Date.now()-entry.at<10000)return entry.data;}else cache.clear();
  const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(token!==window.RoyalAppV0600?.memberSession?.())throw Error('Сессия изменилась.');if(!r.ok||!d.ok)throw Error(d.message||'Не удалось изменить публичное отслеживание.');if(body.operation==='list')cache.set(cacheKey,{at:Date.now(),data:d.data});return d.data;}
 function expiryControls(watch){
  const indefinite=!!watch&&watch.durationHours==null;
  return '<label>Срок отслеживания, часы<input type="number" min="1" max="8760" step="1" value="'+esc(watch?.durationHours??80)+'" data-spy-public-duration '+(indefinite?'disabled':'')+'></label><label class="sosiska-expiry-toggle"><input type="checkbox" data-spy-public-indefinite '+(indefinite?'checked':'')+'> Бессрочное (до ручного отключения)</label>'+
    (watch?'<p class="muted">'+(watch.expiresAt?'Окончание: '+esc(new Date(watch.expiresAt).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}))+' МСК':'Срок: бессрочно')+(watch.effectiveExpiresAt&&watch.effectiveExpiresAt!==watch.expiresAt?'<br>Раньше завершит второй режим: '+esc(new Date(watch.effectiveExpiresAt).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}))+' МСК':'')+'</p>':'');
 }
 function paint(host,watch){
  const {game,teamId}=host.dataset;const open=host.querySelector('details')?.open;host.innerHTML='<details><summary>Публичное отслеживание — «Шпион»</summary><p data-spy-admin-status>'+ (watch?'Включено · снимок: '+esc(watch.lastSuccessAt?new Date(watch.lastSuccessAt).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}):'ожидается'):'Не опубликовано')+'</p><label>Интервал публичных снимков, минуты<input type="number" min="1" max="10080" step="1" value="'+esc(watch?.intervalMinutes??60)+'" data-spy-public-interval></label>'+expiryControls(watch)+'<button type="button" data-spy-control="watch">'+(watch?'Сохранить публичные настройки':'Включить публичное отслеживание')+'</button>'+(watch?'<button type="button" data-spy-control="unwatch">Остановить оба режима и удалить историю</button>':'')+'<p class="muted">По истечении срока или при ручном отключении любого режима оба отслеживания этой команды отключатся и вся история удалится.</p></details>';if(open)host.querySelector('details').open=true;
 }
 window.RoyalSpyAdmin={invalidate(){cache.clear();},renderControls(game,teamId,teamName){const ticket=++seq;
  queueMicrotask(async()=>{const host=document.querySelector('[data-spy-admin-host]');if(!host||host.dataset.teamId!==teamId||host.dataset.game!==game||ticket!==seq)return;
   try{const d=await api({operation:'list',game});if(ticket===seq&&host.isConnected)paint(host,d.watches.find(w=>w.teamId===teamId));}
   catch{if(host.isConnected)host.innerHTML='<p>Публичные настройки не загрузились. <button type="button" data-spy-control="retry">Повторить</button></p>';}
  });
  return '<section data-spy-admin-host data-game="'+esc(game)+'" data-team-id="'+esc(teamId)+'" data-team-name="'+esc(teamName)+'"><p>Загружаем публичные настройки…</p></section>';
 }};
 document.addEventListener('change',e=>{if(e.target?.matches?.('[data-spy-public-indefinite]')){const input=e.target.closest('[data-spy-admin-host]')?.querySelector('[data-spy-public-duration]');if(input)input.disabled=e.target.checked;}});
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-spy-control]');if(!button)return;e.preventDefault();e.stopPropagation();const host=button.closest('[data-spy-admin-host]');if(!host)return;
  const {game,teamId,teamName}=host.dataset;if(button.dataset.spyControl==='unwatch'&&!window.confirm('Остановить оба режима отслеживания этой команды и безвозвратно удалить всю их историю?'))return;host.querySelectorAll('button,input').forEach(x=>x.disabled=true);
  try{
   const operation=button.dataset.spyControl;
   if(operation!=='retry'){const intervalMinutes=Number(host.querySelector('[data-spy-public-interval]')?.value||60);if(operation==='watch'&&(!Number.isInteger(intervalMinutes)||intervalMinutes<1||intervalMinutes>10080))throw Error('Интервал должен быть от 1 до 10080 минут.');const durationHours=host.querySelector('[data-spy-public-indefinite]')?.checked?null:Number(host.querySelector('[data-spy-public-duration]')?.value);if(operation==='watch'&&durationHours!==null&&(!Number.isInteger(durationHours)||durationHours<1||durationHours>8760))throw Error('Срок должен быть от 1 до 8760 часов.');await api({operation,game,teamId,...(operation==='watch'?{intervalMinutes,teamName,durationHours}:{})});}
   if(operation==='unwatch'){if(host.isConnected)paint(host,null);window.dispatchEvent(new CustomEvent('royal:tracking-changed',{detail:{game,teamId,purged:true}}));return;}
   const d=await api({operation:'list',game});if(host.isConnected)paint(host,d.watches.find(w=>w.teamId===teamId));window.dispatchEvent(new CustomEvent('royal:tracking-changed'));
  }catch(err){let p=host.querySelector('[data-spy-admin-status]');if(!p){p=document.createElement('p');host.appendChild(p);}p.textContent=err.message;}
  finally{host.querySelectorAll('button,input').forEach(x=>x.disabled=false);const lifetime=host.querySelector('[data-spy-public-duration]');if(lifetime)lifetime.disabled=!!host.querySelector('[data-spy-public-indefinite]')?.checked;}
 });
})();
