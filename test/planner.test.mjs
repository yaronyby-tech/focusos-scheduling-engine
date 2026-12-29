import test from 'node:test';import assert from 'node:assert/strict';import {proposeSchedule} from '../planner.mjs';
const at=t=>'2030-01-07T'+t+':00.000Z';
const span=(a,b)=>({start:at(a),end:at(b)});
const task=(id='a',overrides={})=>({id,urgency:'medium',importance:'high',durationMinutes:30,...overrides});
const input=(overrides={})=>({asOf:at('09:00'),horizonEnd:at('18:00'),bufferMinutes:0,tasks:[task()],availability:[span('09:00','12:00')],busy:[],...overrides});
const one=o=>proposeSchedule(input(o));
test('pure, deterministic, no input mutation',()=>{const x=input(),before=structuredClone(x);assert.deepEqual(proposeSchedule(x),proposeSchedule(x));assert.deepEqual(x,before);assert.equal(proposeSchedule(x).requiresReview,true)});
test('priority from independent urgency and importance',()=>{const tasks=[task('low',{importance:'low'}),task('urgent',{urgency:'high',importance:'low'}),task('critical',{urgency:'critical'}),task('important')];assert.deepEqual(one({tasks}).proposals.map(x=>x.id),['critical','important','urgent','low'])});
test('half-open intervals permit exact boundary without buffer',()=>{assert.equal(one({busy:[span('09:30','10:00')]}).proposals[0].start,at('09:00'))});
test('new proposals reserve time, with symmetric gap buffer',()=>{const r=one({tasks:[task('a'),task('b')],bufferMinutes:10});assert.equal(r.proposals[1].start,at('09:40'))});
test('busy calendar intervals are reserved',()=>{assert.equal(one({busy:[span('09:00','10:00')],bufferMinutes:10}).proposals[0].start,at('10:10'))});
test('accept exact close boundary; respect half-hour availability',()=>{const r=one({availability:[span('09:30','10:00')]});assert.equal(r.proposals[0].end,at('10:00'))});
test('deadline cannot be crossed',()=>{const r=one({tasks:[task('a',{deadline:at('09:20')})]});assert.deepEqual(r.unplaced,[{id:'a',reason:'NO_FEASIBLE_SLOT'}])});
test('expired deadline explained',()=>{assert.equal(one({tasks:[task('a',{deadline:at('08:00')})]}).unplaced[0].reason,'DEADLINE_PASSED')});
test('clamp explicit windows to now and bounded horizon',()=>{const r=one({availability:[span('08:00','10:00')],asOf:at('09:15'),horizonEnd:at('09:45')});assert.equal(r.proposals[0].start,at('09:15'));assert.equal(r.proposals[0].end,at('09:45'))});
test('duplicate IDs rejected',()=>assert.throws(()=>one({tasks:[task(),task()]}),TypeError));
test('malformed/inverted intervals rejected',()=>{assert.throws(()=>one({busy:[span('11:00','10:00')]}),TypeError);assert.throws(()=>one({asOf:'2030-02-30T09:00:00.000Z'}),TypeError)});
test('untrusted unrecognized fields and invalid priority rejected',()=>{assert.throws(()=>one({tasks:[task('a',{notes:'Synthetic private content'})]}),TypeError);assert.throws(()=>one({tasks:[task('a',{urgency:'unknown'})]}),TypeError)});
test('duration and horizon bounded; empty availability yields no plan',()=>{assert.throws(()=>one({tasks:[task('a',{durationMinutes:0})]}),TypeError);assert.throws(()=>one({horizonEnd:'2030-02-07T18:00:00.000Z'}),TypeError);assert.equal(one({availability:[]}).unplaced.length,1)});
test('many tasks deterministic and all scheduled slots non-overlapping',()=>{const tasks=Array.from({length:100},(_,i)=>task('t-'+i,{durationMinutes:15}));const r=one({tasks}),s=r.proposals.slice().sort((a,b)=>a.start.localeCompare(b.start));assert.equal(s.length,12);assert.equal(r.unplaced.length,88);for(let i=1;i<s.length;i++)assert(s[i].start>=s[i-1].end)});
test('overlapping availability windows merged, independent requests isolated',()=>{const a=one({availability:[span('09:00','09:20'),span('09:10','10:00')]});assert.equal(a.proposals[0].start,at('09:00'));assert.deepEqual(one({tasks:[]}).proposals,[])});
test('human-readable urgency and importance quadrant',()=>{assert.equal(one({tasks:[task('a',{urgency:'high'})]}).proposals[0].quadrant,'urgent_and_important')});
test('bounded deterministic generated scenarios respect busy gaps, duration, deadlines and availability',()=>{
 let seed=73;const rng=n=>{seed=(seed*1664525+1013904223)>>>0;return seed%n};const fromMin=m=>new Date(Date.parse(at('09:00'))+m*60000).toISOString();const t=s=>Date.parse(s);
 for(let trial=0;trial<100;trial++){
  const busy=Array.from({length:5},()=>{const start=rng(420);return {start:fromMin(start),end:fromMin(start+10+rng(40))}});
  const tasks=Array.from({length:20},(_,i)=>task('test-'+i,{durationMinutes:15+rng(50),deadline:fromMin(50+rng(430))}));
  const availability=[span('09:00','12:00'),span('13:00','17:00')];const bufferMinutes=5;
  const r=one({busy,tasks,availability,bufferMinutes});assert.equal(r.proposals.length+r.unplaced.length,tasks.length);
  const placed=r.proposals.slice().sort((a,b)=>t(a.start)-t(b.start));
  for(let i=0;i<placed.length;i++){const p=placed[i],x=tasks.find(y=>y.id===p.id);assert.equal(t(p.end)-t(p.start),x.durationMinutes*60000);assert(t(p.end)<=t(x.deadline));assert(availability.some(w=>t(w.start)<=t(p.start)&&t(p.end)<=t(w.end)));assert(busy.every(b=>t(p.end)<=t(b.start)-bufferMinutes*60000||t(p.start)>=t(b.end)+bufferMinutes*60000));if(i)assert(t(p.start)>=t(placed[i-1].end)+bufferMinutes*60000)}
 }
});
