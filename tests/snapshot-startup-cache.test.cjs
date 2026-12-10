const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
function fixture(){
 const storage=new Map();
 const context=vm.createContext({window:{},Map,Set,Date,JSON,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
 vm.runInContext(source.slice(0,source.indexOf('function emitAppLifecycle')),context);
 return {storage,run:s=>vm.runInContext(s,context)};
}
test('warm snapshot survives reopening only after matching verified access',()=>{
 const {run}=fixture();
 run(`authState={access:true,user:{telegramId:'1'},role:{isChatAdmin:false},memberships:[]}; persistSnapshotCache({participants:[{name:'Saved'}],teams:[]}); snapshotState=null`);
 assert.equal(run('restoreSnapshotCache(authState)'),true);
 assert.equal(run('snapshotState.participants[0].name'),'Saved');
 assert.equal(run("restoreSnapshotCache({...authState,user:{telegramId:'2'}})"),false);
});
test('denied, changed rights, expired, corrupt and unavailable storage are ignored',()=>{
 for(const mutation of ["authState.access=false", "authState.role.isChatAdmin=true", "let c=JSON.parse(localStorage.getItem(SNAPSHOT_CACHE_KEY));c.savedAt=0;localStorage.setItem(SNAPSHOT_CACHE_KEY,JSON.stringify(c))", "localStorage.setItem(SNAPSHOT_CACHE_KEY,'broken')", "localStorage.getItem=()=>{throw Error('blocked')}"]){
  const {run}=fixture();
  run(`authState={access:true,user:{telegramId:'1'},role:{isChatAdmin:false}};persistSnapshotCache({participants:[],teams:[]});snapshotState=null;${mutation}`);
  assert.equal(run('restoreSnapshotCache(authState)'),false);
  assert.equal(run('snapshotState'),null);
 }
});
test('cache contains no session credential',()=>{
 const {storage,run}=fixture();
 run(`authState={access:true,session:'SECRET',user:{telegramId:'1'}};persistSnapshotCache({participants:[],teams:[]})`);
 assert.ok(![...storage.values()].join('').includes('SECRET'));
});
test('unchanged refresh retains DOM; changed refresh updates once and preserves data on failure',async()=>{
 const {run}=fixture();
 run(`let renders=0, events=[]; let document={getElementById:()=>null}; function refreshSnapshotView(){renders++} function emitAppLifecycle(t){events.push(t)}; let responseSnapshot={participants:[],teams:[]}; let fail=false; function fetch(){return fail?Promise.reject(Error('offline')):Promise.resolve({ok:true,json:async()=>({ok:true,snapshot:responseSnapshot})})}`);
 // This fixture exposes timers via an immediate settled JSON reader, avoiding a live timer.
 run('function readJsonWithDeadline(response){return response.json()}');
 const begin=source.indexOf('async function loadSnapshot('),end=source.indexOf('async function authenticate()',begin);
 run(source.slice(begin,end));
 run(`authState={access:true,user:{telegramId:'1'}};sessionToken='session';activePage='players';snapshotState={participants:[],teams:[]}`);
 await run('loadSnapshot()');assert.equal(run('renders'),0);
 run(`snapshotState.clientDecoration='local';`);
 await run('loadSnapshot()');assert.equal(run('renders'),0,'client decorations do not invalidate raw server signature');
 run(`responseSnapshot={participants:[{name:'New'}],teams:[]}`);
 await run('loadSnapshot()');assert.equal(run('renders'),1);
 run('fail=true');await assert.rejects(run('loadSnapshot()'),/offline/);
 assert.equal(run('snapshotState.participants[0].name'),'New');assert.equal(run('renders'),1);
});

test('denial invalidates in-memory access, pending generation and saved snapshot',()=>{
 const {run,storage}=fixture();
 run("let document={body:{innerHTML:''}};function emitAppLifecycle(){};function esc(v){return v};authState={access:true,user:{telegramId:'1'}};sessionToken='session';snapshotState={participants:[],teams:[]};persistSnapshotCache(snapshotState)");
 run(source.slice(source.indexOf('function showDenied('),source.indexOf('function showFatal(')));
 run("showDenied('Closed')");
 assert.equal(run('authState'),null);assert.equal(run('snapshotState'),null);assert.equal(run('sessionToken'),'');
 assert.equal(run('snapshotRequestGeneration'),1);assert.equal(storage.size,0);
});
