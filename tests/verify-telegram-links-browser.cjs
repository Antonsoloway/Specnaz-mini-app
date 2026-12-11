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
  await page.addScriptTag({path:path.resolve(__dirname,'../telegram-message-links-v0627.js')});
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
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
