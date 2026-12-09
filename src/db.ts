import Dexie, { type Table } from 'dexie';
export type Entry={id:string;date:string;kind:'set'|'weight';exercise?:string;set?:number;kg:number;reps?:number;seconds?:number};
class FitnessDB extends Dexie { entries!:Table<Entry,string>; constructor(){super('myfit-life');this.version(1).stores({entries:'id,date,kind,exercise'});} }
export const db=new FitnessDB();
