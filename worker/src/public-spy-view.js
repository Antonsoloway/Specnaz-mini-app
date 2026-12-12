// Adapt the allowlisted public archive to the existing Sosiska viewer contract.
export function spySnapshot(record){
 const t=record.team,m=t.metadata||{},members=t.members.map(p=>({UserId:p.id,Name:p.name,Level:p.level,Crown:p.score}));
 const total=field=>members.some(p=>p[field]===null)?null:members.reduce((n,p)=>n+p[field],0);
 return {teamId:record.teamId,capturedAt:record.capturedAt,raw:{TeamId:record.teamId,TeamName:t.name,Members:members,Score:m.score??null,Description:m.description??'',TeamLogo:m.logo??null,Leader:m.leader??null,CoLeaders:m.coLeaders??[],MinLevel:m.minLevel??null,MinCrown:m.minScore??null,Type:m.open??null},derived:{memberCount:members.length,levelTotal:total('Level'),crownTotal:total('Crown')}};
}
export function spyViewRecord(record,previous){
 const snapshot=spySnapshot(record);if(!previous)return {sequence:record.sequence,snapshot,changes:{baseline:record.sequence===1,joined:[],left:[],members:[],team:[],derived:[]}};
 const old=spySnapshot(previous),a=new Map(old.raw.Members.map(p=>[p.UserId,p])),b=new Map(snapshot.raw.Members.map(p=>[p.UserId,p]));
 const members=[];for(const [id,p]of b){const before=a.get(id);if(!before)continue;const changes=[];for(const field of ['Level','Crown'])if(Number.isSafeInteger(p[field])&&Number.isSafeInteger(before[field])&&p[field]!==before[field])changes.push({field,before:before[field],after:p[field],delta:p[field]-before[field]});if(changes.length)members.push({userId:id,name:p.Name,changes});}
 return {sequence:record.sequence,snapshot,changes:{baseline:false,from:old.capturedAt,to:snapshot.capturedAt,joined:[...b.values()].filter(p=>!a.has(p.UserId)),left:[...a.values()].filter(p=>!b.has(p.UserId)),members,team:[],derived:[]}};
}
