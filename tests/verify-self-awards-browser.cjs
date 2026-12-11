const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=process.env.ROYAL_SCREENSHOT_DIR;
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[],writes=[];
  let awards=['mayak','mayak2'],denied=false,recordWrites=0;let personName='Участник',revision='r1';const journal=[];
  const team='🇷🇺HAC HE DOGOHYAT',id='123456';
  const participant=()=>({telegramId:id,name:personName,revision,username:'@fixture',chatState:'В чате',specnazTrips:5,specnazRank:'Узнаваемый',achievements:[...awards],memberships:[{team,game:'Royal Match',role:'Лидер',slot:1}]});
  const teams=[{name:team,game:'Royal Match',games:['Royal Match'],status:'Активна'}];
  const catalog=[{code:'mayak',title:'МАЯК'},{code:'mayak2',title:'МАЯК 2'}];
  const admin=()=>({ok:true,permissions:{isAdmin:true,canEdit:true,canDelete:true,canViewAll:true},dataHash:'fixture-'+awards.join(','),adminData:{participants:[participant()],teams,journal:{rows:journal},achievementCatalog:catalog,write:{version:'0.6.0-write.5',enabled:true,transport:'worker-signed-hmac',deleteEnabled:true,teamPhoto:{enabled:true,renameCleanup:true},operations:['updateParticipant','createParticipant','updateTeam','createTeam','deleteParticipant','deleteTeam']}}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.Telegram={WebApp:{initData:'fixture-only',initDataUnsafe:{user:{id:123456,first_name:'Fixture',allows_write_to_pm:true}},ready(){},expand(){},onEvent(){},offEvent(){},BackButton:{show(){},hide(){},onClick(){},offClick(){}},CloudStorage:{getItem(k,cb){cb(null,null)},setItem(k,v,cb){cb(null,true)}}}}});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='fixture.test'){
    const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
    if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'})[path.extname(file)]||'application/octet-stream'});
    return route.fulfill({status:404,body:'Missing fixture'});
   }
   if(u.hostname.includes('workers.dev')||u.hostname==='royal-crm-api-relay.pages.dev'){
    if(route.request().resourceType()==='image')return route.fulfill({contentType:'image/png',body:fs.readFileSync(path.join(root,'assets/projects/mayak2-icon-transparent.png'))});
    let data={ok:true},status=200;
    if(u.pathname==='/auth')data={ok:true,access:true,session:'fixture-session',user:{telegramId:id,crmName:'Участник'},role:{code:width===320?'member':'admin',title:width===320?'Участник':'Админ',isChatAdmin:width!==320},memberships:participant().memberships};
    if(u.pathname==='/snapshot')data={ok:true,snapshot:{participants:[participant()],teams,achievementCatalog:catalog,specnazHistory:{sections:[]},stats:{participants:1,inChat:1,teams:1}}};
    if(u.pathname==='/participant-role')data={ok:true,isChatAdmin:width!==320};
    if(u.pathname==='/admin-data')data=admin();
    if(u.pathname==='/admin-achievements'){
     const body=route.request().postDataJSON();writes.push(body);assert.equal(body.telegramId,id);assert.ok(body.requestId);assert.equal(route.request().headers().authorization,'Bearer fixture-session');
     if(denied){status=403;data={ok:false,message:'Админские права сняты'};}
     else {awards=[...body.achievements];journal.push({requestId:body.requestId,eventId:body.requestId});data={ok:true,changed:true,achievements:[...awards],achievementCatalog:catalog,journalEntry:{requestId:body.requestId,eventId:body.requestId,operation:'achievements'}};}
    }
    if(u.pathname==='/admin-write'){recordWrites++;const body=route.request().postDataJSON();personName=body.payload.changes.name;revision='r2';journal.push({requestId:body.requestId});data={ok:true,requestId:body.requestId,entityType:'participant',entityKey:id,record:participant(),revision,adminSnapshot:{queued:true}};}
    return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
   }
   return route.fulfill({body:'',contentType:'application/javascript'});
  });
  await page.goto('https://fixture.test/app-v0625.html');
  await page.waitForFunction(()=>document.getElementById('royalStartup').hidden,{},{timeout:15000});
  const home=()=>page.evaluate(()=>renderPage('home'));
  const back=async()=>{await page.locator('[data-royal-back]').first().click();await page.waitForSelector('#selfProfileCard:not([hidden]) .self-project-achievements-v0624');};
  await page.waitForSelector('#selfProfileCard .self-project-achievements-v0624 .mayak2-achievement');
  assert.equal(await page.locator('#selfProfileCard .self-project-achievements-v0624>button').count(),2);
  await page.locator('#selfProfileCard [data-open-mayak-project]').click();await page.waitForSelector('.mayak-project-page-v0536');await back();
  await page.locator('#selfProfileCard [data-open-mayak2-project]').click();await page.waitForSelector('.mayak2-project-page');await back();
  await page.locator('#selfProfileCard .rank-badge--compact').click();await page.waitForSelector('.royal-directory');await back();
  await page.locator('#selfProfileCard .self-membership').evaluate(n=>{n.firstChild.textContent='Декорированный текст';});
  await page.locator('#selfProfileCard .self-membership').click();await page.waitForSelector('.team-detail-head');
  assert.ok((await page.locator('.team-detail-head').textContent()).includes('HAC HE DOGOHYAT'));assert.equal(await page.locator('#panel').isVisible(),true);await back();
  await page.locator('[data-page="profile"]').first().click();await page.waitForSelector('.profile-page-card .self-project-achievements-v0624 .mayak2-achievement');
  await page.locator('.profile-page-card [data-open-mayak2-project]').click();await page.waitForSelector('.mayak2-project-page');
  await home();
  if(out)await page.screenshot({path:path.join(out,`self-home-${width}.png`),fullPage:true});
  if(width!==320){
   await page.evaluate(()=>window.RoyalAdminV0600.open());await page.waitForSelector('[data-admin-edit-mode]');
   await page.locator('[data-admin-edit-mode]').click();await page.waitForSelector('[data-admin-edit-participant]',{state:'attached'});await page.locator('[data-admin-participant]>summary .royal-admin-summary-main>strong').first().click();await page.waitForSelector('.royal-admin-participant-detail');
   await page.locator('.royal-admin-participant-detail [data-admin-edit-participant]').click();await page.waitForSelector('[data-admin-achievements-toggle]');
   await page.locator('[data-admin-achievements-toggle]').click();
   const first=page.locator('[data-achievement-code="mayak"]'),second=page.locator('[data-achievement-code="mayak2"]');
   assert.equal(await first.isChecked(),true);assert.equal(await second.isChecked(),true);
   await first.uncheck();await page.locator('[data-admin-achievements-save]').click();await page.waitForFunction(()=>document.querySelector('[data-admin-achievements-status]')?.classList.contains('is-ok'));assert.deepEqual(awards,['mayak2']);await page.waitForFunction(()=>document.querySelectorAll('#selfProfileCard .self-project-achievements-v0624>button').length===1);
   await second.uncheck();await page.locator('[data-admin-achievements-save]').click();await page.waitForFunction(()=>!snapshotState.participants[0].achievements.length);assert.deepEqual(awards,[]);await page.waitForFunction(()=>!document.querySelector('#selfProfileCard .self-project-achievements-v0624'));
   await first.check();await second.check();await page.locator('[data-admin-achievements-save]').click();await page.waitForFunction(()=>snapshotState.participants[0].achievements.length===2);assert.deepEqual(awards,['mayak','mayak2']);
   denied=true;await first.uncheck();await page.locator('[data-admin-achievements-save]').click();await page.waitForSelector('[data-admin-achievements-status].is-error');assert.deepEqual(awards,['mayak','mayak2']);assert.equal(await page.evaluate(()=>snapshotState.participants[0].achievements.length),2);
   if(out)await page.screenshot({path:path.join(out,`admin-awards-${width}.png`),fullPage:true});
   assert.equal(writes.length,4);
   // Reproduce the reported failure: change an award, then use only the bottom Save.
   denied=false;
   await page.locator('[data-admin-achievements-toggle]').click();await page.locator('[data-admin-achievements-toggle]').click();
   assert.equal(await first.isChecked(),false,'collapsing the award section retains the draft');
   await page.locator('[data-write-participant-form] .is-save').click();
   await page.waitForSelector('[data-admin-write-modal]',{state:'detached'});assert.deepEqual(awards,['mayak2']);assert.equal(recordWrites,0,'award-only edits do not write unchanged table fields');
   // A mixed edit saves both the award and the actual participant change.
   await page.locator('.royal-admin-participant-detail [data-admin-edit-participant]').click();await page.locator('[data-admin-achievements-toggle]').click();
   await first.check();await page.locator('[data-write-field="name"]').fill('Новое имя');
   await page.locator('[data-write-participant-form] .is-save').click();await page.waitForSelector('[data-admin-write-modal]',{state:'detached'});
   assert.deepEqual(awards,['mayak','mayak2']);assert.equal(personName,'Новое имя');assert.equal(recordWrites,1);
   // A denied award write must keep the form and must not write participant fields.
   await page.locator('.royal-admin-participant-detail [data-admin-edit-participant]').click();await page.locator('[data-admin-achievements-toggle]').click();
   denied=true;await first.uncheck();await page.locator('[data-write-participant-form] .is-save').click();await page.waitForSelector('[data-admin-achievements-status].is-error');
   assert.equal(await page.locator('[data-admin-write-modal]').count(),1);assert.equal(recordWrites,1);assert.deepEqual(awards,['mayak','mayak2']);
  }else assert.equal(await page.locator('[data-admin-mode]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  console.log('PASS own achievements, project/rank/team links, member/admin roles and award grant/revoke',width);await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
