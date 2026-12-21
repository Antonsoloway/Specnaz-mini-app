import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../sosiska-v061.js',import.meta.url),'utf8');
const periodSource=await readFile(new URL('../sosiska-period-v061.js',import.meta.url),'utf8');
const settle=async()=>{for(let i=0;i<8;i++)await new Promise(setImmediate);};
function setup({admin=true,responder,ownerMetrics=true,retryTimers}={}){
  const listeners={},docListeners={},tiles=[],calls=[],panel={innerHTML:'',hidden:false},grid={querySelector:selector=>tiles.find(x=>!x.removed&&(selector==='[data-sosiska-open]'||selector===('[data-sosiska-open="'+x.dataset.sosiskaOpen+'"]')))||null,querySelectorAll:()=>tiles.filter(x=>!x.removed),appendChild:b=>tiles.push(b)};
  const hosts=[];const document={body:{appendChild:n=>hosts.push(n)},activeElement:{focus(){}},querySelector:s=>s==='.grid'?grid:s==='[data-sosiska-interval]'?{value:'120'}:s==='[data-sosiska-duration]'?{value:'24'}:s==='[data-sosiska-action="tournament-refresh"]'&&panel.innerHTML.includes('tournament-refresh')?{click(){action('tournament-refresh')}}:null,getElementById:()=>panel,createElement:()=>({dataset:{},querySelector:()=>null,remove(){this.removed=true;}}),addEventListener:(type,fn)=>{docListeners[type]=fn;}};
  const context={document,authState:{role:{isChatAdmin:admin}},sessionToken:'session-a',activePage:'home',setActiveNav(){},renderPage(page){panel.innerHTML=page;},FormData:class{constructor(form){this.form=form;}get(name){return this.form.filters?this.form.filters[name]??'':this.form.query;}},Response,AbortController,setTimeout:(fn,ms)=>{if(retryTimers&&ms===1500){retryTimers.push(fn);return 0;}return setTimeout(fn,ms);},clearTimeout,console,fetch:async(url,init)=>{const b=JSON.parse(init.body);calls.push(b);return Response.json({ok:true,capabilities:{ownerTeamMetrics:ownerMetrics},data:await (b.operation==='folders'?{revision:0,folders:[]}:responder?responder(b):{watches:[]})});}};
  context.window={addEventListener:(type,fn)=>{listeners[type]=fn;},RoyalNav:{pushCurrent(){}},RoyalAdminDataV0600:{subscribe(fn){listeners.adminClear=fn;}}};vm.createContext(context);vm.runInContext(periodSource,context);vm.runInContext(source,context);
  const action=(name,id,extra={})=>listeners.click({target:{closest:s=>s==='[data-sosiska-action]'?{dataset:{sosiskaAction:name,teamId:id,...extra}}:null},preventDefault(){},stopImmediatePropagation(){}});
  const search=query=>docListeners.submit({target:{query,matches:selector=>selector==='[data-sosiska-search]',querySelector:()=>({blur(){}})},preventDefault(){},stopImmediatePropagation(){}});
  const filter=values=>docListeners.submit({target:{filters:values,matches:selector=>selector==='[data-sosiska-filters]'},preventDefault(){},stopImmediatePropagation(){}});
  return {context,tiles,calls,panel,action,search,filter,listeners,hosts};
}
test('tile only appears for admins and opening lists watches without enabling any',async()=>{
  const denied=setup({admin:false});assert.equal(denied.tiles.length,0);await denied.context.window.RoyalSosiska.open();assert.equal(denied.calls.length,0);
  const s=setup();assert.equal(s.tiles.length,2);await s.context.window.RoyalSosiska.open();assert.deepEqual(s.calls,[{operation:'list'},{operation:'folders'}]);assert.match(s.panel.innerHTML,/Отслеживание не включено/);
});
test('same-name results show description and leader, with HTML escaped',async()=>{
  const s=setup({responder:b=>b.operation==='list'?{watches:[]}:b.operation==='search'?{candidates:[{teamId:'1',name:'<img src=x onerror=evil()>',memberCount:1,sources:['search']}],warnings:[]}:{TeamId:'1',TeamName:'Team',Description:'<script>evil()</script>',Leader:'2',CoLeaders:[],Members:[{UserId:'2',Name:'Leader & Co',Level:1,Crown:0,HelpCount:0}]}});
  await s.context.window.RoyalSosiska.open();s.search('Team');await settle();assert.match(s.panel.innerHTML,/&lt;script&gt;/);assert.match(s.panel.innerHTML,/Leader &amp; Co/);assert.ok(!s.panel.innerHTML.includes('<script>evil'));assert.equal(s.calls.filter(x=>x.operation==='watch').length,0);
});
test('late response after navigation cannot overwrite another screen',async()=>{
  let release;const pending=new Promise(resolve=>{release=resolve;});const s=setup({responder:b=>b.operation==='search'?pending:{watches:[]}});
  await s.context.window.RoyalSosiska.open();s.search('Team');await settle();s.context.renderPage('players');release({candidates:[],warnings:[]});await settle();assert.equal(s.panel.innerHTML,'players');
});
test('explicit watch uses user interval; history renders changes and joins',async()=>{
  const raw={TeamId:'1',TeamName:'Team',Members:[{UserId:'2',Name:'Player',Level:100,Crown:2,HelpCount:7}],Leader:'2',CoLeaders:[],MinLevel:1,MinCrown:0};
  const s=setup({responder:b=>b.operation==='team'?raw:b.operation==='history'?{records:[{sequence:2,snapshot:{raw,capturedAt:'2026-10-11T20:00:00Z'},changes:{baseline:false,from:'2026-10-11T19:00:00Z',joined:[{Name:'New'}],left:[],members:[{name:'Player',changes:[{field:'Level',before:90,after:100,delta:10}]}],team:[],derived:[]}}],nextBefore:null}:{watches:[]}});
  await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();assert.match(s.panel.innerHTML,/Лидер/);s.action('watch');await settle();assert.deepEqual(s.calls.find(b=>b.operation==='watch'),{operation:'watch',teamId:'1',intervalMinutes:120,durationHours:24});s.action('history');await settle();assert.match(s.panel.innerHTML,/\+10/);assert.match(s.panel.innerHTML,/Вступили: New/);
});
test('analysis is escaped and tied to server dates, never generated automatically',async()=>{
  const s=setup({responder:b=>b.operation==='team'?{TeamId:'1',TeamName:'Team',Members:[]}:b.operation==='analysis'?{available:true,scope:'team',state:'done',processedSnapshots:30,summary:{text:'<b>Untrusted</b>'},teams:[{teamId:'1',teamName:'Team',count:30,text:'Report',from:'2026-10-11T19:00:00Z',to:'2026-10-11T20:00:00Z'}]}:{watches:[]}});await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();assert.equal(s.calls.filter(x=>x.operation==='analysis').length,0);s.action('analysis');await settle();assert.match(s.panel.innerHTML,/&lt;b&gt;Untrusted/);
});
test('no global analysis control or unscoped request is available',async()=>{
 const s=setup();await s.context.window.RoyalSosiska.open();s.action('analysis-all');await settle();
 assert.equal(s.calls.some(b=>b.operation==='analysis'||b.operation==='analysisStatus'),false);
 assert.ok(!s.panel.innerHTML.includes('data-sosiska-action="analysis-all"'));
});

