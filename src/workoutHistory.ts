import type {Entry} from './db';

export const LB_TO_KG=0.45359237;
export type ExerciseMode='load'|'reps'|'time';
export type Session={date:string;sets:Entry[];best:number};
export const formatValue=(value:number)=>Number(value.toFixed(2)).toString();
export const unitForMode=(mode:ExerciseMode)=>mode==='time'?'s':mode==='reps'?'reps':'lb';
export const metricForMode=(mode:ExerciseMode)=>mode==='time'?'tiempo':mode==='reps'?'repeticiones':'carga';

export function modeForExercise(entries:Entry[],exercise:string,knownMode?:ExerciseMode):ExerciseMode{
 return knownMode??(entries.some(e=>e.kind==='set'&&e.exercise===exercise&&e.seconds!==undefined)?'time':'load');
}
export function setValue(entry:Entry,mode:ExerciseMode):number|undefined{
 // Never mix measurements of different kinds in a comparison.
 const value=mode==='time'?entry.seconds:entry.seconds!==undefined?undefined:mode==='reps'?entry.reps:entry.kg/LB_TO_KG;
 return typeof value==='number'&&Number.isFinite(value)&&value>=(mode==='load'?0:1)?value:undefined;
}
export function getSessions(entries:Entry[],exercise:string,mode:ExerciseMode,before?:string):Session[]{
 const byDate=new Map<string,Entry[]>();
 for(const e of entries){
  if(e.kind!=='set'||e.exercise!==exercise||!e.date||(before&&e.date>=before)||setValue(e,mode)===undefined)continue;
  const sets=byDate.get(e.date)??[];sets.push(e);byDate.set(e.date,sets);
 }
 return [...byDate].sort(([a],[b])=>a.localeCompare(b)).map(([date,sets])=>{
  const sorted=[...sets].sort((a,b)=>(a.set??0)-(b.set??0)||a.id.localeCompare(b.id));
  return {date,sets:sorted,best:Math.max(...sorted.map(e=>setValue(e,mode)!))};
 });
}
export function formatSet(entry:Entry,mode:ExerciseMode):string{
 const value=setValue(entry,mode);
 if(value===undefined)return '—';
 const result=formatValue(value)+' '+unitForMode(mode);
 return mode==='load'&&typeof entry.reps==='number'&&Number.isFinite(entry.reps)?result+' × '+entry.reps+' reps':result;
}
export function formatSessionDate(date:string):string{
 const parts=date.split('-');return parts.length===3?parts[2]+'/'+parts[1]+'/'+parts[0]:date;
}
export function compareSessions(sessions:Session[]):number|undefined{
 if(sessions.length<2)return undefined;
 const value=sessions[sessions.length-1].best-sessions[sessions.length-2].best;
 return Number(value.toFixed(2));
}
