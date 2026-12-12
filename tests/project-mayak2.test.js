'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
function fixture() {
  const panel={innerHTML:'',hidden:true,querySelectorAll:()=>[]};
  const history=[],listeners={};
  let requests=0;
  const context={window:{__ROYAL_BUILD__:'0.6.19',setTimeout:()=>0,addEventListener:()=>{},RoyalNav:{pushCurrent:()=>history.push(panel.innerHTML),enhanceVisibleBack:()=>{}}},document:{body:{classList:{add:()=>{}}},getElementById:id=>id==='panel'?panel:null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(name,fn)=>{listeners[name]=fn;}},renderPage:()=>{},requestAnimationFrame:()=>{},fetch:()=>{requests++;throw Error('Unexpected request');},console};
  vm.runInNewContext(fs.readFileSync(path.join(root,'project-mayak-v061.js'),'utf8'),context);
  return {context,panel,history,listeners,get requests(){return requests;}};
}
test('projects open MAYAK 2 independently and retain the original project on return',()=>{
 const f=fixture();f.context.renderPage('projects');const index=f.panel.innerHTML;
 assert.match(index,/Проект «МАЯК»/);assert.match(index,/8–21 июня 2026/);
 assert.match(index,/Проект «МАЯК 2»/);assert.match(index,/23 ноября — 7 декабря 2026/);
 const attrs=[];f.listeners.click({target:{closest:selector=>selector.includes('data-open-mayak2-project')?{}:null},preventDefault:()=>attrs.push('prevent'),stopImmediatePropagation:()=>attrs.push('stop')});
 assert.deepEqual(attrs,['prevent','stop']);assert.equal(f.history.at(-1),index);
 assert.match(f.panel.innerHTML,/Проект «МАЯК 2»/);assert.match(f.panel.innerHTML,/Материалы проекта появятся позже/);
 assert.doesNotMatch(f.panel.innerHTML,/data-mayak-media|data-open-mayak-participants/);
 assert.equal(f.requests,0,'empty new project must not request old media or participants');
 f.panel.innerHTML=f.history.pop();assert.equal(f.panel.innerHTML,index);
 f.context.window.RoyalMayak.openProject();assert.match(f.panel.innerHTML,/Проект «МАЯК»/);assert.match(f.panel.innerHTML,/leaderboard-team/);
});
test('current release retains all prior modules and Telegram launch parameters',()=>{
 const old=fs.readFileSync(path.join(root,'app-v0618.html'),'utf8');
 const current=fs.readFileSync(path.join(root,'app-v0633.html'),'utf8');
 for(const match of old.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))/g)){
  const replacement=match[1]==='history-link-reliability-v061-v2.js'?'telegram-message-links-v0629.js':match[1];
  assert.ok(current.includes(replacement),replacement);
 }
 assert.ok(!current.includes('history-link-reliability-v061-v2.js')); 
 for(const entry of ['app.html','index.html']){
  const s=fs.readFileSync(path.join(root,entry),'utf8');assert.match(s,/app-v0633\.html/);assert.match(s,/\.hash/);assert.match(s,/\.search/);
 }
 assert.match(current,/project-mayak2-v0619\.css/);assert.match(current,/changelog-v0619\.js/);
});
test('project icon uses the unchanged owner raster and crops outside the white mark',()=>{
 const bytes=fs.readFileSync(path.join(root,'assets/projects/mayak2-source.png'));
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),'5fd2770cc8e7ba4690e81eabafc0833ded5839dea4b7fde5001ef8aaebada9ea');
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/projects/mayak2-icon-transparent.png'))).digest('hex'),'46f09fad7638514b924597c6551bfef5043275db2e841f15fddb44ee65a0d0aa');
 const f=fixture();f.context.window.RoyalMayak.openMayak2Project();
 assert.match(f.panel.innerHTML,/<img[^>]+assets\/projects\/mayak2-icon-transparent\.png/);assert.doesNotMatch(f.panel.innerHTML,/<svg|<image/);
});

test('MAYAK 2 roster is registry-driven, unique and independent from MAYAK 1',()=>{
 const f=fixture();
 f.context.snapshotState={participants:[
  {telegramId:'100',achievements:['mayak','mayak2']},
  {telegramId:'200',achievements:[' MAYAK2 ']},
  {telegramId:'300',achievements:['mayak']},
  {telegramId:'200',achievements:['mayak2']},
  {telegramId:'400',achievements:[]},
  {telegramId:'',achievements:['mayak2']}
 ]};
 assert.deepEqual(Array.from(f.context.window.RoyalMayak.mayak2ParticipantIds),['100','200']);
 f.context.participantCard=p=>'<article data-test-id="'+p.telegramId+'"></article>';
 f.context.window.RoyalMayak.openMayak2Project();
 assert.match(f.panel.innerHTML,/data-open-mayak2-participants="1"/);
 assert.match(f.panel.innerHTML,/2 участников/);
 f.context.window.RoyalMayak.openMayak2Participants();
 assert.match(f.panel.innerHTML,/data-test-id="100"/);
 assert.match(f.panel.innerHTML,/data-test-id="200"/);
 assert.doesNotMatch(f.panel.innerHTML,/data-test-id="300"|data-test-id="400"/);
});
test('MAYAK 2 roster reflects award removal and has no hardcoded fallback',()=>{
 const f=fixture();
 f.context.snapshotState={participants:[{telegramId:'100',achievements:['mayak2']}]};
 assert.equal(f.context.window.RoyalMayak.mayak2ParticipantIds.length,1);
 f.context.snapshotState.participants[0].achievements=['mayak'];
 assert.equal(f.context.window.RoyalMayak.mayak2ParticipantIds.length,0);
 f.context.snapshotState.participants=[{telegramId:'1456874273'}];
 assert.equal(f.context.window.RoyalMayak.mayak2ParticipantIds.length,0);
});
