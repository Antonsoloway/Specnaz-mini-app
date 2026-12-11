import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../telegram-message-links-v0629.js',import.meta.url),'utf8');
function fixture(platform='android'){
 const calls=[],events={};const location={href:'https://example.com/app',assign:url=>calls.push(['direct',url])};
 const window={location,Telegram:{WebApp:{platform,openTelegramLink:url=>calls.push(['sdk',url])}},open:(url,target)=>{calls.push(['popup',url,target]);return null;},addEventListener:(name,cb)=>events[name]=cb};
 vm.runInNewContext(src,{window,location,URL,URLSearchParams});
 return {calls,events,convert:window.RoyalTelegramMessageLinks.androidMessageIntent};
}
test('each Android message click bypasses native WebApp link bridge without lifecycle resets',()=>{
 const f=fixture();const href='https://t.me/c/123/456?thread=7';let stopped=0;
 const link={getAttribute:()=>href,hasAttribute:()=>false};
 for(let i=0;i<6;i++)f.events.click({target:{closest:()=>link},preventDefault(){},stopImmediatePropagation(){stopped++;}});
 assert.equal(stopped,6);assert.equal(f.calls.length,6);assert.ok(f.calls.every(([route,url])=>route==='popup'&&url==='tg://openmessage?chat_id=123&message_id=456'));
});
test('other clients retain SDK and modified clicks remain untouched',()=>{
 const f=fixture('ios');const link={getAttribute:()=> 'https://t.me/c/123/456',hasAttribute:()=>false};
 const event={target:{closest:()=>link},preventDefault(){},stopImmediatePropagation(){}};
 f.events.click({...event,ctrlKey:true});assert.equal(f.calls.length,0);f.events.click(event);assert.deepEqual(f.calls,[['sdk','https://t.me/c/123/456']]);
});

test('comment/media links retain full original routing',()=>{
 const f=fixture();const urls=['https://t.me/c/123/7/456?single&comment=90&t=1%3A23','https://t.me/channel_name/7/456?thread=7&task=3&option=4'];
 for(const href of urls){const link={getAttribute:()=>href,hasAttribute:()=>false};f.events.click({target:{closest:()=>link},preventDefault(){},stopImmediatePropagation(){}});}
 assert.deepEqual(f.calls,urls.map(url=>['direct',url]));
});

test('Android private message route retains numeric target without precision loss and rejects unsupported destinations',()=>{
 const {convert}=fixture();
 assert.equal(convert('https://t.me/c/1234567890/7/456?thread=7'),'tg://openmessage?chat_id=1234567890&message_id=456');
 assert.equal(convert('https://t.me/c/1234567890/456?single'),'tg://openmessage?chat_id=1234567890&message_id=456');
 for(const url of ['https://t.me/c/123/7/456?thread=8','https://t.me/c/123/456?comment=8','https://t.me/c/123/456?t=1','https://t.me/c/123/456?unknown=1','https://t.me/c/123/2147483648','https://t.me/public_channel/456','https://evil.test/c/123/456'])assert.equal(convert(url),'');
});
