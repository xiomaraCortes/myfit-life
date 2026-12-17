const VERSION = "0.3.0";
const ORIGIN = "https://xiomaracortes.github.io";
const allowed = new Set(["web.push.apple.com","fcm.googleapis.com","updates.push.services.mozilla.com"]);
function json(data,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store","Access-Control-Allow-Origin":ORIGIN,"Vary":"Origin"}});}
async function digest(value){return new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));}
async function authorized(request,secret){
 if(!secret || !request.headers.get("Authorization")) return false;
 const [a,b]=await Promise.all([digest(request.headers.get("Authorization")),digest("Bearer "+secret)]);
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
function endpointValid(value){
 if(typeof value!=="string" || value.length>2048)return false;
 try{const u=new URL(value);return u.protocol==="https:" && !u.username && !u.password && !u.port && !u.hash && allowed.has(u.hostname) && u.pathname!=="/";}catch{return false;}
}
function keyValid(value,length){
 if(typeof value!=="string" || !/^[A-Za-z0-9_-]+$/.test(value))return false;
 try{const bytes=atob(value.replace(/-/g,"+").replace(/_/g,"/"));return bytes.length===length && (length!==65 || bytes.charCodeAt(0)===4);}catch{return false;}
}
async function body(request){
 if(!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json"))throw Error("Invalid content type");
 const reader=request.body?.getReader();if(!reader)throw Error("Missing body");
 let size=0;const decoder=new TextDecoder();let raw="";
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();throw Error("Too large");}raw+=decoder.decode(value,{stream:true});}
 return JSON.parse(raw+decoder.decode());
}
async function subscription(request,env,remove){
 if(!await authorized(request,env.ENROLLMENT_TOKEN))return json({error:"Unauthorized"},401);
 let data;try{data=await body(request);}catch{return json({error:"Invalid JSON body"},400);}
 if(!endpointValid(data?.endpoint))return json({error:"Invalid endpoint"},400);
 if(!remove && (!keyValid(data.keys?.p256dh,65)||!keyValid(data.keys?.auth,16)))return json({error:"Invalid subscription keys"},400);
 const id="subscription:"+Array.from(await digest(data.endpoint),b=>b.toString(16).padStart(2,"0")).join("");
 try{
 if(remove){await env.SUBSCRIPTIONS.delete(id);return json({status:"REMOVED"});}
 await env.SUBSCRIPTIONS.put(id,JSON.stringify({endpoint:data.endpoint,keys:{p256dh:data.keys.p256dh,auth:data.keys.auth},updatedAt:new Date().toISOString()}));
 return json({status:"SAVED"});
 }catch{return json({error:"Storage unavailable"},503);}
}
export default {async fetch(request,env){
 const origin=request.headers.get("Origin");
 if(origin && origin!==ORIGIN)return json({error:"Origin not allowed"},403);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Vary":"Origin"}});
 switch(request.method+" "+new URL(request.url).pathname){
 case "GET /":return json({service:"myfit-life-notifications",version:VERSION,status:"UP"});
 case "GET /health":try{await env.SUBSCRIPTIONS.get("__healthcheck__");return json({status:"UP",components:{worker:"UP",kv:"UP"}});}catch{return json({status:"DOWN",components:{worker:"UP",kv:"DOWN"}},503);}
 case "GET /config":return json({enabled:false,publicKey:env.VAPID_PUBLIC_KEY||null,status:"SETUP_PENDING"});
 case "POST /subscribe":return subscription(request,env,false);
 case "POST /unsubscribe":return subscription(request,env,true);
 case "POST /notify":return json({status:"SETUP_PENDING",message:"Notifications are not enabled yet"},503);
 default:return json({error:"Route not found"},404);
 }
}};
