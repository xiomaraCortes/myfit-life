import {useEffect,useState} from 'react';
const API='https://myfit-life-notifications.xiomaracortes0.workers.dev';
function decode(key:string){return Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}
export default function Notifications(){
 const [token,setToken]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[active,setActive]=useState(false);
 const supported='serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
 useEffect(()=>{if(supported)void navigator.serviceWorker.getRegistration().then(async r=>setActive(Boolean(await r?.pushManager.getSubscription()))).catch(()=>{});},[supported]);
 async function change(remove:boolean){
 if(!token.trim()||busy)return;
 setBusy(true);setMessage('');
 let created:PushSubscription|null=null;
 try{
 if(!remove && await Notification.requestPermission()!=='granted')throw Error('Permiso no concedido.');
 const registration=await navigator.serviceWorker.getRegistration();
 if(!registration?.active)throw Error('Abre nuevamente la aplicación y vuelve a intentar.');
 let sub=await registration.pushManager.getSubscription();
 if(!remove&&!sub){
 const response=await fetch(API+'/config',{cache:'no-store'});const config=await response.json();
 if(!response.ok||!config.enabled||!config.publicKey)throw Error('Notificaciones aún no disponibles.');
 sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(config.publicKey)});created=sub;
 }
 if(!sub){setActive(false);return;}
 const response=await fetch(API+(remove?'/unsubscribe':'/subscribe'),{method:'POST',headers:{Authorization:'Bearer '+token.trim(),'Content-Type':'application/json'},body:JSON.stringify(remove?{endpoint:sub.endpoint}:sub.toJSON())});
 if(!response.ok)throw Error(response.status===401?'Token incorrecto.':'No se pudo completar el registro.');
 if(remove)await sub.unsubscribe();
 setActive(!remove);setMessage(remove?'Notificaciones desactivadas.':'Notificaciones activadas.');setToken('');
 }catch(e){if(created)await created.unsubscribe().catch(()=>{});setMessage(e instanceof Error?e.message:'Intenta nuevamente.');}finally{setBusy(false);}
 }
 return <article aria-label="Notificaciones"><h3>🔔 Notificaciones de MyFit Life</h3><p>Recibe avisos de nuevas versiones. Tus entrenamientos permanecen en este dispositivo.</p>{supported?<><label>Token de registro<input type="password" autoComplete="off" value={token} onChange={e=>setToken(e.target.value)}/></label><button disabled={busy||!token.trim()} onClick={()=>void change(false)}>{active?'Confirmar registro':'Activar notificaciones'}</button>{active&&<button disabled={busy||!token.trim()} onClick={()=>void change(true)}>Desactivar notificaciones</button>}</>:<p>En iPhone, abre MyFit Life desde la pantalla de inicio para activar las notificaciones.</p>}<p role="status">{message}</p></article>;
}
