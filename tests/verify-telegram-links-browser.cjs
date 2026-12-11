const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.ROYAL_CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try {for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:800},hasTouch:true});
  await page.setContent('<a id="battle" href="https://t.me/c/123/456?thread=7" target="_blank"><b>Открыть сообщение</b></a><br><a id="history" href="https://t.me/c/123/789" data-history-link17="https://t.me/c/123/789">История спецназа</a><br><a id="outside" href="https://example.com">External</a>');
  await page.evaluate(()=>{
   window.calls=[];window.legacy=0;window.popups=0;
   window.Telegram={WebApp:{openTelegramLink:(url,options)=>calls.push({url,options})}};
   // Emulate SDK and old history handlers: unified capture must own the click.
   document.addEventListener('click',e=>{if(e.target.closest('a')){legacy++;e.preventDefault();}});
   window.addEventListener('pagehide',()=>popups++);
  });
  await page.addScriptTag({path:path.resolve(__dirname,'../telegram-message-links-v0629.js')});
  for(let round=0;round<3;round++){
   for(const id of ['battle','history'])await page.locator('#'+id).tap();
   // Android bottom-sheet return may emit no DOM visibility/focus event.
  }
  await page.evaluate(()=>{dispatchEvent(new Event('focus'));dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));});
  for(const id of ['battle','history'])await page.locator('#'+id).click();
  await page.locator('#history').press('Enter');
  const state=await page.evaluate(()=>({calls,legacy,popups}));
  assert.equal(state.calls.length,9);assert.equal(state.legacy,0);assert.equal(state.popups,0);
  assert.ok(state.calls.every(x=>x.options.force_request===true));assert.equal(state.calls[0].url,'https://t.me/c/123/456?thread=7');
  // Replacing the SDK object on resume must not leave a stale captured bridge.
  await page.evaluate(()=>{Telegram.WebApp={openTelegramLink:url=>calls.push({url,fresh:true})};});
  await page.locator('#battle').tap();assert.equal(await page.evaluate(()=>calls.at(-1).fresh),true);
  await page.locator('#outside').click();assert.equal(await page.evaluate(()=>calls.length),10);
  await page.evaluate(()=>{Telegram.WebApp.openTelegramLink=()=>{throw Error('bridge unavailable')};});
  await page.locator('#battle').click();assert.equal(await page.evaluate(()=>legacy),2,'native exception preserves anchor handling');
  console.log('PASS repeated Telegram message links, touch/mouse/keyboard, return, fresh bridge and fallback',width);await page.close();
 }
 for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:800},hasTouch:true});const opened=[];
  await page.route('https://crm.fixture/**',route=>route.fulfill({contentType:'text/html',body:'<main id="screen">Existing app screen<a id="battle" href="https://t.me/public_channel/7/456?single&comment=90" target="_blank">Battle source</a><a id="history" href="https://t.me/public_channel/789?thread=7" data-history-link17="https://t.me/public_channel/789?thread=7">History source</a></main>'}));
  // A204 models native WebView interception: no new document replaces the app.
  await page.route('https://t.me/**',route=>{opened.push(route.request().url());return route.fulfill({status:204});});
  await page.goto('https://crm.fixture/app');
  await page.evaluate(()=>{window.sdkCalls=0;window.Telegram={WebApp:{platform:'android',openTelegramLink:()=>{sdkCalls++;throw Error('unusable event bridge after native return')}}};});
  await page.addScriptTag({path:path.resolve(__dirname,'../telegram-message-links-v0629.js')});
  for(let i=0;i<6;i++){
   const response=page.waitForResponse(r=>r.url().startsWith('https://t.me/'));
   await page.locator(i%2?'#history':'#battle').tap();await response;
  }
  assert.equal(opened.length,6);assert.equal(opened[0],'https://t.me/public_channel/7/456?single&comment=90');assert.equal(opened[1],'https://t.me/public_channel/789?thread=7');
  assert.equal(await page.evaluate(()=>sdkCalls),0);assert.equal(page.url(),'https://crm.fixture/app');assert.equal(await page.locator('#screen').count(),1);
  console.log('PASS Android main-frame Telegram navigation bypasses broken event bridge repeatedly',width);await page.close();
 }
 for(const width of [320,390,768]){
  const page=await browser.newPage({viewport:{width,height:800},hasTouch:true});
  await page.setContent('<a id="source" href="https://t.me/c/1234567890/7/456?thread=7">Message</a>');
  await page.evaluate(()=>{window.intents=[];window.Telegram={WebApp:{platform:'android',openTelegramLink:()=>{throw Error('wrong native branch')},close:()=>{throw Error('must retain app')}}};window.open=(url,target)=>{intents.push({url,target});return null;};});
  await page.addScriptTag({path:path.resolve(__dirname,'../telegram-message-links-v0629.js')});
  for(let i=0;i<6;i++)await page.locator('#source').tap();
  const calls=await page.evaluate(()=>intents);assert.equal(calls.length,6);assert.ok(calls.every(x=>x.url==='tg://openmessage?chat_id=1234567890&message_id=456'&&x.target==='_blank'));
  assert.equal(await page.locator('#source').getAttribute('href'),'https://t.me/c/1234567890/7/456?thread=7');
  console.log('PASS Android private source selects fresh native openmessage popup on every tap',width);await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
