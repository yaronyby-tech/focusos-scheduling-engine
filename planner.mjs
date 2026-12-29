// Independent synthetic example. Not imported from any production application.
const MINUTE = 60_000;
const urgency = Object.freeze({low:0,medium:1,high:2,critical:3});
const importance = Object.freeze({low:0,medium:1,high:2});
const MAX = Object.freeze({tasks:100,windows:100,busy:500,horizon:14*24*60*MINUTE});
function invalid(message){throw new TypeError(message)}
function object(v,keys,required=keys){if(!v||typeof v!=='object'||Array.isArray(v))invalid('Expected object');for(const k of Object.keys(v))if(!keys.includes(k))invalid('Unexpected field');for(const k of required)if(!Object.hasOwn(v,k))invalid('Missing required field')}
function bounded(v,max){if(!Array.isArray(v)||v.length>max)invalid('Array limit exceeded');return v}
function time(v){if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:00\.000Z$/.test(v))invalid('Expected UTC ISO minute');const n=Date.parse(v);if(!Number.isFinite(n)||new Date(n).toISOString()!==v)invalid('Invalid time');return n}
function interval(v){object(v,['start','end']);const start=time(v.start),end=time(v.end);if(start>=end)invalid('Invalid interval');return {start,end}}
const iso=n=>new Date(n).toISOString();
const rank=t=>[t.urgency>=2&&t.importance===2?0:t.importance===2?1:t.urgency>=2?2:3,-t.urgency,-t.importance,t.deadline??Infinity,t.id];
function compare(a,b){const x=rank(a),y=rank(b);for(let i=0;i<x.length;i++){if(x[i]!==y[i])return x[i]<y[i]?-1:1}return 0}
function merge(intervals){const out=[];for(const x of intervals.slice().sort((a,b)=>a.start-b.start||a.end-b.end)){const last=out.at(-1);if(last&&x.start<=last.end)last.end=Math.max(last.end,x.end);else out.push({...x})}return out}
function overlaps(a,b){return a.start<b.end&&b.start<a.end}
function place(task,windows,reserved,now){
 for(const w of windows){
  let at=Math.max(now,w.start);
  const finish=Math.min(w.end,task.deadline??Infinity);
  while(at+task.duration<=finish){
   const slot={start:at,end:at+task.duration};
   const conflict=reserved.find(x=>overlaps(slot,x));
   if(!conflict)return slot;
   at=conflict.end;
  }
 }
 return null;
}
export function proposeSchedule(input){
 object(input,['asOf','horizonEnd','tasks','availability','busy','bufferMinutes']);
 const now=time(input.asOf),horizon=time(input.horizonEnd);
 if(horizon<=now||horizon-now>MAX.horizon)invalid('Planning horizon must be within 14 days');
 if(!Number.isInteger(input.bufferMinutes)||input.bufferMinutes<0||input.bufferMinutes>60)invalid('Invalid buffer');
 const buffer=input.bufferMinutes*MINUTE;
 const ids=new Set();
 const tasks=bounded(input.tasks,MAX.tasks).map(x=>{
   object(x,['id','urgency','importance','durationMinutes','deadline'],['id','urgency','importance','durationMinutes']);
   if(typeof x.id!=='string'||!/^[-_A-Za-z0-9]{1,40}$/.test(x.id)||ids.has(x.id))invalid('Invalid or duplicate task identifier');
   ids.add(x.id);if(!Object.hasOwn(urgency,x.urgency)||!Object.hasOwn(importance,x.importance))invalid('Invalid priority option');
   if(!Number.isInteger(x.durationMinutes)||x.durationMinutes<15||x.durationMinutes>480)invalid('Duration must be 15–480 whole minutes');
   return {id:x.id,urgency:urgency[x.urgency],importance:importance[x.importance],duration:x.durationMinutes*MINUTE,deadline:x.deadline===undefined?null:time(x.deadline)}
 }).sort(compare);
 const windows=merge(bounded(input.availability,MAX.windows).map(interval).map(x=>({start:Math.max(now,x.start),end:Math.min(horizon,x.end)})).filter(x=>x.start<x.end));
 let reserved=merge(bounded(input.busy,MAX.busy).map(interval).map(x=>({start:x.start-buffer,end:x.end+buffer})));
 const proposals=[],unplaced=[];
 for(const task of tasks){
   const slot=place(task,windows,reserved,now);
   if(!slot){unplaced.push({id:task.id,reason:task.deadline!==null&&task.deadline<=now?'DEADLINE_PASSED':'NO_FEASIBLE_SLOT'});continue}
   proposals.push({id:task.id,start:iso(slot.start),end:iso(slot.end),quadrant:["urgent_and_important","important_not_urgent","urgent_not_important","neither"][rank(task)[0]]});
   reserved=merge([...reserved,{start:slot.start-buffer,end:slot.end+buffer}]);
 }
 return {kind:'schedule-proposal',asOf:input.asOf,horizonEnd:input.horizonEnd,proposals,unplaced,requiresReview:true};
}
