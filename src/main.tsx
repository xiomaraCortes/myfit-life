import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {db,type Entry} from './db';
import './style.css';
const days=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const LB_TO_KG=0.45359237;
const plans=['Tren superior','Descanso','Descanso','Pierna completa','Aerologic opcional','Abdomen y core','Glúteos'];
type Exercise={name:string; key?:string; count:number; target:string; rest:string; seconds?:boolean; bodyweight?:boolean; perSide?:boolean; optional?:boolean};
const exercises:Record<number,Exercise[]>={
  0:[
    {name:'Remo sentado',key:'Remo',count:4,target:'12',rest:'90–120 s'},
    {name:'Jalón al pecho',count:4,target:'12',rest:'90–120 s'},
    {name:'Press de hombro',count:3,target:'12–15',rest:'90–120 s'},
    {name:'Tríceps en polea',key:'Pushdown de tríceps',count:3,target:'12–15',rest:'90–120 s'},
    {name:'Curl de bíceps',count:3,target:'12',rest:'90–120 s'},
    {name:'Press de pecho',count:3,target:'12',rest:'90–120 s'},
  ],
  3:[
    {name:'Prensa inclinada',count:4,target:'12',rest:'90–120 s'},
    {name:'Peso muerto rumano',count:3,target:'10',rest:'90–120 s'},
    {name:'Extensión de cuádriceps',count:3,target:'12',rest:'90–120 s'},
    {name:'Curl femoral',key:'Curl femoral sentado o acostado',count:3,target:'12',rest:'90–120 s'},
    {name:'Sentadilla búlgara',count:3,target:'10',rest:'90–120 s',perSide:true},
    {name:'Elevación de pantorrillas',key:'Elevación de talones',count:3,target:'15',rest:'90–120 s'},
  ],
  5:[
    {name:'Crunch en polea',count:3,target:'15',rest:'60–90 s'},
    {name:'Elevación de rodillas',bodyweight:true,count:3,target:'12',rest:'60–90 s'},
    {name:'Crunch inverso',bodyweight:true,count:3,target:'15',rest:'60–90 s'},
    {name:'Plancha abdominal',count:3,target:'30–45',rest:'60–90 s',seconds:true},
    {name:'Plancha lateral',count:3,target:'30',rest:'60–90 s',seconds:true,perSide:true},
    {name:'Dead bug',bodyweight:true,count:3,target:'10',rest:'60–90 s',perSide:true},
  ],
  6:[
    {name:'Hip thrust en máquina',key:'Hip thrust',count:4,target:'10',rest:'90–120 s'},
    {name:'Patada de glúteo en polea',count:3,target:'12',rest:'60–90 s',perSide:true},
    {name:'Abducción en máquina',key:'Abducción',count:3,target:'15–20',rest:'60–90 s'},
    {name:'Step up',count:3,target:'10',rest:'90–120 s',perSide:true},
    {name:'Extensión lumbar enfocada en glúteos',count:2,target:'12',rest:'60–90 s'},
  ],
};
const exerciseLabel=Object.fromEntries(Object.values(exercises).flat().map(e=>[e.key??e.name,e.name]));
function Icon({name}:{name:string}){const paths:Record<string,string>={heart:'M3 12h4l3-6 4 12 3-6h4 M3 10C-1 2 8 0 12 6 16 0 25 2 21 10 M4 15l8 7 8-7',home:'M3 10l9-7 9 7v11h-6v-7H9v7H3z',gym:'M2 9v6m4-9v12m12-12v12m4-9v6M6 12h12',food:'M3 12h18c0 6-4 9-9 9s-9-3-9-9z M12 12V5m0 3C4 8 4 1 12 5c8-4 8 3 0 3',chart:'M4 21V14h4v7z M10 21V9h4v12z M16 21V3h4v18z',music:'M3 15v-3a9 9 0 0118 0v3 M3 13h4v8H3z M17 13h4v8h-4z',rest:'M20 16A9 9 0 018 4a9 9 0 1012 12z',target:'M12 2a10 10 0 100 20 10 10 0 000-20 M12 7a5 5 0 100 10 5 5 0 000-10 M12 12l8-8',scale:'M4 3h16v18H4z M8 7h8l-4 5z'};return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]??paths.gym}/></svg>}
function ClayIcon({name}:{name:string}){
const id=React.useId();
const g=(n:string)=>'url(#'+id+n+')';
const shapes:Record<string,React.ReactNode>={
gym:<><rect x="8" y="14" width="32" height="8" rx="4" fill={g('light')}/>{[5,13,29,37].map((x,i)=><rect key={x} x={x} y={i===0||i===3?9:5} width="7" height={i===0||i===3?18:26} rx="3.5" fill={g('purple')}/>)}</>,
music:<><path d="M8 24V17a16 16 0 0132 0v7" fill="none" stroke={g('purple')} strokeWidth="7" strokeLinecap="round"/><rect x="4" y="19" width="13" height="20" rx="6" fill={g('light')}/><rect x="31" y="19" width="13" height="20" rx="6" fill={g('purple')}/><path d="M18 20h4l3-6 3 9 3-3" stroke="#a052c3" strokeWidth="2" fill="none" strokeLinecap="round"/></>,
rest:<><path d="M30 3C10 1 3 21 14 33c10 12 28 5 30-8C29 32 18 17 30 3Z" fill={g('purple')}/><path d="M8 37a6 6 0 016-6 8 8 0 0115 0 6 6 0 010 12H9a6 6 0 01-1-12" fill={g('light')}/><path d="m36 7 2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#d9a7f5"/></>,
home:<path d="M5 20 24 4l19 16v20a3 3 0 01-3 3H29V29H19v14H8a3 3 0 01-3-3Z" fill={g('light')} stroke="#b978d5" strokeWidth="1.5"/>,
food:<><path d="M5 22h38c-1 15-8 21-19 21S6 37 5 22Z" fill={g('purple')}/><ellipse cx="24" cy="22" rx="19" ry="5" fill={g('light')}/><path d="M24 24V12" stroke="#719d49" strokeWidth="3"/><path d="M24 17C8 18 9 3 12 4c10 0 14 7 12 13ZM24 15C24 4 36 1 39 4c0 10-8 14-15 11Z" fill={g('green')}/></>,
chart:<>{[8,19,30].map((x,i)=><rect key={x} x={x} y={29-i*8} width="9" height={13+i*8} rx="3" fill={g('purple')}/>)}<path d="M6 23Q25 19 39 5m-10 0h10v10" stroke={g('purple')} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/></>,
scale:<><rect x="5" y="5" width="38" height="38" rx="10" fill={g('purple')}/><rect x="12" y="10" width="24" height="13" rx="5" fill={g('light')}/><path d="m24 19 5-5" stroke="#71328d" strokeWidth="2.5" strokeLinecap="round"/></>,
target:<><circle cx="23" cy="25" r="19" fill={g('purple')}/><circle cx="23" cy="25" r="13" fill={g('light')}/><circle cx="23" cy="25" r="7" fill={g('purple')}/><path d="m23 25 17-17m-1 0h-7m8 0v7" stroke="#79329d" strokeWidth="4" strokeLinecap="round"/></>
};
return <svg viewBox="0 0 48 48" aria-hidden="true" style={{overflow:'visible',filter:'drop-shadow(0 2px 2px #8243ad45)'}}><defs><linearGradient id={id+'purple'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f0caff"/><stop offset=".45" stopColor="#bc77e2"/><stop offset="1" stopColor="#79329d"/></linearGradient><linearGradient id={id+'light'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff5ff"/><stop offset="1" stopColor="#c28ae4"/></linearGradient><linearGradient id={id+'green'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d5eaa2"/><stop offset="1" stopColor="#719d49"/></linearGradient></defs>{shapes[name]??shapes.gym}</svg>
}
function WorkoutProgress({entries}:{entries:Entry[]}){
 const sets=entries.filter(e=>e.kind==='set'&&e.exercise);
 const names=[...new Set(sets.map(e=>e.exercise!))].sort();
 const [selected,select]=useState('');
 const exercise=names.includes(selected)?selected:names[0];
 const history=sets.filter(e=>e.exercise===exercise).sort((a,b)=>a.date.localeCompare(b.date)||(a.set??0)-(b.set??0));
 const timed=history.some(e=>e.seconds!==undefined);
 const bodyweight=Object.values(exercises).flat().some(e=>(e.key??e.name)===exercise&&e.bodyweight);
 const unit=timed?'s':bodyweight?'reps':'lb';
 const value=(e:Entry)=>timed?(e.seconds??0):bodyweight?(e.reps??0):e.kg/LB_TO_KG;
 const fmt=(n:number)=>Number(n.toFixed(2));
 const dates=[...new Set(history.map(e=>e.date))];
 const points=dates.map(d=>({date:d,value:Math.max(...history.filter(e=>e.date===d).map(value))}));
 const max=Math.max(1,...points.map(p=>p.value));
 const x=(i:number)=>points.length===1?160:24+i*272/(points.length-1);
 const y=(v:number)=>112-v/max*88;
 return <section aria-label="Progreso de entrenamiento"><h3>Progreso de entrenamiento</h3><section className="dashboard"><div className="metric"><small>Días entrenados</small><strong>{new Set(sets.map(e=>e.date)).size}</strong></div><div className="metric"><small>Series guardadas</small><strong>{sets.length}</strong></div></section>{!names.length?<p>Aún no hay series guardadas. Registra tu primer entrenamiento para ver tu progreso.</p>:<article><label>Ejercicio <select aria-label="Ejercicio de progreso" value={exercise} onChange={e=>select(e.target.value)}>{names.map(n=><option key={n} value={n}>{exerciseLabel[n]??n}</option>)}</select></label><p>Última serie: <strong>{fmt(value(history[history.length-1]))} {unit}</strong></p><p>Récord: <strong>{fmt(Math.max(...history.map(value)))} {unit}</strong></p><p>Cambio entre sesiones: {points.length>1?fmt(points[points.length-1].value-points[0].value)+' '+unit:'Registra otra fecha para comparar'}</p><h4>Mejor {timed?'tiempo':bodyweight?'cantidad de repeticiones':'carga'} por fecha</h4><svg viewBox="0 0 320 140" width="100%" role="img" aria-label={'Evolución en '+unit}><path d={points.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p.value)).join(' ')} fill="none" stroke="#a044b5" strokeWidth="3"/>{points.map((p,i)=><circle key={p.date} cx={x(i)} cy={y(p.value)} r="4" fill="#a044b5"/>)}<text x="24" y="134" fontSize="10" fill="currentColor">{dates[0]}</text>{dates.length>1&&<text x="296" y="134" textAnchor="end" fontSize="10" fill="currentColor">{dates[dates.length-1]}</text>}</svg><h4>Historial de series</h4>{[...dates].reverse().map(d=><details key={d}><summary>{d} · {history.filter(e=>e.date===d).length} series · {fmt(points.find(p=>p.date===d)!.value)} {unit}</summary>{history.filter(e=>e.date===d).map(e=><p key={e.id}>S{e.set} · {fmt(value(e))} {unit}{timed||bodyweight?'':' × '+e.reps+' reps'}</p>)}</details>)}</article>}</section>
}
function App(){
const [page,setPage]=useState(-1),[entries,setEntries]=useState<Entry[]>([]),[date,setDate]=useState(()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)),[error,setError]=useState('');
const [goal,setGoal]=useState(()=>localStorage.getItem('myfit-goal')??'');
const weights=entries.filter(e=>e.kind==='weight').sort((a,b)=>a.date.localeCompare(b.date));
const latest=weights.at(-1)?.kg, initial=weights[0]?.kg;
const target=Number(goal);
const progress=initial!==undefined&&latest!==undefined&&target>0&&initial!==target?Math.max(0,Math.min(100,(latest-initial)/(target-initial)*100)):0;
const navigate=(p:number)=>{setPage(p);setError('');window.scrollTo(0,0);};
const refresh=async()=>{setEntries(await db.entries.toArray());};
useEffect(()=>{void refresh().catch(()=>setError('No se pudo leer el almacenamiento.'))},[]);
async function save(e:Entry){try{await db.entries.put(e);await refresh();setError('Guardado en este dispositivo.');}catch{setError('No se pudo guardar. Intenta nuevamente.');}}
function exportData(){const url=URL.createObjectURL(new Blob([JSON.stringify(entries,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='myfit-backup.json';a.click();URL.revokeObjectURL(url);}
const dayExercises=exercises[page]??[];
const scheduledIds=new Set(dayExercises.flatMap(e=>Array.from({length:e.count},(_,i)=>date+'-'+(e.key??e.name)+'-'+(i+1))));
const [dirty,setDirty]=useState<Record<string,boolean>>({});
const completed=entries.filter(e=>scheduledIds.has(e.id)&&!dirty[e.id]).length;
function readSet(form:HTMLFormElement):Entry|null{
 if(!form.checkValidity()||!date)return null;
 const f=new FormData(form),exercise=form.dataset.exercise!,id=form.dataset.id!,set=Number(form.dataset.set);
 return {id,date,kind:'set',exercise,set,kg:f.has('seconds')?0:Number(f.get('lb'))*LB_TO_KG,...(f.has('seconds')?{seconds:Number(f.get('seconds'))}:{reps:Number(f.get('reps'))})};
}
async function saveSeries(form:HTMLFormElement){
 const e=readSet(form);if(!e)return;
 try{await db.entries.put(e);await refresh();setDirty(old=>({...old,[e.id]:false}));setError('Guardado en este dispositivo.');}catch{setError('No se pudo guardar la serie.');}
}
async function saveDay(exercise?:string){
 const forms=Array.from(document.querySelectorAll<HTMLFormElement>('form.set[data-id]'));
 const valid=forms.filter(f=>!exercise||f.dataset.exercise===exercise).map(readSet).filter((e):e is Entry=>e!==null);
 if(!valid.length){setError('Completa al menos una serie válida.');return;}
 try{await db.entries.bulkPut(valid);await refresh();setDirty(old=>({...old,...Object.fromEntries(valid.map(e=>[e.id,false]))}));setError(exercise?'Ejercicio guardado: '+valid.length+' series.':'Entrenamiento guardado: '+valid.length+' de '+scheduledIds.size+' series. Puedes continuar después.');}catch{setError('No se pudo guardar el entrenamiento. Intenta nuevamente.');}
}
const previousSets=entries.filter(e=>e.kind==='set'&&e.date===date&&!scheduledIds.has(e.id));
return <main><header className="hero"><div className="brand"><Icon name="heart"/><h1>MyFit <em>Life</em></h1></div><p>Construyendo mi mejor versión</p>{page===-1&&<div className="welcome-gif-card"><img className="welcome-banner" src={`${import.meta.env.BASE_URL}${encodeURIComponent("Animación MyFit Life en nueve gestos.gif")}`} alt="MyFit Life — Cada pequeño esfuerzo te acerca a tu objetivo." width={508} height={337}/></div>}</header>{page===-1?<><section className="dashboard"><button className="metric" onClick={()=>navigate(7)}><ClayIcon name="scale"/><small>Peso actual</small><strong>{latest===undefined?'—':latest.toFixed(2)+' kg'}</strong>{weights.length>1&&<small>{(latest!-initial!).toFixed(2)} kg desde el inicio</small>}</button><button className="metric" onClick={()=>navigate(7)}><ClayIcon name="target"/><small>Mi objetivo</small><strong>{target>0?target+' kg':'—'}</strong></button><button className="ring" onClick={()=>navigate(7)} style={{background:'conic-gradient(#a044b5 '+progress+'%, #e5cef3 0)'}}><span><strong>{progress.toFixed(1)}%</strong><small>de avance</small></span></button></section><h2>Mi semana</h2><section className="grid">{days.map((d,i)=><button key={d} onClick={()=>{setPage(i);setError('')}}><span className="tile-icon"><ClayIcon name={['gym','rest','rest','gym','music','gym','gym'][i]}/></span><strong>{d}</strong><small>{plans[i]}</small></button>)}<button onClick={()=>setPage(7)}><span className="tile-icon"><ClayIcon name="chart"/></span>Progreso</button><button onClick={()=>setPage(8)}><span className="tile-icon"><ClayIcon name="food"/></span>Comidas</button></section></>:<><button onClick={()=>{setPage(-1);setError('')}}>← Mi semana</button><h2>{page===7?'Mi progreso':page===8?'Comidas':days[page]}</h2><label>Fecha <input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>{page===7?<><WorkoutProgress entries={entries}/><h3>Peso corporal</h3><form onSubmit={e=>{e.preventDefault();const value=String(new FormData(e.currentTarget).get('goal'));if(Number(value)>0){localStorage.setItem('myfit-goal',value);setGoal(value);}}}><label>Mi objetivo (kg)<input name="goal" type="number" min="1" max="500" step=".01" defaultValue={goal} required/></label><button>Guardar objetivo</button></form><form onSubmit={e=>{e.preventDefault();const kg=Number(new FormData(e.currentTarget).get('kg'));if(kg>0&&date)void save({id:'weight-'+date,date,kind:'weight',kg});}}><label>Peso corporal (kg)<input name="kg" type="number" min="1" max="500" step=".01" required/></label><button>Guardar peso</button></form>{entries.filter(e=>e.kind==='weight').sort((a,b)=>b.date.localeCompare(a.date)).map(e=><p key={e.id}>{e.date} · {e.kg} kg</p>)}<button onClick={exportData}>Exportar respaldo JSON</button></>:page===8?<p>Planificación de comidas: próxima iteración.</p>:<><h3>{plans[page]}</h3>
{page===0&&<p>Clase Aerologic · 7 p. m.</p>}
{page===4&&<p>Clase Aerologic opcional · 7 p. m.</p>}
{page===5&&<p>Aerologic opcional · 11 a. m. Si tomas la clase, ajusta el volumen del entrenamiento según tu recuperación.</p>}
{dayExercises.length>0&&<><p>Calienta antes de empezar y usa una carga que te deje 2–3 repeticiones en reserva.</p><article><strong>{completed} de {scheduledIds.size} series guardadas</strong><progress aria-label="Series guardadas" value={completed} max={scheduledIds.size} style={{width:'100%',accentColor:'#a044b5'}}/><button type="button" onClick={()=>void saveDay()}>Guardar entrenamiento del día</button></article></>}
{dayExercises.map(({name,key,count,target,rest,seconds,bodyweight,perSide,optional})=>{const last=entries.filter(e=>e.kind==='set'&&e.exercise===(key??name)&&e.date<date).sort((a,b)=>b.date.localeCompare(a.date)||(b.set??0)-(a.set??0))[0];const done=Array.from({length:count},(_,i)=>date+'-'+(key??name)+'-'+(i+1)).filter(id=>entries.some(e=>e.id===id)&&!dirty[id]).length;return <article key={name} className="exercise-card">
  <h3>{name}</h3>{last&&<p>Última sesión ({last.date}): {seconds?last.seconds+' s':bodyweight?last.reps+' reps':Number((last.kg/LB_TO_KG).toFixed(2))+' lb × '+last.reps+' reps'}</p>}
  <p>{count} × {target} {seconds?'s':'reps'}{perSide?' por lado':''} · descanso {rest}{optional?' · opcional':''}</p>
  <div className="exercise-progress"><span>Progreso</span><span>{done} de {count} series</span></div><progress aria-label={'Progreso de '+name} value={done} max={count}/>
  {Array.from({length:count},(_,i)=>{
    const exercise=key??name;
    const id=date+'-'+exercise+'-'+(i+1);
    const prev=entries.find(e=>e.id===id);
    return <form key={id} className={seconds||bodyweight?"set set-single":"set"} data-id={id} data-exercise={exercise} data-set={i+1} onChange={()=>setDirty(old=>({...old,[id]:true}))} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))void saveSeries(event.currentTarget);}} onSubmit={event=>{event.preventDefault();void saveSeries(event.currentTarget);}}>
      <span>S{i+1}</span>
      {seconds||bodyweight?null:<input aria-label="Libras" name="lb" type="number" min="0" step="any" placeholder="lb" defaultValue={prev?Number((prev.kg/LB_TO_KG).toFixed(2)):undefined} required/>}
      {seconds?<input aria-label={perSide?'Segundos por lado':'Segundos'} name="seconds" type="number" min="1" max="600" placeholder="Segundos" defaultValue={prev?.seconds} required/>:<input aria-label={perSide?'Repeticiones por lado':'Repeticiones'} name="reps" type="number" min="1" max="100" placeholder="reps" defaultValue={prev?.reps} required/>}
      <button aria-label={'Guardar serie '+(i+1)+' de '+name} className={prev&&!dirty[id]?'series-saved':'series-save'}>{prev&&!dirty[id]?'✓':<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 3h12l4 4v14H3V3z M7 3v7h10V3 M7 21v-7h10v7"/></svg>}</button>
    </form>
  })}
<button className="exercise-save" type="button" onClick={()=>void saveDay(key??name)}>Guardar ejercicio</button>
</article>})}
{dayExercises.length>0&&<button type="button" onClick={()=>void saveDay()}>Guardar entrenamiento del día</button>}
{previousSets.length>0&&<details><summary>Otras series guardadas para esta fecha</summary><ul>{previousSets.map(e=><li key={e.id}>{exerciseLabel[e.exercise??'']??e.exercise} · S{e.set} · {e.seconds===undefined?Number((e.kg/LB_TO_KG).toFixed(2))+' lb × '+e.reps+' reps':e.seconds+' s'}</li>)}</ul></details>}</>}</>}<p role="status">{error}</p><footer>Datos locales · Sin sincronización en nube todavía<br/><small>MyFit Life v0.3.7 · Tarjetas de entrenamiento</small></footer><nav className="bottom-nav" aria-label="Navegación principal">{([[-1,'home','Inicio'],[3,'gym','Entrenar'],[8,'food','Comidas'],[7,'chart','Progreso']] as const).map(([p,icon,label])=><button key={p} aria-current={(p===3?page>=0&&page<=6:page===p)?'page':undefined} onClick={()=>navigate(p===3?((new Date().getDay()+6)%7):p)}><span><ClayIcon name={icon}/></span>{label}</button>)}</nav></main>}
createRoot(document.getElementById('root')!).render(<App/>);