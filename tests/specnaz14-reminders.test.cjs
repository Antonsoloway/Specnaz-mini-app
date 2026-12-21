const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('apps-script-live/41_SPECNAZ14_REMINDERS.js');
const fixture=(id,score=14,state='В чате')=>({telegramId:id,name:'Fixture '+id,specnaz:score,chatState:state});
function make(){
 const records=new Map(),calls=[];
 const props={getProperty:k=>records.get(k)||null,setProperty:(k,v)=>records.set(k,v)};
 const participants=[fixture('11111',13),fixture('22222',14),fixture('33333',16),fixture('44444',20,'Вышел'),fixture('55555',14),fixture('55555',12),fixture('66666',14)];
 const member=(id,status='member',tag='')=>({user:{id,is_bot:false},status,tag});
 const admin=member('12345','administrator'),owner=member('77777','creator'),noWrite=member('98765','administrator');
 let tag='',allowSend=true,revoke=false,clock=1000000, extraAdmins=[], freshRoles={};
 class FakeDate extends Date {static now(){return clock}}
 const context=vm.createContext({Date:FakeDate,PropertiesService:{getScriptProperties:()=>props},
 acquireRoyalCrmLease_:()=>true,releaseRoyalCrmLease_:()=>{},MINIAPP_TOKEN_PROPERTY:'bot',MINIAPP_CHAT_ID_PROPERTY:'chat',MINIAPP_DEFAULT_CHAT_ID:'-1',SPREADSHEET_ID:'fixture',SHEET_BASE:'base',
 SpreadsheetApp:{openById:()=>({getSheetByName:()=>({})})},MINIAPP_adminReadParticipants_:()=>participants,
 CHP_membershipState_:(m,id)=>String(m.user.id)!==String(id)?'':m.status==='left'?'Вышел':['member','administrator','creator'].includes(m.status)?'В чате':'',
 CHP_membershipTelegram_:(token,method,data)=>{
  calls.push({method,data});
  if(method==='getMe')return {ok:true,result:{id:'99999'}};
  if(method==='getChatAdministrators')return {ok:true,result:[admin,owner,noWrite,{status:'administrator',user:{id:'88888',is_bot:true}},...extraAdmins]};
  if(method==='getChatMember'){
   const id=data.user_id;
   if(id==='99999')return {ok:true,result:{status:'administrator',user:{id,is_bot:true}}};
   if(id==='12345')return {ok:true,result:revoke?member(id):admin};
   if(id==='77777')return {ok:true,result:owner};
   if(id==='98765')return {ok:true,result:noWrite};
   if(freshRoles[id])return {ok:true,result:member(id,freshRoles[id])};
   if(id==='33333')return {ok:true,result:member(id,'member','🚨 Спецназ')};
   if(id==='66666')return {ok:true,result:member(id,'left')};
   return {ok:true,result:member(id,'member',tag)};
  }
  if(method==='sendMessage')return data.chat_id==='98765'?{ok:false,code:403}:allowSend?{ok:true,result:{message_id:1}}:{ok:false,code:429,retry:3};
  throw Error('unexpected '+method);
 }});
 props.setProperty('bot','fixture-token');vm.runInContext(source,context);
 return {context,props,records,calls,participants,tag:v=>{tag=v},next:()=>{clock+=600000},revoke:()=>{revoke=true},allowSend:v=>{allowSend=v},setAdmins:v=>{extraAdmins=v},setRole:(id,v)=>{freshRoles[id]=v},member,fixture};
}
test('14 inclusive, duplicate and exited identities excluded; verify actual chat tag',()=>{
 const f=make(),c=f.context;
 assert.deepEqual(Array.from(c.CHP_specnaz14Candidates_(f.participants),p=>p.telegramId),['22222','33333','66666']);
 assert.equal(c.CHP_specnaz14Member_({user:{id:'22222'},status:'member',tag:'СПЕЦНАЗ 🚨'},'22222'),'awarded');
 assert.equal(c.CHP_specnaz14Member_({user:{id:'22222'},status:'member',tag:'Друг'},'22222'),'pending');
 assert.equal(c.CHP_specnaz14Member_({user:{id:'12345'},status:'member'},'22222'),'');
});
test('scheduler sends only current human admins, not eligible players; suppresses duplicates, clears on verified tag',()=>{
 const f=make(),c=f.context;
 assert.equal(c.CHP_specnaz14Sweep_().status,'OK');
 const sends=()=>f.calls.filter(x=>x.method==='sendMessage');
 assert.deepEqual(sends().map(x=>x.data.chat_id).sort(),['12345','77777','98765']);
 assert.ok(sends().every(x=>x.data.text.includes('Fixture 22222')&&!x.data.text.includes('Fixture 33333')));
 assert.deepEqual(Array.from(c.CHP_specnaz14Projection_(f.participants,f.props),p=>p.telegramId),['22222']);
 assert.equal(c.CHP_specnaz14Sweep_().status,'NOT_DUE');
 f.next();c.CHP_specnaz14Sweep_();assert.equal(sends().length,3);
 f.tag('Спецназ');f.next();c.CHP_specnaz14Sweep_();assert.equal(c.CHP_specnaz14Projection_(f.participants,f.props).length,0);assert.equal(sends().length,3);
});
test('freshly demoted admin not notified; definite rate limit retries without re-sending successes',()=>{
 const f=make(),c=f.context;f.revoke();f.allowSend(false);
 c.CHP_specnaz14Sweep_();assert.deepEqual(f.calls.filter(x=>x.method==='sendMessage').map(x=>x.data.chat_id),['77777']);
 f.next();f.allowSend(true);c.CHP_specnaz14Sweep_();
 const sends=f.calls.filter(x=>x.method==='sendMessage');assert.equal(sends.filter(x=>x.data.chat_id==='77777').length,2);
 assert.equal(sends.filter(x=>x.data.chat_id==='12345').length,0);assert.equal(sends.filter(x=>x.data.chat_id==='22222').length,0);
});
test('ambiguous delivery saved before network call and never duplicated',()=>{
 const f=make(),c=f.context,item={id:'22222',name:'Fixture',score:14,record:{}};
 let n=0;const send=()=>{n++;assert.match(f.props.getProperty(c.CHP_SPECNAZ14_PREFIX+'22222'),/attempted/);throw Error('lost response')};
 assert.throws(()=>c.CHP_specnaz14Notify_(f.props,'fixture','12345',[item],send));
 item.record=c.CHP_specnaz14Read_(f.props,item.id);
 assert.equal(c.CHP_specnaz14Notify_(f.props,'fixture','12345',[item],send),false);assert.equal(n,1);
});
test('private projection is hashed, recurring trigger only, admin banner gated and escaped',()=>{
 const adminData=read('apps-script-live/28_MINIAPP_ADMIN_DATA.js'),unified=read('apps-script-live/25_MINIAPP_UNIFIED_SNAPSHOT.js'),ui=read('admin-v0600.js');
 assert.match(adminData,/hashBasis\.specnazReminders = adminData\.specnazReminders/);
 assert.match(unified,/options\.triggerUid && !queueToken && typeof CHP_specnaz14Sweep_/);
 assert.match(ui,/!isUiAdmin\(\) \|\| !data\?\.ok/);
 assert.match(ui,/safeEsc\(item\.name/);
 assert.doesNotMatch(read('app-v0637.html'),/specnazReminders\s*:/);
});

test('all admins and owner excluded including previously pending records beyond scan limit; remain recipients',()=>{
 const f=make(),c=f.context;
 f.participants.push(f.fixture('12345',38),f.fixture('77777',19),f.fixture('54321',14));
 for(let i=0;i<15;i++)f.participants.push(f.fixture(String(70000+i),14));
 f.setAdmins([f.member('54321','administrator')]);
 const old={state:'pending',checkedAt:999999,sent:{'12345':'delivered'}};
 for(const id of ['12345','77777','54321'])f.props.setProperty(c.CHP_SPECNAZ14_PREFIX+id,JSON.stringify(old));
 assert.equal(c.CHP_specnaz14Sweep_().status,'OK');
 for(const id of ['12345','77777','54321'])assert.equal(c.CHP_specnaz14Read_(f.props,id).state,'exempt_admin');
 const projection=Array.from(c.CHP_specnaz14Projection_(f.participants,f.props),p=>p.telegramId);
 assert.ok(projection.includes('22222'));
 assert.ok(['12345','77777','54321'].every(id=>!projection.includes(id)));
 const sends=f.calls.filter(x=>x.method==='sendMessage');
 assert.ok(sends.some(x=>x.data.chat_id==='12345'));
 assert.ok(sends.some(x=>x.data.chat_id==='77777'));
 assert.ok(sends.every(x=>!['12345','77777','54321'].some(id=>x.data.text.includes('Fixture '+id))));
 assert.equal(c.CHP_specnaz14Read_(f.props,'12345').sent['12345'],'delivered');
});
test('fresh role overrides list omissions and former admin is eligible again after demotion',()=>{
 const f=make(),c=f.context;
 f.participants.push(f.fixture('54321',38));
 f.setRole('54321','administrator');
 assert.equal(c.CHP_specnaz14Member_(f.member('54321','administrator'),'54321'),'exempt_admin');
 assert.equal(c.CHP_specnaz14Member_(f.member('54321','creator'),'54321'),'exempt_admin');
 assert.equal(c.CHP_specnaz14Sweep_().status,'OK');
 assert.equal(c.CHP_specnaz14Read_(f.props,'54321').state,'exempt_admin');
 f.setRole('54321','member');f.next();
 assert.equal(c.CHP_specnaz14Sweep_().status,'OK');
 assert.equal(c.CHP_specnaz14Read_(f.props,'54321').state,'pending');
 assert.ok(Array.from(c.CHP_specnaz14Projection_(f.participants,f.props),p=>p.telegramId).includes('54321'));
});
