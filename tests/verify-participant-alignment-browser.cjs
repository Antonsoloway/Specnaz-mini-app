const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const screenshotDir=process.env.ROYAL_SCREENSHOT_DIR;
if(screenshotDir)fs.mkdirSync(screenshotDir,{recursive:true});
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const width of [320,390,768]){
const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
let holdSnapshot=false,releaseSnapshot,offline=false,denied=false,changed=false;
const snapshotGate=()=>new Promise(resolve=>{releaseSnapshot=resolve});
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{window.Telegram={WebApp:{initData:'fixture-only',initDataUnsafe:{user:{id:123456,first_name:'Fixture',allows_write_to_pm:true}},ready(){},expand(){},onEvent(){},offEvent(){},BackButton:{show(){},hide(){},onClick(){},offClick(){}},CloudStorage:{getItem(k,cb){cb(null,null)},setItem(k,v,cb){cb(null,true)}}}}});
const image=fs.readFileSync(path.join(root,'assets/projects/mayak2-icon-transparent.png'));
const members=[{telegramId:'123456',name:'Александр Оченьдлиннаяфамилия',username:'@Gorkovchanin88',telegramName:'Санчо Панса',chatState:'В чате',specnazTrips:12,specnazRank:'Новичок',achievements:['mayak','mayak2'],memberships:[{team:'🇷🇺HAC HE DOGOHYAT',game:'Royal Match',role:'Лидер'}]},{telegramId:'123457',name:'Other',chatState:'В чате',specnazTrips:5,achievements:['mayak2'],memberships:[]}];
await page.route('**/*',async route=>{
const u=new URL(route.request().url());
if(u.hostname==='fixture.test'){
 const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream'});
 missing.push(u.pathname);return route.fulfill({status:404,body:'Missing fixture asset'});
}
if(u.hostname.includes('workers.dev')||u.hostname==='royal-crm-api-relay.pages.dev'){
 if(u.pathname==='/avatar'||(u.pathname==='/project-mayak-media'&&u.searchParams.get('asset')?.startsWith('leaderboard'))||route.request().resourceType()==='image')return route.fulfill({contentType:'image/png',body:image});
 let data={ok:true};let status=200;
 if(u.pathname==='/auth')data={ok:true,access:!denied,session:'fixture-session',user:{telegramId:'123456',crmName:'Fixture'},role:{code:'member',title:'Участник',isChatAdmin:false},memberships:[]};
 if(u.pathname==='/snapshot'){
  if(holdSnapshot)await snapshotGate();
  if(offline)return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({ok:false,error:'OFFLINE'})});
  data={ok:true,snapshot:{participants:members.map((p,i)=>({...p,name:changed&&i===0?'Updated':p.name})),teams:[{name:'🇷🇺HAC HE DOGOHYAT',game:'Royal Match',status:'Активна'}],specnazHistory:{sections:[]},stats:{participants:2,inChat:2,teams:0}}};
 }
 if(u.pathname==='/participant-role')data={ok:true,isChatAdmin:true};
 return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
}
if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/png',body:image});
return route.fulfill({contentType:'application/javascript',body:''});
});
await page.goto('https://fixture.test/app-v0623.html');
await page.waitForFunction(()=>document.getElementById('royalStartup').hidden,{},{timeout:15000});

await page.evaluate(()=>renderPage('players'));
await page.waitForSelector('.person-card .mayak2-achievement');
await page.waitForTimeout(400);
const metrics=await page.locator('.person-card').first().evaluate(card=>{
 const boxes=[...card.querySelectorAll('.participant-achievements-row .rank-badge--compact,.participant-achievements-row .mayak-achievement-v0536,.participant-achievements-row .mayak2-achievement,.participant-achievements-row .participant-admin-badge-v0533')].map(n=>({x:n.getBoundingClientRect().x,w:n.getBoundingClientRect().width,h:n.getBoundingClientRect().height}));
 return {boxes,overflow:document.documentElement.scrollWidth>innerWidth,textAlign:getComputedStyle(card.querySelector('.person-main')).textAlign};
});
assert.ok(metrics.boxes.length>=2);assert.ok(metrics.boxes.every(b=>Math.abs(b.w-112)<1),JSON.stringify(metrics));assert.ok(metrics.boxes.every(b=>Math.abs(b.h-36)<1),JSON.stringify(metrics));
assert.ok(metrics.boxes.every(b=>Math.abs(b.x-metrics.boxes[0].x)<1),JSON.stringify(metrics));
await page.locator('.person-card .membership-pill.team-link>span').first().evaluate(n=>n.insertAdjacentHTML('afterbegin','<img class="rm-team-emblem" src="assets/rm-emblems/136.webp" alt="" data-rm-loaded="1">'));
await page.waitForFunction(()=>[...document.querySelectorAll('.membership-pill img')].every(i=>i.complete&&i.naturalWidth>0));
await page.waitForTimeout(100);
const title=await page.locator('.person-card .membership-pill.team-link>span').first().evaluate(n=>({nowrap:getComputedStyle(n).whiteSpace,fits:n.scrollWidth<=n.clientWidth+1,text:n.textContent}));
assert.equal(title.nowrap,'nowrap');assert.equal(title.fits,true,JSON.stringify(title));assert.ok(title.text.includes('HAC HE DOGOHYAT'));
assert.equal(metrics.overflow,false);assert.equal(metrics.textAlign,'right');
if(screenshotDir)await page.screenshot({path:path.join(screenshotDir,`alignment-${width}.png`),fullPage:true});
assert.deepEqual(errors,[]);console.log('PASS participant layout',width,JSON.stringify(metrics));
await page.close();
}}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
