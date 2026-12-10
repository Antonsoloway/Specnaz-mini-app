const {chromium}=require('playwright');
const {PNG}=require('playwright-core/lib/utilsBundle');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,768]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://mayak-fixture.test/**',route=>{
    const name=new URL(route.request().url()).pathname.slice(1);
    requests.push(name);
    if(['assets/projects/mayak2-icon-transparent.png','assets/projects/mayak2-achievement.png'].includes(name))return route.fulfill({contentType:'image/png',body:fs.readFileSync(path.join(root,name))});
    return route.abort();
   });
   await page.setContent('<base href="https://mayak-fixture.test/"><main class="app"><section id="panel" class="panel"></section></main><nav class="bottom-nav"></nav>');
   const html=fs.readFileSync(path.join(root,'app-v0621.html'),'utf8');
   for(const m of html.matchAll(/<link[^>]+href="([^?]+\.css)/g))await page.addStyleTag({path:path.join(root,m[1])});
   await page.evaluate(()=>{window.__ROYAL_BUILD__='0.6.21';window.Telegram={WebApp:{BackButton:{show(){},hide(){},onClick(){},offClick(){}}}};});
   await page.addScriptTag({content:fs.readFileSync(path.join(root,'app.js'),'utf8').replace(/\nauthenticate\(\);\s*$/,'')});
   await page.addScriptTag({path:path.join(root,'navigation-v0521.js')});
   for(const name of ['identity-card-ids-v0518.js','rank-system-v0524.js','participant-card-ux-v0531.js','project-mayak-v061.js'])await page.addScriptTag({path:path.join(root,name)});
   await page.evaluate(()=>{authState={access:true,role:{title:'Участник'},memberships:[]};snapshotState={participants:[],teams:[]};renderPage('projects');});
   assert.equal(await page.locator('.mayak-project-card-v0536').count(),2);
   await page.locator('#panel [data-open-mayak2-project]').click();
   assert.equal(await page.locator('h2').innerText(),'Проект «МАЯК 2»');
   assert.equal(await page.locator('.mayak2-project-page header p').innerText(),'23 ноября — 7 декабря 2026');
   assert.equal(await page.locator('[data-mayak-media]').count(),0);
   const icon=page.locator('.mayak2-project-page .mayak2-project-icon');
   await icon.evaluate(img=>img.decode());
   assert.equal(await icon.evaluate(img=>img.naturalWidth),288);
   assert.equal(await icon.evaluate(img=>getComputedStyle(img).backgroundColor),'rgba(0, 0, 0, 0)');
   const asset=PNG.sync.read(fs.readFileSync(path.join(root,'assets/projects/mayak2-icon-transparent.png')));
   for(const [x,y] of [[0,0],[asset.width-1,0],[0,asset.height-1],[asset.width-1,asset.height-1]])assert.equal(asset.data[(y*asset.width+x)*4+3],0,'icon corners must be transparent');
   assert.ok([...asset.data].filter((v,i)=>i%4===3&&v===0).length>asset.width*asset.height*.4,'blue background must be transparent, including the inner holes');
   const actual=PNG.sync.read(await icon.screenshot());
   let gold=0;
   for(let i=0;i<actual.data.length;i+=4)if(actual.data[i]>150&&actual.data[i+1]>100&&actual.data[i+2]<150)gold++;
   assert.ok(gold>actual.width*actual.height*.08,'the rendered icon must contain visible gold pixels, not an empty square');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'no horizontal overflow at '+width);
   if(process.env.MAYAK2_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.MAYAK2_SCREENSHOT_DIR,'mayak2-'+width+'.png')});
   await page.locator('[data-open-mayak2-participants]').click();
   assert.equal(await page.locator('.mayak2-participants-page').count(),1);
   await page.locator('[data-royal-back]').click();
   assert.equal(await page.locator('.mayak2-project-page').count(),1,'back returns to the exact project page');
   await page.locator('[data-royal-back]').click();
   assert.equal(await page.locator('.mayak-project-card-v0536').count(),2,'back returns to both projects');
   assert.equal(await page.locator('#panel [data-open-mayak-project]').count(),1,'original project remains');
   await page.evaluate(()=>{
    snapshotState.participants=[
     {telegramId:'10001',name:'Both',achievements:['mayak','mayak2']},
     {telegramId:'10002',name:'Second',achievements:['mayak2']},
     {telegramId:'10003',name:'First',achievements:['mayak']},
     {telegramId:'10004',name:'Neither',achievements:[]}
    ];
    renderPage('players');window.RoyalParticipantCardUX.decorate();window.RoyalMayak.refresh();
   });
   await page.waitForTimeout(600);
   assert.equal(await page.locator('.mayak2-achievement').count(),2);
   assert.equal(await page.locator('.mayak-achievement-v0536').count(),2);
   const both=page.locator('.person-card[data-profile-telegram-id="10001"]');
   const badge=both.locator('.mayak2-achievement img');
   await badge.evaluate(img=>img.decode());
   assert.equal(await badge.evaluate(img=>img.naturalWidth),626);
   const rankBox=await both.locator('.rank-list-slot').boundingBox();
   const firstBox=await both.locator('.mayak-achievement-v0536').boundingBox();
   const secondBox=await badge.boundingBox();
   assert.ok(firstBox.y>=rankBox.y+rankBox.height-1,'MAYAK below rank');
   assert.ok(secondBox.y>=firstBox.y+firstBox.height-1,'MAYAK 2 below MAYAK');
   const painted=PNG.sync.read(await badge.screenshot());let badgeGold=0;
   for(let i=0;i<painted.data.length;i+=4)if(painted.data[i]>150&&painted.data[i+1]>100&&painted.data[i+2]<150)badgeGold++;
   assert.ok(badgeGold>painted.width*painted.height*.08,'achievement gold is painted');
   await page.evaluate(()=>{window.RoyalMayak.refresh();window.RoyalMayak.refresh();});
   await page.waitForTimeout(600);
   assert.equal(await page.locator('.mayak2-achievement').count(),2,'refresh never duplicates awards');
   await badge.click();
   assert.equal(await page.locator('.mayak2-participants-page .person-card').count(),2,'award opens only awarded participants');
   await page.locator('[data-royal-back]').click();
   assert.equal(await page.locator('#participantSearch').count(),1,'back restores participant directory');
   await page.evaluate(()=>{snapshotState.participants[0].achievements=['mayak'];window.RoyalMayak.refresh();});
   await page.waitForTimeout(600);
   assert.equal(await both.locator('.mayak2-achievement').count(),0,'removed award disappears');
   assert.equal(await both.locator('.mayak-achievement-v0536').count(),1,'prior award is retained');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'award list fits viewport');
   await page.evaluate(()=>{
    document.getElementById('panel').innerHTML='<section class="participant-detail-card"><div class="participant-detail-avatar" data-telegram-id="10002"></div><div class="rank-premium-stage">Rank</div></section>';
    window.RoyalMayak.refresh();
   });
   await page.waitForTimeout(600);
   assert.equal(await page.locator('.participant-detail-achievement-strip-v0536 .mayak2-achievement').count(),1,'profile shows second award independently');
   await page.locator('.participant-detail-achievement-strip-v0536 .mayak2-achievement').click();
   assert.equal(await page.locator('.mayak2-participants-page .person-card').count(),1);
   await page.locator('[data-royal-back]').click();
   assert.equal(await page.locator('.participant-detail-card .mayak2-achievement').count(),1,'back restores profile');
   assert.ok(requests.every(x=>['assets/projects/mayak2-icon-transparent.png','assets/projects/mayak2-achievement.png'].includes(x)));

   assert.deepEqual(errors,[]);await page.close();
  }
  console.log('MAYAK 2: original raster, both projects, empty detail, back navigation and 320/390/768 layouts PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exit(1);});
