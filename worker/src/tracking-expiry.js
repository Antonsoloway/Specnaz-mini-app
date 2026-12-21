// One server-side lifetime policy shared by private and public watches.
// null = indefinite; legacy active watches lack a deadline and are preserved.
export const DEFAULT_TRACKING_HOURS=80;
export const MAX_TRACKING_HOURS=8760;
export const validDuration=value=>value===undefined||value===null||Number.isInteger(value)&&value>=1&&value<=MAX_TRACKING_HOURS;
export const expired=(watch,at)=>Number.isFinite(watch?.expiresAt)&&watch.expiresAt<=at;
export function durationSettings(previous,active,requested,now){
 if(!validDuration(requested))throw Error('INVALID_TRACKING_DURATION');
 const previousHours=previous?.durationHours??null;
 const durationHours=requested===undefined?(active?previousHours:DEFAULT_TRACKING_HOURS):requested;
 const expiresAt=durationHours===null?null:active&&durationHours===previousHours&&Number.isFinite(previous?.expiresAt)?previous.expiresAt:now+durationHours*3600000;
 return {durationHours,expiresAt};
}
// Delete a bounded batch at a time. Exact team-scoped prefix, never deleteAll.
export async function purgePrefix(storage,prefix){
 for(let i=0;i<8;i++){
  const batch=await storage.list({prefix,limit:128});
  if(!batch.size)return true;
  await storage.delete([...batch.keys()]);
 }
 return false;
}
