import {useEffect,useState} from 'react';
import type {Entry} from './db';
import {BODY_METRICS,bodyHistory,formatBodyValue,formatChange,metricChange,metricHistory,validBodyValue,type BodyMetric,type BodyValues} from './bodyProgress';
import {formatSessionDate} from './workoutHistory';

type Point={date:string;value:number};
function TrendChart({points,label,unit}:{points:Point[];label:string;unit:string}){
 if(!points.length)return <p className="body-empty">Todavía no hay registros de {label.toLowerCase()}.</p>;
 const recent=points.slice(-8),values=recent.map(p=>p.value);
 const min=Math.min(...values),max=Math.max(...values),padding=Math.max((max-min)*.15,.5);
 const low=Math.max(0,min-padding),high=max+padding;
 const y=(v:number)=>118-(v-low)/(high-low)*96;
 const days=recent.map(p=>Date.parse(p.date+'T00:00:00Z'));
 const span=days[days.length-1]-days[0];
 const x=(i:number)=>recent.length===1?174:Number.isFinite(span)&&span>0?44+(days[i]-days[0])/span*260:44+i*260/(recent.length-1);
 const ticks=[high,(high+low)/2,low];
 return <figure className="body-trend-figure">
  <svg className="body-chart" viewBox="0 0 320 146" role="img" aria-label={'Evolución de '+label.toLowerCase()+' en '+unit}>
   {ticks.map((tick,i)=><g key={i}><line x1="44" x2="304" y1={y(tick)} y2={y(tick)} stroke="#e7d6ef" strokeDasharray="3 3"/><text x="38" y={y(tick)+3} textAnchor="end" fill="#754486" fontSize="10">{formatBodyValue(tick)}</text></g>)}
   {recent.length>1&&<path d={recent.map((p,i)=>(i===0?'M':'L')+x(i)+' '+y(p.value)).join(' ')} stroke="#8052bb" strokeWidth="2.75" strokeLinejoin="round" strokeLinecap="round" fill="none"/>}
   {recent.map((p,i)=><circle key={p.date} cx={x(i)} cy={y(p.value)} r="4" fill="#8052bb" stroke="white" strokeWidth="1.5"><title>{formatSessionDate(p.date)}: {formatBodyValue(p.value)} {unit}</title></circle>)}
   <text x={recent.length===1?174:44} y="137" textAnchor={recent.length===1?'middle':'start'} fontSize="10" fill="#754486">{formatSessionDate(recent[0].date)}</text>
   {recent.length>1&&<text x="304" y="137" textAnchor="end" fontSize="10" fill="#754486">{formatSessionDate(recent[recent.length-1].date)}</text>}
  </svg>
  <figcaption>{recent.length===1?'Agrega otra fecha para comparar.':'Últimos '+recent.length+' registros · eje vertical ajustado a tus valores.'}</figcaption>
 </figure>;
}
type Props={entries:Entry[];date:string;goal:string;onGoalChange:(value:string)=>void;onSave:(date:string,values:BodyValues)=>Promise<void>};
export default function BodyProgress({entries,date,goal,onGoalChange,onSave}:Props){
 const [selected,select]=useState<BodyMetric>('weight');
 const [saving,setSaving]=useState(false),[message,setMessage]=useState('');
 const history=bodyHistory(entries),current=history.find(d=>d.date===date);
 const active=BODY_METRICS.find(m=>m.key===selected)!;
 const points=metricHistory(history,selected);
 useEffect(()=>{setMessage('');},[date]);
 const formKey=date+BODY_METRICS.map(m=>':'+(current?.[m.key]??'')).join('');
 return <section className="body-progress" aria-label="Progreso corporal">
  <h3>Progreso corporal</h3>
  <div className="body-metrics">
   {BODY_METRICS.map(metric=>{
    const records=metricHistory(history,metric.key),last=records.at(-1),change=metricChange(records);
    return <button type="button" key={metric.key} className="body-metric" aria-pressed={selected===metric.key} onClick={()=>select(metric.key)} aria-label={'Ver evolución de '+metric.label.toLowerCase()}>
     <span>{metric.label}</span><strong data-testid={'body-latest-'+metric.key}>{last?formatBodyValue(last.value)+' '+metric.unit:'—'}</strong>
     <small>{last?formatSessionDate(last.date):'Sin registro'}</small>
     <small data-testid={'body-change-'+metric.key}>{change===undefined?'Sin comparación':formatChange(change,metric.unit)+' vs. anterior'}</small>
    </button>;
   })}
  </div>
  <article className="body-panel">
   <h4>Evolución de {active.label.toLowerCase()}</h4>
   <TrendChart points={points} label={active.label} unit={active.unit}/>
  </article>
  <form key={formKey} className="body-panel body-form" onSubmit={async event=>{
   event.preventDefault();
   if(saving)return;
   const form=event.currentTarget,data=new FormData(form),values:BodyValues={};
   for(const metric of BODY_METRICS){
    const raw=String(data.get(metric.key)??'').trim();
    if(raw==='')continue;
    const num=Number(raw);
    if(!validBodyValue(num)){setMessage('Revisa '+metric.label.toLowerCase()+'.');return;}
    values[metric.key]=num;
   }
   if(!date){setMessage('Selecciona una fecha.');return;}
   if(!Object.keys(values).length){setMessage('Registra al menos una medida.');return;}
   setSaving(true);setMessage('');
   try{await onSave(date,values);form.reset();setMessage('Medidas guardadas en este dispositivo.');}
   catch{setMessage('No se pudieron guardar las medidas. Intenta nuevamente.');}
   finally{setSaving(false);}
  }}>
   <h4>Registrar medidas</h4>
   <div className="body-inputs">{BODY_METRICS.map(metric=><label key={metric.key}>{metric.inputLabel}<input name={metric.key} type="number" inputMode="decimal" min=".01" max="500" step=".01" placeholder={metric.unit} defaultValue={current?.[metric.key]} disabled={saving}/></label>)}</div>
   <p className="body-note">Puedes registrar una sola medida. Los campos vacíos no borran datos anteriores.</p>
   <button className="body-save" disabled={saving} type="submit">{saving?'Guardando…':'Guardar medidas'}</button>
   <p role="status" className="body-status">{message}</p>
  </form>
  <article className="body-panel">
   <h4>Historial corporal</h4>
   {history.length?<div className="body-table-wrap"><table className="body-table" aria-label="Historial corporal por fecha">
    <thead><tr><th scope="col">Fecha</th>{BODY_METRICS.map(m=><th key={m.key} scope="col">{m.label}<small>({m.unit})</small></th>)}</tr></thead>
    <tbody>{[...history].reverse().map(day=><tr key={day.date}><th scope="row"><time dateTime={day.date}>{formatSessionDate(day.date)}</time></th>{BODY_METRICS.map(m=><td key={m.key}>{day[m.key]===undefined?'—':formatBodyValue(day[m.key]!)}</td>)}</tr>)}</tbody>
   </table></div>:<p className="body-empty">Tus medidas aparecerán aquí al guardarlas.</p>}
  </article>
  <details className="body-goal">
   <summary>Mi objetivo de peso {Number(goal)>0?'· '+goal+' kg':''}</summary>
   <form onSubmit={event=>{event.preventDefault();const value=String(new FormData(event.currentTarget).get('goal'));if(validBodyValue(Number(value)))onGoalChange(value);}}>
    <label>Mi objetivo (kg)<input name="goal" type="number" min=".01" max="500" step=".01" defaultValue={goal} required/></label><button type="submit">Guardar objetivo</button>
   </form>
  </details>
 </section>;
}
