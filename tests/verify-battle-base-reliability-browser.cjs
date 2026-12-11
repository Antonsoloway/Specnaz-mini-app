const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[];
  let mode='slow',calls=0;
  const data={ok:true,results:[{resultId:'fixture',game:'RM',eventType:'battle',stage:'final',status:'parsed',resultClass:'standard',fullyVisible:true,visibleTeams:[{name:'Fixture Team',score:100,rank:1,role:'community'}],sources:[],communityTeam:{name:'Fixture Team',score:100,rank:1}}],pagination:{total:1,hasMore:false},indexGeneratedAt:new Date().toISOString()};
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://royal-crm-miniapp-api.tropical-spoon.workers.dev/**',async route=>{
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization','Access-Control-Allow-Methods':'GET'}});
   calls++;if(mode==='slow')await new Promise(r=>setTimeout(r,width===320?5500:60));
   const status=mode==='denied'?403:mode==='offline'?503:200;
   return route.fulfill({status,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(status===200?data:{ok:false,error:status===403?'ADMIN_REQUIRED':'BATTLE_BASE_SOURCE_FAILED'})});
  });
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><section id="panel"></section>');
  await page.addStyleTag({path:path.join(root,'style.css')});await page.addStyleTag({path:path.join(root,'battle-base-v0615.css')});
  await page.evaluate(()=>{window.admin=true;window.scope='session-one';window.RoyalAppV0600={isChatAdmin:()=>window.admin,adminBattleBaseScope:()=>window.scope,requestAdminBattleBase:async params=>{
   const r=await window.fetch('https://royal-crm-miniapp-api.tropical-spoon.workers.dev/admin-battle-base?'+params,{headers:{Authorization:'Bearer fixture'}});const j=await r.json();if(!r.ok)throw Object.assign(new Error(j.error),{status:r.status,code:j.error});return j;
  }};});
  await page.addScriptTag({path:path.join(root,'transport-v0514.js')});await page.addScriptTag({path:path.join(root,'battle-base-v0615.js')});
  await page.evaluate(()=>RoyalBattleBaseV0615.render());await page.waitForSelector('.battle-base-card',{timeout:12000});
  assert.equal(calls,1,'a cold response after the old five-second cutoff still loads');
  mode='offline';await page.locator('[data-battle-action="refresh"]').first().click();await page.waitForFunction(()=>document.querySelector('[data-battle-statusline]').textContent.includes('последние загруженные'));
  assert.equal(await page.locator('.battle-base-card').count(),1);
  await page.evaluate(()=>RoyalBattleBaseV0615.render());assert.equal(await page.locator('.battle-base-card').count(),1,'same-session reopen keeps saved results');
  await page.waitForFunction(()=>!document.querySelector('[data-battle-action="refresh"]').disabled);
  const before=calls;await page.locator('[data-battle-query]').fill('different filter');await page.waitForFunction(()=>document.querySelector('[data-battle-results]').textContent.includes('Не удалось загрузить'));
  assert.ok(calls>before);assert.equal(await page.locator('.battle-base-card').count(),0,'another filter never shows unrelated cached cards');
  mode='ok';await page.locator('[data-battle-query]').fill('');await page.waitForSelector('.battle-base-card');await page.waitForFunction(()=>!document.querySelector('[data-battle-action="refresh"]').disabled);
  mode='denied';await page.locator('[data-battle-action="refresh"]').first().click();await page.waitForFunction(()=>document.querySelector('[data-battle-statusline]').textContent.includes('Доступ к базе'));
  assert.equal(await page.locator('.battle-base-card').count(),0,'explicit denial clears saved private results');
  mode='offline';await page.evaluate(()=>{window.scope='session-two';RoyalBattleBaseV0615.render();});assert.equal(await page.locator('.battle-base-card').count(),0);
  await page.evaluate(()=>{window.admin=false;RoyalBattleBaseV0615.render();});assert.match(await page.locator('#panel').textContent(),/Доступ закрыт/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  console.log('PASS battle base slow cold load, refresh retention, reopen, filter/session isolation and denial',width);await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
