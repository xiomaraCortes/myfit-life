import type {Entry} from './db';

export const BODY_METRICS=[
 {key:'weight',label:'Peso',unit:'kg',inputLabel:'Peso corporal (kg)'},
 {key:'waist',label:'Cintura',unit:'cm',inputLabel:'Cintura (cm)'},
 {key:'hip',label:'Cadera',unit:'cm',inputLabel:'Cadera (cm)'},
] as const;
export type BodyMetric=typeof BODY_METRICS[number]['key'];
export type BodyValues=Partial<Record<BodyMetric,number>>;
export type BodyDay={date:string}&BodyValues;
export const validBodyValue=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>0&&value<=500;
export const formatBodyValue=(value:number)=>Number(value.toFixed(2)).toString();

export function bodyHistory(entries:Entry[]):BodyDay[]{
 const days=new Map<string,BodyDay>();
 for(const e of entries){
  if(!e.date||e.kind==='set')continue;
  const day=days.get(e.date)??{date:e.date};
  if(e.kind==='weight'&&validBodyValue(e.kg))day.weight=e.kg;
  if(e.kind==='measurement'){
   if(validBodyValue(e.waistCm))day.waist=e.waistCm;
   if(validBodyValue(e.hipCm))day.hip=e.hipCm;
  }
  if(BODY_METRICS.some(m=>day[m.key]!==undefined))days.set(e.date,day);
 }
 return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function metricHistory(days:BodyDay[],metric:BodyMetric){
 return days.flatMap(d=>{const value=d[metric];return value===undefined?[]:[{date:d.date,value}];});
}
export function metricChange(points:{value:number}[]){
 return points.length<2?undefined:Number((points[points.length-1].value-points[points.length-2].value).toFixed(2));
}
export function formatChange(value:number|undefined,unit:string){
 return value===undefined?'—':(value>0?'+':'')+formatBodyValue(value)+' '+unit;
}
