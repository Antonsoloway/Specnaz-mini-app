/* Admin-only Royal Match module. Agent credentials stay in the Worker. */
(() => {
  const endpoint='https://royal-crm-miniapp-api.tropical-spoon.workers.dev/admin-agent';
  // Calendar expectations from the owner; native eventId remains the source of truth.
  const RM_FRIDAY=Date.UTC(2026,9,16,8),RM_WEEK=7*86400000;
  function eventWindow(value){
    const timestamp=typeof value==='number'?value:Date.parse(value);
    if(!Number.isFinite(timestamp))return null;
    const index=Math.floor((timestamp-RM_FRIDAY)/RM_WEEK),start=RM_FRIDAY+index*RM_WEEK,end=start+3*86400000;
    const kind=((index%2)+2)%2===0?'tournament':'battle';
    return {kind,phase:timestamp<end?kind:'chests',start,end,index};
  }
  window.RoyalMatchEventCycle={windowAt:eventWindow};
  let publicMode=false;
  let game='rm',ownerMetrics=false,featureSession='';
  const advanced=()=>ownerMetrics&&featureSession===session();
  let eventPlayerId=null,eventPlayerScope=null;
  let picker=null;
  let epoch=0,opened=false,busy=false,query='',candidates=[],offset=0,team=null,watches=[],watchesLoaded=false,watchDetailsEpoch=0,records=[],nextBefore=null,historyToken=null,notice='',analysis=null;
  let analysisMode=null,analysisEpoch=0,profileId=null,profileLoading=false,profileError='',profileReturnView='roster';
  let eventError='',profileFallback=null;
  let teamMetrics=new Set(['levels']);
  let folderState={revision:0,folders:[]},foldersLoaded=false,folderError='',folderOpen=null,folderDraft=null;
  let tournamentGroup=null,tournamentPlayers=null,tournamentTeamId=null,tournamentPeriod=null;
  let selectedHour=null,exportFrom='',exportTo='',exportReady=null;
  const profiles=new Map(),openSections=new Set();
  document.addEventListener('toggle',event=>{const key=event.target?.dataset?.sosiskaSection;if(key){if(event.target.open)openSections.add(key);else openSections.delete(key);}},true);
  const disclosure=(key,title,html,kind='')=>'<details class="sosiska-disclosure '+kind+'" data-sosiska-section="'+esc(key)+'"'+(openSections.has(key)?' open':'')+'><summary>'+esc(title)+'</summary>'+html+'</details>';
  const details=new Map(),timelines=new Map(),size=4;let pollTimer=null,expiryTimer=null,filters={},filterLoading=false,stopFilterLoading=false,searchWarnings=[],period=null,periodLoading=false,stopPeriod=false,teamView='period',selected=new Map(),comparison=null,playerId=null,metric='levels';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const teamName=(text,id,logo)=>game==='rk'?(window.RoyalKingdomEmblems?.name(text,id,logo)||esc(text)):(window.RoyalTeamEmblems?.name(text,id,logo)||esc(text));
  const emblemLogo=t=>t?.TeamLogo??t?.Logo??t?.teamLogo??t?.logo;
  const value=v=>v==null?'—':typeof v==='object'?'—':String(v);
  const when=v=>v?new Date(v).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}):'—';
  // Existing watches with no lifetime were explicitly grandfathered.
  function expiryControls(w){
    const indefinite=!!w&&w.durationHours==null;
    return '<label>Срок отслеживания, часы<input data-sosiska-duration type="number" min="1" max="8760" step="1" value="'+esc(w?.durationHours??80)+'" '+(busy||indefinite?'disabled':'')+'></label>'+
      '<label class="sosiska-expiry-toggle"><input type="checkbox" data-sosiska-indefinite '+(indefinite?'checked ':'')+(busy?'disabled':'')+'> Бессрочное (до ручного отключения)</label>'+
      (w?'<p class="muted">'+(w.expiresAt?'Окончание: '+esc(when(w.expiresAt))+' МСК':'Срок: бессрочно')+(w.effectiveExpiresAt&&w.effectiveExpiresAt!==w.expiresAt?'<br>Раньше завершит второй режим: '+esc(when(w.effectiveExpiresAt))+' МСК':'')+'</p>':'')+
      '<p class="muted">По истечении срока или при ручном отключении любого режима оба отслеживания команды отключатся и вся история удалится.</p>';
  }
  const role=(t,id)=>t.Leader===id?'Лидер':t.CoLeaders?.includes(id)?'Помощник':'Участник';
  const admin=()=>typeof authState!=='undefined'&&authState?.role?.isChatAdmin!==false&&!!(authState?.role?.isChatAdmin||authState?.role?.code==='admin'||authState?.permissions?.canManageAll);
  const canRead=()=>publicMode?window.RoyalAppV0600?.isMember?.()===true:admin();
  const publicBlocked=action=>['capture','watch','quick-watch','unwatch','bind','rk-battle'].includes(action)||action.startsWith('folder-');
  const session=()=>typeof sessionToken==='undefined'?'':sessionToken;
  function reset(){folderState={revision:0,folders:[]};foldersLoaded=false;folderError='';folderOpen=null;folderDraft=null;profileFallback=null;eventError='';ownerMetrics=false;featureSession='';metric='levels';eventPlayerId=null;eventPlayerScope=null;tournamentGroup=null;tournamentPlayers=null;tournamentTeamId=null;tournamentPeriod=null;openSections.clear();picker?.host.remove();picker=null;selectedHour=null;exportFrom=exportTo='';exportReady=null;profiles.clear();profileId=null;profileLoading=false;profileError='';profileReturnView='roster';chartModels.clear();chartRanges.clear();analysisMode=null;analysisEpoch++;selected.clear();comparison=null;playerId=null;clearTimeout(pollTimer);clearTimeout(expiryTimer);timelines.clear();epoch++;opened=false;busy=false;candidates=[];details.clear();team=null;records=[];watches=[];watchesLoaded=false;watchDetailsEpoch++;nextBefore=null;notice='';analysis=null;filters={};filterLoading=false;stopFilterLoading=true;searchWarnings=[];period=null;periodLoading=false;stopPeriod=true;}
  function decorate(){
    const grid=document.querySelector('.grid');if(!grid)return;
    for(const old of grid.querySelectorAll?.('[data-sosiska-open]')||[])if(!admin())old.remove();
    if(!admin())return;
    for(const g of ['rm','rk']){
      let b=grid.querySelector('[data-sosiska-open="'+g+'"]');
      if(!b){b=document.createElement('button');b.type='button';b.className='tile';
        b.dataset.sosiskaOpen=g;b.dataset.agentId=g==='rk'?'sosiska-rk':'sosiska';
        b.innerHTML='<span>🌭</span><b>Сосиска · '+g.toUpperCase()+'</b><small>'+ (g==='rk'?'Royal Kingdom':'Royal Match') +' · команды и слежение</small>';
        grid.appendChild(b);
      }
    }
    window.RoyalAgentStatus?.decorate?.();
  }
  async function api(operation,params={},e=epoch){
    const token=session();if(!token||!canRead())throw new Error('Откройте приложение заново.');
    const controller=new AbortController();let timer;
    const timeoutMs=['list','folders','folderSave','folderDelete'].includes(operation)?18000:['eventGroup','eventPlayers','tournamentGroup','tournamentPlayers'].includes(operation)?35000:125000;
    const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Object.assign(new Error('REQUEST_TIMEOUT'),{name:'AbortError'}));},timeoutMs);});
    try{const {r,data}=await Promise.race([(publicMode?window.RoyalSpyTransport.request(operation,{...params,...(!params.teamId&&!params.teamIds&&team?{teamId:team.TeamId}:{})},{game,token,signal:controller.signal}):(async()=>{const r=await fetch(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({operation,...(game==='rk'?{game:'rk'}:{}),...params}),signal:controller.signal});return {r,data:await r.json()};})()),deadline]);
      if(e!==epoch||session()!==token||!opened)throw Object.assign(new Error('STALE'),{stale:true});
      if(!r.ok||data.ok!==true){if(r.status===401||r.status===403||publicMode&&r.status===404){folderState={revision:0,folders:[]};foldersLoaded=false;folderOpen=null;folderDraft=null;details.clear();candidates=[];team=null;records=[];watches=[];watchesLoaded=false;watchDetailsEpoch++;analysis=null;tournamentGroup=null;tournamentPlayers=null;tournamentTeamId=null;timelines.clear();selected.clear();comparison=null;period=null;playerId=null;clearTimeout(pollTimer);}throw Object.assign(new Error(data.message||'Не удалось получить данные агента.'),{denied:r.status===401||r.status===403,limited:r.status===429});}ownerMetrics=data.capabilities?.ownerTeamMetrics===true;featureSession=token;if(!advanced()&&!['levels','crowns'].includes(metric))metric='levels';if(operation==='team'&&game==='rm')window.RoyalTeamEmblems?.remember(data.data?.TeamId,emblemLogo(data.data));return data.data;
    }catch(error){if(e!==epoch||session()!==token||!opened)throw Object.assign(new Error('STALE'),{stale:true});throw error;}finally{clearTimeout(timer);}
  }
  const currentEventKind=()=>game==='rk'?'battle':tournamentGroup?.kind||(eventWindow(Date.now())?.phase==='battle'?'battle':'tournament');
  const eventTitle=()=>currentEventKind()==='battle'?'Командная битва':'Командный турнир';
  const button=(action,label,attrs='')=>publicMode&&publicBlocked(action)?'':!advanced()&&(action.startsWith('tournament')||action.startsWith('event-player'))?'':`<button type="button" data-sosiska-action="${action}" ${attrs} ${busy?'disabled':''}>${label}</button>`;
  const labels={Level:'Уровень',Crown:game==='rk'?'Кубки':'Короны',HelpCount:'Помощь',Name:'Ник',MinLevel:'Уровень входа',MinCrown:(game==='rk'?'Кубки входа':'Короны входа'),Description:'Описание',TeamName:'Команда',Role:'Роль'};
  const fields=data=>'<dl>'+Object.entries(data??{}).filter(([k,v])=>labels[k]&&(advanced()||k!=='HelpCount')&&v!==null&&typeof v!=='object').map(([k,v])=>'<dt>'+esc(labels[k])+'</dt><dd>'+esc(value(v))+'</dd>').join('')+'</dl>';
  const sorted=members=>[...(members??[])].sort((a,b)=>(Number(b.Level??0)+Number(b.Crown??0))-(Number(a.Level??0)+Number(a.Crown??0))||Number(b.Level??0)-Number(a.Level??0)||String(a.UserId).localeCompare(String(b.UserId)));
  const rate=v=>v==null?'—':Number(v).toLocaleString('ru-RU',{maximumFractionDigits:2});
  const changeActivity=(m,field)=>Math.max(0,m.changes.find(c=>c.field===field)?.delta??0);
  const analysisError=code=>({ANALYSIS_BUSY:'Сейчас завершается предыдущий анализ. Его задача продолжится в фоне; повторите запуск после завершения.',ANALYSIS_KEYS_REJECTED:'Провайдер отклонил подключённые ключи. Требуется проверка ключей на сервере.',ANALYSIS_INPUT_TOO_LARGE:'Провайдер отклонил слишком большой запрос. Повторите запуск после обновления.',ANALYSIS_REQUEST_REJECTED:'Провайдер отклонил параметры запроса. Требуется проверка ответа на сервере.',ANALYSIS_PROVIDER_UNAVAILABLE:'Провайдер ИИ временно недоступен или исчерпан лимит запросов.',ANALYSIS_INCOMPLETE:'ИИ не закончил ответ. Запуск можно повторить.',ANALYSIS_HISTORY_INCOMPLETE:'В истории обнаружен пропуск. Анализ остановлен.',ANALYSIS_NOT_CONFIGURED:'Ключи ИИ не подключены.'}[code]||'Не удалось завершить анализ. История сохранена.');
  const colors=['#38bdf8','#fb923c','#a78bfa','#4ade80','#f472b6'];
  const unit=(which=metric)=>({levels:'уровней/ч',crowns:game==='rk'?'кубков/ч':'корон/ч',help:'помощи/ч',event:'очков события/ч'}[which]);
  function metricButtons(multiple=false){return (advanced()?['levels','crowns','help','event']:['levels','crowns']).map(k=>button('metric',((multiple?teamMetrics.has(k):metric===k)?'✓ ':'')+({levels:'Уровни',crowns:game==='rk'?'Кубки':'Короны',help:'Помощь',event:game==='rk'?'Битва':'Турнир / битва'}[k]),'data-metric="'+k+'"'+(multiple?' data-team-metric="true" aria-pressed="'+teamMetrics.has(k)+'"':''))).join('');}
  const metricColor=(which=metric)=>({levels:'#38bdf8',crowns:'#fbbf24',help:'#34d399',event:'#e879f9'}[which]);
  const clock=v=>new Date(v).toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
  const day=v=>new Date(v).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit'});
  let chartNumber=0;
  const chartModels=new Map(),chartRanges=new Map();
  function chart(lines,title,chartMetric=metric){
    const lineMetric=l=>l.metric||chartMetric;
    const valid=(p,k=chartMetric)=>p.hours>0&&Number.isFinite(p[k]);
    const chartMetrics=[...new Set(lines.map(lineMetric))],mixed=chartMetrics.length>1;
    const metricName=k=>({levels:'Уровни',crowns:game==='rk'?'Кубки':'Короны',help:'Помощь',event:'Очки события'}[k]);
    const lineSuffix=l=>mixed?' · '+metricName(lineMetric(l))+' ('+unit(lineMetric(l))+')':'';
    const all=lines.flatMap(l=>l.points.filter(p=>valid(p,lineMetric(l))).map(p=>({...p,chartValue:p[lineMetric(l)]})));if(!all.length)return '<p>Нет наблюдаемых интервалов для графика.</p>';
    const min=all.reduce((n,p)=>Math.min(n,Date.parse(p.from)),Infinity),maxTime=all.reduce((n,p)=>Math.max(n,Date.parse(p.to)),-Infinity),peak=all.reduce((n,p)=>Math.max(n,p.chartValue/p.hours),0),number=++chartNumber;
    const key=JSON.stringify([analysisMode,team?.TeamId,playerId,[...selected.keys()].sort(),title,chartMetrics,min,maxTime]);
    const view=chartRanges.get(key)||{min,max:maxTime,start:min,end:maxTime,minSpan:Math.max(1,all.reduce((n,p)=>Math.min(n,Date.parse(p.to)-Date.parse(p.from)),Infinity))};
    chartRanges.set(key,view);if(chartRanges.size>100)chartRanges.delete(chartRanges.keys().next().value);
    const chartUnit=chartMetrics.map(unit).join(' · '),singleColor=metricColor(chartMetric),selection={mode:false,start:null,end:null};
    const boundaries=[...new Set(all.flatMap(p=>[Date.parse(p.from),Date.parse(p.to)]))].sort((a,b)=>a-b);
    function svg(){
    const start=view.start,end=view.end;
    const visible=all.filter(p=>Date.parse(p.to)>start&&Date.parse(p.from)<end),visiblePeak=visible.reduce((v,p)=>Math.max(v,p.chartValue/p.hours),0);
    const scale=visiblePeak>0?10**Math.floor(Math.log10(visiblePeak)):1,max=Math.max(1,Math.ceil(visiblePeak/scale)*scale);
    const x=t=>48+296*((typeof t==='number'?t:Date.parse(t))-start)/Math.max(1,end-start),y=v=>230-194*v/max;
    const grid=Array.from({length:5},(_,i)=>{const v=max*i/4;return '<path d="M48 '+y(v)+'H344" stroke="#365064" stroke-dasharray="3 5"/><text x="40" y="'+(y(v)+5)+'" text-anchor="end" fill="#cbd5e1" font-size="15">'+esc(rate(v))+'</text>';}).join('');
    const axes=[0,.5,1].map(f=>{const t=new Date(start+(end-start)*f).toISOString(),px=48+296*f;return '<text x="'+px+'" y="257" text-anchor="'+(f===0?'start':f===1?'end':'middle')+'" fill="#f1f5f9" font-size="16">'+esc(clock(t))+'</text><text x="'+px+'" y="278" text-anchor="'+(f===0?'start':f===1?'end':'middle')+'" fill="#94a3b8" font-size="13">'+esc(day(t))+'</text>';}).join('');
    const paths=lines.map((l,i)=>{
      const color=mixed?metricColor(lineMetric(l)):lines.length===1?singleColor:colors[i%colors.length],points=l.points.filter(p=>valid(p,lineMetric(l))).filter(p=>Date.parse(p.to)>start&&Date.parse(p.from)<end),groups=[];let group=[];
      for(const p of points){if(group.length&&group.at(-1).to!==p.from){groups.push(group);group=[];}group.push(p);}if(group.length)groups.push(group);
      if(!points.length)return '';
      const gradient='sosiska-fill-'+number+'-'+i;
      return '<defs><linearGradient id="'+gradient+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+color+'" stop-opacity=".35"/><stop offset="100%" stop-color="'+color+'" stop-opacity=".02"/></linearGradient></defs>'+groups.map(g=>{
       let path='M'+x(Math.max(start,Date.parse(g[0].from))).toFixed(2)+' '+y(g[0][lineMetric(l)]/g[0].hours).toFixed(2);
       for(let j=0;j<g.length;j++){const p=g[j];if(j)path+='V'+y(p[lineMetric(l)]/p.hours).toFixed(2);path+='H'+x(Math.min(end,Date.parse(p.to))).toFixed(2);}
       const area=path+'V230H'+x(Math.max(start,Date.parse(g[0].from))).toFixed(2)+'Z';
       return '<path d="'+area+'" fill="url(#'+gradient+')"/><path d="'+path+'" stroke="'+color+'" stroke-width="3.5" stroke-linejoin="round" fill="none"><title>'+esc(l.name)+'</title></path>';
      }).join('')+'<circle cx="'+x(Math.min(end,Date.parse(points.at(-1).to))).toFixed(2)+'" cy="'+y(points.at(-1)[lineMetric(l)]/points.at(-1).hours).toFixed(2)+'" r="4" fill="'+color+'"/>';
    }).join('');
    return '<svg viewBox="0 0 360 295" role="img" aria-label="'+esc(title+' '+chartUnit)+'">'+grid+paths+(selection.start!==null?'<rect x="'+Math.max(48,x(selection.start))+'" y="36" width="'+Math.max(0,Math.min(344,x(selection.end))-Math.max(48,x(selection.start)))+'" height="194" fill="#facc15" fill-opacity=".18" stroke="#facc15" pointer-events="none"/>':'')+axes+'</svg>';
    }
    chartModels.set(String(number),{view,svg,lines,metric:chartMetric,selection,boundaries,coverage:new WeakMap()});
    const one=lines.length===1,latest=all.at(-1),hours=all.reduce((n,p)=>n+p.hours,0),average=all.reduce((n,p)=>n+p.chartValue,0)/hours;
    return '<figure class="sosiska-chart" data-chart-id="'+number+'" data-chart-metric="'+chartMetric+'" data-chart-metrics="'+chartMetrics.join(' ')+'"><figcaption>'+esc(title)+'<small>'+esc(chartUnit)+' · время МСК</small></figcaption>'+(one?'<div class="sosiska-chart-stats"><div><small>Последний интервал</small><b>'+rate(latest.chartValue/latest.hours)+'</b></div><div><small>В среднем</small><b>'+rate(average)+'</b></div><div><small>Пик</small><b>'+rate(peak)+'</b></div></div>':'')+'<div class="sosiska-chart-controls">'+[['in','+','Увеличить'],['out','−','Уменьшить'],['left','←','Ранее'],['right','→','Позже'],['reset','Вся история','Показать всю историю'],['select','Выделить период','Выделить период для подсчёта'],['clear-range','Сбросить выделение','Сбросить выделенный период']].map(([action,label,hint])=>'<button type="button" data-chart-action="'+action+'" aria-label="'+hint+'" title="'+hint+'">'+label+'</button>').join('')+'</div><div class="sosiska-chart-viewport" data-chart-viewport tabindex="0" role="group" aria-label="Масштаб и перемещение графика: плюс, минус, стрелки, Home">'+svg()+'</div><section class="sosiska-chart-range-summary" data-chart-range-summary aria-live="polite" hidden></section><section class="sosiska-chart-selection" data-chart-selection aria-live="polite" hidden></section><p class="sosiska-chart-range" data-chart-range>'+chartRangeLabel(view)+'</p><label class="sosiska-chart-scroll">Положение во всей истории<input type="range" data-chart-scroll min="0" max="1000" value="'+(view.max-view.min>view.end-view.start?Math.round(1000*(view.start-view.min)/(view.max-view.min-view.end+view.start)):0)+'" '+(view.end-view.start>=view.max-view.min?'disabled':'')+'></label><p class="sosiska-chart-hint">Нажмите на график — игроки за интервал. Два пальца — масштаб · один — перемещение. Кнопки + / − и стрелки делают то же.</p><div class="sosiska-chart-key">'+lines.map((l,i)=>'<span class="sosiska-legend" style="color:'+(mixed?metricColor(lineMetric(l)):one?metricColor(chartMetric):colors[i%colors.length])+'">● '+(l.teamId?teamName(l.name,l.teamId):esc(l.name))+esc(lineSuffix(l))+'</span>').join('')+'</div><details class="sosiska-chart-values"><summary>Значения по интервалам</summary>'+lines.map(l=>'<h4>'+(l.teamId?teamName(l.name,l.teamId):esc(l.name))+esc(lineSuffix(l))+'</h4><div class="sosiska-interval-values">'+l.points.filter(p=>valid(p,lineMetric(l))).map(p=>'<div><button type="button" data-chart-interval="'+esc(p.from)+'" data-chart-interval-metric="'+lineMetric(l)+'" data-chart-line="'+lines.indexOf(l)+'"><span>'+esc(day(p.from)+' '+clock(p.from)+' — '+day(p.to)+' '+clock(p.to))+'</span><b>'+rate(p[lineMetric(l)]/p.hours)+' '+esc(unit(lineMetric(l)))+'</b></button></div>').join('')+'</div>').join('')+'</details></figure>';
  }
  function intervalPlayers(players,point,which){
    return (players||[]).flatMap(player=>{
      const interval=player.series?.find(p=>p.from===point.from&&p.to===point.to);
      const gain=interval?.[which];
      return Number.isFinite(gain)&&gain>0?[{id:player.userId,name:player.name,gain}]:[];
    }).sort((a,b)=>b.gain-a.gain||String(a.id).localeCompare(String(b.id)));
  }
  function showChartIntervals(figure,model,chosen){
    if(!canRead()||!opened)return;
    const host=figure.querySelector('[data-chart-selection]');if(!host)return;
    const labels={levels:'Уровни',crowns:game==='rk'?'Кубки':'Короны',help:'Помощь',event:'Очки события'};
    host.hidden=false;
    host.innerHTML='<button type="button" data-chart-dismiss>Закрыть список</button>'+
      (chosen.length?chosen.map(({line,point})=>{
        const which=line.metric||model.metric,rows=intervalPlayers(line.players,point,which);
        return '<section data-selected-metric="'+which+'"><h4>'+esc(line.name)+'</h4><p>'+esc(when(point.from)+' — '+when(point.to))+' МСК</p>'+
          '<p>'+esc(labels[which])+' · прирост за интервал: <b>+'+rate(point[which])+'</b></p>'+
          (rows.length?'<ol class="sosiska-chart-player-list">'+rows.map(row=>'<li><span>'+button('chart-profile',esc(row.name),'data-chart-player="'+esc(row.id)+'" data-chart-player-line="'+model.lines.indexOf(line)+'"')+'</span><b>+'+rate(row.gain)+'</b></li>').join('')+'</ol>':'<p>Нет подтверждённого положительного прироста игроков за этот интервал.</p>')+
          (which==='event'?'<p class="muted">Командные и доступные личные очки могут отличаться: не все личные результаты присутствуют в снимках.</p>':'')+'</section>';
      }).join(''):'<p>В этой точке нет наблюдаемого интервала. Выберите участок с данными.</p>')+
      '<p class="muted">Игроки по убыванию прироста выбранного показателя. Данные между двумя снимками; точное время игры неизвестно. Сбросы, неизвестные значения и вступление не считаются приростом.</p>';
  }
  function selectChartAt(figure,model,viewport,clientX){
    const rect=(viewport.querySelector?.('svg')||viewport).getBoundingClientRect();
    const fraction=(clientX-rect.left-rect.width*48/360)/(rect.width*296/360);
    if(fraction<0||fraction>1)return;
    const time=model.view.start+fraction*(model.view.end-model.view.start);
    const chosen=model.lines.flatMap(line=>{
      const point=line.points.find(p=>p.hours>0&&Number.isFinite(p[line.metric||model.metric])&&Date.parse(p.from)<=time&&Date.parse(p.to)>=time);
      return point?[{line,point}]:[];
    });
    showChartIntervals(figure,model,chosen);
  }
  function selectChartRange(figure,model,a,b){
    const snap=t=>model.boundaries.reduce((best,x)=>Math.abs(x-t)<Math.abs(best-t)?x:best,model.boundaries[0]);
    let start=snap(Math.min(a,b)),end=snap(Math.max(a,b));
    if(start===end){
      const point=model.lines.flatMap(l=>l.points).find(p=>Date.parse(p.from)<=a&&Date.parse(p.to)>=a);
      if(point){start=Date.parse(point.from);end=Date.parse(point.to);}
    }
    model.selection.start=start;model.selection.end=end;paintChart(figure,model);
  }
  function chartTimeAt(model,viewport,x){
    const rect=(viewport.querySelector?.('svg')||viewport).getBoundingClientRect();
    return model.view.start+Math.max(0,Math.min(1,(x-rect.left-rect.width*48/360)/(rect.width*296/360)))*(model.view.end-model.view.start);
  }
  function paintRangeSummary(figure,model){
    const host=figure.querySelector('[data-chart-range-summary]');if(!host)return;
    const {selection,boundaries}=model;
    host.hidden=selection.start===null;
    const toggle=figure.querySelector('[data-chart-action="select"]');toggle?.setAttribute('aria-pressed',String(selection.mode));
    if(host.hidden)return;
    const names={levels:'Уровни',crowns:game==='rk'?'Кубки':'Короны',help:'Помощь',event:'Очки события'};
    const results='<h4>Итог за выделенный период</h4><p>'+esc(when(new Date(selection.start).toISOString())+' — '+when(new Date(selection.end).toISOString()))+' МСК</p>'+
      model.lines.filter((line,i,all)=>all.findIndex(l=>l.teamId===line.teamId&&l.points===line.points)===i).map(line=>{
        const points=line.points.filter(p=>Date.parse(p.from)>=selection.start&&Date.parse(p.to)<=selection.end);
        const keys=model.metric==='event'?['event']:['levels','crowns',...(advanced()?['help']:[])];
        let coverage=model.coverage.get(line);
        if(!coverage){
          coverage={levels:new Set(),crowns:new Set(),help:new Set()};
          for(const player of line.players||[])for(const point of player.series||[])for(const key of ['levels','crowns','help'])
            if(Number.isFinite(point[key])&&point[key]>=0)coverage[key].add(point.from+'|'+point.to);
          model.coverage.set(line,coverage);
        }

        return '<h5>'+esc(line.name)+'</h5>'+keys.map(k=>{
          const known=points.filter(p=>Number.isFinite(p[k])&&p[k]>=0&&(k==='event'||!line.players||coverage[k].has(p.from+'|'+p.to)));
          return '<p data-range-total="'+k+'">'+esc(names[k])+': <b>'+(known.length?'+'+rate(known.reduce((sum,p)=>sum+p[k],0)):'—')+'</b></p>';
        }).join('');
      }).join('')+
      '<p class="muted">Границы привязаны к снимкам. Суммируются только целые интервалы внутри выделения; пропуски не считаются нулём. Уровни и '+(game==='rk'?'кубки':'короны')+' показаны раздельно.</p>';
    if(!host.querySelector('[data-range-results]'))host.innerHTML='<div data-range-results></div>'+
      ['start','end'].map(bound=>'<label>'+(bound==='start'?'Начало периода':'Конец периода')+'<input type="range" data-chart-range-bound="'+bound+'" min="0" max="'+(boundaries.length-1)+'" step="1"></label>').join('');
    host.querySelector('[data-range-results]').innerHTML=results;
    for(const bound of ['start','end'])host.querySelector('[data-chart-range-bound="'+bound+'"]').value=boundaries.indexOf(selection[bound]);
  }
  function chartRangeLabel(v){return esc(when(new Date(v.start).toISOString())+' — '+when(new Date(v.end).toISOString()))+' МСК · ×'+rate((v.max-v.min)/(v.end-v.start));}
  function setChartWindow(v,start,span){
    span=Math.max(Math.min(v.minSpan,v.max-v.min),Math.min(v.max-v.min,span));
    v.start=Math.max(v.min,Math.min(v.max-span,start));v.end=v.start+span;
  }
  function zoomChart(v,factor,anchor=.5){
    anchor=Math.max(0,Math.min(1,anchor));const span=v.end-v.start,next=Math.max(Math.min(v.minSpan,v.max-v.min),Math.min(v.max-v.min,span/factor));
    setChartWindow(v,v.start+span*anchor-next*anchor,next);
  }
  function paintChart(figure,model){
    const {view}=model;figure.querySelector('[data-chart-viewport]').innerHTML=model.svg();
    figure.querySelector('[data-chart-range]').innerHTML=chartRangeLabel(view);
    const slider=figure.querySelector('[data-chart-scroll]'),room=view.max-view.min-(view.end-view.start);
    slider.disabled=room<=0;slider.value=room>0?Math.round(1000*(view.start-view.min)/room):0;
    paintRangeSummary(figure,model);
  }
  function chartTarget(target){const figure=target.closest?.('[data-chart-id]'),model=chartModels.get(figure?.dataset.chartId);return model?{figure,model}:null;}
  function chartAction(figure,model,action){
    const v=model.view,span=v.end-v.start;
    if(action==='select'){
      model.selection.mode=!model.selection.mode;
      if(model.selection.start===null)selectChartRange(figure,model,v.start,v.end);else paintChart(figure,model);
      return;
    }
    if(action==='clear-range'){Object.assign(model.selection,{mode:false,start:null,end:null});paintChart(figure,model);return;}

    if(action==='in'||action==='out')zoomChart(v,action==='in'?2:.5);
    if(action==='left'||action==='right')setChartWindow(v,v.start+span*(action==='left'?-.4:.4),span);
    if(action==='reset')setChartWindow(v,v.min,v.max-v.min);
    paintChart(figure,model);
  }

  window.addEventListener('input',event=>{
    const form=event.target.closest?.('[data-sosiska-folder-form]');if(!form||!folderDraft||busy)return;
    folderDraft={...folderDraft,name:form.elements.folderName.value,teamIds:[...form.querySelectorAll('[name="folderTeam"]:checked')].map(x=>x.value)};
  },true);
  window.addEventListener('submit',event=>{
    const form=event.target.closest?.('[data-sosiska-folder-form]');if(!form)return;
    event.preventDefault();event.stopImmediatePropagation();if(busy||!folderDraft)return;
    folderDraft={...folderDraft,name:form.elements.folderName.value,teamIds:[...form.querySelectorAll('[name="folderTeam"]:checked')].map(x=>x.value)};
    const draft=folderDraft;
    run(async e=>{
      folderState=await api('folderSave',{folderId:draft.id,name:draft.name,teamIds:draft.teamIds,revision:draft.revision},e);
      foldersLoaded=true;folderOpen=draft.id||folderState.folders.at(-1)?.id;folderDraft=null;notice='Папка сохранена.';
    });
  },true);

  document.addEventListener('change',event=>{
    if(event.target?.matches?.('[data-sosiska-indefinite]')){
      const input=event.target.closest('details')?.querySelector('[data-sosiska-duration]');
      if(input)input.disabled=event.target.checked;
    }
  });
  window.addEventListener('click',event=>{
    const interval=event.target.closest?.('[data-chart-interval]'),dismiss=event.target.closest?.('[data-chart-dismiss]');
    if(interval||dismiss){
      const target=chartTarget(interval||dismiss);if(!target)return;
      event.preventDefault();event.stopImmediatePropagation();
      if(dismiss){target.figure.querySelector('[data-chart-selection]').hidden=true;return;}
      const line=target.model.lines[Number(interval.dataset.chartLine)],point=line?.points.find(p=>p.from===interval.dataset.chartInterval);
      if(point)showChartIntervals(target.figure,target.model,[{line,point}]);return;
    }
    const control=event.target.closest?.('[data-chart-action]'),target=control&&chartTarget(control);if(!target)return;
    event.preventDefault();event.stopImmediatePropagation();chartAction(target.figure,target.model,control.dataset.chartAction);
  },true);
  document.addEventListener('input',event=>{
    if(event.target.matches?.('[data-chart-range-bound]')){
      const target=chartTarget(event.target);if(!target)return;
      const m=target.model,key=event.target.dataset.chartRangeBound;
      const value=m.boundaries[Number(event.target.value)];if(!Number.isFinite(value))return;
      selectChartRange(target.figure,m,key==='start'?value:m.selection.start,key==='end'?value:m.selection.end);return;
    }

    if(!event.target.matches?.('[data-chart-scroll]'))return;const target=chartTarget(event.target);if(!target)return;
    const v=target.model.view,span=v.end-v.start;setChartWindow(v,v.min+Number(event.target.value)/1000*(v.max-v.min-span),span);paintChart(target.figure,target.model);
  });
  document.addEventListener('keydown',event=>{
    if(!event.target.matches?.('[data-chart-viewport]'))return;
    const action={'+':'in','=':'in','-':'out',ArrowLeft:'left',ArrowRight:'right',Home:'reset'}[event.key],target=chartTarget(event.target);if(!action||!target)return;
    event.preventDefault();chartAction(target.figure,target.model,action);
  });
  let chartGesture=null;
  const gesturePoints=g=>[...g.pointers.values()];
  const gestureDistance=g=>{const p=gesturePoints(g);return Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y);};
  document.addEventListener('pointerdown',event=>{
    const viewport=event.target.closest?.('[data-chart-viewport]'),target=viewport&&chartTarget(viewport);if(!target||event.button>0)return;
    if(!chartGesture||chartGesture.viewport!==viewport)chartGesture={...target,viewport,pointers:new Map(),origin:{x:event.clientX,y:event.clientY},moved:false};
    const g=chartGesture;if(g.pointers.size){g.moved=true;g.multiple=true;}g.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});g.viewport.setPointerCapture?.(event.pointerId);event.preventDefault();
  });
  document.addEventListener('pointermove',event=>{
    const g=chartGesture;if(!g||!g.pointers.has(event.pointerId)||!g.viewport.isConnected)return;
    if(!g.moved&&Math.hypot(event.clientX-g.origin.x,event.clientY-g.origin.y)<8)return;
    g.moved=true;
    if(g.model.selection.mode&&!g.multiple&&g.pointers.size===1){
      selectChartRange(g.figure,g.model,chartTimeAt(g.model,g.viewport,g.origin.x),chartTimeAt(g.model,g.viewport,event.clientX));
      event.preventDefault();return;
    }
    const prev=g.pointers.get(event.pointerId),before=g.pointers.size===2?gestureDistance(g):0,p=gesturePoints(g),oldMid=p.reduce((n,p)=>n+p.x,0)/p.length;
    g.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});const rect=g.viewport.getBoundingClientRect(),width=rect.width*296/360,v=g.model.view;
    if(g.pointers.size===2&&before>0){const now=gesturePoints(g),mid=now.reduce((n,p)=>n+p.x,0)/now.length;zoomChart(v,gestureDistance(g)/before,(oldMid-rect.left-rect.width*48/360)/width);setChartWindow(v,v.start-(mid-oldMid)/width*(v.end-v.start),v.end-v.start);}
    else if(g.pointers.size===1)setChartWindow(v,v.start-(event.clientX-prev.x)/width*(v.end-v.start),v.end-v.start);
    event.preventDefault();paintChart(g.figure,g.model);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,event=>{
    const g=chartGesture;if(!g||!g.pointers.has(event.pointerId))return;
    if(type==='pointerup'&&!g.moved&&g.pointers.size===1){
      if(g.model.selection.mode){const time=chartTimeAt(g.model,g.viewport,event.clientX);selectChartRange(g.figure,g.model,time,time);}
      else selectChartAt(g.figure,g.model,g.viewport,event.clientX);
    }
    g.pointers.delete(event.pointerId);if(!g.pointers.size)chartGesture=null;
  });
  document.addEventListener('wheel',event=>{
    const viewport=event.target.closest?.('[data-chart-viewport]'),target=viewport&&chartTarget(viewport);if(!target)return;
    // Ctrl+wheel or trackpad pinch zooms; ordinary wheel retains page scrolling.
    if(!event.ctrlKey)return;event.preventDefault();const rect=viewport.getBoundingClientRect();zoomChart(target.model.view,Math.exp(-event.deltaY*.01),(event.clientX-rect.left-rect.width*48/360)/(rect.width*296/360));paintChart(target.figure,target.model);
  },{passive:false});
  function hourlyChart(bins){
   const max=Math.max(1,...bins.map(h=>h.rate??0));
   return '<div class="sosiska-hour-unit">'+esc(unit())+' · часы по МСК</div><div class="sosiska-hour-grid">'+bins.map(h=>{
    const strength=h.rate===null?0:Math.min(1,h.rate/max),background=h.rate===null?'#23313e':strength>.75?'#168d78':strength>.4?'#2168a3':strength>0?'#284d70':'#24374b';
    const time=String(h.hour).padStart(2,'0')+':00',number=h.rate===null?'—':rate(h.rate),hint=time+' · '+(h.rate===null?'нет наблюдений':number+' '+unit());
    return '<button type="button" data-sosiska-action="hour" data-hour="'+h.hour+'" aria-label="'+esc(hint)+'" title="'+esc(hint)+'" aria-pressed="'+(selectedHour===h.hour)+'" class="sosiska-hour-cell" style="background:'+background+'"><b>'+time+'</b><span>'+number+'</span></button>';
   }).join('')+'</div><p class="sosiska-hour-key">Зелёный — выше темп · синий — ниже. 0 — без прироста, — — нет наблюдений. Нажмите час для подробностей.</p>';
  }
  function charts(points,name){
   const scopes=[...(tournamentPeriod?.events?.values()||[])];
   const selectedMetrics=[...teamMetrics].filter(k=>advanced()||['levels','crowns'].includes(k));if(!selectedMetrics.length)selectedMetrics.push('levels');
   const regular=selectedMetrics.filter(k=>k!=='event');
   const sections=(regular.length?chart(regular.map(which=>({name,teamId:team?.TeamId,points,players:period?.players,metric:which})),'Активность во времени',regular[0]):'')+
      (selectedMetrics.includes('event')?(scopes.map(e=>({event:e,points:e.series.slice().sort((a,b)=>a.from.localeCompare(b.from))})).filter(e=>e.points.length)
        .map(e=>chart([{name,teamId:team?.TeamId,points:e.points,players:[...e.event.players.values()]}],(e.event.kind==='battle'?'Битва':'Турнир')+' · '+e.event.eventId+' · очки по снимкам','event')).join('')||'<p>Нет сопоставимых снимков соревнований.</p>'):'');
   return '<h3>Темп активности команды</h3>'+metricButtons(true)+sections+'<p class="muted">Прирост за интервал между снимками / длительность интервала. Сбросы счётчиков и вступление игроков не считаются прогрессом. График охватывает всю загруженную историю. Масштабируйте, чтобы рассмотреть отдельные интервалы.</p>';}
  function hourDetails(p){
   if(selectedHour===null)return '<p class="muted">Нажмите на час, чтобы посмотреть его по дням.</p>';
   const rows=SosiskaPeriod.hourlyDays(p.series,selectedHour,metric,period.from,period.to);
   return '<section class="sosiska-hour-days"><h4>'+String(selectedHour).padStart(2,'0')+':00–'+String((selectedHour+1)%24).padStart(2,'0')+':00 · по дням МСК</h4>'+button('hour-close','Закрыть подробности часа')+'<div class="sosiska-table-scroll"><table><thead><tr><th>Дата</th><th>Прирост ≈</th><th>Темп, '+esc(unit())+'</th><th>Наблюдение, мин</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.date.split('-').reverse().join('.'))+'</td><td>'+ (r.hours?rate(r.gain):'—')+'</td><td>'+rate(r.rate)+'</td><td>'+rate(r.hours*60)+'</td></tr>').join('')+'</tbody></table></div><p class="muted">Прирост распределён между снимками равномерно. — означает отсутствие наблюдений; 0 — наблюдения без прироста. Строка с неполным часом рассчитана по доступным минутам.</p></section>';
  }
  const mskDate=v=>new Date(Date.parse(v)+10800000).toISOString().slice(0,10);
  function exportView(){
   if(!exportFrom)exportFrom=period?.from?mskDate(period.from):mskDate(new Date().toISOString());
   if(!exportTo)exportTo=mskDate(new Date().toISOString());
   return '<details class="sosiska-export"'+(exportReady?' open':'')+'><summary>Сохранить историю команды в файл</summary><p>Выберите даты включительно · МСК. Файл JSON можно передать ИИ для анализа.</p><label>С даты<input type="date" data-export-date="from" value="'+esc(exportFrom)+'"></label><label>По дату<input type="date" data-export-date="to" value="'+esc(exportTo)+'"></label>'+button('export','Подготовить файл')+(exportReady?'<p>Файл готов. Ссылка действует 10 минут.</p>'+button('export-download','Скачать JSON'):'')+'</details>';
  }
  document.addEventListener('change',event=>{const kind=event.target.dataset?.exportDate;if(!kind)return;if(kind==='from')exportFrom=event.target.value;else exportTo=event.target.value;exportReady=null;});
  function playerView(){
   const p=period?.players.find(p=>p.userId===playerId);if(!p)return '';
   if(metric==='event'){
      return '<article class="sosiska-player-detail"><h3>'+esc(p.name)+' · очки соревнований</h3>'+
       button('player-close','Закрыть графики игрока')+metricButtons()+playerEventStats(p.userId,p.name)+'</article>';
   }
   const hoursKey={levels:'levelHours',crowns:'crownHours',help:'helpHours'}[metric];
   const bins=p.hourly.map(h=>({hour:h.hour,value:h[hoursKey]??h.hours,rate:(h[hoursKey]??h.hours)>0?h[metric]/(h[hoursKey]??h.hours):null})),peak=bins.filter(h=>h.rate!==null).sort((a,b)=>b.rate-a.rate)[0];
   return '<article class="sosiska-player-detail"><h3>'+esc(p.name)+' · активность</h3>'+button('player-close','Закрыть графики игрока')+metricButtons()+chart([{name:p.name,points:p.series,players:[p]}], 'Темп игрока')+
    '<h4>🏆 Турниры и битвы · '+esc(p.name)+'</h4>'+playerEventStats(p.userId,p.name)+
    '<h4>В какое время активнее · МСК</h4>'+hourlyChart(bins)+hourDetails(p)+'<p>'+(!peak||peak.rate===0?'Положительный прирост не наблюдался.':'Наибольший наблюдаемый темп: '+peak.hour+':00–'+((peak.hour+1)%24)+':00 · '+rate(peak.rate)+' '+unit())+'</p><p class="muted">Это оценка по снимкам: прирост равномерно распределён по охваченному интервалу. Точное время игры неизвестно. При редких снимках профиль менее точный. Короны не переводятся в пройденные уровни.</p></article>';
  }
  function playerEventStats(id,name,onlyScope=null){
    const events=[...(tournamentPeriod?.events?.entries()||[])].filter(([scope])=>!onlyScope||scope===onlyScope);
    const result=events.map(([scope,event])=>{
      const p=event.players?.get(id);
      if(!p)return '';
      const kind=event.kind==='battle'?'Битва':'Турнир';
      const interval=p.lastDelta===null?'—':'+'+profileNumber(p.lastDelta);
      const span=p.intervals?('+'+profileNumber(p.gain)):'—';
      const points=p.series?.slice().sort((a,b)=>a.from.localeCompare(b.from))||[];
      return '<section class="sosiska-event-player-detail"><h5>'+kind+' · '+esc(event.eventId)+'</h5>'+
        '<div class="sosiska-event-player-metrics"><div><small>Всего очков</small><b>'+esc(profileNumber(p.latestScore))+'</b></div>'+
        '<div><small>Последний снимок · Δ</small><b>'+esc(interval)+'</b></div>'+
        '<div><small>Прирост за период</small><b>'+esc(span)+'</b></div></div>'+
        (points.length?chart([{name,points,players:[p]}],'Прирост личных очков · '+kind,'event'):
        '<p class="muted">Для графика нужны два сопоставимых снимка этого соревнования.</p>')+
        '<p class="muted">Последнее наблюдение игрока: '+esc(when(p.lastObservedAt))+' МСК. '+(p.latestScore===null?'Личные очки неизвестны. ':'')+
        'Изменения считаются только внутри одного события и группы; точное время игры между снимками неизвестно.</p></section>';
    }).filter(Boolean);
    return result.join('')||'<p class="muted">Для этого игрока пока нет подтверждённых турнирных или боевых очков в снимках.</p>';
  }
  function comparisonView(){
   if(analysisMode!=='selected'||!selected.size)return '';
   return '<article><h3>Сравнение выбранных команд · '+selected.size+'/5</h3><p>'+[...selected].map(([id,n])=>teamName(n,id)).join(', ')+'</p>'+button('compare','Построить сравнение')+button('analysis-selected','ИИ-анализ выбранных команд')+button('clear-selection','Сбросить выбор')+(comparison?'<p>Общий период: '+esc(when(comparison.from))+' — '+esc(when(comparison.to))+' МСК</p>'+metricButtons()+chart(comparison.teams.map(t=>({name:t.teamName,teamId:t.teamId,points:t.series,players:t.players,period:t.period})), 'Темп команд')+comparison.teams.map(t=>'<div class="sosiska-player"><b>'+teamName(t.teamName,t.teamId)+'</b><p>Уровни: '+(t.hours?'+'+t.levels:'—')+' · '+rate(t.levelsPerHour)+'/ч<br>'+(game==='rk'?'Кубки':'Короны')+': '+(t.hours?'+'+t.crowns:'—')+' · '+rate(t.crownsPerHour)+'/ч'+(advanced()?'<br>Помощь: '+(t.hours?'+'+t.help:'—'):'')+'</p><p>Охват: '+rate(t.hours)+' ч · '+esc(when(t.from))+' — '+esc(when(t.to))+'</p></div>').join('')+'<p class="muted">Сравниваются только целые интервалы внутри общего периода; суммы и темп показаны раздельно. Границы снимков могут различаться. Нет интервалов — нет оценки. Интервалы, пересекающие границу общего периода, исключены; фактический охват указан у каждой команды.</p>':'')+'</article>';
  }
  function tournamentPeriodView(){
    if(!advanced())return '';
    if(!tournamentPeriod?.observations)return '';
    const t=tournamentPeriod;
    const scopes=[...t.events.values()].sort((a,b)=>Date.parse(b.lastObservedAt)-Date.parse(a.lastObservedAt));
    const scopedSummary=scopes.map(s=>'<p>'+esc(s.kind==='battle'?'Битва':'Турнир')+' '+esc(s.eventId)+
      ' · последнее наблюдение: '+esc(when(s.lastObservedAt))+' · очки '+esc(profileNumber(s.latestScore))+
      ' · подтверждённый прирост +'+esc(profileNumber(s.gain))+
      (s.windowEnd&&Date.now()>=s.windowEnd?' · конец по расписанию, последний известный результат (не официальный финал)':'')+'</p>').join('');
    const eventPlayers=scopes.map(event=>{
      const kind=event.kind==='battle'?'Битва':'Турнир';
      const scope=event.scope,rows=[...event.players.values()].sort((a,b)=>
        (b.latestScore??-1)-(a.latestScore??-1)||b.gain-a.gain||a.name.localeCompare(b.name));
      const table=rows.map((p,i)=>{
        const last=p.lastDelta===null?'—':'+'+profileNumber(p.lastDelta),span=p.intervals?'+'+profileNumber(p.gain):'—';
        const isSelected=eventPlayerId===p.userId&&eventPlayerScope===scope;
        return '<li class="sosiska-event-person-row"><button type="button" data-sosiska-action="event-player" data-event-user="'+esc(p.userId)+
          '" data-event-scope="'+esc(scope)+'" aria-expanded="'+isSelected+'" aria-label="Очки и график игрока '+esc(p.name)+'">'+
          '<span class="sosiska-event-person-name">'+(i+1)+'. '+esc(p.name)+'</span>'+
          '<span class="sosiska-event-person-values"><span><small>Всего</small><b>'+esc(profileNumber(p.latestScore))+'</b></span>'+
          '<span><small>Последний Δ</small><b>'+esc(last)+'</b></span>'+
          '<span><small>За период</small><b>'+esc(span)+'</b></span></span></button>'+
          (isSelected?'<div data-sosiska-event-person-detail>'+button('event-player-close','Закрыть данные игрока')+
            playerEventStats(p.userId,p.name,scope)+'</div>':'')+'</li>';
      }).join('');
      return '<section class="sosiska-event-scope"><h5>'+kind+' · '+esc(event.eventId)+'</h5>'+
        '<p>Командные очки: <b>'+esc(profileNumber(event.latestScore))+'</b> · прирост за доступный период <b>+'+esc(profileNumber(event.gain))+'</b> · интервалов: '+esc(event.intervals)+'</p>'+
        (rows.length?disclosure('event-roster:'+period.teamId+':'+scope,'Личные очки · '+rows.length+' игроков',
          '<p class="muted">Нажмите игрока для личной динамики. «Всего» — последние известные очки, Δ — разница последнего снимка, «За период» — сумма проверенных приростов без смены события.</p>'+
          '<ol class="sosiska-event-person-list">'+table+'</ol>'):'<p>Личные очки в снимках недоступны.</p>')+
        '</section>';
    }).join('');
    return '<section class="sosiska-tournament-period"><h4>'+(game==='rk'?'⚔️ Боевые очки по снимкам':'🏆 Турнирные очки по снимкам')+'</h4>'+
      '<p>Последние полученные командные очки '+(game==='rk'?'битвы':'турнира')+': <b>'+esc(profileNumber(t.latestTeamScore))+'</b></p>'+
      '<p>Наблюдаемый прирост команды: <b>'+(t.verifiedTeamIntervals?'+'+esc(profileNumber(t.teamGain)):'—')+'</b> · сопоставимых интервалов: '+esc(t.verifiedTeamIntervals)+'</p>'+
      scopedSummary+'<p class="muted">Суммируются только приросты между соседними снимками внутри одного события и группы. Недоступные очки, сбросы и смена события не учитываются. Пропущенные интервалы: '+esc(t.excludedIntervals)+'. Это не официальный полный итог турнира.</p>'+
      eventPlayers+
      '</section>';
  }
  function eventPlayerTeaser(id,name){
    if(!advanced())return '';
    const event=[...(tournamentPeriod?.events?.values()||[])].find(e=>e.players.has(id));
    if(!event)return '';
    const member=event.players.get(id);
    const scope=event.scope,opened=eventPlayerId===id&&eventPlayerScope===scope;
    return '<div class="sosiska-event-teaser"><p>🏆 '+(event.kind==='battle'?'Битва':'Турнир')+
      ' · всего <b>'+esc(profileNumber(member.latestScore))+'</b> · последний Δ <b>'+
      (member.lastDelta===null?'—':'+'+esc(profileNumber(member.lastDelta)))+'</b> · за период <b>'+
      (member.intervals?'+'+esc(profileNumber(member.gain)):'—')+'</b></p>'+
      button('event-player','Очки соревнования и график','data-event-user="'+esc(id)+'" data-event-scope="'+esc(scope)+'"')+
      (opened?'<div data-sosiska-event-person-detail>'+button('event-player-close','Закрыть данные игрока')+
        playerEventStats(id,name,scope)+'</div>':'')+'</div>';
  }
  function periodView(){
    if(!period)return '';
    const cycle=game==='rk'?null:eventWindow(Date.now()),label=cycle?.phase==='tournament'?'Турнир':cycle?.phase==='battle'?'Битва':'Промежуток сундуков';
    const boundary=cycle?.phase==='chests'?cycle.start+RM_WEEK:cycle?.end;
    return '<article>'+(advanced()?'<p class="muted">'+(game==='rk'?'Цикл RK определяется данными игрового сервера; расписание RM к нему не применяется.':'Цикл RM по Москве: '+label+'. Ближайшая граница '+esc(when(boundary))+' МСК. Конец сундуков определяется игрой, не календарём.')+'</p>':'')+'<h3>Весь период наблюдения</h3><p>'+esc(when(period.from))+' — '+esc(when(period.to))+' МСК · снимков: '+period.snapshotCount+'</p>'+
      (!period.complete?'<p>История загружена не полностью. Это промежуточные показатели; повторите загрузку.</p>':'')+
      (period.snapshotCount<2?'<p>Для расчёта скорости нужен хотя бы второй снимок.</p>':'')+
      '<p class="muted">'+(game==='rk'?'Уровни и кубки — отдельные счётчики RK. Скорость считается между снимками; игра между снимками не наблюдается.':'Уровни/час — прирост обычного уровня за наблюдаемые интервалы. Короны/час — отдельный счётчик, не число пройденных раундов лиги. Отсутствие роста уровня в лиге не означает, что игрок не играет.')+'</p>'+
      charts(period.series,period.teamName)+tournamentPeriodView()+disclosure('period-players:'+period.teamId,'Состав и активность · '+period.players.length+' игроков','<p class="muted">Сначала наибольший суммарный прирост за весь период: '+(game==='rk'?'уровни + кубки':'уровни + короны')+'. Значения показаны раздельно.</p>'+[...period.players].sort((a,b)=>((b.levelGain??0)+(b.crownGain??0))-((a.levelGain??0)+(a.crownGain??0))||(b.levelGain??0)-(a.levelGain??0)||(b.crownGain??0)-(a.crownGain??0)||String(a.userId).localeCompare(String(b.userId))).map(m=>'<div class="sosiska-player'+(!memberNow(m.userId)?' is-left':m.joined>0?' is-new':'')+'">'+button('player-profile','<h4>'+esc(m.name)+(!memberNow(m.userId)?' · выбыл':m.joined>0?(m.left>0?' · вернулся':' · новенький'):'')+'</h4>','data-player-id="'+esc(m.userId)+'" class="sosiska-membership-player-link"')+
       button('player','Графики активности', 'data-player-id="'+esc(m.userId)+'"')+'<p>Уровни: +'+esc(m.levelGain)+' · '+rate(m.levelsPerHour)+' / час<br>'+(game==='rk'?'Кубки':'Короны')+': +'+esc(m.crownGain)+' · '+rate(m.crownsPerHour)+' / час'+(advanced()?'<br>Помощь: +'+esc(m.helpGain):'')+'</p>'+
       eventPlayerTeaser(m.userId,m.name)+
       '<p class="muted">Наблюдался в составе: '+rate(m.observedHours)+' ч · вступлений: '+m.joined+' · выходов: '+m.left+(m.crownResets?' · сбросов '+(game==='rk'?'кубков':'корон')+': '+m.crownResets:'')+(m.levelResets?' · уменьшений уровня: '+m.levelResets:'')+'</p>'+(m.userId===playerId?playerView():'')+'</div>').join(''),'sosiska-period-roster')+'</article>';
  }


  const numericFilters=['scoreMin','membersMin','membersMax','entryLevelMin','entryLevelMax','entryCrownMin','entryCrownMax'];
  function parseFilters(data){
    const f={leader:String(data.get('leader')??'').trim(),type:String(data.get('type')??'')};
    if(f.leader.length>160||!['','open','closed'].includes(f.type))throw new Error('Проверьте ник лидера и тип команды.');
    for(const key of numericFilters){
      const text=String(data.get(key)??'').trim();if(!text)continue;
      if(!/^\d+$/.test(text)||!Number.isSafeInteger(Number(text)))throw new Error('Фильтры должны содержать целые неотрицательные числа.');
      f[key]=Number(text);
    }
    for(const [min,max] of [['membersMin','membersMax'],['entryLevelMin','entryLevelMax'],['entryCrownMin','entryCrownMax']]){
      if(f[min]!==undefined&&f[max]!==undefined&&f[min]>f[max])throw new Error('Значение «от» не должно превышать «до».');
    }
    if((f.membersMin??0)>50||(f.membersMax??0)>50)throw new Error('В команде может быть от 0 до 50 участников.');
    return f;
  }
  const hasFilters=f=>Boolean(f.leader||f.type||numericFilters.some(k=>f[k]!==undefined));
  function teamFilterFields(t){
    if(!t)return {};
    const members=Array.isArray(t.Members)?t.Members:null;let score=game==='rk'&&Number.isSafeInteger(t.Score)?t.Score:null;
    if(members?.every(m=>Number.isSafeInteger(m.Level)&&m.Level>=0&&Number.isSafeInteger(m.Crown)&&m.Crown>=0)){
      const sum=members.reduce((n,m)=>n+m.Level+m.Crown,0);if(Number.isSafeInteger(sum)&&game==='rm')score=sum;
    }
    return {score,leader:members?.find(m=>m.UserId===t.Leader)?.Name??null,members:members?.length??null,
      entryLevel:Number.isSafeInteger(t.MinLevel)&&t.MinLevel>=0?t.MinLevel:null,
      entryCrown:Number.isSafeInteger(t.MinCrown)&&t.MinCrown>=0?t.MinCrown:null,type:typeof t.Type==='boolean'?(t.Type?'open':'closed'):null};
  }
  function matchesFilters(t,f){
    const v=teamFilterFields(t);
    if(f.scoreMin!==undefined&&(v.score==null||v.score<f.scoreMin))return false;
    if(f.leader&&(!v.leader||!String(v.leader).normalize('NFKC').toLowerCase().includes(f.leader.normalize('NFKC').toLowerCase())))return false;
    if(f.type&&v.type!==f.type)return false;
    for(const key of ['members','entryLevel','entryCrown']){
      if(f[key+'Min']!==undefined&&(v[key]==null||v[key]<f[key+'Min']))return false;
      if(f[key+'Max']!==undefined&&(v[key]==null||v[key]>f[key+'Max']))return false;
    }
    return true;
  }
  const visibleCandidates=()=>hasFilters(filters)?candidates.filter(c=>matchesFilters(details.get(c.teamId),filters)):candidates;
  function filterForm(){
    const input=(name,label,max='')=>'<label>'+label+'<input name="'+name+'" type="number" min="0" '+max+' step="1" value="'+esc(filters[name]??'')+'" '+(busy?'disabled':'')+'></label>';
    return '<details class="sosiska-search-filters" open><summary>Уточнить найденные команды</summary><form data-sosiska-filters>'+
      input('scoreMin',game==='rk'?'Очки команды от':'Командные очки от')+
      '<label>Ник лидера содержит<input name="leader" maxlength="160" value="'+esc(filters.leader??'')+'" placeholder="Полный ник или его часть" '+(busy?'disabled':'')+'></label>'+
      '<label>Тип команды<select name="type" '+(busy?'disabled':'')+'><option value="">Любая</option><option value="open" '+(filters.type==='open'?'selected':'')+'>Открытая</option><option value="closed" '+(filters.type==='closed'?'selected':'')+'>Закрытая</option></select></label>'+
      '<fieldset><legend>Участников</legend>'+input('membersMin','От','max="50"')+input('membersMax','До','max="50"')+'</fieldset>'+
      '<fieldset><legend>Уровень для входа</legend>'+input('entryLevelMin','От')+input('entryLevelMax','До')+'</fieldset>'+
      '<fieldset><legend>'+(game==='rk'?'Кубки':'Короны')+' для входа</legend>'+input('entryCrownMin','От')+input('entryCrownMax','До')+'</fieldset>'+
      '<div class="sosiska-filter-actions"><button '+(busy?'disabled':'')+'>Применить фильтры</button>'+button('clear-filters','Сбросить')+'</div>'+
      '</form><p class="muted">'+(game==='rk'?'Очки RK берутся из поля сервера игры; неизвестные показатели не рассчитываются.':'Очки — сумма уровней и корон всех участников.')+' Фильтры уточняют найденные команды; игровые ограничения поиска сохраняются.</p></details>';
  }
  function results(){
    if(!candidates.length)return '';
    const visible=visibleCandidates(),unknown=candidates.filter(c=>!details.has(c.teamId)).length;offset=Math.max(0,Math.min(offset,Math.max(0,Math.floor((visible.length-1)/size)*size)));
    return (searchWarnings.length?'<p class="muted">'+esc(searchWarnings.join(' '))+'</p>':'')+filterForm()+'<h3>Показано: '+visible.length+' из '+candidates.length+'</h3>'+
      (hasFilters(filters)&&unknown?'<p role="status">У '+unknown+' команд подробности не получены; они пока не проверены по фильтрам. Примените фильтры ещё раз для повторной загрузки.</p>':'')+
      (!visible.length?'<p>Нет команд, соответствующих выбранным фильтрам. Измените условия или сбросьте фильтры.</p>':'')+
      visible.slice(offset,offset+size).map(c=>{
        const t=details.get(c.teamId),v=teamFilterFields(t);
        return '<article><h4>'+teamName(t?.TeamName??c.name,c.teamId,emblemLogo(t)??c.logo)+'</h4><p>'+esc(t?.Description??'Описание пока не загружено.')+'</p>'+
        '<p>Командные очки: '+esc(value(v.score))+'</p><p>Лидер: '+esc(v.leader??'—')+' · участников: '+esc(v.members??c.memberCount??'—')+'</p>'+
        '<p>Вход: уровень '+esc(value(v.entryLevel))+', короны '+esc(value(v.entryCrown))+' · '+(v.type==='open'?'Открытая':v.type==='closed'?'Закрытая':'Тип пока не загружен')+'</p>'+
        '<p class="muted">ID '+esc(c.teamId)+' · эмблема №'+esc(emblemLogo(t)??c.logo??'—')+'</p>'+(picker?button('bind','Привязать эту команду','data-team-id="'+esc(c.teamId)+'"'):button('select-team',selected.has(c.teamId)?'✓ Выбрана для сравнения':'Выбрать для сравнения','data-team-id="'+esc(c.teamId)+'"')+button('team','Команда и состав','data-team-id="'+esc(c.teamId)+'"'))+'</article>';
      }).join('')+
      (offset>0?button('prev','← Предыдущие'):'')+(offset+size<visible.length?button('next','Следующие →'):'');
  }
  function historyTournament(record){
    if(!advanced())return '';
    const t=record.snapshot?.tournament,d=record.changes?.tournament;
    if(!t)return '';
    if(!t.available)return '<p class="muted">Турнир: данные в момент снимка недоступны.</p>';
    const delta=d?.comparable===true&&Number.isSafeInteger(d.teamScoreDelta)&&d.teamScoreDelta>=0?'+ '+profileNumber(d.teamScoreDelta):'—';
    const rows=d?.comparable===true&&Array.isArray(d.players)?d.players.filter(p=>Number.isSafeInteger(p.delta)&&p.delta>0).sort((a,b)=>b.delta-a.delta):[];
    return '<section class="sosiska-tournament-history"><h5>'+(game==='rk'?'⚔️ Командная битва':'🏆 Командный турнир')+'</h5><p>Очки команды: '+esc(profileNumber(t.teamScore))+
      ' · прирост: '+esc(delta)+' · группа: '+esc(t.groupId)+' · турнир: '+esc(t.eventId)+'</p>'+
      (d?.reason==='TOURNAMENT_CHANGED'?'<p class="muted">Начался другой турнир или изменилась группа — сравнение не выполняется.</p>':
        !d?.comparable?'<p class="muted">Нет сопоставимого предыдущего турнирного снимка.</p>':'')+
      (rows.length?'<p>'+rows.slice(0,10).map(p=>esc(p.name)+' +'+esc(profileNumber(p.delta))).join(' · ')+'</p>':'')+
      '<p class="muted">Время получения: '+esc(when(t.groupObservedAt))+' МСК. Серверное время обновления не подтверждено.</p></section>';
  }
  function history(){
    if(!records.length)return '';
    return '<h3>Журнал снимков · сначала активные</h3>'+records.map(r=>'<article><h4>№'+r.sequence+' · '+esc(when(r.snapshot.capturedAt))+' МСК</h4>'+
      (r.changes.baseline?'<p>Начало наблюдения.</p>':'<p>Изменения с предыдущей проверки:</p><p>Вступили: '+esc(r.changes.joined.map(m=>m.Name).join(', ')||'—')+'<br>Вышли: '+esc(r.changes.left.map(m=>m.Name).join(', ')||'—')+'</p>'+
       [...r.changes.members].filter(m=>['Level','Crown','HelpCount'].some(f=>changeActivity(m,f)>0)).sort((a,b)=>changeActivity(b,'Level')-changeActivity(a,'Level')||changeActivity(b,'Crown')-changeActivity(a,'Crown')||changeActivity(b,'HelpCount')-changeActivity(a,'HelpCount')).map(m=>'<div class="sosiska-player"><b>'+esc(m.name)+'</b>'+m.changes.filter(c=>labels[c.field]&&(advanced()||c.field!=='HelpCount')).map(c=>'<p>'+esc(labels[c.field])+': '+esc(value(c.before))+' → '+esc(value(c.after))+(c.delta!==undefined?' ('+(c.delta>0?'+':'')+esc(c.delta)+')':'')+'</p>').join('')+'</div>').join('')+
       (!r.changes.members.some(m=>['Level','Crown','HelpCount'].some(f=>changeActivity(m,f)>0))?'<p>Прирост активности не наблюдался.</p>':''))+historyTournament(r)+'</article>').join('')+
       (nextBefore?button('older','Более ранние снимки'):'');
  }
  function profileIcon(kind){
    const crown='<path d="M10 22l7 7 7-15 8 15 8-7-4 23H14z" fill="#ffc934" stroke="#a8750a" stroke-width="2"/><path d="M14 39h22v7H14z" fill="#ffd765" stroke="#a8750a" stroke-width="2"/><circle cx="24" cy="31" r="4" fill="#6e40d4" stroke="#fff0ac" stroke-width="1.5"/>';
    const heart='<path d="M24 42C-7 24 8 4 24 15 40 4 55 24 24 42z" fill="#f34454" stroke="#b41136" stroke-width="2"/><path d="M11 18q3-4 7-2" fill="none" stroke="#ffb9bb" stroke-width="3" stroke-linecap="round"/>';
    const card='<rect x="10" y="6" width="28" height="37" rx="4" fill="#246ad4" stroke="#edba41" stroke-width="3"/><path d="M24 15l3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1z" fill="#fff1b8"/>';
    const art={crowns:'<g transform="translate(-7 5) scale(.82)">'+crown+'</g><g transform="translate(8 -4)">'+crown+'</g>',highest:'<path d="M10 13Q-4 33 16 45M38 13Q52 33 32 45" fill="none" stroke="#e0a932" stroke-width="5"/>'+crown,league:'<circle cx="24" cy="26" r="21" fill="#2870c8" stroke="#f5c445" stroke-width="4"/><g transform="translate(8 6) scale(.65)">'+crown+'</g>',first:'<circle cx="24" cy="25" r="21" fill="#e44142" stroke="#ffc43c" stroke-width="2"/><circle cx="24" cy="25" r="14" fill="white"/><circle cx="24" cy="25" r="8" fill="#e44142"/><path d="M24 25L42 7m-2 1l-1-6 8 4-5 4 6 1-7 5" stroke="#1968d0" stroke-width="3" stroke-linejoin="round"/>',made:heart,received:'<rect x="4" y="9" width="40" height="30" rx="4" fill="#ffe08c" stroke="#d39120" stroke-width="3"/><path d="M5 11l19 17 19-17" fill="#fff1bd" stroke="#dcab33" stroke-width="2"/><g transform="translate(10 9) scale(.6)">'+heart+'</g>',areas:'<rect x="10" y="5" width="29" height="37" rx="3" fill="#8946bd" stroke="#dfad27" stroke-width="3"/><path d="M10 40h28M15 5v36" stroke="#b57ce4" stroke-width="2"/><path d="M26 12l3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1z" fill="#ffdc4c"/>',collections:'<g transform="rotate(-18 24 25) translate(-6 0)">'+card+'</g><g transform="translate(5 3)">'+card+'</g>',sets:card,avatar:'<circle cx="24" cy="15" r="9" fill="#e4edf6"/><path d="M6 45v-7c0-16 36-16 36 0v7" fill="#e4edf6"/>'};
    return '<svg viewBox="0 0 50 50" aria-hidden="true" focusable="false">'+(art[kind]||'')+'</svg>';
  }
  const profileNumber=v=>v==null?'—':(/^\d+$/.test(String(v))?BigInt(v).toLocaleString('ru-RU'):'—');
  function profileMonth(value){
    if(!/^\d+$/.test(String(value??''))||value==='0')return '—';const n=Number(value),date=new Date(n<1e12?n*1000:n);
    return Number.isFinite(date.getTime())&&date.getUTCFullYear()>=2000&&date.getUTCFullYear()<=2100?date.toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',month:'2-digit',year:'numeric'}):'—';
  }
  function profileView(){
    const historical=membershipPlayer(profileId);
    const member=team?.Members.find(m=>m.UserId===profileId)||historical?.lastMember||(historical?{...historical,Name:historical.name,Level:historical.level,Crown:historical.crown}:null)||(profileFallback?.UserId===profileId?profileFallback:null);
    if(!member)return '';
    const live=profiles.get(profileId),stats=live?.stats||{};
    const rawTeamId=String(live?.teamId??'');
    const liveTeamId=/^[1-9]\d{0,18}$/.test(rawTeamId)?rawTeamId:null;
    const verifiedNoTeam=/^\d+$/.test(rawTeamId)&&/^0+$/.test(rawTeamId);
    const hasLiveTeam=!!liveTeamId;
    const statusText=live
      ?(hasLiveTeam?(live.cacheStatus==='stale'?'Последняя известная команда':'Сейчас в команде'):verifiedNoTeam?(live.cacheStatus==='stale'?'Последнее известное состояние: без команды':'Сейчас без команды'):'Текущую команду не удалось подтвердить')
      :(profileLoading?'Проверяем текущую команду…':'Текущая команда не подтверждена');
    const teamLink=live
      ?(hasLiveTeam?button('player-current-team',teamName(live.teamName||'Открыть команду',liveTeamId,live.teamLogo),'data-team-id="'+esc(liveTeamId)+'"'):(verifiedNoTeam?'<span class="sosiska-profile-no-team">Без команды</span>':'<span class="sosiska-profile-no-team">Статус не подтверждён</span>'))
      :(memberNow(profileId)?teamName(team.TeamName,team.TeamId,emblemLogo(team)):'—');
    const cell=(icon,label,v)=>!advanced()&&['made','received'].includes(icon)?'':'<div class="sosiska-profile-stat"><span aria-hidden="true">'+profileIcon(icon)+'</span><small>'+label+'</small><b>'+esc(profileNumber(v))+'</b></div>';
    return '<article class="sosiska-game-profile" data-player-profile><header><h3>Профиль игрока</h3>'+button('profile-close','✕ Закрыть')+'</header><div class="sosiska-profile-identity"><div class="sosiska-profile-avatar" aria-hidden="true">'+profileIcon('avatar')+'</div><div><h4>'+esc(live?.name??member.Name)+'</h4><p>Команда: '+esc(team.TeamName)+'</p><p>'+esc(memberNow(profileId)?role(team,profileId):'Исторический участник')+'</p><p>Дата начала игры: '+esc(profileMonth(live?.joinedAt))+'</p></div><div class="sosiska-profile-level"><small>Уровень</small><b>'+esc(profileNumber(live?.level??member.Level))+'</b></div></div>'+
      '<section class="sosiska-profile-team-status" aria-label="Текущее положение игрока"><small>'+statusText+'</small><div>'+teamLink+'</div>'+(historical?'<p class="muted">В истории команды '+esc(team.TeamName)+': вступлений '+historical.joined+' · выходов '+historical.left+'.</p>':'')+'</section>'+
      (profileLoading?'<p role="status">Загружаем актуальный профиль и статистику…</p>':'')+(profileError?'<p role="alert">'+esc(profileError)+'</p>'+button('profile','Повторить загрузку','data-profile-id="'+esc(profileId)+'"'):'')+(live?.cacheStatus==='stale'?'<p role="status">Сохранённая статистика от '+esc(when(live.fetchedAt))+' МСК. Игровой сервер RK временно недоступен — значения не обновлялись.</p>':live?.cacheStatus==='hit'?'<p class="muted">Статистика из недавней успешной загрузки от '+esc(when(live.fetchedAt))+' МСК.</p>':'')+
      (game==='rk'?'<h4 class="sosiska-profile-banner sosiska-rk-arena-title">Статистика арены</h4><div class="sosiska-profile-stats">'+
       cell('crowns','Всего кубков',stats.totalCup)+cell('highest','Рекорд кубков',stats.highestCup)+cell('league','Победы на арене',stats.arenaWins)+'</div>'+
       '<h4 class="sosiska-profile-banner sosiska-rk-main-title">Основная статистика</h4><div class="sosiska-profile-stats">'+
       cell('first','Побед с первой попытки',stats.firstTryWins)+cell('league','Победы на уровнях',stats.levelWins)+cell('made','Оказанная помощь',stats.helpsMade)+
       cell('highest','Рекорд побед за неделю',stats.highestWeeklyWins)+cell('collections','Собранные коллекции',stats.collectionsCompleted)+cell('areas','Построенные районы',stats.districtsBuilt)+'</div>'+
       ((stats.worldBestRank!=null||stats.worldTop1000!=null||stats.localBestRank!=null||stats.localTop1000!=null)?
       '<h4 class="sosiska-profile-banner">Рейтинг</h4><div class="sosiska-profile-stats">'+
       cell('highest','Лучший ранг в мире',stats.worldBestRank)+cell('league','Попадания в топ-1000',stats.worldTop1000)+cell('highest','Лучший местный ранг',stats.localBestRank)+cell('league','Местные топ-1000',stats.localTop1000)+'</div>':''):'<h4 class="sosiska-profile-banner">Статистика лиги</h4><div class="sosiska-profile-stats">'+cell('crowns','Всего корон',stats.totalCrown)+cell('highest','Больше всего корон',stats.highestCrown)+cell('league','Победы в лигах',stats.leagueWins)+'</div>'+
      '<h4 class="sosiska-profile-banner">Общая статистика</h4><div class="sosiska-profile-stats">'+cell('first','Побед с первой попытки',stats.firstTryWins)+cell('made','Оказанная помощь',stats.helpsMade)+cell('received','Полученная помощь',stats.helpsReceived)+cell('areas','Пройдено территорий',stats.areasCompleted)+cell('collections','Собрано коллекций',stats.collectionsCompleted)+cell('sets','Завершено наборов',stats.setsCompleted)+'</div>')+
      '<div class="sosiska-profile-current"><span>'+(game==='rk'?'Текущие кубки: <b>':'Текущие короны: <b>')+esc(profileNumber(live?.crown??member.Crown))+'</b></span>'+(advanced()?'<span>Помощь в последнем снимке: <b>'+esc(profileNumber(member.HelpCount))+'</b></span>':'')+'</div>'+(live?'<p class="muted">Обновлено: '+esc(when(live.fetchedAt))+' МСК. — означает, что сервер не прислал показатель.</p>':'')+'</article>';
  }
  const membershipPlayer=id=>period?.players.find(p=>p.userId===id);
  const memberNow=id=>team?.Members.some(m=>m.UserId===id);
  function memberCard(m,{departed=false}={}){
    const p=membershipPlayer(m.UserId),newcomer=!departed&&p?.joined>0;
    const status=departed?'Выбыл':newcomer?(p.left>0?'Вернулся':'Новенький'):'';
    return '<li class="sosiska-member'+(departed?' is-left':newcomer?' is-new':'')+'" data-player-id="'+esc(m.UserId)+'"><button type="button" class="sosiska-member-open" data-sosiska-action="'+(departed?'player-profile':'profile')+'" '+(departed?'data-player-id':'data-profile-id')+'="'+esc(m.UserId)+'" aria-label="'+(departed?'Открыть карточку игрока ':'Открыть профиль ')+esc(m.Name)+'"><div><strong>'+esc(m.Name)+'</strong><small>'+esc(departed?'Последние данные в команде':role(team,m.UserId))+'</small><span aria-hidden="true"> ›</span></div>'+(status?'<span class="sosiska-membership-badge">'+status+'</span>':'')+'<div class="sosiska-metrics"><span>Уровень<b>'+esc(profileNumber(m.Level))+'</b></span><span>'+(game==='rk'?'Кубки':'Короны')+'<b>'+esc(profileNumber(m.Crown))+'</b></span>'+(advanced()?'<span>Помощь<b>'+esc(profileNumber(m.HelpCount))+'</b></span>':'')+''+(tournamentPlayers?.teamId===team?.TeamId&&tournamentPlayers?.eventId===tournamentGroup?.eventId?'<span>Турнир<b>'+esc(profileNumber(tournamentPlayers.players.find(p=>p.userId===m.UserId)?.score))+'</b></span>':'')+'</div></button></li>';
  }
  function membershipNotice(){return (period?.snapshotCount?'<p class="muted">Период: '+esc(when(period.from))+' — '+esc(when(period.to))+' МСК · снимков: '+period.snapshotCount+'</p>':'')+'<p class="muted">По всем сохранённым снимкам. Первый снимок — исходный состав. Даты изменений указаны между проверками; уход и исключение не различаются.</p>'+(!period?.complete?'<p role="status">История загружена не полностью: списки и отметки предварительные.</p>':'');}
  function membershipView(kind){
    const rows=(period?.players||[]).filter(p=>kind==='left'?p.left>0:p.joined>0).sort((a,b)=>Date.parse(b.membershipEvents.filter(e=>e.type===kind).at(-1)?.to||0)-Date.parse(a.membershipEvents.filter(e=>e.type===kind).at(-1)?.to||0)||a.userId.localeCompare(b.userId));
    return '<article class="sosiska-membership-history" data-membership-view="'+kind+'"><h3>'+(kind==='left'?'Выбывшие':'Новенькие')+' за всё время · '+rows.length+'</h3>'+membershipNotice()+(rows.length?rows.map(p=>'<div class="sosiska-player '+(memberNow(p.userId)?'is-new':'is-left')+'" data-membership-player="'+esc(p.userId)+'"><button type="button" class="sosiska-membership-player-link" data-sosiska-action="player-profile" data-player-id="'+esc(p.userId)+'"><h4>'+esc(p.name)+'</h4></button><p><b class="sosiska-membership-badge">'+(memberNow(p.userId)?(p.left?'Вернулся · в составе':'В составе'):'Выбыл')+'</b> · ID '+esc(p.userId)+'</p><p>Вступлений: '+p.joined+' · выходов: '+p.left+'</p><ul class="sosiska-membership-events">'+p.membershipEvents.filter(e=>e.type===kind).slice().reverse().map(e=>'<li>'+(kind==='left'?'Выход замечен':'Вступление замечено')+' между '+esc(when(e.from))+' и '+esc(when(e.to))+' МСК</li>').join('')+'</ul></div>').join(''):'<p>'+(period?.snapshotCount?'Таких изменений в загруженных снимках нет.':'Снимков пока нет. Сохраните первый снимок для начала истории.')+'</p>')+'</article>';
  }
  function tournamentView(){
    if(!advanced())return '';
    if(eventError)return '<article data-sosiska-tournament><h3>'+eventTitle()+'</h3><p role="alert">'+esc(eventError)+'</p>'+button('tournament-refresh','Повторить загрузку')+'</article>';
    if(!tournamentGroup)return '';
    if(!tournamentGroup.available)return '<article data-sosiska-tournament><h3>'+eventTitle()+'</h3><p>'+esc(tournamentGroup.reason==='BATTLE_GROUP_SEARCH_PENDING'?'Ищем сетку битвы этой команды. Первая загрузка может занять несколько минут. Поиск продолжится автоматически.':'Для этой команды сейчас нет доступных данных события.')+'</p>'+button('tournament-refresh','Повторить загрузку')+'</article>';
    const players=tournamentPlayers?.available&&tournamentPlayers.teamId===tournamentTeamId&&tournamentPlayers.groupId===tournamentGroup.groupId&&tournamentPlayers.eventId===tournamentGroup.eventId&&(!tournamentPlayers.kind||tournamentPlayers.kind===tournamentGroup.kind)?tournamentPlayers:null;
    return '<article class="sosiska-tournament" data-sosiska-tournament><h3>'+(currentEventKind()==='battle'?'Битва':'Турнир')+' · группа из '+tournamentGroup.teams.length+' команд</h3>'+
      (game==='rk'?'<p class="muted">Доступна группа Айи: общие очки всех команд и личные очки её команды. Чужие группы и личные очки соперников пока недоступны.</p>':'')+
      '<p class="muted">Позиции по очкам на момент запроса, не официальный порядок при равенстве. Наблюдение: '+esc(when(tournamentGroup.observedAt))+' МСК. Время обновления сервером не подтверждено.</p>'+
      '<ol class="sosiska-tournament-teams">'+tournamentGroup.teams.map(t=>'<li><span>'+esc(t.position)+'. <button type="button" class="sosiska-tournament-team-link" data-sosiska-action="tournament-team" data-team-id="'+esc(t.teamId)+'">'+teamName(t.name,t.teamId)+'</button></span><b>'+esc(profileNumber(t.score))+'</b>'+button('tournament-players','Игроки','data-team-id="'+esc(t.teamId)+'"')+'</li>').join('')+'</ol>'+
      (tournamentPlayers?.available===false?'<p role="status">Личные очки игроков этой команды сервер пока не предоставляет. Командные очки подтверждены.</p>':'')+
      (players?'<h4>Личные '+(currentEventKind()==='battle'?'очки битвы':'турнирные очки')+' · '+esc(tournamentGroup.teams.find(t=>t.teamId===tournamentTeamId)?.name||'команда')+'</h4>'+
       '<p>Очки команды: '+esc(profileNumber(players.teamScore))+' · сумма известных личных: '+esc(profileNumber(players.knownScoreSum))+'</p>'+
       (!players.playersVerified||!players.scoresComplete?'<p role="status">Часть личных очков недоступна или состав не удалось подтвердить полностью; разницу не считаем прогрессом.</p>':'')+
       '<ol class="sosiska-tournament-players">'+players.players.map(p=>'<li><span>'+esc(p.name)+'</span><b>'+esc(profileNumber(p.score))+'</b></li>').join('')+'</ol>':'')+
      button('tournament-refresh','Обновить таблицу')+'</article>';
  }
  function rosterView(members){
    const departed=(period?.players||[]).filter(p=>!memberNow(p.userId));
    return '<article><h3>Состав · '+(game==='rk'?'по уровням':'по уровням и коронам')+'</h3>'+membershipNotice()+'<ol class="sosiska-roster">'+members.map(m=>memberCard(m)).join('')+'</ol>'+(departed.length?'<h3>Выбывшие из текущего состава · '+departed.length+'</h3><ol class="sosiska-roster sosiska-departed-roster">'+departed.map(p=>memberCard(p.lastMember,{departed:true})).join('')+'</ol>':'')+'</article>';
  }
  function syncExpiryTimer(){
    clearTimeout(expiryTimer);if(!opened)return;
    const deadlines=watches.map(w=>w.effectiveExpiresAt??w.expiresAt).filter(Number.isFinite);
    if(!deadlines.length)return;
    const end=Math.min(...deadlines),e=epoch;
    expiryTimer=setTimeout(()=>{if(e!==epoch||!opened)return;
      if(end>Date.now()){syncExpiryTimer();return;}
      // Server remains the authority; clear local chart/report caches now.
      void open(game,publicMode);
    },Math.min(2147483647,Math.max(1000,end-Date.now()+1000)));
  }
  function roster(){
    const w=watches.find(w=>w.teamId===team.TeamId),members=sorted(team.Members),v=teamFilterFields(team);
    return button('results',publicMode?'← К списку команд':'← К результатам')+'<article data-sosiska-team-focus><h3>'+teamName(team.TeamName,team.TeamId,emblemLogo(team))+'</h3><p>'+esc(team.Description)+'</p><p>Командные очки: '+esc(value(v.score))+' · участников: '+members.length+'</p><p>Лидер: '+esc(v.leader??'—')+'</p><p>Вход: уровень '+esc(value(team.MinLevel))+', короны '+esc(value(team.MinCrown))+' · '+(team.Type==null?'Тип входа не указан':team.Type?'Открытая':'Закрытая')+'</p>'+button('roster-view','Состав')+button('left-members','Выбывшие'+(period?.complete?' · '+period.players.filter(p=>p.left>0).length:''))+button('new-members','Новенькие'+(period?.complete?' · '+period.players.filter(p=>p.joined>0).length:''))+button('period','Весь период')+button('history','Журнал снимков')+button('tournament',(currentEventKind()==='battle'?'⚔️ ':'🏆 ')+eventTitle())+(w?'':' '+button('quick-watch','▶ Включить слежение · 60 мин / 80 ч'))+button('analysis','ИИ-анализ всей истории команды')+exportView()+(publicMode?'':'<details><summary>Управление отслеживанием</summary>'+button('capture','Сохранить снимок сейчас')+'<label>Интервал, минуты<input data-sosiska-interval type="number" min="1" max="10080" step="1" value="'+esc(w?.intervalMinutes??60)+'" '+(busy?'disabled':'')+'></label>'+expiryControls(w)+button('watch',w?'Сохранить настройки':'Включить отслеживание')+(w?button('unwatch','Остановить оба режима и удалить историю'):'')+'</details>')+'</article>'+
      (!publicMode&&window.RoyalSpyAdmin?.renderControls?.(game,team.TeamId,team.TeamName)||'')+'<div data-sosiska-team-content>'+
        (teamView==='tournament'?((tournamentGroup||eventError)?tournamentView():'<article data-sosiska-tournament><h3>'+eventTitle()+'</h3><p>Загружаем таблицу…</p></article>'):
         teamView==='profile'?profileView()+(playerId===profileId?playerView():''):teamView==='roster'?rosterView(members):
         teamView==='left'?membershipView('left'):teamView==='joined'?membershipView('joined'):
         teamView==='history'?history():'')+
      '</div><section data-sosiska-period-overview aria-label="Весь период наблюдения">'+
        button('period-refresh','Обновить весь период')+
        (period?periodView():'<article><h3>Весь период наблюдения</h3><p role="status">'+
          esc(periodLoading?'Загружаем историю снимков…':'История ещё не загружена. Нажмите «Обновить весь период».')+'</p></article>')+
      '</section>';
  }
  function gameTabs(){return '<nav class="sosiska-game-tabs" role="tablist" aria-label="Игра">'+['rm','rk'].map(g=>'<button type="button" role="tab" data-sosiska-action="switch-game" data-game="'+g+'" aria-selected="'+(game===g)+'" class="'+(game===g?'active':'')+'">'+(g==='rk'?'👑 Royal Kingdom':'🏰 Royal Match')+'</button>').join('')+'</nav>';}

  async function loadFolders(e){
    if(publicMode){folderState={revision:0,folders:[]};foldersLoaded=false;folderError='';return;}
    try{const data=await api('folders',{},e);if(!Array.isArray(data?.folders)||!Number.isSafeInteger(data.revision))throw Error('Некорректный список папок.');folderState=data;foldersLoaded=true;folderError='';if(folderOpen&&!data.folders.some(f=>f.id===folderOpen))folderOpen=null;}
    catch(error){if(error.stale||error.denied)throw error;foldersLoaded=false;folderError='Папки не загрузились. Обновите список.';}
  }
  function watchFoldersView(){
    const folders=folderState.folders,active=folders.find(f=>f.id===folderOpen);
    const grouped=new Set(folders.flatMap(f=>f.teamIds)),items=!foldersLoaded?watches:active?watches.filter(w=>active.teamIds.includes(w.teamId)):watches.filter(w=>!grouped.has(w.teamId));
    const draft=folderDraft;
    const editor=draft?'<form data-sosiska-folder-form><h4>'+ (draft.id?'Редактировать папку':'Новая папка')+'</h4><label>Название папки<input name="folderName" maxlength="80" required value="'+esc(draft.name)+'"></label><p>Выберите команды. Команды из других папок будут перенесены сюда.</p><div class="sosiska-folder-choices">'+watches.map(w=>'<label><input type="checkbox" name="folderTeam" value="'+esc(w.teamId)+'" '+(draft.teamIds.includes(w.teamId)?'checked':'')+'><span>'+teamName(w.teamName||details.get(w.teamId)?.TeamName||'Команда без названия',w.teamId,emblemLogo(details.get(w.teamId))??w.teamLogo)+'</span></label>').join('')+'</div><button '+(busy?'disabled':'')+'>Сохранить папку</button>'+button('folder-cancel','Отмена')+'</form>':'';
    return '<div data-sosiska-folders>'+ (folderError?'<p role="status">'+esc(folderError)+'</p>':'')+(foldersLoaded?button('folder-create','📁 Создать папку'):'')+editor+
      (active?'<h4>📁 '+esc(active.name)+'</h4>'+button('folder-back','← Все папки')+button('folder-edit','Изменить название и команды')+button('folder-delete','Удалить папку'):
      foldersLoaded?'<div class="sosiska-folder-list">'+folders.map(f=>'<article><h4>📁 '+esc(f.name)+'</h4><p>Команд: '+watches.filter(w=>f.teamIds.includes(w.teamId)).length+'</p>'+button('folder-open','Открыть папку','data-folder-id="'+esc(f.id)+'"')+'</article>').join('')+'</div>'+(folders.length?'<h4>Без папки</h4>':''):'')+
      (items.length?items.map(w=>`<article><b data-sosiska-watch-name="${esc(w.teamId)}">${teamName(w.teamName||details.get(w.teamId)?.TeamName||'Команда без названия',w.teamId,emblemLogo(details.get(w.teamId))??w.teamLogo)}</b><p>Каждые ${esc(w.intervalMinutes)} мин. · последний снимок: ${esc(when(w.lastSuccessAt))}</p>${w.lastError?`<p>Последняя попытка не удалась: ${esc(w.lastError)}</p>`:''}${button('select-team',selected.has(w.teamId)?'✓ Выбрана для сравнения':'Выбрать для сравнения',`data-team-id="${esc(w.teamId)}"`)}${button('team','Открыть',`data-team-id="${esc(w.teamId)}"`)}</article>`).join(''):watchesLoaded?'<p>'+ (folderOpen?'В этой папке нет отслеживаемых команд.':watches.length?'Команд без папки нет.':'Отслеживание не включено.')+'</p>':busy?'<p role="status">Загружаем список отслеживаемых команд…</p>':'<p role="status">Список не загрузился. Нажмите «Обновить список».</p>')+'</div>';
  }

  function render(){if(!opened)return;if(picker){picker.host.innerHTML='<section class="sosiska-screen sosiska-picker" role="dialog" aria-modal="true" aria-label="Привязать команду '+(game==='rk'?'Royal Kingdom':'Royal Match')+'">'+button('back','← Вернуться к редактированию')+'<h2>Выберите команду '+(game==='rk'?'РК':'РМ')+'</h2><form data-sosiska-search><label>Название команды<input name="query" maxlength="160" value="'+esc(query)+'" required '+(busy?'disabled':'')+'></label><button '+(busy?'disabled':'')+'>Найти</button></form><p role="status">'+esc(notice|| (busy?'Получаем данные…':''))+'</p>'+(filterLoading?'<button type="button" data-sosiska-action="stop-filters">Остановить загрузку</button>':'')+results()+'</section>';return;}chartModels.clear();chartGesture=null;const panel=document.getElementById('panel');if(!panel)return;panel.hidden=false;panel.innerHTML=`<section class="sosiska-screen" ${publicMode?'data-spy-view="true"':''} aria-busy="${busy}">${button('back','← На главную')}<h2>${publicMode?'🕵️ Шпион':'🌭 Агент «Сосиска»'}</h2>${gameTabs()}${game==='rk'&&advanced()?button('rk-battle','⚔️ Битва Айи'):''}<p class="muted">${game==='rk'?'Royal Kingdom':'Royal Match'} · ${publicMode?'Отслеживание соперников':'доступ администраторам'}</p>${publicMode?'':`<form data-sosiska-search><label>Название команды<input name="query" maxlength="160" value="${esc(query)}" placeholder="Например, Mamonovo" required ${busy?'disabled':''}></label><button ${busy?'disabled':''}>Найти</button></form>`}<p role="status" aria-live="polite">${esc(busy?(notice||'Получаем данные…'):notice)}</p>${filterLoading?'<button type="button" data-sosiska-action="stop-filters">Остановить загрузку</button>':''}${periodLoading?'<button type="button" data-sosiska-action="stop-period">Остановить загрузку истории</button>':''}${team&&analysisMode!=='selected'?roster():publicMode?'':results()}${comparisonView()}<div id="sosiskaAnalysis">${analysisView()}</div><h3>Отслеживаемые команды</h3>${button('list','Обновить список')}${watchFoldersView()}</section>`;}

  // Render a small, escaped Markdown subset; model HTML is never trusted.
  function reportText(text,key){
    const inline=value=>esc(value).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>');
    const lines=String(text??'').replace(/\r/g,'').split('\n');let html='',i=0,tableIndex=0;
    const cells=line=>line.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(s=>s.trim().replace(/\\\|/g,'|'));
    const separator=line=>/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line??'');
    while(i<lines.length){
      const line=lines[i].trim();if(!line){i++;continue;}
      if(line.includes('|')&&separator(lines[i+1])){
        const headers=cells(line),rows=[];i+=2;
        while(i<lines.length&&lines[i].trim().includes('|')&&lines[i].trim()){rows.push(cells(lines[i++]));}
        const body=rows.map(row=>'<dl class="sosiska-report-row">'+headers.map((header,n)=>'<dt>'+inline(header)+'</dt><dd>'+inline(row[n]??'—')+'</dd>').join('')+'</dl>').join('');
        html+=disclosure(key+':table:'+tableIndex++,'Подробности · строк: '+rows.length,body,'sosiska-report-table');continue;
      }
      const heading=line.match(/^#{1,6}\s+(.+)$/);if(heading){html+='<h4>'+inline(heading[1])+'</h4>';i++;continue;}
      if(/^[-*+]\s+/.test(line)||/^\d+[.)]\s+/.test(line)){
        html+='<ul>';while(i<lines.length&&/^(?:[-*+]|\d+[.)])\s+/.test(lines[i].trim()))html+='<li>'+inline(lines[i++].trim().replace(/^(?:[-*+]|\d+[.)])\s+/,''))+'</li>';html+='</ul>';continue;
      }
      const paragraph=[];do{paragraph.push(lines[i++].trim());}while(i<lines.length&&lines[i].trim()&&!/^#{1,6}\s+|^(?:[-*+]|\d+[.)])\s+/.test(lines[i].trim())&&!(lines[i].includes('|')&&separator(lines[i+1])));
      html+='<p>'+inline(paragraph.join(' '))+'</p>';
    }
    return html;
  }
  function analysisView(){
    if(!analysisParams())return '';
    if(!analysis?.available)return '<p class="muted">'+esc(analysis?.reason||'ИИ-анализ ещё не запускался. Динамика за весь период доступна без ИИ.')+'</p>';
    const a=analysis;
    if(a.state==='running')return `<article><h3>Анализ всей истории выполняется</h3><p>Команд: ${a.teams.length} · загружено снимков: ${esc(a.processedSnapshots)}</p><p>${esc(({fetch:'Читаем сохранённую историю',chunk:'ИИ анализирует изменения',reduce:'ИИ объединяет части анализа',overall:'ИИ сравнивает команды'}[a.phase]||'Анализируем историю'))}</p><p>Задача продолжится после закрытия приложения.</p>${a.error?'<p>'+esc(analysisError(a.error))+'</p><p>Повтор: '+esc(when(a.nextAttemptAt))+' · попыток: '+esc(a.retries)+'</p>':''}</article>`;
    if(a.state==='failed')return `<article><h3>Анализ не завершён</h3><p>Обработано снимков: ${esc(a.processedSnapshots)}. ${esc(analysisError(a.error))}</p><p>Можно повторить запуск; история сохранена.</p></article>`;
    return `<article><h3>${a.scope==='team'?'Анализ команды за весь период':'Сравнение выбранных команд за весь период'}</h3><p>Команд: ${a.teams.length} · снимков: ${esc(a.processedSnapshots)}</p><div class="sosiska-analysis">${reportText(a.summary?.text,a.jobId+':overall')}</div></article>${a.teams.map(t=>`<article><h3>${teamName(t.teamName||t.teamId,t.teamId)}</h3><p>Вся история: ${esc(t.count)} снимков · ${esc(when(t.from))} — ${esc(when(t.to))} МСК</p>${t.text===a.summary?.text?'':disclosure(a.jobId+':team:'+t.teamId,'Подробный разбор команды','<div class="sosiska-analysis">'+reportText(t.text,a.jobId+':'+t.teamId)+'</div>')}${button('timeline','Динамика по снимкам',`data-team-id="${esc(t.teamId)}"`)}${timelineView(t.teamId)}</article>`).join('')}`;
  }
  function timelineView(id){
    const data=timelines.get(id);if(!data)return '';
    return `<div class="sosiska-table"><table><thead><tr><th>Снимок / МСК</th><th>Игроки</th><th>Уровни</th><th>Короны</th>${advanced()?'<th>Помощь</th>':''}</tr></thead><tbody>${data.points.map(p=>`<tr><td>№${esc(p.sequence)}<br>${esc(when(p.capturedAt))}</td><td>${esc(p.memberCount)}</td><td>${esc(value(p.levelTotal))}</td><td>${esc(value(p.crownTotal))}</td>${advanced()?`<td>${esc(value(p.helpTotal))}</td>`:''}</tr>`).join('')}</tbody></table></div>${data.points.map(p=>`<details><summary>№${esc(p.sequence)}: игроки и изменения</summary>${playerDynamics(p)}</details>`).join('')}${data.nextBefore?button('timeline-older','Более ранняя динамика',`data-team-id="${esc(id)}"`):''}<p class="muted">Падение корон может быть сбросом счётчика. Данные разных составов нельзя считать прогрессом одних и тех же игроков.</p>`;
  }

  function playerDynamics(point){
    const delta=(id,field)=>{const c=point.changes.members?.find(m=>m.userId===id)?.changes.find(c=>c.field===field);return c?.delta===undefined?'—':c.delta>0?'+'+c.delta:String(c.delta);};
    return `<div class="sosiska-table"><table><thead><tr><th>Игрок</th><th>Уровень / Δ</th><th>Короны / Δ</th>${advanced()?'<th>Помощь / Δ</th>':''}</tr></thead><tbody>${sorted(point.members.map(m=>({...m,UserId:m.userId,Level:m.level,Crown:m.crown}))).map(m=>`<tr><td>${esc(m.name)}</td><td>${esc(value(m.level))} / ${esc(delta(m.userId,'Level'))}</td><td>${esc(value(m.crown))} / ${esc(delta(m.userId,'Crown'))}</td>${advanced()?`<td>${esc(value(m.help))} / ${esc(delta(m.userId,'HelpCount'))}</td>`:''}</tr>`).join('')}</tbody></table></div><p>Вступили: ${esc(point.changes.joined?.map(m=>m.Name).join(', ')||'—')}<br>Вышли: ${esc(point.changes.left?.map(m=>m.Name).join(', ')||'—')}</p>`;
  }
  function analysisParams(){return analysisMode==='team'&&team?{teamId:team.TeamId}:analysisMode==='selected'&&selected.size>=2?{teamIds:[...selected.keys()]}:null;}
  function matchesAnalysis(a,params){return !a?.available||(a.scope===(params.teamId?'team':'selected')&&JSON.stringify((a.teams??[]).map(t=>t.teamId).sort())===JSON.stringify((params.teamId?[params.teamId]:params.teamIds).slice().sort()));}
  async function switchAnalysis(mode,e){
    analysisMode=mode;analysis=null;analysisEpoch++;clearTimeout(pollTimer);timelines.clear();
    const params=analysisParams(),version=analysisEpoch;if(!params)return;
    const current=await api('analysisStatus',params,e);
    if(version===analysisEpoch&&matchesAnalysis(current,params)){analysis=current;schedulePoll();}
  }
  function schedulePoll(){
    clearTimeout(pollTimer);if(!opened||analysis?.state!=='running')return;
    const e=epoch,version=analysisEpoch,jobId=analysis.jobId,params=analysisParams();pollTimer=setTimeout(async()=>{
      if(e!==epoch||version!==analysisEpoch||!opened)return;if(busy){schedulePoll();return;}
      try{const current=await api('analysisStatus',{jobId},e);if(version!==analysisEpoch||!matchesAnalysis(current,params))return;analysis=current;const node=document.getElementById('sosiskaAnalysis');if(node)node.innerHTML=analysisView();}catch(error){if(error.stale||version!==analysisEpoch)return;notice='Не удалось обновить состояние анализа: '+error.message;render();}
      schedulePoll();
    },5000);
  }
  async function hydrate(e,all=false){
    const list=all?candidates:visibleCandidates().slice(offset,offset+size);let done=0;
    for(const c of list){
      if(e!==epoch||!opened)return;if(all&&stopFilterLoading)break;
      if(!details.has(c.teamId)){
        try{const data=await api('team',{teamId:c.teamId},e);if(data.TeamId!==c.teamId||!Array.isArray(data.Members))throw new Error('Некорректные данные команды.');details.set(c.teamId,data);}
        catch(error){if(error.stale||error.denied)throw error;if(error.limited)break;notice='Часть подробностей не загрузилась. Примените фильтры ещё раз, чтобы повторить.';}
      }
      done++;if(all){notice='Проверяем команды: '+done+' из '+list.length+'…';render();}
    }
  }
  async function loadPeriod(e){
    if(typeof SosiskaPeriod==='undefined')throw new Error('Обновите приложение для загрузки динамики.');
    const acc=SosiskaPeriod.createPeriodAccumulator(team.TeamId,{retainIntervals:true,membershipHistory:true,includeHelp:advanced()});let before,periodHistoryToken;
    tournamentPeriod={observations:0,latestTeamScore:null,verifiedTeamIntervals:0,excludedIntervals:0,teamGain:0,players:new Map(),series:[],events:new Map()};
    const addTournamentRecord=r=>{
      if(!advanced())return;
      const t=r.snapshot?.tournament,d=r.changes?.tournament;
      if(!t)return;
      if(!t.available){tournamentPeriod.excludedIntervals++;return;}
      tournamentPeriod.observations++;
      if(tournamentPeriod.latestTeamScore===null)tournamentPeriod.latestTeamScore=t.teamScore;
      const key=[t.kind||'tournament',t.eventId,t.groupId].join(':');
      const window=game==='rk'?null:eventWindow(r.snapshot?.capturedAt);
      const current=tournamentPeriod.events.get(key)||{kind:t.kind||'tournament',eventId:t.eventId,groupId:t.groupId,
        scope:key,latestScore:t.teamScore,lastObservedAt:r.snapshot?.capturedAt,windowEnd:window?.end,
        gain:0,intervals:0,series:[],players:new Map()};
      const isLatestRecord=!tournamentPeriod.events.has(key);
      tournamentPeriod.events.set(key,current);
      // Newest-first history: first occurrence of a user holds the most recently OBSERVED
      // score. A missing or -1 personal score remains unknown; never backfill it as zero.
      for(const p of t.players??[]){
        if(!p||typeof p.userId!=='string')continue;
        if(!current.players.has(p.userId)){
          current.players.set(p.userId,{userId:p.userId,name:p.name,latestScore:Number.isSafeInteger(p.score)&&p.score>=0?p.score:null,
            lastObservedAt:r.snapshot.capturedAt,lastDelta:null,gain:0,intervals:0,series:[]});
        }
      }
      if(isLatestRecord&&d?.comparable===true){
        for(const p of d.players??[]){
          const member=current.players.get(p.userId);
          if(member&&Number.isSafeInteger(p.delta)&&p.delta>=0)member.lastDelta=p.delta;
        }
      }
      if(d?.comparable!==true){tournamentPeriod.excludedIntervals++;return;}
      if(Number.isSafeInteger(d.teamScoreDelta)&&d.teamScoreDelta>=0){
        tournamentPeriod.teamGain+=d.teamScoreDelta;tournamentPeriod.verifiedTeamIntervals++;
        current.gain+=d.teamScoreDelta;current.intervals++;
        const hours=(Date.parse(r.changes?.to)-Date.parse(r.changes?.from))/3600000;
        if(hours>0)current.series.push({from:r.changes.from,to:r.changes.to,hours,event:d.teamScoreDelta});
        const from=r.changes.from,to=r.changes.to,span=(Date.parse(to)-Date.parse(from))/3600000;
        const phase=eventWindow(to),fromWindow=eventWindow(from);
        if(span>0&&(game==='rk'||phase&&fromWindow&&phase.index===fromWindow.index&&phase.phase===current.kind))
           tournamentPeriod.series.push({from,to,hours:span,event:d.teamScoreDelta});
      }else tournamentPeriod.excludedIntervals++;
      for(const p of d.players??[]){
        if(!Number.isSafeInteger(p.delta)||p.delta<0)continue;
        const member=current.players.get(p.userId);
        if(!member)continue;
        member.name=p.name;member.gain+=p.delta;member.intervals++;
        const from=r.changes.from,to=r.changes.to,span=(Date.parse(to)-Date.parse(from))/3600000;
        if(span>0)member.series.push({from,to,hours:span,event:p.delta});
      }
    };
    periodLoading=true;stopPeriod=false;notice='Загружаем весь период…';render();
    try{
      for(;;){
        if(e!==epoch||!opened||stopPeriod)break;
        const page=await api('history',{teamId:team.TeamId,limit:20,...(before?{before}:{}),...(publicMode&&periodHistoryToken?{historyToken:periodHistoryToken}:{})},e);
        if(publicMode&&page.historyToken){if(periodHistoryToken&&periodHistoryToken!==page.historyToken)throw Error('История изменилась. Повторите загрузку.');periodHistoryToken=page.historyToken;}
        if(!Array.isArray(page.records))throw new Error('Не удалось загрузить историю.');
        if(!page.records.length){if(before)throw new Error('История неполная. Повторите загрузку.');break;}
        for(const record of page.records){acc.add(record);addTournamentRecord(record);}
        period=acc.result();notice='Загружено снимков: '+period.snapshotCount;render();
        if(!page.nextBefore){if(!period.complete)throw new Error('История неполная. Повторите загрузку.');break;}
        if(page.nextBefore!==page.records.at(-1).sequence||before&&page.nextBefore>=before)throw new Error('Ошибка порядка истории.');
        before=page.nextBefore;
      }
      if(e===epoch&&opened){period=acc.result();notice=period.complete?'Весь период загружен.':period.snapshotCount?'Загрузка остановлена; показана часть периода.':'Снимков пока нет.';}
    }catch(error){if(/^PERIOD_/.test(error.message))throw new Error('История содержит пропуск или некорректное время. Показана только проверенная часть периода.');throw error;}finally{if(e===epoch)periodLoading=false;}
  }
  async function loadHistory(e,append=false){const d=await api('history',{teamId:team.TeamId,limit:5,...(append?{before:nextBefore}:{}),...(publicMode&&append&&historyToken?{historyToken}:{})},e);if(publicMode&&append&&historyToken&&d.historyToken!==historyToken)throw Error('История изменилась. Повторите загрузку.');records=append?[...records,...d.records]:d.records;nextBefore=d.nextBefore;historyToken=d.historyToken??null;}
  async function run(task){if(busy||!opened||!canRead())return;const e=epoch;busy=true;notice='';render();try{await task(e);}catch(error){if(!error.stale)notice=error.name==='AbortError'?'Сервер не ответил вовремя. Повторите попытку.':error.message;}finally{if(e===epoch&&opened){busy=false;render();}}}
  async function enrichWatchLabels(e,version,items){
    // These optional history calls must never delay the list or disable buttons.
    let next=0,stopped=false;
    const worker=async()=>{
      while(next<items.length&&!stopped){
        const w=items[next++];
        if(e!==epoch||!opened||version!==watchDetailsEpoch)return;
        if(w.teamName&&w.teamLogo)continue;
        try{
          const data=publicMode?await api('team',{teamId:w.teamId},e):await api('history',{teamId:w.teamId,limit:1},e);
          if(e!==epoch||!opened||version!==watchDetailsEpoch)return;
          const raw=publicMode?data:data.records?.[0]?.snapshot?.raw;
          if(raw?.TeamId!==w.teamId)continue;
          w.teamName=raw.TeamName;w.teamLogo=emblemLogo(raw);
          if(game==='rm')window.RoyalTeamEmblems?.remember(w.teamId,w.teamLogo);
          const label=document.querySelector('[data-sosiska-watch-name="'+w.teamId+'"]');
          if(label)label.innerHTML=teamName(w.teamName||'Команда',w.teamId,w.teamLogo);
        }catch(error){if(error.stale||error.denied||error.limited){stopped=true;return;}}
      }
    };
    await Promise.allSettled([worker(),worker()]);
  }
  async function loadWatches(e){
    const data=await api('list',{},e);
    if(!Array.isArray(data.watches))throw Error('Ответ мониторинга не содержит список команд.');
    watches=data.watches;watchesLoaded=true;syncExpiryTimer();
    await loadFolders(e);
    const version=++watchDetailsEpoch;
    render();
    void enrichWatchLabels(e,version,watches).catch(()=>{});
  }
  async function open(nextGame=game,readonly=false,finalNotice=''){publicMode=readonly===true;const oldGame=game;game=nextGame==='rk'?'rk':'rm';labels.Crown=game==='rk'?'Кубки':'Короны';labels.MinCrown=game==='rk'?'Кубки входа':'Короны входа';reset();if(oldGame!==game)query='';if(!canRead())return;opened=true;try{window.RoyalNav?.pushCurrent?.();setActiveNav(publicMode?'spy':'sosiska');activePage=publicMode?'spy':'sosiska';}catch{}render();await run(async e=>{notice='Загружаем список отслеживаемых команд…';render();await loadWatches(e);notice=finalNotice||(publicMode?'Выберите опубликованную команду.':'Введите название команды для поиска.');});}
  document.addEventListener('submit',event=>{
    if(event.target.matches('[data-sosiska-search]')){
      event.preventDefault();event.stopImmediatePropagation();if(busy)return;
      query=String(new FormData(event.target).get('query')||'').trim();event.target.querySelector('input')?.blur();
      run(async e=>{team=null;await switchAnalysis(null,e);records=[];candidates=[];details.clear();filters={};const d=await api('search',{query},e);candidates=d.candidates;searchWarnings=d.warnings;offset=0;notice=d.warnings.join(' ')||(!candidates.length?'Команды не найдены.':'');await hydrate(e);});return;
    }
    if(!event.target.matches('[data-sosiska-filters]'))return;
    event.preventDefault();event.stopImmediatePropagation();if(busy)return;
    let selected;try{selected=parseFilters(new FormData(event.target));}catch(error){notice=error.message;const status=document.querySelector('.sosiska-screen > [role="status"]');if(status)status.textContent=notice;return;}
    run(async e=>{
      filters=selected;offset=0;
      if(hasFilters(filters)){
        filterLoading=true;stopFilterLoading=false;notice='Проверяем подробности найденных команд…';render();
        try{await hydrate(e,true);}finally{if(e===epoch)filterLoading=false;}
      }
      if(e!==epoch||!opened)return;
      const unknown=candidates.filter(c=>!details.has(c.teamId)).length;
      notice=unknown&&hasFilters(filters)?'Не проверено команд: '+unknown+'. Примените фильтры ещё раз для повторной загрузки.':'По фильтрам найдено: '+visibleCandidates().length+'.';
    });
  },true);
  document.addEventListener('change',event=>{
    if(event.target?.matches?.('[data-sosiska-indefinite]')){
      const input=event.target.closest('details')?.querySelector('[data-sosiska-duration]');
      if(input)input.disabled=event.target.checked;
    }
  });
  window.addEventListener('click',event=>{
    const entry=event.target.closest?.('[data-sosiska-open]');if(entry){event.preventDefault();event.stopImmediatePropagation();open(entry.dataset.sosiskaOpen);return;}
    const target=event.target.closest?.('[data-sosiska-action]');if(!target)return;event.preventDefault();event.stopImmediatePropagation();const action=target.dataset.sosiskaAction;if(publicMode&&publicBlocked(action))return;
    if(!advanced()&&(action.startsWith('tournament')||action.startsWith('event-player')))return;
    if(action==='back'){const choosing=!!picker,focus=picker?.focus;reset();if(choosing)focus?.focus?.();else renderPage('home');return;}if(action==='stop-filters'){stopFilterLoading=true;return;}if(action==='stop-period'){stopPeriod=true;return;}if(busy)return;
    if(action==='unwatch'&&!window.confirm('Остановить оба режима отслеживания этой команды и безвозвратно удалить всю их историю?'))return;
    if(action==='export-download'&&exportReady?.requiresOwnerSession){run(async e=>{const token=session(),r=await fetch(exportReady.url,{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error('Не удалось скачать файл.');const blob=await r.blob();if(e!==epoch||session()!==token)throw Error('Сессия изменилась.');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=exportReady.fileName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);});return;}
    if(action==='export-download'){if(!exportReady){notice='Период изменён. Подготовьте файл ещё раз.';render();return;}const tg=window.Telegram?.WebApp;if(Date.parse(exportReady.expiresAt)<=Date.now()){exportReady=null;notice='Ссылка истекла. Подготовьте файл ещё раз.';render();return;}if(tg?.isVersionAtLeast?.('8.0')&&tg.downloadFile){tg.downloadFile({url:exportReady.url,file_name:exportReady.fileName});}else{const a=document.createElement('a');a.href=exportReady.url;a.download=exportReady.fileName;a.rel='noopener noreferrer';a.target='_blank';document.body.appendChild(a);a.click();a.remove();}return;}
    const chartModel=action==='chart-profile'?chartTarget(target)?.model:null;
    const chartLine=chartModel?.lines[Number(target.dataset.chartPlayerLine)];
    const chartPlayer=chartLine?.players?.find(p=>p.userId===target.dataset.chartPlayer);
    const chartProfile=chartPlayer?{player:chartPlayer,teamId:chartLine.teamId||team?.TeamId,period:chartLine.period}:null;
    const interval=Number(document.querySelector('[data-sosiska-interval]')?.value);
    const durationHours=document.querySelector('[data-sosiska-indefinite]')?.checked?null:Number(document.querySelector('[data-sosiska-duration]')?.value);
    run(async e=>{

      if(action==='folder-open'){folderOpen=target.dataset.folderId;folderDraft=null;return;}
      if(action==='folder-back'){folderOpen=null;folderDraft=null;return;}
      if(action==='folder-cancel'){folderDraft=null;return;}
      if(action==='folder-create'){folderDraft={id:null,name:'',teamIds:[],revision:folderState.revision};return;}
      if(action==='folder-edit'){const f=folderState.folders.find(f=>f.id===folderOpen);if(f)folderDraft={...f,teamIds:f.teamIds.filter(id=>watches.some(w=>w.teamId===id)),revision:folderState.revision};return;}
      if(action==='folder-delete'){
        if(!window.confirm('Удалить папку? Команды останутся под наблюдением и появятся без папки.'))return;
        folderState=await api('folderDelete',{folderId:folderOpen,revision:folderState.revision},e);folderOpen=null;folderDraft=null;notice='Папка удалена. Слежение за командами сохранено.';return;
      }

      if(action==='bind'){if(!picker)return;const id=target.dataset.teamId,data=details.get(id)||await api('team',{teamId:id},e);if(data.TeamId!==id)throw Error('Некорректный ID команды.');const choose=picker.choose,focus=picker.focus;reset();choose(data);focus?.focus?.();return;}
      if(action==='hour'){selectedHour=Number(target.dataset.hour);return;}
      if(action==='hour-close'){selectedHour=null;return;}
      if(action==='metric'){selectedHour=null;const next=target.dataset.metric;if(advanced()||['levels','crowns'].includes(next)){
        if(target.dataset.teamMetric==='true'){
          if(teamMetrics.has(next)){if(teamMetrics.size>1)teamMetrics.delete(next);}else teamMetrics.add(next);
          metric=teamMetrics.has(next)?next:[...teamMetrics].at(-1);
        }else{metric=next;teamMetrics=new Set([next]);}
      }return;}
      if(action==='profile-close'){profileFallback=null;const wasHistorical=playerId===profileId;profileId=null;if(wasHistorical)playerId=null;teamView=profileReturnView||'roster';profileReturnView='roster';return;}
      if(action==='profile'||action==='chart-profile'){
       if(action==='chart-profile'){
         if(!chartProfile)throw Error('Игрок не найден в выбранном графике.');
         if(chartProfile.teamId!==team?.TeamId||analysisMode==='selected'){
           const next=details.get(chartProfile.teamId)||await api('team',{teamId:chartProfile.teamId},e);
           if(next.TeamId!==chartProfile.teamId)throw Error('Команда не соответствует выбранному графику.');
           team=next;period=chartProfile.period||null;tournamentPeriod=null;playerId=null;eventPlayerId=null;eventPlayerScope=null;tournamentGroup=null;tournamentPlayers=null;tournamentTeamId=null;
           teamView='period';await switchAnalysis('team',e);
         }
         profileFallback=chartProfile.player.lastMember||{UserId:chartProfile.player.userId,Name:chartProfile.player.name};
       }
       const id=action==='chart-profile'?chartProfile.player.userId:target.dataset.profileId;
       if(!team?.Members.some(m=>m.UserId===id)&&!membershipPlayer(id)&&profileFallback?.UserId!==id)throw Error('Игрок не найден в истории команды.');if(teamView!=='profile')profileReturnView=teamView;profileId=id;teamView='profile';profileLoading=true;profileError='';render();
       try{const data=await api('profile',{userId:id},e);if(data.userId!==id)throw Error('Профиль не соответствует выбранному игроку.');profiles.set(id,data);}catch(error){if(error.stale)throw error;profileError='Подробная статистика не загрузилась. '+error.message;}finally{if(e===epoch)profileLoading=false;}
       render();setTimeout(()=>{if(e===epoch)document.querySelector('[data-player-profile]')?.scrollIntoView?.({behavior:'smooth',block:'start'});},0);return;}
      if(action==='player-close'){playerId=null;return;}
      if(action==='event-player-close'){eventPlayerId=null;eventPlayerScope=null;return;}
      if(action==='event-player'){
        const id=target.dataset.eventUser,scope=target.dataset.eventScope;
        if(!tournamentPeriod?.events?.get(scope)?.players?.has(id))throw Error('Очки выбранного игрока недоступны.');
        eventPlayerId=id;eventPlayerScope=scope;openSections.add('event-roster:'+team.TeamId+':'+scope);
        setTimeout(()=>{if(e===epoch&&opened)document.querySelector('[data-sosiska-event-person-detail]')?.scrollIntoView?.({behavior:'smooth',block:'start'});},0);
        return;
      }
      if(action==='player'){selectedHour=null;playerId=target.dataset.playerId;teamView='period';openSections.add('period-players:'+team.TeamId);if(!period?.complete)await loadPeriod(e);render();setTimeout(()=>{if(e===epoch)document.querySelector('.sosiska-player-detail')?.scrollIntoView?.({behavior:'smooth',block:'start'});},0);return;}
      if(action==='player-profile'){selectedHour=null;const id=target.dataset.playerId;if(!membershipPlayer(id))throw Error('Нет сохранённой истории этого игрока.');profileReturnView=teamView;playerId=null;profileId=id;teamView='profile';profileLoading=true;profileError='';render();if(!period?.complete)await loadPeriod(e);
       try{const data=await api('profile',{userId:id},e);if(data.userId!==id)throw Error('Профиль не соответствует выбранному игроку.');profiles.set(id,data);}catch(error){if(error.stale)throw error;profileError='Актуальный профиль и статистика не загрузились. '+error.message;}finally{if(e===epoch)profileLoading=false;}
       render();setTimeout(()=>{if(e===epoch)document.querySelector('[data-player-profile]')?.scrollIntoView?.({behavior:'smooth',block:'start'});},0);return;}
      if(action==='select-team'){const id=target.dataset.teamId;if(selected.has(id))selected.delete(id);else{if(selected.size>=5)throw Error('Выберите не более пяти команд.');selected.set(id,details.get(id)?.TeamName||watches.find(w=>w.teamId===id)?.teamName||candidates.find(c=>c.teamId===id)?.name||id);}comparison=null;await switchAnalysis('selected',e);return;}
      if(action==='clear-selection'){selected.clear();comparison=null;await switchAnalysis(team?'team':null,e);return;}
      if(action==='analysis-selected'){if(analysisMode!=='selected')return;if(selected.size<2)throw Error('Выберите от двух до пяти команд.');const params=analysisParams(),data=await api('analysis',params,e);if(!matchesAnalysis(data,params))throw Error('Ответ ИИ не соответствует выбранным командам.');analysis=data;schedulePoll();return;}
      if(action==='compare'){if(selected.size<2)throw Error('Выберите от двух до пяти команд.');const periods=[];comparison=null;
       for(const id of selected.keys()){notice='Загружаем историю: '+selected.get(id);render();const acc=SosiskaPeriod.createPeriodAccumulator(id,{retainIntervals:true,includeHelp:advanced()});let before,comparisonHistoryToken;
        for(;;){const page=await api('history',{teamId:id,limit:20,...(before?{before}:{}),...(publicMode&&comparisonHistoryToken?{historyToken:comparisonHistoryToken}:{})},e);if(publicMode&&page.historyToken){if(comparisonHistoryToken&&comparisonHistoryToken!==page.historyToken)throw Error('История изменилась. Повторите загрузку.');comparisonHistoryToken=page.historyToken;}if(!page.records.length)break;for(const r of page.records)acc.add(r);if(!page.nextBefore)break;if(before&&page.nextBefore>=before)throw Error('Ошибка порядка истории.');before=page.nextBefore;}
        periods.push(acc.result());}
       try{comparison=SosiskaPeriod.comparePeriods(periods);for(const row of comparison.teams){row.period=periods.find(p=>p.teamId===row.teamId);row.players=row.period?.players||[];}}catch(error){throw Error(error.message==='COMPARISON_NO_OVERLAP'?'У команд нет общего периода наблюдения.':'Для сравнения каждой команде нужны хотя бы два снимка и полная история.');}return;}
      if(action==='switch-game'){await open(target.dataset.game,publicMode);return;}
      if(action==='results'){eventPlayerId=null;eventPlayerScope=null;team=null;records=[];tournamentGroup=null;tournamentPlayers=null;tournamentTeamId=null;await switchAnalysis(null,e);return;}
      if(action==='clear-filters'){filters={};offset=0;notice='Фильтры сброшены.';await hydrate(e);return;}
      if(action==='next'||action==='prev'){offset+=action==='next'?size:-size;await hydrate(e);return;}
      if(action==='rk-battle'){
        if(game!=='rk'||!advanced())return;
        const group=await api('rkBattle',{},e);
        if(!group.available){notice='У Айи сейчас нет доступной битвы.';return;}
        const selectedTeam=await api('team',{teamId:group.selectedTeamId},e);
        team=selectedTeam;details.set(team.TeamId,team);
        profileId=null;profileError='';playerId=null;eventPlayerId=null;eventPlayerScope=null;
        selectedHour=null;exportFrom=exportTo='';exportReady=null;
        await switchAnalysis('team',e);
        records=[];period=null;tournamentPeriod=null;nextBefore=null;
        tournamentGroup=group;tournamentPlayers=null;tournamentTeamId=null;eventError='';
        teamView='tournament';notice='Доступная битва Айи загружена.';
        await loadPeriod(e);return;
      }
      if(action==='player-current-team'){const id=String(target.dataset.teamId||'');if(!/^[1-9]\d{0,18}$/.test(id))throw Error('У игрока не подтверждена команда.');const next=await api('team',{teamId:id},e);if(next.TeamId!==id)throw Error('Игровой сервер вернул другую команду.');team=next;details.set(id,next);profileId=null;profileReturnView='roster';profileLoading=false;profileError='';playerId=null;eventPlayerId=null;eventPlayerScope=null;selectedHour=null;exportFrom=exportTo='';exportReady=null;await switchAnalysis('team',e);records=[];period=null;tournamentPeriod=null;teamView='roster';nextBefore=null;tournamentGroup=null;tournamentPlayers=null;tournamentTeamId=null;await loadPeriod(e);notice='Открыта текущая команда игрока.';return;}
      if(action==='team'){eventPlayerId=null;eventPlayerScope=null;selectedHour=null;exportFrom=exportTo='';exportReady=null;const id=target.dataset.teamId;team=await api('team',{teamId:id},e);details.set(id,team);profileId=null;profileError='';await switchAnalysis('team',e);records=[];period=null;tournamentPeriod=null;playerId=null;teamView='period';nextBefore=null;tournamentGroup=null;tournamentPlayers=null;tournamentTeamId=null;await loadPeriod(e);return;}
      if(action==='tournament'||action==='tournament-refresh'){
        if(!team)return;
        teamView='tournament';eventError='';tournamentGroup=null;render();
        try{tournamentGroup=await api(game==='rm'?'eventGroup':'tournamentGroup',{teamId:team.TeamId},e);}
        catch(error){if(!error.stale)eventError=error.name==='AbortError'?'Сервер не ответил вовремя. Повторите загрузку.':error.message;throw error;}
        tournamentPlayers=null;tournamentTeamId=null;
        notice=tournamentGroup.available?(currentEventKind()==='battle'?'Таблица текущей битвы загружена.':'Таблица текущего турнира загружена.'):tournamentGroup.reason==='BATTLE_GROUP_SEARCH_PENDING'?'Ищем сетку битвы…':'Для этой команды данные события недоступны.';
          if(tournamentGroup.reason==='BATTLE_GROUP_SEARCH_PENDING'){
            const retryTeamId=team.TeamId;setTimeout(()=>{
              if(e===epoch&&opened&&teamView==='tournament'&&team?.TeamId===retryTeamId&&advanced())
                document.querySelector('[data-sosiska-action="tournament-refresh"]')?.click();
            },1500);
          }
        setTimeout(()=>{if(e===epoch&&opened)document.querySelector('[data-sosiska-team-content]')?.scrollIntoView?.({block:'start',behavior:'smooth'});},0);
        return;
      }
      if(action==='tournament-team'){
        if(!tournamentGroup?.available)return;
        const id=target.dataset.teamId;
        if(!tournamentGroup.teams.some(t=>t.teamId===id))throw Error('Команда вне турнирной группы.');
        const openedTeam=details.get(id)||await api('team',{teamId:id},e);
        if(openedTeam.TeamId!==id)throw Error('Команда не соответствует выбранному ID.');
        team=openedTeam;details.set(id,openedTeam);
        profileId=null;profileError='';records=[];period=null;tournamentPeriod=null;playerId=null;nextBefore=null;
        teamView='roster';exportFrom=exportTo='';exportReady=null;
        tournamentPlayers=null;tournamentTeamId=null;
        await switchAnalysis('team',e);
        notice='Команда открыта из турнирной сетки. Вы можете включить отслеживание.';
        setTimeout(()=>{if(e===epoch)document.querySelector('[data-sosiska-team-focus]')?.scrollIntoView?.({behavior:'smooth',block:'start'});},0);
        return;
      }
      if(action==='tournament-players'){
        if(!team||!tournamentGroup?.available)return;
        const id=target.dataset.teamId;
        if(!tournamentGroup.teams.some(t=>t.teamId===id))throw Error('Команда вне выбранной турнирной группы.');
        const data=await api(game==='rm'?'eventPlayers':'tournamentPlayers',{teamId:id},e);
        if(data.available&&data.kind&&data.kind!==tournamentGroup.kind)throw Error('Событие изменилось. Обновите таблицу.');
        if(data.available&&data.groupId!==tournamentGroup.groupId||data.available&&data.eventId!==tournamentGroup.eventId)throw Error('Турнир изменился. Обновите таблицу.');
        tournamentPlayers=data;tournamentTeamId=id;
        return;
      }
      if(action==='list'){await loadWatches(e);return;}
      if(action==='timeline'||action==='timeline-older'){const id=target.dataset.teamId,old=timelines.get(id);const data=await api('analysisTimeline',{jobId:analysis.jobId,teamId:id,limit:10,...(action==='timeline-older'?{before:old.nextBefore}:{})},e);timelines.set(id,{...data,points:action==='timeline-older'?[...old.points,...data.points]:data.points});return;}if(!team)return;
      if(action==='export'){let range;try{range=SosiskaPeriod.mskDateRange(exportFrom,exportTo);}catch{throw Error('Укажите корректные даты: начало не позже окончания.');}exportReady=await api('prepareExport',{teamId:team.TeamId,...range},e);notice='Файл готов к скачиванию.';return;}
      if(action==='analysis'){if(analysisMode!=='team')return;const data=await api('analysis',{teamId:team.TeamId},e);if(!matchesAnalysis(data,analysisParams()))throw Error('Ответ ИИ не соответствует выбранной команде.');analysis=data;timelines.clear();if(!data.available)notice=data.reason;schedulePoll();return;}
      if(action==='roster-view'||action==='left-members'||action==='new-members'){
        teamView=action==='roster-view'?'roster':action==='left-members'?'left':'joined';
        render();
        if(action!=='roster-view'&&!period?.complete)await loadPeriod(e);
        setTimeout(()=>{if(e===epoch&&opened)document.querySelector('[data-sosiska-team-content]')?.scrollIntoView?.({block:'start',behavior:'smooth'});},0);
        return;
      }
      if(action==='period'||action==='period-refresh'){
        if(action==='period')teamView='period';
        render();
        if(action==='period-refresh'||!period?.complete)await loadPeriod(e);
        setTimeout(()=>{if(e===epoch&&opened)document.querySelector('[data-sosiska-period-overview]')?.scrollIntoView?.({block:'start',behavior:'smooth'});},0);
        return;
      }
      if(action==='capture'){await api('capture',{teamId:team.TeamId},e);team=await api('team',{teamId:team.TeamId},e);details.set(team.TeamId,team);await loadPeriod(e);if(teamView==='history')await loadHistory(e);notice='Снимок сохранён.';return;}
      if(action==='history'||action==='older'){teamView='history';await loadHistory(e,action==='older');if(!records.length)notice='Снимков пока нет. Можно сохранить первый снимок.';return;}
      if(action==='watch'||action==='quick-watch'){const chosen=action==='quick-watch'?60:interval;if(!Number.isInteger(chosen)||chosen<1||chosen>10080)throw new Error('Интервал должен быть целым числом от 1 до 10080 минут.');const hours=action==='quick-watch'?80:durationHours;if(hours!==null&&(!Number.isInteger(hours)||hours<1||hours>8760))throw Error('Срок должен быть целым числом от 1 до 8760 часов.');await api('watch',{teamId:team.TeamId,intervalMinutes:chosen,durationHours:hours},e);notice='Настройки отслеживания сохранены: каждые '+chosen+' минут, '+(hours===null?'бессрочно':hours+' ч.')+'.';}
      if(action==='unwatch'){await api('unwatch',{teamId:team.TeamId},e);window.RoyalSpyAdmin?.invalidate?.();await open(game,false,'Оба режима отключены. Сервер удаляет всю историю команды.');return;}watches=(await api('list',{},e)).watches;syncExpiryTimer();
    });
  },true);
  if(typeof renderPage==='function'){const original=renderPage;renderPage=function(page){reset();const result=original(page);decorate();return result;};}
  window.addEventListener('royal:tracking-changed',event=>{if(opened&&event.detail?.purged&&event.detail.game===game){void open(game,publicMode,'Оба режима отключены. Сервер удаляет всю историю команды.');return;}if(opened&&!publicMode&&!busy){const e=epoch;void api('list',{},e).then(data=>{if(e===epoch&&opened){watches=data.watches;syncExpiryTimer();}}).catch(()=>{});}});
  function resetAccess(){const visible=opened;reset();if(visible){const panel=document.getElementById('panel');if(panel)panel.textContent='Сессия изменена. Откройте раздел заново.';}decorate();}
  window.addEventListener('royal:auth-ready',resetAccess);
  window.addEventListener('royal:admin-access-changed',resetAccess);
  for(const name of ['royal:access-denied','royal:fatal'])window.addEventListener(name,resetAccess);
  window.RoyalAdminDataV0600?.subscribe?.(event=>{if(event.type==='clear'&&['unauthorized','forbidden','session-changed'].includes(event.reason)){const visible=opened;reset();if(visible){const panel=document.getElementById('panel');if(panel)panel.textContent='Админская сессия завершена. Откройте приложение заново.';}}});
  function pickTeam(choose,selectedGame='rm'){publicMode=false;game=selectedGame==='rk'||selectedGame==='Royal Kingdom'?'rk':'rm';labels.Crown=game==='rk'?'Кубки':'Короны';labels.MinCrown=game==='rk'?'Кубки входа':'Короны входа';reset();if(!admin()||typeof choose!=='function')return;const focus=document.activeElement;focus?.blur?.();const host=document.createElement('div');host.className='team-live-picker-backdrop';document.body.appendChild(host);picker={host,choose,focus};opened=true;query='';notice='Найдите команду и проверьте лидера перед привязкой.';render();host.querySelector('input')?.focus();}
  decorate();window.RoyalSosiska={version:'0.6.31',open,openPublic:g=>open(g,true),pickTeam,filters:{parse:parseFilters,matches:matchesFilters,fields:teamFilterFields}};
})();

