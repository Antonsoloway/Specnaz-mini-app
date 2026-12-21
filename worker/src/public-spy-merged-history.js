import {spyViewRecord} from './public-spy-view.js';

// The publication gate lives in public-spy.js. This module is invoked only
// AFTER that gate, for the exact (game, teamId, publication) being viewed.
// Sources are append-only. Index only timestamps/sequence/player IDs in
// memory; never cache private raw snapshots or write into either archive.
const fail=(code,status=502)=>{throw Object.assign(Error(code),{code,status});};
const pageSize=20;
const validHead=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER;
export function createMergedSpyHistory({readPrivate,readPublic,publicHead,projectPrivate,clock=Date.now}){
 const states=new Map();
 function stateFor(game,teamId,publication){
  const key=game+':'+teamId+':'+publication;
  let s=states.get(key);
  if(s)states.delete(key);
  else s={private:[],public:[],members:new Set(),indices:new Map(),knownPrivateHead:0};
  states.set(key,s);
  while(states.size>8)states.delete(states.keys().next().value);
  return s;
 }
 function validate(r,sequence,game,teamId){
  if(r?.sequence!==sequence||r.game!==game||r.teamId!==teamId||r.team?.id!==teamId||r.team?.game!==game||
    !Number.isFinite(Date.parse(r.capturedAt))||!Array.isArray(r.team.members))fail('SPY_HISTORY_INVALID');
  return r;
 }
 function remember(s,source,r){
  const entry={source,sequence:r.sequence,at:Date.parse(r.capturedAt)};
  const old=s[source][r.sequence-1];
  if(old&&old.at!==entry.at)fail('SPY_HISTORY_CHANGED');
  s[source][r.sequence-1]=entry;
  for(const p of r.team.members)s.members.add(p.id);
 }
 function privatePage(page,game,teamId,expectedHead,limit=pageSize){
  if(!Array.isArray(page?.records)||page.records.length>limit)fail('SPY_HISTORY_INVALID');
  const records=page.records;
  const head=expectedHead??records[0]?.sequence??0;
  if(!validHead(head)||records.length!==Math.min(head,limit))fail('SPY_HISTORY_INCOMPLETE');
  if((records.at(-1)?.sequence>1?records.at(-1).sequence:null)!==(page.nextBefore??null))fail('SPY_HISTORY_INCOMPLETE');
  return records.map((r,i)=>validate(projectPrivate(r,game,teamId),head-i,game,teamId));
 }
 async function build(b,watch){
  const {game,teamId}=b,s=stateFor(game,teamId,watch.publication);
  const deadline=clock()+8000;let privateReads=0;
  const checkBudget=()=>{if(clock()>deadline||privateReads>=40)fail('SPY_HISTORY_PREPARING',503);};
  const fetchPrivate=async params=>{checkBudget();privateReads++;return readPrivate(game,teamId,params);};
  let ph,uh,first;
  const actualPublic=await publicHead(game,teamId);
  if(!validHead(actualPublic))fail('SPY_HISTORY_INVALID');
  if(b.historyToken!==undefined){
   if(typeof b.historyToken!=='string'||!/^\d{1,16}:\d{1,16}:\d{1,16}$/.test(b.historyToken))fail('SPY_PAGE_INVALID',400);
   const [generation,p,u]=b.historyToken.split(':').map(Number);
   if(![generation,p,u].every(validHead)||u>actualPublic)fail('SPY_PAGE_INVALID',400);
   if(generation!==watch.publication)fail('SPY_NOT_PUBLISHED',404);
   ph=p;uh=u;
   // Reject invented future source heads before indexing any arbitrary range.
   if(ph>s.knownPrivateHead){
    const latest=await fetchPrivate({limit:1}),head=latest?.records?.[0]?.sequence??0;
    privatePage(latest,game,teamId,head,1);
    if(head<s.private.length)fail('SPY_HISTORY_CHANGED');
    s.knownPrivateHead=head;
    if(ph>head)fail('SPY_PAGE_INVALID',400);
   }
  }else{
   const page=await fetchPrivate({limit:pageSize});
   ph=page?.records?.[0]?.sequence??0;uh=actualPublic;
   first=privatePage(page,game,teamId,ph);
   // If an upstream archive has been reset, fail rather than reuse a
   // previously indexed player or present an incomplete timeline.
   if(ph<s.private.length||uh<s.public.length)fail('SPY_HISTORY_CHANGED');
   s.knownPrivateHead=ph;
  }
  const token=[watch.publication,ph,uh].join(':');
  if(s.indices.has(token))return {s,index:s.indices.get(token),token};
  if(first)for(const r of first)remember(s,'private',r);
  for(let n=ph;n>0;){
   if(s.private[n-1]){n--;continue;}
   checkBudget();
   const limit=Math.min(pageSize,n);
   const page=await fetchPrivate({before:n+1,limit});
   for(const r of privatePage(page,game,teamId,n,limit))remember(s,'private',r);
   n-=limit;
  }
  for(let n=uh;n>0;){
   if(s.public[n-1]){n--;continue;}
   if(clock()>deadline)fail('SPY_HISTORY_PREPARING',503);
   const ids=Array.from({length:Math.min(pageSize,n)},(_,i)=>n-i);
   const rows=await Promise.all(ids.map(i=>readPublic(game,teamId,i)));
   rows.forEach((r,i)=>remember(s,'public',validate(r,ids[i],game,teamId)));
   n-=ids.length;
  }
  const a=s.private.slice(0,ph),c=s.public.slice(0,uh);
  for(const source of [a,c])for(let i=0;i<source.length;i++){
   if(!source[i]||i&&source[i-1].at>=source[i].at)fail('SPY_HISTORY_INCOMPLETE');
  }
  // One observation for an identical instant, authoritative Sosiska record
  // wins the tie. All other private AND independent public snapshots remain.
  const index=[];let i=0,j=0;
  while(i<a.length||j<c.length){
   if(j===c.length||i<a.length&&a[i].at<=c[j].at){
    if(j<c.length&&a[i].at===c[j].at)j++;
    index.push(a[i++]);
   }else index.push(c[j++]);
  }
  s.indices.set(token,index);
  while(s.indices.size>4)s.indices.delete(s.indices.keys().next().value);
  return {s,index,token};
 }
 async function page(b,watch){
  const {game,teamId}=b,{index,token}=await build(b,watch);
  const end=Math.min(index.length,b.before===undefined?index.length:b.before-1);
  const start=Math.max(0,end-(b.limit??10)),from=Math.max(0,start-1);
  const wanted=index.slice(from,end),rows=new Map();
  const priv=wanted.filter(e=>e.source==='private');
  if(priv.length){
   const low=priv[0].sequence,high=priv.at(-1).sequence;
   for(let n=high;n>=low;){
    const limit=Math.min(pageSize,n-low+1);
    const p=await readPrivate(game,teamId,{before:n+1,limit});
    for(const r of privatePage(p,game,teamId,n,limit))rows.set('private:'+r.sequence,r);
    n-=limit;
   }
  }
  await Promise.all(wanted.filter(e=>e.source==='public').map(async e=>{
   const r=validate(await readPublic(game,teamId,e.sequence),e.sequence,game,teamId);
   rows.set('public:'+e.sequence,r);
  }));
  const at=i=>{
   if(i<0)return null;
   const e=index[i],r=rows.get(e.source+':'+e.sequence);
   if(!r||Date.parse(r.capturedAt)!==e.at)fail('SPY_HISTORY_CHANGED');
   return {...r,sequence:i+1};
  };
  const records=[];
  for(let i=end-1;i>=start;i--)records.push(spyViewRecord(at(i),at(i-1)));
  const mergedWatch={...watch,nextDueAt:undefined,enabled:undefined,
   startedAt:index.length?new Date(index[0].at).toISOString():watch.startedAt,
   lastSuccessAt:index.length?new Date(index.at(-1).at).toISOString():watch.lastSuccessAt};
  return {watch:mergedWatch,records,historyToken:token,nextBefore:start>0?records.at(-1).sequence:null};
 }
 async function latest(b){
  const {game,teamId}=b;
  const [p,head]=await Promise.all([readPrivate(game,teamId,{limit:1}),publicHead(game,teamId)]);
  const privateRecord=privatePage(p,game,teamId,undefined,1)[0];
  const publicRecord=head?validate(await readPublic(game,teamId,head),head,game,teamId):null;
  const chosen=!publicRecord||privateRecord&&Date.parse(privateRecord.capturedAt)>=Date.parse(publicRecord.capturedAt)?privateRecord:publicRecord;
  return chosen?spyViewRecord({...chosen,sequence:1},null).snapshot.raw:null;
 }
 async function member(b,watch){
  // No caller-provided history token for membership authorization.
  const {s}=await build({...b,historyToken:undefined},watch);
  if(!s.members.has(b.userId))fail('SPY_MEMBER_NOT_PUBLISHED',404);
  return {allowed:true};
 }
 return {page,member,latest,invalidate(game,teamId){const prefix=game+':'+teamId+':';for(const k of states.keys())if(k.startsWith(prefix))states.delete(k);}};
}
