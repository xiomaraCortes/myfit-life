import Dexie, { type Table } from 'dexie';
export type Entry={id:string;date:string;kind:'set'|'weight'|'measurement';exercise?:string;set?:number;kg:number;reps?:number;seconds?:number;waistCm?:number;hipCm?:number};
// Measurement rows use kg: 0 (not a weight record); existing IndexedDB indexes and rows are unchanged.
class FitnessDB extends Dexie { entries!:Table<Entry,string>; constructor(){super('myfit-life');this.version(1).stores({entries:'id,date,kind,exercise'});} }
export const db=new FitnessDB();
