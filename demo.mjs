import {proposeSchedule} from './planner.mjs';
const at=t=>'2030-01-07T'+t+':00.000Z';
const input={asOf:at('09:00'),horizonEnd:at('18:00'),bufferMinutes:10,
 availability:[{start:at('09:00'),end:at('12:00')},{start:at('13:00'),end:at('17:00')}],
 busy:[{start:at('10:00'),end:at('10:30')}],
 tasks:[{id:'urgent-review',urgency:'critical',importance:'high',durationMinutes:45,deadline:at('12:00')},{id:'deep-work',urgency:'medium',importance:'high',durationMinutes:90},{id:'quick-reply',urgency:'high',importance:'low',durationMinutes:20},{id:'missed-deadline',urgency:'medium',importance:'medium',durationMinutes:30,deadline:at('08:30')}]};
console.log(JSON.stringify(proposeSchedule(input),null,2));
