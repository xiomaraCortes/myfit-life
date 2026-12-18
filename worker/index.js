import { buildPushPayload } from "@block65/webcrypto-web-push";
const VERSION = "0.4.0";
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
const knownPushReasons=new Set(["BadTtl","BadUrgency","BadWebPushRequest","BadWebPushTopic","VapidPkHashMismatch","IdleTimeout","BadAuthorizationHeader","BadJwtToken","BadVapidPublicKey","BadPath","MethodNotAllowed","PayloadTooLarge","TooManyRequests","InternalServerError","ServiceUnavailable","Shutdown"]);
const knownErrorNames=new Set(["Error","TypeError","DataError","OperationError","InvalidAccessError","NotSupportedError","SyntaxError","AbortError","QuotaExceededError","NetworkError"]);
function requestErrorCategory(error){
 const message=typeof error?.message==='string'?error.message.toLowerCase():'';
 if(/redirect/.test(message))return 'redirect';
 if(/content.length|header/.test(message))return 'headers';
 if(/http method|request method|invalid method/.test(message))return 'method';
 if(/body|buffer|stream/.test(message))return 'body';
 if(/dns|resolve host|tls|ssl|certificate|network|connection|socket|timeout|fetch api cannot load|fetch failed/.test(message))return 'connection';
 if(/unsupported|not implemented/.test(message))return 'unsupported';
 return 'unclassified';
}
function reportFailure(diagnostics,detail){
 diagnostics.push(detail);
 console.warn("web-push delivery diagnostic",JSON.stringify(detail));
}
async function providerReason(response){
 try{
 const value=(await response.json())?.reason;
 return knownPushReasons.has(value)?value:null;
 }catch{return null;}
}
async function notify(request,env){
 if(!await authorized(request,env.DEPLOY_TOKEN))return json({error:"Unauthorized"},401);
 if(!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_KEY||!env.VAPID_SUBJECT)return json({error:"Setup pending"},503);
 let data;try{data=await body(request);}catch{return json({error:"Invalid JSON body"},400);}
 if(typeof data?.release!=="string"||!/^[a-zA-Z0-9._-]{1,64}$/.test(data.release))return json({error:"Invalid release"},400);
 const result={accepted:0,expired:0,failed:0,skipped:0};
 const diagnostics=[];
 try{
 const page=await env.SUBSCRIPTIONS.list({prefix:"subscription:",limit:10});
 if(!page.list_complete)return json({error:"Subscription limit exceeded"},503);
 for(const key of page.keys){
 let stage='storage_read';
 try{
 const marker="delivery:"+data.release+":"+key.name;
 if(await env.SUBSCRIPTIONS.get(marker)){result.skipped++;continue;}
 const sub=await env.SUBSCRIPTIONS.get(key.name,"json");
 if(!endpointValid(sub?.endpoint)||!keyValid(sub.keys?.p256dh,65)||!keyValid(sub.keys?.auth,16)){result.failed++;reportFailure(diagnostics,{stage:'subscription_validation'});continue;}
 stage='payload_build';
 const payload=await buildPushPayload({data:{title:"MyFit Life",body:"¡Nueva actualización disponible!",url:"https://xiomaracortes.github.io/myfit-life/",tag:"release-"+data.release},options:{ttl:3600}}, {...sub,expirationTime:null},{subject:env.VAPID_SUBJECT,publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY});
 stage='request_init';
 const headers=new Headers(payload.headers);
 // Workers calculate Content-Length from the fixed-length request body.
 headers.delete('content-length');
 const request=new Request(sub.endpoint,{method:'POST',headers,body:new Uint8Array(payload.body).buffer,redirect:'manual'});
 stage='provider_request';
 // Never follow redirects from push providers, even to another allowlisted host.
 const response=await fetch(request);
 if(response.ok){result.accepted++;stage='delivery_marker';await env.SUBSCRIPTIONS.put(marker,"1",{expirationTtl:604800});}
 else if(response.status===404||response.status===410){stage='subscription_cleanup';await env.SUBSCRIPTIONS.delete(key.name);result.expired++;}
 else {result.failed++;const reason=await providerReason(response);reportFailure(diagnostics,{stage:'provider_response',status:response.status,...(reason?{reason}:{})});}
 }catch(error){result.failed++;reportFailure(diagnostics,{stage,error:knownErrorNames.has(error?.name)?error.name:'UnknownError',...(['request_init','provider_request'].includes(stage)?{category:requestErrorCategory(error)}:{})});}
 }
 return json(result.failed?{...result,diagnostics}:result,result.failed?502:200);
 }catch{return json({error:"Storage unavailable"},503);}
}
export default {async fetch(request,env){
 const origin=request.headers.get("Origin");
 if(origin && origin!==ORIGIN)return json({error:"Origin not allowed"},403);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Vary":"Origin"}});
 switch(request.method+" "+new URL(request.url).pathname){
 case "GET /":return json({service:"myfit-life-notifications",version:VERSION,status:"UP"});
 case "GET /health":try{await env.SUBSCRIPTIONS.get("__healthcheck__");return json({status:"UP",components:{worker:"UP",kv:"UP"}});}catch{return json({status:"DOWN",components:{worker:"UP",kv:"DOWN"}},503);}
 case "GET /config":{const enabled=Boolean(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY&&env.VAPID_SUBJECT&&env.ENROLLMENT_TOKEN&&env.DEPLOY_TOKEN);return json({enabled,publicKey:env.VAPID_PUBLIC_KEY||null,status:enabled?"READY":"SETUP_PENDING"});}
 case "POST /subscribe":return subscription(request,env,false);
 case "POST /unsubscribe":return subscription(request,env,true);
 case "POST /notify":return notify(request,env);
 default:return json({error:"Route not found"},404);
 }
}};
