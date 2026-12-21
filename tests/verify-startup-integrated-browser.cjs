const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const scenario of ['admin-fast','admin-slow','member','denied']){
const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],calls=[];let revoked=false,transient=false;
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{window.Telegram={WebApp:{initData:'fixture-only',initDataUnsafe:{user:{id:123456,first_name:'Fixture',allows_write_to_pm:true}},ready(){},expand(){},onEvent(){},offEvent(){},CloudStorage:{getItem(k,cb){cb(null,null)},setItem(k,v,cb){cb(null,true)}}}}});
await page.route('**/*',async route=>{
const u=new URL(route.request().url());
if(u.hostname==='fixture.test'){
 const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
  if(scenario==='admin-slow'&&file.endsWith('.js'))await new Promise(r=>setTimeout(r,150));
  return route.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream'});
 }
}
if(u.hostname.includes('workers.dev')||u.hostname==='royal-crm-api-relay.pages.dev'){
 calls.push(u.pathname);const admin=scenario.startsWith('admin');let data={ok:true};let status=200;
 if(u.pathname==='/auth'){
  if(scenario==='admin-slow')await new Promise(r=>setTimeout(r,1200));
  data={ok:true,access:scenario!=='denied',session:'fixture-session',user:{telegramId:'123456',crmName:'Fixture'},role:{code:admin?'admin':'member',title:admin?'Админ':'Участник',isChatAdmin:admin},memberships:[]};
 }
 if(u.pathname==='/snapshot')data={ok:true,snapshot:{participants:[{telegramId:'123456',name:'Fixture',achievements:['mayak2'],memberships:[]}],teams:[],specnazHistory:{sections:[]}}};
 if(u.pathname==='/participant-role'){data={ok:true,isChatAdmin:admin&&!revoked};if(transient){status=503;data={ok:false};}}
 if(u.pathname==='/admin-data'){data={ok:true,permissions:{isAdmin:true,canEdit:true},adminData:{participants:[],teams:[],journal:{rows:[]},specnazReminders:[{telegramId:'123456',name:'Fixture Specnaz',score:14}]}};if(transient){status=503;data={ok:false};}}
 if(u.pathname==='/battle-base')data={ok:true,results:[],pagination:{total:0,hasMore:false}};
 if(u.pathname==='/admin-agent')data={ok:true,watches:[],folders:[],agents:[]};
 return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
}
return route.fulfill({status:200,contentType:'application/javascript',body:''});
});
const start=Date.now();await page.goto('https://fixture.test/app-v0637.html');
if(scenario==='denied'){await page.waitForSelector('.gate-screen');assert.equal(await page.locator('[data-sosiska-open]').count(),0);}
else{
 await page.waitForFunction(()=>document.getElementById('royalStartup').hidden,{},{timeout:15000});
 assert.ok(Date.now()-start<12000,'bounded full-page startup');
 if(scenario.startsWith('admin')){
  await page.waitForSelector('[data-sosiska-open="rm"]');
  assert.equal(await page.locator('[data-sosiska-open]').count(),2);
  assert.equal(await page.evaluate(()=>typeof window.RoyalAppV0600.requestAdminBattleBase),'function');
  await page.locator('[data-page="battle-base"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-battle-query]'));
  await page.waitForFunction(()=>!document.getElementById('panel').textContent.includes('Загружаем результаты'));
  assert.ok(calls.includes('/battle-base'));
  for(const game of ['rm','rk']){
   await page.evaluate(()=>renderPage('home'));
   await page.locator('[data-sosiska-open="'+game+'"]').click();
   assert.ok(calls.includes('/admin-agent'));
  }
  await page.evaluate(()=>renderPage('home'));
  await page.locator('.royal-admin-header-entry').click();
  await page.waitForSelector('.royal-specnaz-reminders');
  assert.match(await page.locator('.royal-specnaz-reminders').innerText(),/Fixture Specnaz/);
  await page.evaluate(()=>renderPage('home'));
  transient=true;await page.evaluate(()=>window.RoyalAdminEligibilityV0600.check(true));
  assert.equal(await page.locator('[data-sosiska-open]').count(),2,'transient failure retains confirmed admin');
  transient=false;revoked=true;await page.evaluate(()=>window.RoyalAdminEligibilityV0600.check(true));
  assert.equal(await page.locator('[data-sosiska-open]').count(),0,'revoked rights remove both agents');
  assert.equal(await page.locator('[data-admin-mode]').count(),0);
  assert.equal(await page.locator('[data-page="battle-base"]').isVisible(),true);
 }else{assert.equal(await page.locator('[data-sosiska-open]').count(),0);assert.equal(await page.locator('[data-admin-mode]').count(),0);assert.equal(await page.locator('.royal-specnaz-reminders').count(),0);}
}
assert.deepEqual(errors,[],scenario);console.log(scenario+' '+(Date.now()-start)+'ms PASS');await page.close();
}}finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exit(1)});
