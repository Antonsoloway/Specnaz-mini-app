const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];let published=true,role='member',privateMutations=0;const publicOps=[];
  const watch={game:'rm',teamId:'123',teamName:'Public <Team>',intervalMinutes:60,lastSuccessAt:'2026-12-12T09:00:00Z',publication:1};
  const record={sequence:1,game:'rm',teamId:'123',capturedAt:watch.lastSuccessAt,team:{name:watch.teamName,members:[{id:'9',name:'Player <safe>',level:100,score:8}]}};
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.Telegram={WebApp:{initData:'fixture-only',initDataUnsafe:{user:{id:123456,first_name:'Fixture',allows_write_to_pm:true}},ready(){},expand(){},onEvent(){},offEvent(){},CloudStorage:{getItem(k,cb){cb(null,null)},setItem(k,v,cb){cb(null,true)}}}}});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='fixture.test'){
    const f=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({body:fs.readFileSync(f),contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream'});
   }
   if(u.hostname.includes('workers.dev')||u.hostname==='royal-crm-api-relay.pages.dev'){
    let d={ok:true},status=200;const body=route.request().postDataJSON?.()||{};
    if(u.pathname==='/auth')d={ok:true,access:true,session:'fixture-member',user:{telegramId:'123456',crmName:'Fixture'},role:{code:'member',title:'Участник',isChatAdmin:false},memberships:[]};
    if(u.pathname==='/snapshot')d={ok:true,snapshot:{participants:[{telegramId:'123456',name:'Fixture',memberships:[]}],teams:[],specnazHistory:{sections:[]}}};
    if(u.pathname==='/participant-role')d={ok:true,isChatAdmin:role==='admin'};
    if(u.pathname==='/battle-base')d={ok:true,results:[],pagination:{total:0,hasMore:false}};
    if(u.pathname==='/admin-spy'){
     publicOps.push(body);if(role!=='admin'){status=403;d={ok:false};}else{
      if(body.operation==='watch'){published=true;watch.game=body.game;watch.intervalMinutes=body.intervalMinutes;}
      if(body.operation==='unwatch')published=false;
      d={ok:true,data:{watches:published?[watch]:[]}};
     }
    }
    if(u.pathname==='/spy'){
     if(!published&&u.searchParams.has('teamId')){status=404;d={ok:false};}
     else d={ok:true,data:u.searchParams.has('teamId')?{watch,records:[record],nextBefore:null}:{watches:published?[watch]:[]}};
     if(u.searchParams.get('download')==='1')d={game:'rm',teamId:'123',records:[record]};
    }
    if(u.pathname==='/admin-agent'){
     if(['watch','unwatch','capture'].includes(body.operation))privateMutations++;
     let data={};if(body.operation==='list')data={watches:[{teamId:'123',teamName:'Private Test',intervalMinutes:60}]};
     if(body.operation==='folders')data={folders:[],revision:0};
     if(body.operation==='team')data={TeamId:'123',TeamName:'Private Test',Description:'Fixture',Members:[],Leader:'',CoLeaders:[],MinLevel:0,MinCrown:0,Type:true};
     if(body.operation==='history')data={records:[],nextBefore:null};
     if(body.operation==='analysisStatus')data={available:false};
     d={ok:true,data,capabilities:{ownerTeamMetrics:false}};
    }
    return route.fulfill({status,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization,Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'},contentType:'application/json',body:JSON.stringify(d)});
   }
   return route.fulfill({status:200,contentType:'application/javascript',body:''});
  });
  await page.goto('https://fixture.test/app-v0630.html');await page.waitForFunction(()=>document.getElementById('royalStartup').hidden);
  const position=await page.evaluate(()=>{const tiles=[...document.querySelectorAll('.grid [data-page]')];const p=tiles.findIndex(x=>x.dataset.page==='projects');return tiles[p+1]?.dataset.page;});assert.equal(position,'spy');
  const image=page.locator('.spy-tile img');await image.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.spy-tile img').naturalWidth>0);
  assert.equal(await page.locator('[data-sosiska-open]').count(),0);
  await page.locator('[data-page="battle-base"]').click();await page.waitForSelector('[data-battle-query]');
  await page.evaluate(()=>renderPage('home'));await page.locator('[data-page="spy"]').click();await page.waitForSelector('[data-spy-team]');
  assert.equal(await page.locator('[data-spy-control]').count(),0);assert.equal(await page.locator('[data-spy-game]').first().evaluate(e=>getComputedStyle(e).color),'rgb(237, 246, 255)');await page.locator('[data-spy-team]').click();await page.waitForSelector('.spy-snapshots summary');
  await page.locator('.spy-snapshots summary').click();assert.match(await page.locator('.spy-table').textContent(),/Player <safe>/);assert.equal(await page.locator('.spy-table script').count(),0);
  const download=page.waitForEvent('download');await page.locator('[data-spy-action="download"]').click();assert.match((await download).suggestedFilename(),/spy-rm-123.json/);
  published=false;await page.locator('[data-spy-action="list"]').click();await page.waitForFunction(()=>document.querySelector('.spy-screen').textContent.includes('пока не включены'));
  // Exercise actual existing admin agent + injected public controls, not a copied form.
  role='admin';await page.evaluate(()=>{authState.role={code:'admin',isChatAdmin:true};});
  for(const game of ['rm','rk']){
   await page.evaluate(g=>RoyalSosiska.open(g),game);await page.locator('[data-sosiska-action="team"]').first().click();await page.waitForSelector('[data-spy-admin-host] summary');
   await page.locator('[data-spy-admin-host] summary').click();await page.locator('[data-spy-public-interval]').fill('1');await page.locator('[data-spy-control="watch"]').click();await page.waitForSelector('[data-spy-control="unwatch"]',{state:'attached'});
   assert.equal(publicOps.filter(x=>x.operation==='watch').at(-1).game,game);assert.equal(publicOps.filter(x=>x.operation==='watch').at(-1).intervalMinutes,1);
   await page.locator('[data-spy-admin-host] summary').click();await page.locator('[data-spy-control="unwatch"]').click();await page.waitForFunction(()=>document.querySelector('[data-spy-admin-host]').textContent.includes('Не опубликовано'));
  }
  assert.equal(privateMutations,0,'public controls never modify ordinary watch schedules');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  await page.screenshot({path:process.env.ROYAL_SPY_SCREENSHOT_DIR?path.join(process.env.ROYAL_SPY_SCREENSHOT_DIR,'spy-admin-'+width+'.png'):undefined});
  console.log('PASS member battle base, spy tile/image/read/download, admin RM/RK public toggles and private-watch isolation',width);await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exit(1)});
