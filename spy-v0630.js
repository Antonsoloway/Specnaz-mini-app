/* Member-only public observation viewer. Management lives in the admin agent. */
(() => {
 const root='https://royal-crm-miniapp-api.tropical-spoon.workers.dev';
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
 const clock=v=>v?new Date(v).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}):'Ещё нет';
 let game='rm',team=null,records=[],next=null,watches=[],message='',busy=false,generation=0,active=false,owner='',controller=null;
 const session=()=>window.RoyalAppV0600?.memberSession?.()||'';
 const member=()=>window.RoyalAppV0600?.isMember?.()===true;
 const current=(version,token)=>active&&generation===version&&session()===token&&member();
 function reset(){generation++;controller?.abort();controller=null;team=null;records=[];watches=[];next=null;message='';busy=false;}
 async function request(path,version,token,download=false){
  const c=new AbortController();controller=c;const timer=setTimeout(()=>c.abort(),60000);
  try{const r=await fetch(root+path,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:c.signal});
   if(!current(version,token))throw Error('STALE');
   if(!r.ok){if([401,403].includes(r.status)){reset();message='Доступ не подтверждён. Откройте приложение заново.';shell();}throw Error('REQUEST_FAILED');}
   const body=download?await r.blob():await r.json();if(!current(version,token))throw Error('STALE');return body;
  }finally{clearTimeout(timer);if(controller===c)controller=null;}
 }
 function shell(){
  if(!active)return;const host=document.getElementById('panel');if(!host)return;
  host.innerHTML='<section class="spy-screen"><button type="button" data-page="home" class="back-link">‹ На главную</button><h2>🕵️ Шпион</h2><p class="muted">Публичные отслеживания · просмотр снимков · RM/RK</p><nav aria-label="Игра">'+['rm','rk'].map(g=>'<button type="button" data-spy-game="'+g+'" aria-pressed="'+(game===g)+'">'+(g==='rm'?'Royal Match':'Royal Kingdom')+'</button>').join('')+'</nav><p role="status">'+esc(message||(busy?'Загружаем…':''))+'</p>'+(!team?'<button type="button" data-spy-action="refresh" '+(busy?'disabled':'')+'>Обновить</button><div class="spy-list">'+watches.map(w=>'<article><h3>'+esc(w.teamName)+'</h3><p>Интервал: '+esc(w.intervalMinutes)+' мин.</p><p>Последний снимок: '+esc(clock(w.lastSuccessAt))+' МСК</p>'+(w.lastError?'<p>'+esc(w.lastError)+'</p>':'')+'<button type="button" data-spy-team="'+esc(w.teamId)+'">Снимки</button></article>').join('')+(!busy&&!watches.length?'<p>Публичные отслеживания пока не включены.</p>':'')+'</div>':'<button type="button" data-spy-action="list">‹ К списку</button><h3>'+esc(team.teamName)+'</h3><p>Интервал: '+esc(team.intervalMinutes)+' мин.</p><button type="button" data-spy-action="download" '+(busy?'disabled':'')+'>Скачать файл снимков</button><div class="spy-snapshots">'+records.map(r=>'<details><summary>Снимок '+esc(clock(r.capturedAt))+' МСК · '+esc(r.team.members.length)+' игроков</summary><div class="spy-table"><table><thead><tr><th>Игрок</th><th>Уровень</th><th>'+(game==='rm'?'Короны':'Кубки')+'</th></tr></thead><tbody>'+r.team.members.slice().sort((a,b)=>(b.level||0)-(a.level||0)).map(m=>'<tr><td>'+esc(m.name)+'</td><td>'+esc(m.level??'—')+'</td><td>'+esc(m.score??'—')+'</td></tr>').join('')+'</tbody></table></div></details>').join('')+(!busy&&!records.length?'<p>Первый снимок ещё не получен.</p>':'')+'</div>'+(next?'<button type="button" data-spy-action="more" '+(busy?'disabled':'')+'>Показать ещё</button>':''))+'</section>';
 }
 async function load(action='list',id){
  const token=session();if(!member()||!token){reset();message='Войдите в приложение.';shell();return;}
  if(owner!==token){reset();owner=token;}
  const version=++generation;busy=true;message='';shell();
  try{
   const query=new URLSearchParams({game});
   if(action!=='list')query.set('teamId',id||team.teamId);
   if(action==='more'&&next)query.set('before',String(next));
   if(action==='download')query.set('download','1');
   const result=await request('/spy?'+query,version,token,action==='download');
   if(action==='download'){
    const blob=result;if(!current(version,token))return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='spy-'+game+'-'+team.teamId+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);message='Файл снимков скачан.';
   }else{
    const d=result;if(!current(version,token))return;if(!d.ok)throw Error('REQUEST_FAILED');
    if(action==='list'){team=null;records=[];next=null;watches=d.data.watches;}
    else{team=d.data.watch;records=action==='more'?records.concat(d.data.records):d.data.records;next=d.data.nextBefore;}
   }
  }catch(e){if(e.message==='STALE'||!active||session()!==token)return;if(e.message!=='REQUEST_FAILED'||!message)message='Не удалось загрузить отслеживания. Попробуйте ещё раз.';if(action!=='list'&&e.message==='REQUEST_FAILED'){team=null;records=[];next=null;watches=[];}}
  finally{if(active&&session()===token&&generation===version){busy=false;shell();}}
 }
 window.RoyalSpy={open(){reset();active=true;owner=session();shell();load();}};
 document.addEventListener('click',e=>{
  const page=e.target.closest('[data-page]');if(page&&page.dataset.page!=='spy'&&active){active=false;reset();}
  if(!active||busy)return;
  const tab=e.target.closest('[data-spy-game]'),item=e.target.closest('[data-spy-team]'),button=e.target.closest('[data-spy-action]');
  if(tab){e.preventDefault();game=tab.dataset.spyGame;team=null;records=[];watches=[];load();}
  else if(item){e.preventDefault();load('history',item.dataset.spyTeam);}
  else if(button){e.preventDefault();load(button.dataset.spyAction==='refresh'?'list':button.dataset.spyAction);}
 });
 document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden){if(session()!==owner||!member()){reset();owner=session();}load('list');}});
})();
