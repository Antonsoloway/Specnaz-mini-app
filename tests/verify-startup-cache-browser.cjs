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
const members=[{telegramId:'123456',name:'Fixture',chatState:'В чате',specnazTrips:12,specnazRank:'Новичок',achievements:['mayak','mayak2'],memberships:[]},{telegramId:'123457',name:'Other',chatState:'В чате',specnazTrips:5,achievements:['mayak2'],memberships:[]}];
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
  data={ok:true,snapshot:{participants:members.map((p,i)=>({...p,name:changed&&i===0?'Updated':p.name})),teams:[],specnazHistory:{sections:[]},stats:{participants:2,inChat:2,teams:0}}};
 }
 if(u.pathname==='/participant-role')data={ok:true,isChatAdmin:false};
 return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
}
if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/png',body:image});
return route.fulfill({contentType:'application/javascript',body:''});
});
await page.goto('https://fixture.test/app-v0621.html');
await page.waitForFunction(()=>document.getElementById('royalStartup').hidden,{},{timeout:15000});
assert.equal(await page.locator('#versionBadge').textContent(),'v0.6.21 ›');
assert.ok(await page.evaluate(()=>localStorage.getItem('royal:crm-snapshot:v1')));
const screenshot=async name=>{if(screenshotDir)await page.screenshot({path:path.join(screenshotDir,`${width}-${name}.png`),fullPage:true});};
const checkLayout=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'no horizontal overflow '+width);
await screenshot('home');
for(const section of ['profile','teams','help','guide']) {
 await page.evaluate(name=>renderPage(name),section);
 await checkLayout(); await screenshot(section);
}
await page.evaluate(()=>renderPage('help'));
for(const kind of ['heroes','history']) {
 const button=page.locator(`[data-specnaz17-view="${kind}"]`);
 if(await button.count()) {await button.click();await checkLayout();await screenshot('specnaz-'+kind);await page.evaluate(()=>renderPage('help'));}
}
await page.evaluate(()=>renderPage('home'));
await page.locator('[data-page="projects"]').first().click();
await page.waitForSelector('#panel [data-open-mayak2-project]');await screenshot('projects');await checkLayout();
await page.locator('#panel [data-open-mayak2-project]').click();
await page.locator('.mayak2-project-icon').evaluate(img=>img.decode());
assert.equal(await page.locator('.mayak2-project-icon').evaluate(img=>img.naturalWidth),288);
await screenshot('mayak2');await checkLayout();
await page.locator('[data-open-mayak2-participants]').click();
await page.waitForSelector('.mayak2-participants-page');await screenshot('mayak2-participants');
await page.locator('[data-royal-back]').first().click();
assert.equal(await page.locator('.mayak2-project-page').count(),1);
await page.locator('[data-royal-back]').first().click();
await page.locator('#panel [data-open-mayak-project]').click();
await page.waitForSelector('.mayak-project-page-v0536');
await page.waitForFunction(()=>[...document.querySelectorAll('img[data-mayak-media]')].every(img=>img.complete&&img.naturalWidth>0));
await screenshot('mayak1');await checkLayout();
// A warm start must reveal saved data while the snapshot response is still held.
holdSnapshot=true;await page.reload();
await page.waitForFunction(()=>document.getElementById('royalStartup').hidden,{},{timeout:15000});
assert.equal(await page.evaluate(()=>snapshotState.participants.length),2,'cached content before network');
await page.locator('[data-page="players"]').first().click();
await page.waitForSelector('.person-card');
const search=page.locator('#panel input[type="search"], #panel input').first();
if(await search.count())await search.fill('Fix');
await page.evaluate(()=>{window.__cacheCard=document.querySelector('.person-card');window.__cacheSelf=document.querySelector('#selfProfileCard')?.firstElementChild;});
assert.ok(releaseSnapshot,'background snapshot pending');holdSnapshot=false;releaseSnapshot();
await page.waitForFunction(()=>snapshotLoad===null);
assert.ok(await page.evaluate(()=>window.__cacheCard===document.querySelector('.person-card')),'unchanged data retains directory card');
assert.ok(await page.evaluate(()=>window.__cacheSelf===document.querySelector('#selfProfileCard')?.firstElementChild),'unchanged data retains own profile');
if(await search.count())assert.equal(await search.inputValue(),'Fix');
await screenshot('warm-players');await checkLayout();
// Forced refreshes remain effective through all feature wrappers.
changed=true;await page.evaluate(()=>window.RoyalAppV0600.reloadSnapshot());
assert.equal(await page.evaluate(()=>snapshotState.participants[0].name),'Updated');
if(await search.count())assert.equal(await search.inputValue(),'Fix','changed refresh retains search');
offline=true;await page.evaluate(()=>window.RoyalAppV0600.reloadSnapshot().catch(()=>{}));
assert.equal(await page.evaluate(()=>snapshotState.participants[0].name),'Updated','offline preserves content');
offline=false;
await page.locator('[data-page="home"]').first().click();
await page.locator('#versionBadge').click();
assert.ok((await page.locator('.changelog-current').textContent()).includes('0.6.21'));
await screenshot('changelog');await checkLayout();
denied=true;await page.reload();await page.waitForSelector('.gate-screen');
assert.equal(await page.evaluate(()=>localStorage.getItem('royal:crm-snapshot:v1')),null,'denial purges cache');
assert.equal(await page.locator('.person-card').count(),0,'no saved content after denial');
assert.deepEqual(missing,[],'all requested local assets exist');
assert.deepEqual(errors,[],'no page errors');
console.log(`Full app cache, navigation, images, changelog, offline and denial ${width}px PASS`);
await page.close();
}}finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exit(1)});
