const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../admin-achievements-v061.js'),'utf8');
function load(build){
 const window={__ROYAL_BUILD__:build};
 const document={createElement:()=>({dataset:{}}),head:{appendChild(){}},body:{},querySelectorAll:()=>[],addEventListener(){}};
 vm.runInNewContext(source,{window,document,MutationObserver:class{observe(){}},console});return window;
}
test('award editor installs on original/current/future compatible patch builds',()=>{
 for(const build of ['0.6.1','0.6.24','0.6.99'])assert.equal(load(build).RoyalAdminAchievementsV061?.version,'0.6.1-admin-achievements.3',build);
});
test('award editor stays disabled outside its supported contract',()=>{
 for(const build of ['0.5.59','0.6.0','0.7.1','1.0.1','invalid'])assert.equal(load(build).RoyalAdminAchievementsV061,undefined,build);
});
