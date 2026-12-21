const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {spyViewRecord}=await import('../worker/src/public-spy-view.js');
 const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];let published=true,role='member',privateMutations=0,privateActive=true;const publicOps=[],preparing=new Set(),pinnedPages=new Set();
  const watch={game:'rm',teamId:'123',teamName:'Public <Team>',intervalMinutes:60,lastSuccessAt:'2026-12-12T09:00:00Z',publication:1};
  const record={sequence:1,game:'rm',teamId:'123',capturedAt:watch.lastSuccessAt,team:{name:watch.teamName,members:[{id:'9',name:'Player <safe>',level:100,score:8}]}};
  const snapshots=[1,2,3].map(n=>({sequence:n,game:'rm',teamId:'123',capturedAt:'2026-12-12T'+String(8+n).padStart(2,'0')+':00:00.000Z',team:{id:'123',name:watch.teamName,game:'rm',members:[{id:'9',name:'Player <safe>',level:100+n*5,score:8+n*2},...(n===1?[{id:'11',name:'Departed',level:50,score:1}]:[]),...(n===3?[{id:'10',name:'Newcomer',level:40,score:2}]:[])]}}));
  const viewRecords=snapshots.map((r,i)=>spyViewRecord(r,snapshots[i-1])).reverse();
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
      if(body.operation==='watch'){published=true;watch.game=body.game;watch.intervalMinutes=body.intervalMinutes;watch.durationHours=body.durationHours;}
      if(body.operation==='unwatch'){published=false;privateActive=false;}
      d={ok:true,data:{watches:published?[watch]:[]}};
     }
    }
    if(u.pathname==='/spy'){
     const op=u.searchParams.get('operation'),g=u.searchParams.get('game');
     if(!published&&u.searchParams.has('teamId')){status=404;d={ok:false};}
     else if(op==='team')d={ok:true,data:viewRecords[0].snapshot.raw};
     else if(op==='history'){
      const before=u.searchParams.get('before'),token=u.searchParams.get('historyToken'),historyToken='fixture-'+g;
      if(!before&&!preparing.has(g)){preparing.add(g);status=503;d={ok:false,error:'SPY_HISTORY_PREPARING'};}
      else if(before){assert.equal(token,historyToken);pinnedPages.add(g);d={ok:true,data:{watch,records:viewRecords.slice(2),nextBefore:null,historyToken}};}
      else d={ok:true,data:{watch,records:viewRecords.slice(0,2),nextBefore:2,historyToken}};
     }
     else if(op==='analysisStatus')d={ok:true,data:{available:false}};
     else if(op==='profile')d={ok:true,data:{userId:u.searchParams.get('userId'),name:'Player <safe>',level:115,crown:14,teamId:'123',teamName:watch.teamName,stats:{firstTryWins:'12345'},fetchedAt:watch.lastSuccessAt}};
     else if(op==='prepareExport')d=u.searchParams.get('download')==='1'?{records:viewRecords}:{ok:true,data:{url:u.href+'&download=1',fileName:'spy-'+g+'-123.json',requiresOwnerSession:true}};
     else d={ok:true,data:{watches:published?[{...watch,game:g}]:[]}};
    }
    if(u.pathname==='/admin-agent'){
     if(['watch','unwatch','capture'].includes(body.operation))privateMutations++;
     if(body.operation==='unwatch'){published=false;privateActive=false;}
     let data={};if(body.operation==='list')data={watches:privateActive?[{teamId:'123',teamName:'Private Test',intervalMinutes:60}]:[]};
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
  await page.goto('https://fixture.test/app-v0635.html');await page.waitForFunction(()=>document.getElementById('royalStartup').hidden);
  const position=await page.evaluate(()=>{const tiles=[...document.querySelectorAll('.grid [data-page]')];const p=tiles.findIndex(x=>x.dataset.page==='projects');return tiles[p+1]?.dataset.page;});assert.equal(position,'spy');
  const image=page.locator('.spy-tile img');await image.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.spy-tile img').naturalWidth>0);
  assert.equal(await page.locator('[data-sosiska-open]').count(),0);
  await page.locator('[data-page="battle-base"]').click();await page.waitForSelector('[data-battle-query]');
  await page.evaluate(()=>renderPage('home'));assert.equal(await page.locator('.spy-tile small').textContent(),'Отслеживание соперников');await page.locator('[data-page="spy"]').click();await page.waitForSelector('[data-spy-view]');
  for(const g of ['rm','rk']){
   if(g==='rk'){await page.locator('[data-sosiska-action="switch-game"][data-game="rk"]').click();}
   assert.equal(await page.locator('[data-spy-view] [data-sosiska-search],[data-spy-view] [data-sosiska-filters]').count(),0);assert.doesNotMatch(await page.locator('[data-spy-view]').textContent(),/Команды не найдены/);
   await page.locator('[data-sosiska-action="team"]').first().click();await page.waitForFunction(()=>document.querySelector('[data-spy-view]')?.getAttribute('aria-busy')==='false'&&document.querySelector('[data-sosiska-period-overview]')?.textContent.includes('снимков: 3'));
   if(process.env.ROYAL_SPY_SCREENSHOT_DIR&&width===390)await page.locator('[data-sosiska-team-focus]').screenshot({path:path.join(process.env.ROYAL_SPY_SCREENSHOT_DIR,'spy-shared-'+g+'.png')});
   assert.equal(await page.locator('[data-spy-admin-host],[data-sosiska-interval],[data-sosiska-action="watch"],[data-sosiska-action="unwatch"],[data-sosiska-action="capture"],[data-sosiska-action="quick-watch"]').count(),0);
   assert.ok(await page.locator('[data-chart-viewport]').count()>0);if(await page.locator('[data-sosiska-action="metric"][data-team-metric="true"][data-metric="crowns"]').first().getAttribute('aria-pressed')!=='true')await page.locator('[data-sosiska-action="metric"][data-team-metric="true"][data-metric="crowns"]').first().click();await page.waitForFunction(()=>document.querySelector('[data-sosiska-action="metric"][data-team-metric="true"][data-metric="crowns"]')?.getAttribute('aria-pressed')==='true');
   await page.locator('[data-sosiska-action="roster-view"]').click();await page.waitForSelector('.sosiska-roster');assert.match(await page.locator('.sosiska-roster').first().textContent(),/Player <safe>/);
   await page.locator('[data-sosiska-action="profile"][data-profile-id="9"]').click();await page.waitForSelector('[data-player-profile]');assert.match(await page.locator('[data-player-profile]').textContent(),/Player <safe>/);await page.waitForFunction(()=>[...document.querySelectorAll('[data-player-profile] .sosiska-profile-stat')].some(x=>x.textContent.includes('Побед с первой попытки')&&x.querySelector('b')?.textContent.replace(/\D/g,'')==='12345'));
   await page.locator('[data-sosiska-action="left-members"]').click();await page.waitForSelector('[data-membership-view="left"]');assert.match(await page.locator('[data-membership-view="left"]').textContent(),/Departed/);
   await page.locator('[data-sosiska-action="new-members"]').click();await page.waitForSelector('[data-membership-view="joined"]');assert.match(await page.locator('[data-membership-view="joined"]').textContent(),/Newcomer/);
   await page.locator('[data-sosiska-action="history"]').click();await page.waitForFunction(()=>document.querySelector('[data-sosiska-team-content]')?.textContent.includes('Журнал снимков'));
   await page.locator('.sosiska-export summary').click();await page.locator('[data-export-date="from"]').fill('2026-12-12');await page.locator('[data-export-date="to"]').fill('2026-12-12');await page.locator('[data-sosiska-action="export"]').click();await page.waitForSelector('[data-sosiska-action="export-download"]');
   const download=page.waitForEvent('download');await page.locator('[data-sosiska-action="export-download"]').click();assert.match((await download).suggestedFilename(),/spy-.*-123.json/);
   await page.evaluate(()=>{const b=document.createElement('button');b.dataset.sosiskaAction='capture';document.querySelector('[data-spy-view]').append(b);b.click();b.remove();});
  }
  assert.equal(privateMutations,0);assert.equal(publicOps.length,0,'member view never calls admin-spy');assert.deepEqual([...preparing].sort(),['rk','rm']);assert.deepEqual([...pinnedPages].sort(),['rk','rm']);
  // Exercise actual existing admin agent + injected public controls, not a copied form.
  published=false;role='admin';await page.evaluate(()=>{authState.role={code:'admin',isChatAdmin:true};});
  for(const game of ['rm','rk']){
   privateActive=true;published=false;await page.evaluate(()=>RoyalSpyAdmin.invalidate());
   await page.evaluate(g=>RoyalSosiska.open(g),game);assert.equal(await page.locator('[data-sosiska-search]').count(),1);await page.locator('[data-sosiska-action="team"]').first().click();await page.waitForSelector('[data-spy-admin-host] summary');
   await page.locator('[data-spy-admin-host] summary').click();await page.locator('[data-spy-public-interval]').fill('1');await page.locator('[data-spy-public-indefinite]').uncheck();await page.locator('[data-spy-public-duration]').fill('12');await page.locator('[data-spy-control="watch"]').click();await page.waitForSelector('[data-spy-control="unwatch"]',{state:'attached'});
   assert.equal(publicOps.filter(x=>x.operation==='watch').at(-1).game,game);assert.equal(publicOps.filter(x=>x.operation==='watch').at(-1).intervalMinutes,1);assert.equal(publicOps.filter(x=>x.operation==='watch').at(-1).durationHours,12);
   const count=publicOps.filter(x=>x.operation==='unwatch').length;
   page.once('dialog',d=>d.dismiss());await page.locator('[data-spy-control="unwatch"]').click();
   assert.equal(publicOps.filter(x=>x.operation==='unwatch').length,count);assert.equal(privateActive,true);
   page.once('dialog',d=>d.accept());await page.locator('[data-spy-control="unwatch"]').click();
   await page.waitForFunction(()=>document.querySelector('.sosiska-screen > [role="status"]')?.textContent.includes('Оба режима отключены'));
   assert.equal(privateActive,false);assert.equal(published,false);
   assert.equal(await page.locator('[data-sosiska-action="team"]').count(),0);
   // Fresh watch fixture: ordinary stop must revoke the public mode without a second client mutation.
   privateActive=true;published=true;await page.evaluate(()=>RoyalSpyAdmin.invalidate());
   await page.evaluate(g=>RoyalSosiska.open(g),game);await page.locator('[data-sosiska-action="team"]').first().click();
   await page.waitForSelector('[data-spy-admin-host] summary');await page.getByText('Управление отслеживанием',{exact:true}).click();
   const old=privateMutations;page.once('dialog',d=>d.dismiss());await page.locator('[data-sosiska-action="unwatch"]').click();
   assert.equal(privateMutations,old);assert.equal(published,true);
   page.once('dialog',d=>d.accept());await page.locator('[data-sosiska-action="unwatch"]').click();
   await page.waitForFunction(()=>document.querySelector('.sosiska-screen > [role="status"]')?.textContent.includes('Оба режима отключены'));
   assert.equal(privateMutations,old+1);assert.equal(privateActive,false);assert.equal(published,false);
   assert.equal(await page.locator('[data-sosiska-action="team"]').count(),0);
  }
  assert.equal(privateMutations,2,'only confirmed ordinary stops use the ordinary control API');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  await page.screenshot({path:process.env.ROYAL_SPY_SCREENSHOT_DIR?path.join(process.env.ROYAL_SPY_SCREENSHOT_DIR,'spy-admin-'+width+'.png'):undefined});
  console.log('PASS shared Sosiska public charts/roster/profiles/membership/history/export, admin controls/private isolation',width);await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exit(1)});
