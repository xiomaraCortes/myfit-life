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
