import {useState} from 'react';
import type {Entry} from './db';
import {compareSessions,formatSessionDate,formatSet,formatValue,getSessions,metricForMode,modeForExercise,unitForMode,type ExerciseMode,type Session} from './workoutHistory';

export type ExerciseHistoryInfo={label:string;mode:ExerciseMode;perSide?:boolean};
type Catalog=Record<string,ExerciseHistoryInfo>;

function SessionRows({session,mode}:{session:Session;mode:ExerciseMode}){
 return <ul className="history-set-list">{session.sets.map(e=><li key={e.id}><span>Serie {e.set??'—'}</span><strong>{formatSet(e,mode)}</strong></li>)}</ul>;
}
function SessionDetails({session,mode}:{session:Session;mode:ExerciseMode}){
 return <details className="history-session">
  <summary><time dateTime={session.date}>{formatSessionDate(session.date)}</time><span>{session.sets.length} {session.sets.length===1?'serie':'series'}</span><strong>{formatValue(session.best)} {unitForMode(mode)}</strong></summary>
  <SessionRows session={session} mode={mode}/>
 </details>;
}

export function PriorSession({entries,exercise,mode,before,perSide}:{entries:Entry[];exercise:string;mode:ExerciseMode;before:string;perSide?:boolean}){
 const previous=getSessions(entries,exercise,mode,before).at(-1);
 if(!previous)return null;
 return <details className="prior-session">
  <summary><span>Última sesión · <time dateTime={previous.date}>{formatSessionDate(previous.date)}</time></span><strong>{formatValue(previous.best)} {unitForMode(mode)}<small>mejor {metricForMode(mode)}{perSide?' por lado':''}</small></strong></summary>
  <SessionRows session={previous} mode={mode}/>
 </details>;
}

export default function WorkoutHistory({entries,catalog}:{entries:Entry[];catalog:Catalog}){
 const records=entries.filter(e=>e.kind==='set'&&e.exercise);
 const names=[...new Set(records.map(e=>e.exercise!))].sort((a,b)=>(catalog[a]?.label??a).localeCompare(catalog[b]?.label??b,'es'));
 const [selected,select]=useState('');
 const exercise=names.includes(selected)?selected:names[0]??'';
 const mode=modeForExercise(records,exercise,catalog[exercise]?.mode);
 const sessions=getSessions(records,exercise,mode);
 const latest=sessions.at(-1),previous=sessions.at(-2);
 const unit=unitForMode(mode),metric=metricForMode(mode);
 const change=compareSessions(sessions);
 const best=sessions.length?Math.max(...sessions.map(s=>s.best)):undefined;
 const recent=sessions.slice(-8);
 const max=Math.max(1,...recent.map(s=>s.best));
 const display=(value:number|undefined)=>value===undefined?'—':formatValue(value)+' '+unit;
 return <section className="workout-history" aria-label="Progreso de entrenamiento">
  <h3>Progreso de entrenamiento</h3>
  <section className="dashboard history-overview">
   <div className="metric"><small>Días entrenados</small><strong>{new Set(records.map(e=>e.date)).size}</strong></div>
   <div className="metric"><small>Series guardadas</small><strong>{records.length}</strong></div>
  </section>
  {!names.length?<article className="history-empty"><p>Aún no hay series guardadas. Registra tu primer entrenamiento para ver tu progreso.</p></article>:<article className="history-panel">
    <label>Ejercicio
     <select aria-label="Ejercicio de progreso" value={exercise} onChange={e=>select(e.target.value)}>
      {names.map(n=><option key={n} value={n}>{catalog[n]?.label??n}</option>)}
     </select>
    </label>
    {!latest?<p>No hay series con medidas comparables para este ejercicio.</p>:<>
     {catalog[exercise]?.perSide&&<p className="history-note">Medidas registradas por lado cuando corresponde.</p>}
     <div className="history-metrics">
      <div className="history-metric"><span>Mejor de la última sesión</span><strong data-testid="latest-session-best">{display(latest.best)}</strong><small>{formatSessionDate(latest.date)}</small></div>
      <div className="history-metric"><span>Mejor de la sesión anterior</span><strong data-testid="previous-session-best">{display(previous?.best)}</strong><small>{previous?formatSessionDate(previous.date):'Sin sesión previa'}</small></div>
      <div className="history-metric"><span>Récord registrado</span><strong data-testid="session-record">{display(best)}</strong><small>{sessions.length} {sessions.length===1?'sesión':'sesiones'}</small></div>
      <div className="history-metric"><span>Cambio entre sesiones</span><strong data-testid="session-change">{change===undefined?'—':(change>0?'+':'')+formatValue(change)+' '+unit}</strong><small>{change===undefined?'Registra otra fecha para comparar':'Última vs. anterior'}</small></div>
     </div>
     <p className="history-last-set">Última serie: <strong>{formatSet(latest.sets[latest.sets.length-1],mode)}</strong></p>
     <div className="history-trend">
      <h4>Evolución por sesión</h4>
      <p className="history-note">Mejor {metric} por fecha · últimas {recent.length} {recent.length===1?'sesión':'sesiones'}</p>
      <ol aria-label={'Evolución en '+unit} className="history-chart">
       {recent.map(s=><li key={s.date}>
        <time dateTime={s.date}>{formatSessionDate(s.date)}</time>
        <div className="history-bar-track" aria-hidden="true"><div className="history-bar" style={{width:(s.best/max*100)+'%'}}/></div>
        <strong>{display(s.best)}</strong>
       </li>)}
      </ol>
     </div>
     <h4>Historial de series</h4>
     <div className="history-sessions">{[...sessions].reverse().map(s=><SessionDetails key={s.date} session={s} mode={mode}/>)}</div>
    </>}
   </article>}
 </section>;
}