const filterTeam=(id,level=10000,crown=0,leader='Лидер')=>({TeamId:String(id),TeamName:'Team '+id,Description:'Details '+id,Leader:'99',CoLeaders:[],MinLevel:100,MinCrown:0,Type:true,Members:[{UserId:'99',Name:leader,Level:level,Crown:crown,HelpCount:0},{UserId:'98',Name:'Member',Level:10000,Crown:0,HelpCount:0}]});
test('filters combine inclusive score, leader substring, member and entry ranges and team type',()=>{
 const api=setup().context.window.RoyalSosiska.filters;
 const f=api.parse(new Map(Object.entries({scoreMin:'30000',leader:'АЛ',membersMin:'2',membersMax:'2',entryLevelMin:'100',entryLevelMax:'100',entryCrownMax:'0',type:'open'})));
 const t=filterTeam('1',19000,1000,'Наталья');
 assert.equal(api.fields(t).score,30000);assert.equal(api.matches(t,f),true);
 assert.equal(api.matches({...t,Members:t.Members.map(m=>({...m,Crown:0}))},f),false);
 assert.equal(api.matches({...t,Type:false},f),false);
 assert.equal(api.matches(undefined,f),false);
 assert.equal(api.matches({...t,Members:[{UserId:'99',Name:'Наталья',Level:30000}]},{scoreMin:1}),false);
 assert.equal(api.matches({...t,Score:999999,Members:t.Members.map(m=>({...m,Level:0,Crown:0}))},{scoreMin:30000}),false);
});
test('invalid numeric ranges do not silently coerce negative, fractional or malformed filters',()=>{
 const api=setup().context.window.RoyalSosiska.filters;
 for(const values of [{scoreMin:'-1'},{scoreMin:'30.5'},{scoreMin:'30000x'},{membersMax:'51'},{membersMin:'30',membersMax:'20'},{type:'unknown'}]){
   assert.throws(()=>api.parse(new Map(Object.entries(values))));
 }
 assert.equal(api.parse(new Map([['scoreMin','0']])).scoreMin,0);
});
test('filtering checks candidates after first page and clearing keeps all original results',async()=>{
 const candidates=Array.from({length:6},(_,i)=>({teamId:String(i+1),name:'Team '+(i+1)}));
 const s=setup({responder:b=>b.operation==='search'?{candidates,warnings:[]}:b.operation==='team'?filterTeam(b.teamId,b.teamId==='6'?20000:10000,0,b.teamId==='6'?'Needle':'Other'):{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.search('Team');await settle();
 assert.equal(s.calls.filter(b=>b.operation==='team').length,4);
 s.filter({scoreMin:'30000',leader:'needle'});await settle();
 assert.match(s.panel.innerHTML,/Показано: 1 из 6/);assert.match(s.panel.innerHTML,/Team 6/);assert.match(s.panel.innerHTML,/Командные очки: 30000/);
 assert.equal(s.calls.filter(b=>b.operation==='team').length,6);
 s.action('clear-filters');await settle();assert.match(s.panel.innerHTML,/Показано: 6 из 6/);
 assert.equal(s.calls.filter(b=>['watch','capture'].includes(b.operation)).length,0);
});
test('failed detail remains explicitly unchecked and is retried without repeating cached reads',async()=>{
 let fail=true;
 const candidates=Array.from({length:5},(_,i)=>({teamId:String(i+1),name:'Team '+(i+1)}));
 const s=setup({responder:b=>{
  if(b.operation==='search')return {candidates,warnings:['Рейтинги временно недоступны.']};
  if(b.operation==='team'){if(b.teamId==='5'&&fail)throw new Error('network');return filterTeam(b.teamId,20000);}
  return {watches:[]};
 }});
 await s.context.window.RoyalSosiska.open();s.search('Team');await settle();
 s.filter({scoreMin:'30000'});await settle();assert.match(s.panel.innerHTML,/Не проверено команд: 1/);assert.match(s.panel.innerHTML,/Рейтинги временно недоступны/);
 fail=false;s.filter({scoreMin:'30000'});await settle();assert.match(s.panel.innerHTML,/Показано: 5 из 5/);
 assert.equal(s.calls.filter(b=>b.operation==='team'&&b.teamId==='1').length,1);
 assert.equal(s.calls.filter(b=>b.operation==='team'&&b.teamId==='5').length,2);
});
test('navigation during full filtering stops further reads and ignores late detail',async()=>{
 let release;
 const candidates=Array.from({length:6},(_,i)=>({teamId:String(i+1),name:'Team '+(i+1)}));
 const s=setup({responder:b=>b.operation==='search'?{candidates,warnings:[]}:b.operation==='team'?(b.teamId==='5'?new Promise(r=>{release=r;}):filterTeam(b.teamId,20000)):{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.search('Team');await settle();
 s.filter({scoreMin:'30000'});await settle();s.context.renderPage('players');release(filterTeam('5',20000));await settle();
 assert.equal(s.panel.innerHTML,'players');assert.equal(s.calls.some(b=>b.operation==='team'&&b.teamId==='6'),false);
});
test('stop full filtering leaves unverified count and does not read next candidate',async()=>{
 let release;
 const candidates=Array.from({length:6},(_,i)=>({teamId:String(i+1),name:'Team '+(i+1)}));
 const s=setup({responder:b=>b.operation==='search'?{candidates,warnings:[]}:b.operation==='team'?(b.teamId==='5'?new Promise(r=>{release=r;}):filterTeam(b.teamId,20000)):{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.search('Team');await settle();
 s.filter({scoreMin:'30000'});await settle();s.action('stop-filters');release(filterTeam('5',20000));await settle();
 assert.equal(s.calls.some(b=>b.operation==='team'&&b.teamId==='6'),false);assert.match(s.panel.innerHTML,/Не проверено команд: 1/);
});

test('full candidate hydration stops on revoked admin session or rate limiting',async()=>{
 for(const status of [401,403,429]){
  const candidates=Array.from({length:6},(_,i)=>({teamId:String(i+1),name:'Team '+(i+1)}));
  const s=setup({responder:b=>b.operation==='search'?{candidates,warnings:[]}:b.operation==='team'?filterTeam(b.teamId,20000):{watches:[]}});
  const original=s.context.fetch;s.context.fetch=async(url,init)=>{const b=JSON.parse(init.body);if(b.operation==='team'&&b.teamId==='5'){s.calls.push(b);return Response.json({ok:false,message:'Access or rate limit'}, {status});}return original(url,init);};
  await s.context.window.RoyalSosiska.open();s.search('Team');await settle();s.filter({scoreMin:'30000'});await settle();
  assert.equal(s.calls.some(b=>b.operation==='team'&&b.teamId==='6'),false);
  if(status===401||status===403)assert.ok(!s.panel.innerHTML.includes('Team 1'));
 }
});

test('roster is sorted and full period automatically covers more than one history page without AI',async()=>{
 const members=[{UserId:'2',Name:'Low',Level:100,Crown:0,HelpCount:0},{UserId:'3',Name:'High',Level:200,Crown:50,HelpCount:0}];
 const histories=Array.from({length:27},(_,i)=>({sequence:27-i,snapshot:{teamId:'1',capturedAt:new Date(Date.UTC(2026,9,13)+(27-i)*3600000).toISOString(),raw:{TeamName:'Team',Members:members.map(m=>({...m,Level:m.Level+27-i}))}},changes:{baseline:27-i===1}}));
 const s=setup({responder:b=>b.operation==='team'?{TeamId:'1',TeamName:'Team',Leader:'3',Members:members}:b.operation==='history'?(()=>{const records=histories.filter(r=>r.sequence<(b.before??Infinity)).slice(0,b.limit);return {records,nextBefore:records.at(-1)?.sequence>1?records.at(-1).sequence:null};})():b.operation==='analysisStatus'?{available:false,reason:'Key missing'}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();
 s.action('roster-view');await settle();assert.ok(s.panel.innerHTML.indexOf('data-player-id="3"')<s.panel.innerHTML.indexOf('data-player-id="2"'));
 s.action('period');await settle();assert.match(s.panel.innerHTML,/Весь период наблюдения/);assert.match(s.panel.innerHTML,/снимков: 27/);assert.match(s.panel.innerHTML,/Уровни: \+26/);
 assert.equal(s.calls.filter(b=>b.operation==='history').length,2);assert.ok(!s.panel.innerHTML.includes('&quot;Members&quot;'));assert.ok(!s.panel.innerHTML.includes('UserId'));
 assert.equal(s.calls.some(b=>['analysis','watch','capture'].includes(b.operation)),false);
});
test('activity charts open on player click and comparison only reads selected teams',async()=>{
 const history=id=>[2,1].map(n=>({sequence:n,snapshot:{teamId:id,capturedAt:new Date(Date.UTC(2026,9,13,n)).toISOString(),raw:{TeamName:'Team '+id,Members:[{UserId:'1',Name:'Idle',Level:1000,Crown:0,HelpCount:0},{UserId:'2',Name:'<Active>',Level:n*10,Crown:n*5,HelpCount:0}]}},changes:{baseline:n===1,joined:[],left:[],members:[]}}));
 const s=setup({responder:b=>b.operation==='list'?{watches:['1','2','3'].map(teamId=>({teamId,intervalMinutes:60}))}:b.operation==='history'?{records:history(b.teamId).slice(0,b.limit),nextBefore:null}:b.operation==='team'?{TeamId:b.teamId,TeamName:'Team '+b.teamId,Members:history(b.teamId)[0].snapshot.raw.Members}:b.operation==='analysis'?{available:false}:{available:false}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();assert.match(s.panel.innerHTML,/Темп активности команды/);assert.ok(s.panel.innerHTML.indexOf('&lt;Active&gt;')<s.panel.innerHTML.indexOf('<h4>Idle'));
 s.action('player',undefined,{playerId:'2'});await settle();assert.match(s.panel.innerHTML,/В какое время активнее/);assert.match(s.panel.innerHTML,/Точное время игры неизвестно/);assert.ok(!s.panel.innerHTML.includes('<Active>'));
 for(const id of ['1','2']){s.action('select-team',id);await settle();}const before=s.calls.length;s.action('compare');await settle();assert.match(s.panel.innerHTML,/Общий период/);assert.match(s.panel.innerHTML,/Темп команд/);assert.deepEqual([...new Set(s.calls.slice(before).map(x=>x.teamId))],['1','2']);
 s.action('analysis-selected');await settle();assert.deepEqual(s.calls.find(b=>b.operation==='analysis').teamIds,['1','2']);assert.equal(s.calls.some(b=>['capture','watch'].includes(b.operation)),false);
 s.context.renderPage('home');await s.context.window.RoyalSosiska.open();assert.ok(!s.panel.innerHTML.includes('Сравнение выбранных'));
});
test('AI failure renders actionable text rather than raw internal error code',async()=>{
 const s=setup({responder:b=>b.operation==='team'?{TeamId:'1',TeamName:'Team',Members:[]}:b.operation==='analysisStatus'?{available:true,scope:'team',state:'failed',teams:[{teamId:'1'}],processedSnapshots:5,error:'ANALYSIS_KEYS_REJECTED'}:{watches:[]}});await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();assert.match(s.panel.innerHTML,/отклонил подключённые ключи/);assert.ok(!s.panel.innerHTML.includes('ANALYSIS_KEYS_REJECTED'));
});
test('snapshot view omits unchanged and zero-growth members, retains growth and membership events',async()=>{
 const raw={TeamId:'1',TeamName:'Team',Members:[{UserId:'1',Name:'Idle',Level:100,Crown:0,HelpCount:0}]};
 const record={sequence:2,snapshot:{teamId:'1',capturedAt:'2026-10-13T10:00:00Z',raw},changes:{baseline:false,joined:[{Name:'New member'}],left:[{Name:'Left member'}],members:[{userId:'1',name:'Renamed but idle',changes:[{field:'Name',before:'Old',after:'New'}]},{userId:'2',name:'Active member',changes:[{field:'Level',before:10,after:20,delta:10}]},{userId:'3',name:'Reset member',changes:[{field:'Crown',before:10,after:0,delta:-10}]}]}};
 const s=setup({responder:b=>b.operation==='team'?raw:b.operation==='history'?{records:[record],nextBefore:null}:{watches:[]}});await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('history');await settle();
 assert.match(s.panel.innerHTML,/Active member/);assert.match(s.panel.innerHTML,/New member/);assert.match(s.panel.innerHTML,/Left member/);for(const name of ['Renamed but idle','Reset member','Без наблюдаемого прироста'])assert.ok(!s.panel.innerHTML.includes(name));
});
test('opening another player replaces the single inline chart and keeps labels readable',async()=>{
 const raw={TeamId:'1',TeamName:'Team',Members:[{UserId:'1',Name:'First',Level:10,Crown:0,HelpCount:0},{UserId:'2',Name:'Second',Level:20,Crown:0,HelpCount:0}]};
 const records=[2,1].map(n=>({sequence:n,snapshot:{teamId:'1',capturedAt:new Date(Date.UTC(2026,9,13,n)).toISOString(),raw:{...raw,Members:raw.Members.map(m=>({...m,Level:m.Level+n}))}},changes:{baseline:n===1}}));
 const s=setup({responder:b=>b.operation==='team'?raw:b.operation==='history'?{records,nextBefore:null}:{watches:[]}});await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('player',undefined,{playerId:'1'});await settle();assert.match(s.panel.innerHTML,/First · активность/);
 s.action('player',undefined,{playerId:'2'});await settle();assert.equal((s.panel.innerHTML.match(/class="sosiska-player-detail"/g)||[]).length,1);assert.ok(!s.panel.innerHTML.includes('First · активность'));assert.match(s.panel.innerHTML,/Second · активность/);assert.match(s.panel.innerHTML,/В среднем/);assert.match(s.panel.innerHTML,/Значения по интервалам/);assert.equal((s.panel.innerHTML.match(/class="sosiska-hour-cell"/g)||[]).length,24);assert.match(s.panel.innerHTML,/viewBox="0 0 360 295"/);
});

test('team and comparison reports belong to their exact screen and restore by scoped status',async()=>{
 const report=(ids,scope)=>({available:true,scope,state:'done',processedSnapshots:ids.length,summary:{text:'Report '+ids.join(',')},teams:ids.map(teamId=>({teamId,text:'Only '+teamId}))});
 const s=setup({responder:b=>b.operation==='team'?{TeamId:b.teamId,TeamName:'Team '+b.teamId,Members:[]}:b.operation==='list'?{watches:['1','2','3'].map(teamId=>({teamId}))}:b.operation==='analysis'||b.operation==='analysisStatus'?report(b.teamId?[b.teamId]:b.teamIds,b.teamId?'team':'selected'):{records:[],nextBefore:null}});
 await s.context.window.RoyalSosiska.open();assert.ok(!s.panel.innerHTML.includes('Report'));
 s.action('team','1');await settle();assert.match(s.panel.innerHTML,/Report 1/);s.action('analysis');await settle();assert.deepEqual(s.calls.find(b=>b.operation==='analysis'),{operation:'analysis',teamId:'1'});
 s.action('team','2');await settle();assert.match(s.panel.innerHTML,/Report 2/);assert.ok(!s.panel.innerHTML.includes('Only 1'));
 s.action('select-team','1');await settle();assert.ok(!s.panel.innerHTML.includes('Report 2'));
 s.action('select-team','3');await settle();assert.match(s.panel.innerHTML,/Report 1,3/);assert.ok(!s.panel.innerHTML.includes('Only 2'));assert.ok(!s.panel.innerHTML.includes('data-sosiska-action="analysis"'));
 s.action('analysis-selected');await settle();assert.deepEqual(s.calls.filter(b=>b.operation==='analysis').at(-1),{operation:'analysis',teamIds:['1','3']});
 s.action('team','2');await settle();assert.match(s.panel.innerHTML,/Report 2/);assert.ok(!s.panel.innerHTML.includes('Report 1,3'));assert.ok(!s.panel.innerHTML.includes('data-sosiska-action="analysis-selected"'));
 s.action('results');await settle();assert.ok(!s.panel.innerHTML.includes('Report'));
 assert.equal(s.calls.some(b=>['analysis','analysisStatus'].includes(b.operation)&&!b.teamId&&!b.teamIds),false);
});

test('late polling response from previous team cannot overwrite the newly opened report',async()=>{
 let poll,release;
 const report=(id,state='done')=>({available:true,jobId:'00000000-0000-4000-8000-000000000001',scope:'team',state,processedSnapshots:1,summary:{text:'Summary '+id},teams:[{teamId:id,text:'Only '+id}]});
 const s=setup({responder:b=>b.operation==='team'?{TeamId:b.teamId,TeamName:'Team '+b.teamId,Members:[]}:b.operation==='analysisStatus'?(b.jobId?new Promise(r=>{release=r;}):report(b.teamId,b.teamId==='1'?'running':'done')):b.operation==='history'?{records:[],nextBefore:null}:{watches:[]}});
 s.context.setTimeout=(fn,ms)=>{if(ms===5000)poll=fn;return 1;};s.context.clearTimeout=()=>{};
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();const pending=poll();await settle();
 s.action('team','2');await settle();assert.match(s.panel.innerHTML,/Summary 2/);
 release(report('1'));await pending;assert.match(s.panel.innerHTML,/Summary 2/);assert.ok(!s.panel.innerHTML.includes('Only 1'));
});


test('clicking a roster member opens detailed native profile and close returns to roster',async()=>{
 const members=[{UserId:'777',Name:'First',Level:100,Crown:5,HelpCount:3},{UserId:'778',Name:'Second',Level:80,Crown:2,HelpCount:0}];
 const s=setup({responder:b=>b.operation==='team'?{TeamId:'1',TeamName:'Team',Members:members}:b.operation==='profile'?{userId:b.userId,name:b.userId==='777'?'First':'Second',level:100,crown:5,joinedAt:'1685577600',teamName:'Team',stats:{totalCrown:'32155',highestCrown:'14244',leagueWins:'10',firstTryWins:'15257',helpsMade:'1046',helpsReceived:'0',areasCompleted:'160',collectionsCompleted:'12',setsCompleted:'199'},fetchedAt:'2026-10-13T20:00:00Z'}:b.operation==='history'?{records:[],nextBefore:null}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('roster-view');await settle();assert.match(s.panel.innerHTML,/Открыть профиль First/);
 s.action('profile',undefined,{profileId:'777'});await settle();assert.deepEqual(s.calls.find(b=>b.operation==='profile'),{operation:'profile',userId:'777'});
 for(const label of ['Статистика лиги','Всего корон','Больше всего корон','Победы в лигах','Побед с первой попытки','Оказанная помощь','Полученная помощь','Пройдено территорий','Собрано коллекций','Завершено наборов','06.2023'])assert.ok(s.panel.innerHTML.includes(label));assert.match(s.panel.innerHTML,/32\s155/);
 s.action('profile-close');await settle();assert.ok(!s.panel.innerHTML.includes('data-player-profile'));assert.match(s.panel.innerHTML,/Открыть профиль Second/);
 s.action('profile',undefined,{profileId:'778'});await settle();assert.match(s.panel.innerHTML,/<h4>Second<\/h4>/);
 assert.equal(s.calls.some(b=>['watch','capture','analysis'].includes(b.operation)),false);
});
test('departed member opens live profile, reports current team and navigates to that team',async()=>{
 const member=(id,name,level)=>({UserId:id,Name:name,Level:level,Crown:20,HelpCount:3});
 const oldTeam={TeamId:'1',TeamName:'Old team',Members:[member('A','Still here',100)],Leader:'A'};
 const currentTeam={TeamId:'2',TeamName:'Current team',Members:[member('B','Former player',200)],Leader:'B'};
 const history=[2,1].map(n=>({sequence:n,snapshot:{teamId:'1',capturedAt:new Date(Date.UTC(2026,9,13,n)).toISOString(),raw:{TeamName:'Old team',Members:n===2?[member('A','Still here',100)]:[member('A','Still here',99),member('B','Former player',90)]}},changes:{baseline:n===1}}));
 const s=setup({responder:b=>{
  if(b.operation==='team')return b.teamId==='2'?currentTeam:oldTeam;
  if(b.operation==='history')return b.teamId==='2'?{records:[],nextBefore:null}:{records:history,nextBefore:null};
  if(b.operation==='profile')return {userId:'B',name:'Former player',level:250,crown:900,teamId:'2',teamName:'Current team',teamLogo:1,joinedAt:'1685577600',stats:{totalCrown:'12345',highestCrown:'900',leagueWins:'12',firstTryWins:'700',helpsMade:'80',helpsReceived:'20',areasCompleted:'140',collectionsCompleted:'8',setsCompleted:'90'},fetchedAt:'2026-10-13T20:00:00Z'};
  return {watches:[]};
 }});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('left-members');await settle();
 assert.match(s.panel.innerHTML,/data-sosiska-action="player-profile" data-player-id="B"/);assert.match(s.panel.innerHTML,/Former player/);
 s.action('player-profile',undefined,{playerId:'B'});await settle();
 assert.deepEqual(s.calls.find(b=>b.operation==='profile'),{operation:'profile',userId:'B'});
 assert.match(s.panel.innerHTML,/Сейчас в команде/);assert.match(s.panel.innerHTML,/Current team/);assert.doesNotMatch(s.panel.innerHTML,/sosiska-player-detail/);
 assert.ok(s.panel.innerHTML.includes('12 345')||s.panel.innerHTML.includes('12 345'));assert.match(s.panel.innerHTML,/В истории команды Old team: вступлений 0 · выходов 1/);
 s.action('profile-close');await settle();assert.match(s.panel.innerHTML,/data-membership-view="left"/);
 s.action('player-profile',undefined,{playerId:'B'});await settle();
 s.action('player-current-team','2');await settle();
 assert.equal(s.calls.filter(b=>b.operation==='team').at(-1).teamId,'2');
 assert.match(s.panel.innerHTML,/Current team/);assert.match(s.panel.innerHTML,/Former player/);assert.doesNotMatch(s.panel.innerHTML,/Old team/);
 assert.equal(s.calls.some(b=>b.operation==='watch'||b.operation==='capture'),false);
});

test('departed roster row opens the same native profile and returns to roster without the activity chart',async()=>{
 const member=(id,name,level)=>({UserId:id,Name:name,Level:level,Crown:20,HelpCount:3});
 const oldTeam={TeamId:'1',TeamName:'Old team',Members:[member('A','Still here',100)],Leader:'A'};
 const history=[2,1].map(n=>({sequence:n,snapshot:{teamId:'1',capturedAt:new Date(Date.UTC(2026,9,13,n)).toISOString(),raw:{TeamName:'Old team',Members:n===2?[member('A','Still here',100)]:[member('A','Still here',99),member('B','Former player',90)]}},changes:{baseline:n===1}}));
 const s=setup({responder:b=>b.operation==='team'?oldTeam:b.operation==='history'?{records:history,nextBefore:null}:b.operation==='profile'?{userId:'B',name:'Former player',level:250,crown:900,teamId:'2',teamName:'Current team',stats:{totalCrown:'12345'},fetchedAt:'2026-10-13T20:00:00Z'}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('roster-view');await settle();
 assert.match(s.panel.innerHTML,/data-sosiska-action="player-profile"[^>]*data-player-id="B"/);
 s.action('player-profile',undefined,{playerId:'B'});await settle();
 assert.match(s.panel.innerHTML,/Former player/);assert.doesNotMatch(s.panel.innerHTML,/sosiska-player-detail/);
 s.action('profile-close');await settle();assert.match(s.panel.innerHTML,/data-sosiska-action="roster-view"/);
 assert.equal(s.calls.some(b=>b.operation==='watch'||b.operation==='capture'),false);
});

test('RK departed member uses RK profile and team routes without RM statistics or ID crossover',async()=>{
 const member=(id,name)=>({UserId:id,Name:name,Level:500,Crown:80,HelpCount:2});
 const oldTeam={TeamId:'101',TeamName:'RK old team',Members:[member('A','Still here')]};
 const currentTeam={TeamId:'202',TeamName:'RK current team',Members:[member('B','RK former player')]};
 const history=[2,1].map(n=>({sequence:n,snapshot:{teamId:'101',capturedAt:new Date(Date.UTC(2026,9,13,n)).toISOString(),raw:{TeamName:'RK old team',Members:n===2?[member('A','Still here')]:[member('A','Still here'),member('B','RK former player')]}},changes:{baseline:n===1}}));
 const s=setup({responder:b=>{
  if(b.operation==='team')return b.teamId==='202'?currentTeam:oldTeam;
  if(b.operation==='history')return b.teamId==='202'?{records:[],nextBefore:null}:{records:history,nextBefore:null};
  if(b.operation==='profile')return {userId:'B',name:'RK former player',level:800,crown:9000,teamId:'202',teamName:'RK current team',stats:{totalCup:'123456',highestCup:'12000',arenaWins:'55',firstTryWins:'800',levelWins:'900',helpsMade:'20',highestWeeklyWins:'40',collectionsCompleted:'7',districtsBuilt:'12'},game:'rk',fetchedAt:'2026-10-13T20:00:00Z',cacheStatus:'live'};
  return {watches:[]};
 }});
 await s.context.window.RoyalSosiska.open('rk');s.action('team','101');await settle();s.action('left-members');await settle();s.action('player-profile',undefined,{playerId:'B'});await settle();
 assert.deepEqual(s.calls.find(b=>b.operation==='profile'),{operation:'profile',game:'rk',userId:'B'});
 assert.match(s.panel.innerHTML,/Статистика арены/);assert.match(s.panel.innerHTML,/Всего кубков/);assert.match(s.panel.innerHTML,/123 456/);
 assert.doesNotMatch(s.panel.innerHTML,/Всего корон|Больше всего корон/);
 s.action('player-current-team','202');await settle();
 assert.deepEqual(s.calls.filter(b=>b.operation==='team').at(-1),{operation:'team',game:'rk',teamId:'202'});
 assert.match(s.panel.innerHTML,/RK current team/);assert.match(s.panel.innerHTML,/RK former player/);
});

test('departed member with verified TeamId zero is explicitly shown without a team link',async()=>{
 const oldTeam={TeamId:'1',TeamName:'Old team',Members:[{UserId:'A',Name:'Still here',Level:100,Crown:1}]};
 const history=[2,1].map(n=>({sequence:n,snapshot:{teamId:'1',capturedAt:new Date(Date.UTC(2026,9,13,n)).toISOString(),raw:{TeamName:'Old team',Members:n===2?oldTeam.Members:[...oldTeam.Members,{UserId:'B',Name:'No team',Level:50,Crown:0}]}},changes:{baseline:n===1}}));
 const s=setup({responder:b=>b.operation==='team'?oldTeam:b.operation==='history'?{records:history,nextBefore:null}:b.operation==='profile'?{userId:'B',name:'No team',level:60,crown:0,teamId:'0',teamName:'',stats:{},fetchedAt:'2026-10-13T20:00:00Z'}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('left-members');await settle();s.action('player-profile',undefined,{playerId:'B'});await settle();
 assert.match(s.panel.innerHTML,/Сейчас без команды/);assert.match(s.panel.innerHTML,/Без команды/);
 assert.equal(s.panel.innerHTML.includes('data-sosiska-action="player-current-team"'),false);
});

test('missing current TeamId remains unknown rather than claiming no team',async()=>{
 const oldTeam={TeamId:'1',TeamName:'Old team',Members:[{UserId:'A',Name:'Still here',Level:100,Crown:1}]};
 const history=[2,1].map(n=>({sequence:n,snapshot:{teamId:'1',capturedAt:new Date(Date.UTC(2026,9,13,n)).toISOString(),raw:{TeamName:'Old team',Members:n===2?oldTeam.Members:[...oldTeam.Members,{UserId:'B',Name:'Unknown team',Level:50,Crown:0}]}},changes:{baseline:n===1}}));
 const s=setup({responder:b=>b.operation==='team'?oldTeam:b.operation==='history'?{records:history,nextBefore:null}:b.operation==='profile'?{userId:'B',name:'Unknown team',level:60,crown:0,stats:{},fetchedAt:'2026-10-13T20:00:00Z'}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('left-members');await settle();s.action('player-profile',undefined,{playerId:'B'});await settle();
 assert.match(s.panel.innerHTML,/Текущую команду не удалось подтвердить/);assert.match(s.panel.innerHTML,/Статус не подтверждён/);
 assert.doesNotMatch(s.panel.innerHTML,/Сейчас без команды|Без команды/);
 assert.equal(s.panel.innerHTML.includes('data-sosiska-action="player-current-team"'),false);
});

test('failed or mismatched profile never supplies fabricated lifetime statistics',async()=>{
 const s=setup({responder:b=>b.operation==='team'?{TeamId:'1',TeamName:'Team',Members:[{UserId:'777',Name:'Player',Level:100,Crown:4}]}:b.operation==='profile'?{userId:'778',name:'Wrong person',stats:{totalCrown:'999'}}:b.operation==='history'?{records:[],nextBefore:null}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('profile',undefined,{profileId:'777'});await settle();assert.match(s.panel.innerHTML,/Профиль не соответствует/);assert.ok(!s.panel.innerHTML.includes('Wrong person'));assert.ok(!s.panel.innerHTML.includes('>999<'));assert.match(s.panel.innerHTML,/Повторить загрузку/);
});


test('CRM picker reuses filters, binds decoded ID without list/history/monitor calls and preserves editor',async()=>{
 const t={TeamId:'12',TeamName:'Picked',Leader:'2',CoLeaders:[],Members:[{UserId:'2',Name:'Leader',Level:20,Crown:2}],Type:true,MinLevel:10,MinCrown:0};
 const s=setup({responder:b=>b.operation==='search'?{candidates:[{teamId:'12',name:'Picked'}],warnings:[]}:t});
 s.panel.innerHTML='existing editor';let chosen;
 s.context.window.RoyalSosiska.pickTeam(data=>chosen=data);s.search('Picked');await settle();
 assert.match(s.hosts[0].innerHTML,/Привязать эту команду/);assert.match(s.hosts[0].innerHTML,/Ник лидера содержит/);assert.ok(!s.hosts[0].innerHTML.includes('Выбрать для сравнения'));
 s.filter({scoreMin:'10',leader:'Leader',type:'open'});await settle();s.action('bind','12');await settle();
 assert.equal(chosen.TeamId,'12');assert.equal(s.panel.innerHTML,'existing editor');assert.equal(s.hosts[0].removed,true);
 assert.ok(s.calls.every(c=>['search','team'].includes(c.operation)));
});
test('picker cancellation discards late search results and does not navigate editor',async()=>{
 let release;const pending=new Promise(resolve=>release=resolve),s=setup({responder:()=>pending});s.panel.innerHTML='editor';let selected=false;
 s.context.window.RoyalSosiska.pickTeam(()=>selected=true);s.search('Delayed');await settle();s.action('back');release({candidates:[],warnings:[]});await settle();
 assert.equal(selected,false);assert.equal(s.panel.innerHTML,'editor');assert.equal(s.hosts[0].removed,true);
});

test('Aia tournament group and selected opponents render without automatically capturing or watching',async()=>{
 const roster={TeamId:'10',TeamName:'BOLTAMnet',Description:'Test',Leader:'111',CoLeaders:[],Type:false,Members:[{UserId:'111',Name:'Alice',Level:10,Crown:0,HelpCount:0}]};
 const group={available:true,kind:'tournament',selectedTeamId:'10',eventId:88,groupId:'20',observedAt:1792245600000,teams:[{teamId:'10',name:'BOLTAMnet',position:1,score:158400},{teamId:'11',name:'<script>opponent</script>',position:2,score:35000}]};
 const players={available:true,teamId:'11',groupId:'20',eventId:88,teamScore:35000,observedAt:1792245600000,playersVerified:true,scoresComplete:false,knownScoreSum:20000,players:[{userId:'555',name:'<b>Bob</b>',score:20000},{userId:'556',name:'Unknown',score:null}]};
 const s=setup({responder:b=>b.operation==='team'?roster:b.operation==='eventGroup'?group:b.operation==='eventPlayers'?players:b.operation==='history'?{records:[],nextBefore:null}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','10');await settle();assert.equal(s.calls.filter(x=>x.operation==='eventGroup').length,0);
 s.action('tournament');await settle();assert.match(s.panel.innerHTML,/группа из 2 команд/);
 assert.ok(!s.panel.innerHTML.includes('<script>opponent</script>'));
 s.action('tournament-players','11');await settle();assert.match(s.panel.innerHTML,/Личные турнирные очки/);
 assert.match(s.panel.innerHTML,/Часть личных очков недоступна/);assert.ok(!s.panel.innerHTML.includes('<b>Bob</b>'));
 assert.equal(s.calls.filter(x=>x.operation==='eventPlayers').length,1);
 assert.equal(s.calls.filter(x=>['watch','capture'].includes(x.operation)).length,0);
});

test('tournament snapshot history counts only same-event gains, not tournament switches or unknown scores',async()=>{
 const members=[{UserId:'111',Name:'<Player>',Level:10,Crown:0,HelpCount:0}];
 const data={TeamId:'10',TeamName:'BOLTAMnet',Members:members,Leader:'111',CoLeaders:[],MinLevel:1,MinCrown:0};
 const record=(sequence,eventId,teamScore,change)=>{
  const raw={TeamName:'BOLTAMnet',Members:members};
  return {sequence,snapshot:{teamId:'10',capturedAt:new Date(Date.UTC(2026,9,17,17+sequence)).toISOString(),raw,
   tournament:{available:true,teamId:'10',eventId,groupId:'555',teamScore,groupObservedAt:1792245600000}},
   changes:{baseline:sequence===1,joined:[],left:[],members:[],team:[],derived:[],tournament:change}};
 };
 const rows=[
  record(3,78,1000,{comparable:false,reason:'TOURNAMENT_CHANGED'}),
  record(2,77,100,{comparable:true,teamScoreDelta:10,players:[{userId:'111',name:'<Player>',delta:8}],teams:[]}),
  record(1,77,90,{comparable:false,reason:'TOURNAMENT_DATA_MISSING'})
 ];
 const s=setup({responder:b=>b.operation==='team'?data:b.operation==='history'?{records:rows.slice(0,b.limit),nextBefore:null}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','10');await settle();
 assert.match(s.panel.innerHTML,/Турнирные очки по снимкам/);
 assert.match(s.panel.innerHTML,/сопоставимых интервалов: 1/);
 assert.match(s.panel.innerHTML,/прирост команды/);
 assert.ok(!s.panel.innerHTML.includes('<Player>'));
 assert.ok(!s.panel.innerHTML.includes('прирост команды: <b>+1 010</b>'));
 s.action('history');await settle();
 assert.match(s.panel.innerHTML,/Начался другой турнир или изменилась группа/);
 assert.match(s.panel.innerHTML,/&lt;Player&gt; \+8/);
 assert.ok(!s.panel.innerHTML.includes('<Player>'));
 // The full-period analytics card is permanent, independent of the upper tab.
 for(const tab of ['history','roster-view','left-members','new-members','tournament','period']){
   if(tab!=='history')s.action(tab);
   await settle();
   assert.match(s.panel.innerHTML,/data-sosiska-period-overview/,tab);
   assert.match(s.panel.innerHTML,/Весь период наблюдения/,tab);
   assert.match(s.panel.innerHTML,/снимков: 3/,tab);
   assert.match(s.panel.innerHTML,/Турнирные очки по снимкам/,tab);
   assert.equal([...s.panel.innerHTML.matchAll(/<h3>Весь период наблюдения<\/h3>/g)].length,1,
     'full-period section is persistent without duplicate copies for '+tab);
   if(tab==='tournament')assert.match(s.panel.innerHTML,/<h3>Командн(?:ый турнир|ая битва)<\/h3>/);
   if(tab==='roster-view')assert.doesNotMatch(s.panel.innerHTML,/data-sosiska-tournament/);
 }
});

test('calendar alternates tournament and battle, chests have no inferred completion time',()=>{
 const ui=setup();const cycle=ui.context.window.RoyalMatchEventCycle.windowAt;
 const friday=Date.UTC(2026,9,16,8);
 assert.equal(cycle(friday).phase,'tournament');
 assert.equal(cycle(friday+3*86400000-1).phase,'tournament');
 assert.equal(cycle(friday+3*86400000).phase,'chests');
 assert.equal(cycle(friday+7*86400000).phase,'battle');
 assert.equal(cycle(friday+10*86400000).phase,'chests');
 assert.equal(cycle(friday+14*86400000).phase,'tournament');
 assert.equal(cycle(friday).end,Date.UTC(2026,9,19,8));
});
test('exact-ID standings link focuses opponent and quick watch is explicit',async()=>{
 const roster=id=>({TeamId:id,TeamName:id==='10'?'SEHAT':'Korea war',Members:[{UserId:'77',Name:'P',Level:1,Crown:0}],Leader:'77',CoLeaders:[],MinLevel:1,MinCrown:0});
 const group={available:true,kind:'tournament',eventId:68,groupId:'123',observedAt:1792245600000,teams:[{teamId:'10',name:'SEHAT',position:1,score:100},{teamId:'11',name:'Korea war',position:2,score:50}]};
 let watches=[];
 const ui=setup({responder:b=>b.operation==='team'?roster(b.teamId):b.operation==='eventGroup'?group:b.operation==='history'?{records:[],nextBefore:null}:b.operation==='watch'?(watches.push(b),{}):{watches:watches.map(w=>({teamId:w.teamId,intervalMinutes:w.intervalMinutes}))}});
 await ui.context.window.RoyalSosiska.open();ui.action('team','10');await settle();
 ui.action('tournament');await settle();
 assert.match(ui.panel.innerHTML,/data-sosiska-action="tournament-team"/);
 ui.action('tournament-team','11');await settle();
 assert.match(ui.panel.innerHTML,/Korea war/);
 assert.match(ui.panel.innerHTML,/Включить слежение · 60 мин/);
 assert.equal(watches.length,0);
 ui.action('quick-watch');await settle();
 assert.deepEqual(watches,[{operation:'watch',teamId:'11',intervalMinutes:60,durationHours:80}]);
});

test('tournament and roster are exclusive tabs, never two panels stacked',async()=>{
 const data=filterTeam('12'),group={available:true,groupId:'555',eventId:90,observedAt:1792245600000,
  teams:[{teamId:'12',name:'Team 12',score:340,position:1}]};
 const s=setup({responder:b=>b.operation==='team'?data:b.operation==='eventGroup'?group:b.operation==='history'?{records:[],nextBefore:null}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();
 s.action('team','12');await settle();
 s.action('tournament');await settle();
 assert.match(s.panel.innerHTML,/data-sosiska-tournament/);
 assert.doesNotMatch(s.panel.innerHTML,/sosiska-roster/);
 s.action('roster-view');await settle();
 assert.match(s.panel.innerHTML,/sosiska-roster/);
 assert.doesNotMatch(s.panel.innerHTML,/data-sosiska-tournament/);
 s.action('tournament');await settle();
 assert.match(s.panel.innerHTML,/data-sosiska-tournament/);
 s.action('history');await settle();
 assert.doesNotMatch(s.panel.innerHTML,/data-sosiska-tournament/);
});
test('initially pending watches are loading, not reported as disabled',async()=>{
 let release;const pending=new Promise(done=>{release=done;});
 const s=setup({responder:b=>b.operation==='list'?pending:{watches:[]}});
 const opening=s.context.window.RoyalSosiska.open();await settle();
 assert.match(s.panel.innerHTML,/Загружаем список отслеживаемых команд/);
 assert.doesNotMatch(s.panel.innerHTML,/Отслеживание не включено/);
 release({watches:[]});await opening;await settle();
 assert.match(s.panel.innerHTML,/Отслеживание не включено/);
});
test('watch list renders and buttons re-enable before any optional history completes',async()=>{
 const releases=[];
 const watchers=['12','13','14','15'].map(teamId=>({teamId,intervalMinutes:60,enabled:true}));
 const s=setup({responder:b=>b.operation==='list'?{watches:watchers}:
  b.operation==='history'?new Promise(resolve=>releases.push(resolve)):
  b.operation==='team'?filterTeam(b.teamId):{watches:watchers}});
 await s.context.window.RoyalSosiska.open();
 await settle();
 assert.equal(s.calls.filter(c=>c.operation==='history').length,2,'bounded parallel decoration');
 assert.match(s.panel.innerHTML,/Отслеживаемые команды/);
 assert.match(s.panel.innerHTML,/Команда без названия/);
 assert.match(s.panel.innerHTML,/data-team-id="14"/);
 assert.doesNotMatch(s.panel.innerHTML,/Отслеживание не включено/);
 assert.doesNotMatch(s.panel.innerHTML,/Получаем данные/);
 assert.match(s.panel.innerHTML,/data-sosiska-action="list"/);
 assert.doesNotMatch(s.panel.innerHTML,/data-sosiska-action="list"\s+disabled/);
 for(let cycle=0;cycle<3;cycle++){
   const pending=releases.splice(0);
   for(const release of pending)release({records:[],nextBefore:null});
   await settle();
 }
});
test('failed watch list never claims monitoring is off',async()=>{
 const s=setup({responder:b=>{if(b.operation==='list')throw new Error('upstream busy');return {watches:[]};}});
 await s.context.window.RoyalSosiska.open();
 assert.match(s.panel.innerHTML,/Список не загрузился/);
 assert.match(s.panel.innerHTML,/upstream busy/);
 assert.doesNotMatch(s.panel.innerHTML,/Отслеживание не включено/);
});


test('event players display latest actual total, last interval, period gain, and clickable personal chart',async()=>{
 const members=[{UserId:'111',Name:'Alice',Level:100,Crown:0,HelpCount:0},{UserId:'222',Name:'Bob',Level:20,Crown:0,HelpCount:0}];
 const team={TeamId:'10',TeamName:'Measured',Members:members,Leader:'111',CoLeaders:[],MinLevel:1,MinCrown:0};
 const record=(seq,eventId,score,players,change)=>{
   const tm=new Date(Date.UTC(2026,9,17,14+seq)).toISOString();
   const prev=new Date(Date.UTC(2026,9,17,13+seq)).toISOString();
   return {sequence:seq,snapshot:{teamId:'10',capturedAt:tm,raw:team,
     tournament:{available:true,teamId:'10',kind:'tournament',eventId,groupId:'555',teamScore:score,players,
       playersObservedAt:tm}},changes:{baseline:seq===1,from:prev,to:tm,joined:[],left:[],members:[],team:[],
       derived:[],tournament:change}};
 };
 const al=(score)=>[{userId:'111',name:'Alice',score},{userId:'222',name:'Bob',score:null}];
 const rows=[
   record(4,88,200,al(90),{comparable:true,teamScoreDelta:10,players:[{userId:'111',name:'Alice',delta:10}]}),
   record(3,88,190,al(80),{comparable:true,teamScoreDelta:10,players:[{userId:'111',name:'Alice',delta:10}]}),
   record(2,87,500,al(400),{comparable:false,reason:'TOURNAMENT_CHANGED'}),
   record(1,87,450,al(350),{comparable:false})
 ];
 const ui=setup({responder:b=>b.operation==='team'?team:b.operation==='history'?{records:rows.slice(0,b.limit),nextBefore:null}:{watches:[]}});
 await ui.context.window.RoyalSosiska.open();ui.action('team','10');await settle();
 assert.match(ui.panel.innerHTML,/Личные очки · 2 игроков/);
 assert.match(ui.panel.innerHTML,/data-sosiska-action="event-player"/);
 assert.match(ui.panel.innerHTML,/Всего/);
 assert.match(ui.panel.innerHTML,/Последний Δ/);
 assert.match(ui.panel.innerHTML,/За период/);
 assert.match(ui.panel.innerHTML,/90/);
 assert.doesNotMatch(ui.panel.innerHTML,/прирост команды: <b>\+70<\/b>/);
 // Unknown Bob remains missing rather than silently claiming zero points.
 const bobHtml=ui.panel.innerHTML.slice(ui.panel.innerHTML.indexOf('2. Bob'),ui.panel.innerHTML.indexOf('2. Bob')+450);
 assert.match(bobHtml,/—/);
 ui.action('event-player',undefined,{eventUser:'111',eventScope:'tournament:88:555'});await settle();
 assert.match(ui.panel.innerHTML,/data-sosiska-event-person-detail/);
 assert.match(ui.panel.innerHTML,/Прирост личных очков/);
 assert.match(ui.panel.innerHTML,/10/);
 assert.doesNotMatch(ui.panel.innerHTML,/Прирост за период.*\+70/);
 ui.action('event-player-close');await settle();
 assert.doesNotMatch(ui.panel.innerHTML,/data-sosiska-event-person-detail/);
 ui.action('player',undefined,{playerId:'111'});await settle();
 assert.match(ui.panel.innerHTML,/sosiska-player-detail/);
 assert.match(ui.panel.innerHTML,/Турниры и битвы/);
 assert.match(ui.panel.innerHTML,/Прирост личных очков/);
 assert.match(ui.panel.innerHTML,/Графики активности/);
});
test('chart numeric tiles and event player columns fit narrow screens by CSS contract',async()=>{
 const css=await readFile(new URL('../sosiska-v061.css',import.meta.url),'utf8');
 assert.match(css,/\.sosiska-screen \.sosiska-chart-stats b\{font-size:clamp/);
 assert.match(css,/overflow-wrap:anywhere/);
 assert.match(css,/\.sosiska-event-person-values/);
 assert.match(css,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/\.sosiska-chart-controls>button:last-child\{grid-column:span 4/);
});

test('RM and RK tabs keep independent requests, game labels, watched lists and recover on switch',async()=>{
 const s=setup({responder:body=>body.operation==='list'?{watches:[]}:
  body.operation==='search'?{candidates:[{teamId:'100',name:'RK team',memberCount:1,sources:['search']}],warnings:[]}:
  body.operation==='history'?{records:[{sequence:1,snapshot:{teamId:'100',capturedAt:'2026-10-18T12:00:00.000Z',
    raw:{TeamName:'RK team',Members:[{UserId:'201',Name:'A',Level:10,Crown:123,HelpCount:1}]}},changes:{baseline:true}}],nextBefore:null}:
  {TeamId:'100',TeamName:'RK team',Score:34000,MinCup:0,Type:true,Leader:'201',Members:[{UserId:'201',Name:'A',Level:10,Crown:123,HelpCount:1}]}});
 assert.equal(s.tiles.length,2);
 assert.deepEqual(s.tiles.map(t=>t.dataset.agentId),['sosiska','sosiska-rk']);
 await s.context.window.RoyalSosiska.open('rk');
 assert.deepEqual(s.calls[0],{operation:'list',game:'rk'});
 assert.match(s.panel.innerHTML,/Royal Kingdom/);
 assert.doesNotMatch(s.panel.innerHTML,/Цикл RM по Москве/);
 s.search('RK team');await settle();assert.match(s.panel.innerHTML,/Кубки.*для входа/);
 assert.ok(s.calls.filter(c=>c.operation==='search').every(c=>c.game==='rk'));
 s.action('team','100');await settle();
 assert.match(s.panel.innerHTML,/Командная битва/);
 assert.match(s.panel.innerHTML,/Цикл RK определяется данными игрового сервера/);
 s.action('switch-game',undefined,{game:'rm'});await settle();
 assert.match(s.panel.innerHTML,/Royal Match/);
 assert.equal(s.calls.at(-1).operation,'folders');
 assert.equal('game' in s.calls.at(-1),false);
 assert.doesNotMatch(s.panel.innerHTML,/RK team/);
});

for(const game of ['rm','rk'])test(game+' restricted UI hides help, event panels and denies injected advanced actions',async()=>{
 const roster={TeamId:'1',TeamName:'Team',Description:'Data',Leader:'777',Members:[{UserId:'777',Name:'Player',Level:100,Crown:5,HelpCount:999}]};
 const s=setup({ownerMetrics:false,responder:b=>b.operation==='team'?roster:b.operation==='profile'?{userId:'777',name:'Player',level:100,crown:5,stats:{helpsMade:999,helpsReceived:888,firstTryWins:1}}:b.operation==='history'?{records:[],nextBefore:null}:{watches:[]}});
 await s.context.window.RoyalSosiska.open(game);s.action('team','1');await settle();
 for(const action of ['tournament','tournament-refresh','tournament-players','event-player'])s.action(action,'1');
 s.action('metric',undefined,{metric:'help'});await settle();
 assert.doesNotMatch(s.panel.innerHTML,/data-metric="(?:help|event)"|Командный турнир|Командная битва|Промежуток сундуков|Помощь/);
 s.action('roster-view');await settle();assert.doesNotMatch(s.panel.innerHTML,/Помощь|999/);
 s.action('profile',undefined,{profileId:'777'});await settle();assert.doesNotMatch(s.panel.innerHTML,/Оказанная помощь|Полученная помощь|999|888/);
 assert.equal(s.calls.some(c=>['tournamentGroup','tournamentPlayers','eventGroup','eventPlayers'].includes(c.operation)),false);
});

test('RM battle renders native kind and recovers from failed or empty group reads',async()=>{
 let mode='error';const roster={TeamId:'10',TeamName:'Team',Members:[]};
 const group={available:true,kind:'battle',selectedTeamId:'10',eventId:99,groupId:'50',observedAt:1792245600000,teams:[{teamId:'10',name:'Team',position:1,score:300}]};
 const s=setup({responder:b=>{
  if(b.operation==='team')return roster;
  if(b.operation==='history')return {records:[],nextBefore:null};
  if(b.operation==='eventGroup'){if(mode==='error')throw Error('network');return mode==='empty'?{available:false,kind:'battle'}:group;}
  return {watches:[]};
 }});
 await s.context.window.RoyalSosiska.open();s.action('team','10');await settle();s.action('tournament');await settle();
 assert.match(s.panel.innerHTML,/role="alert"/);assert.match(s.panel.innerHTML,/Повторить загрузку/);assert.doesNotMatch(s.panel.innerHTML,/Загружаем таблицу/);
 mode='empty';s.action('tournament-refresh');await settle();assert.match(s.panel.innerHTML,/Командная битва/);assert.match(s.panel.innerHTML,/нет доступных данных/);assert.match(s.panel.innerHTML,/Повторить загрузку/);
 mode='ok';s.action('tournament-refresh');await settle();assert.match(s.panel.innerHTML,/Битва · группа из 1 команд/);assert.match(s.panel.innerHTML,/300/);
 assert.equal(s.calls.some(c=>['getTeamBattle','tournamentGroup','watch','capture'].includes(c.operation)),false);
});

for(const cancel of [false,true])test('battle search retries automatically only while its team view is active: '+cancel,async()=>{
 const retryTimers=[];let groupCalls=0;const raw=filterTeam('1');
 const s=setup({retryTimers,responder:b=>{
  if(b.operation==='team')return raw;
  if(b.operation==='history')return {records:[],nextBefore:null};
  if(b.operation==='analysisStatus')return {available:false};
  if(b.operation==='eventGroup'){groupCalls++;return groupCalls===1?{available:false,kind:'battle',teamId:'1',reason:'BATTLE_GROUP_SEARCH_PENDING'}:{available:true,kind:'battle',selectedTeamId:'1',groupId:'20',eventId:368,observedAt:1792245600000,teams:[{teamId:'1',name:'Found team',score:123,position:1}]};}
  return {watches:[]};
 }});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();s.action('tournament');await settle();
 assert.equal(groupCalls,1);assert.match(s.panel.innerHTML,/Ищем сетку битвы/);assert.equal(retryTimers.length,1);
 if(cancel){s.action('roster-view');await settle();}
 retryTimers.shift()();await settle();
 assert.equal(groupCalls,cancel?1:2);if(!cancel)assert.match(s.panel.innerHTML,/Found team/);
});

test('RK battle entry is owner-only and opens Aia group without creating watches',async()=>{
 const raw={TeamId:'100',TeamName:'Aia team',Description:'',Members:[],Leader:'1',CoLeaders:[]};
 const s=setup({responder:b=>b.operation==='rkBattle'?{available:true,kind:'battle',selectedTeamId:'100',eventId:110,groupId:'888',observedAt:Date.now(),teams:[{teamId:'100',name:'Aia team',score:42,position:1}]}:b.operation==='team'?raw:b.operation==='history'?{records:[],nextBefore:null}:{watches:[]}});
 await s.context.window.RoyalSosiska.open('rk');
 assert.match(s.panel.innerHTML,/Битва Айи/);
 s.action('rk-battle');await settle();
 assert.match(s.panel.innerHTML,/Битва · группа из 1 команд/);
 assert.match(s.panel.innerHTML,/Личные|личные/);
 assert.deepEqual(s.calls.find(b=>b.operation==='rkBattle'),{operation:'rkBattle',game:'rk'});
 assert.ok(!s.calls.some(b=>['watch','capture'].includes(b.operation)));
 const basic=setup({ownerMetrics:false});await basic.context.window.RoyalSosiska.open('rk');
 assert.ok(!basic.panel.innerHTML.includes('Битва Айи'));basic.action('rk-battle');await settle();
 assert.ok(!basic.calls.some(b=>b.operation==='rkBattle'));
 const rm=setup();await rm.context.window.RoyalSosiska.open('rm');assert.ok(!rm.panel.innerHTML.includes('Битва Айи'));
});

test('period roster ranks combined level and crown gains regardless of selected graph metric',async()=>{
 const members=n=>[
  {UserId:'1',Name:'LevelLeader',Level:100+n*20,Crown:100,HelpCount:n*900},
  {UserId:'2',Name:'CrownLeader',Level:100,Crown:100+n*30,HelpCount:0},
  {UserId:'3',Name:'CombinedLeader',Level:100+n*10,Crown:100+n*25,HelpCount:0},
  {UserId:'4',Name:'CombinedTie',Level:100+n*15,Crown:100+n*20,HelpCount:0}
 ];
 const raw={TeamId:'1',TeamName:'Ranking',Members:members(1),Leader:'1',CoLeaders:[],MinLevel:0,MinCrown:0};
 const records=[2,1].map(n=>({sequence:n,snapshot:{teamId:'1',capturedAt:'2026-11-20T'+(n===1?'09':'10')+':00:00Z',raw:{TeamName:'Ranking',Members:members(n-1)}},changes:{baseline:n===1}}));
 const s=setup({responder:b=>b.operation==='team'?raw:b.operation==='history'?{records,nextBefore:null}:b.operation==='analysisStatus'?{available:false}:{watches:[]}});
 await s.context.window.RoyalSosiska.open();s.action('team','1');await settle();
 for(const metric of ['levels','crowns','help','event']){
  s.action('metric',undefined,{metric});await settle();
  const html=s.panel.innerHTML.slice(s.panel.innerHTML.indexOf('class="sosiska-disclosure sosiska-period-roster"')); 
  assert.ok(html.indexOf('CombinedTie')<html.indexOf('CombinedLeader'),metric+' combined tie uses levels');
  assert.ok(html.indexOf('CombinedLeader')<html.indexOf('CrownLeader'),metric+' combined growth first');
  assert.ok(html.indexOf('CrownLeader')<html.indexOf('LevelLeader'),metric+' not sorted only by levels or help');
  assert.match(html,/наибольший суммарный прирост/);
 }
});
