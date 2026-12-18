import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';
const records=new Map();
const env={ENROLLMENT_TOKEN:'test-only',SUBSCRIPTIONS:{get:async k=>records.get(k),put:async(k,v)=>records.set(k,v),delete:async k=>records.delete(k)}};
const data={endpoint:'https://web.push.apple.com/test',keys:{p256dh:Buffer.concat([Buffer.from([4]),Buffer.alloc(64)]).toString('base64url'),auth:Buffer.alloc(16).toString('base64url')}};
const call=(path,method='GET',e=env,headers={},body)=>worker.fetch(new Request('https://example.test'+path,{method,headers,body}),e);
const post=(path,value=data,token='test-only')=>call(path,'POST',env,{'Content-Type':'application/json',Authorization:'Bearer '+token},JSON.stringify(value));
test('health success and failure',async()=>{assert.equal((await call('/health')).status,200);assert.equal((await call('/health','GET',{})).status,503);});
test('config disabled',async()=>assert.deepEqual(await(await call('/config')).json(),{enabled:false,publicKey:null,status:'SETUP_PENDING'}));
test('authorization fails closed',async()=>{assert.equal((await post('/subscribe',data,'wrong')).status,401);assert.equal((await call('/unsubscribe','POST',{})).status,401);});
test('invalid endpoint and keys',async()=>{assert.equal((await post('/subscribe',{...data,endpoint:'https://web.push.apple.com.evil.test/x'})).status,400);assert.equal((await post('/subscribe',{...data,keys:{}})).status,400);});
test('register twice and remove',async()=>{records.clear();assert.equal((await post('/subscribe')).status,200);assert.equal((await post('/subscribe')).status,200);assert.equal(records.size,1);assert.equal((await post('/unsubscribe')).status,200);assert.equal(records.size,0);});
test('CORS',async()=>{assert.equal((await call('/config','GET',env,{Origin:'https://evil.test'})).status,403);const r=await call('/subscribe','OPTIONS',env,{Origin:'https://xiomaracortes.github.io'});assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://xiomaracortes.github.io');});
test('notify rejects unauthorized callers and missing configuration',async()=>{
 assert.equal((await call('/notify','POST')).status,401);
 assert.equal((await call('/notify','POST',{...env,DEPLOY_TOKEN:'deploy-test'},{Authorization:'Bearer deploy-test'})).status,503);
});
test('notify validates release and handles empty list',async()=>{
 const e={...env,DEPLOY_TOKEN:'deploy-test',VAPID_PUBLIC_KEY:'test',VAPID_PRIVATE_KEY:'test',VAPID_SUBJECT:'mailto:test@example.test',SUBSCRIPTIONS:{list:async()=>({keys:[],list_complete:true})}};
 const headers={Authorization:'Bearer deploy-test','Content-Type':'application/json'};
 assert.equal((await call('/notify','POST',e,headers,JSON.stringify({release:'bad release'}))).status,400);
 const r=await call('/notify','POST',e,headers,JSON.stringify({release:'abc123'}));
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{accepted:0,expired:0,failed:0,skipped:0});
});
test('unknown route',async()=>assert.equal((await call('/unknown')).status,404));

async function deliveryFixture(){
 const vapid=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const receiver=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const toRaw=async key=>Buffer.from(await crypto.subtle.exportKey('raw',key)).toString('base64url');
 const subscription={endpoint:'https://web.push.apple.com/test-only-private-endpoint',keys:{p256dh:await toRaw(receiver.publicKey),auth:Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url')}};
 const values=new Map([['subscription:test',JSON.stringify(subscription)]]);
 const e={DEPLOY_TOKEN:'deploy-test',VAPID_PUBLIC_KEY:await toRaw(vapid.publicKey),VAPID_PRIVATE_KEY:(await crypto.subtle.exportKey('jwk',vapid.privateKey)).d,VAPID_SUBJECT:'mailto:test@example.test',SUBSCRIPTIONS:{
 list:async()=>({keys:[{name:'subscription:test'}],list_complete:true}),
 get:async(k,format)=>format==='json'?JSON.parse(values.get(k)??'null'):values.get(k),
 put:async(k,v)=>values.set(k,v),delete:async k=>values.delete(k)
 }};
 return {e,subscription,values};
}
const deliver=e=>call('/notify','POST',e,{'Content-Type':'application/json',Authorization:'Bearer deploy-test'},JSON.stringify({release:'test-release'}));
test('notify signs and encrypts a real payload and records accepted delivery',async t=>{
 const {e,subscription,values}=await deliveryFixture();
 const mock=t.mock.method(globalThis,'fetch',async(request)=>{
  assert.ok(request instanceof Request);
  assert.equal(request.url,subscription.endpoint);
  assert.equal(request.method,'POST');
  assert.equal(request.redirect,'manual');
  assert.match(request.headers.get('authorization'),/^vapid t=/);
  assert.equal(request.headers.get('content-encoding'),'aes128gcm');
  assert.equal(request.headers.has('content-length'),false);
  const bytes=await request.arrayBuffer();
  assert.ok(bytes.byteLength>0&&bytes.byteLength<=4096);
  return new Response(null,{status:201});
 });
 const response=await deliver(e);
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{accepted:1,expired:0,failed:0,skipped:0});
 assert.equal(mock.mock.callCount(),1);
 assert.equal(values.get('delivery:test-release:subscription:test'),'1');
});
test('provider error exposes only allowlisted diagnostics, not credentials or endpoint',async t=>{
 const {e}=await deliveryFixture();
 t.mock.method(globalThis,'fetch',async()=>Response.json({reason:'BadJwtToken',privateData:'do-not-log'},{status:403}));
 const response=await deliver(e);
 assert.equal(response.status,502);
 assert.deepEqual(await response.json(),{accepted:0,expired:0,failed:1,skipped:0,diagnostics:[{stage:'provider_response',status:403,reason:'BadJwtToken'}]});
});
test('unknown provider reason is not echoed',async t=>{
 const {e}=await deliveryFixture();
 t.mock.method(globalThis,'fetch',async()=>Response.json({reason:'private-unknown-value'},{status:400}));
 const response=await deliver(e);
 assert.equal(response.status,502);
 assert.deepEqual((await response.json()).diagnostics,[{stage:'provider_response',status:400}]);
});
test('invalid VAPID private key identifies payload build failure without exposing key',async t=>{
 const {e}=await deliveryFixture();
 e.VAPID_PRIVATE_KEY='invalid-test-key';
 const fetchMock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:201}));
 const response=await deliver(e);
 assert.equal(response.status,502);
 const data=await response.json();
 assert.equal(data.diagnostics[0].stage,'payload_build');
 assert.equal(fetchMock.mock.callCount(),0);
 assert.ok(!JSON.stringify(data).includes(e.VAPID_PRIVATE_KEY));
});

test('redirect response is reported without forwarding the signed request',async t=>{
 const {e}=await deliveryFixture();
 const mock=t.mock.method(globalThis,'fetch',async request=>{
  assert.equal(request.redirect,'manual');
  return new Response(null,{status:307,headers:{Location:'https://example.test/do-not-follow'}});
 });
 const response=await deliver(e);
 assert.equal(response.status,502);
 assert.deepEqual((await response.json()).diagnostics,[{stage:'provider_response',status:307}]);
 assert.equal(mock.mock.callCount(),1);
});
test('transport TypeError is categorized without logging its message',async t=>{
 const {e}=await deliveryFixture();
 t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('Network connection lost: test-only-private-endpoint');});
 const response=await deliver(e);
 assert.equal(response.status,502);
 const data=await response.json();
 assert.deepEqual(data.diagnostics,[{stage:'provider_request',error:'TypeError',category:'connection'}]);
 assert.ok(!JSON.stringify(data).includes('test-only-private-endpoint'));
});
