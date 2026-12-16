import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';
const call = (path, method='GET', env={SUBSCRIPTIONS:{get:async()=>null}}) => worker.fetch(new Request('https://example.test'+path,{method}),env);
test('health success and failure',async()=>{
 assert.equal((await call('/health')).status,200);
 assert.equal((await call('/health','GET',{})).status,503);
});
test('config is disabled',async()=>{
 assert.deepEqual(await (await call('/config')).json(),{enabled:false,publicKey:null,status:'SETUP_PENDING'});
});
test('mutations remain disabled',async()=>{
 for(const path of ['/subscribe','/unsubscribe','/notify']) assert.equal((await call(path,'POST')).status,503);
});
test('unknown route',async()=>assert.equal((await call('/unknown')).status,404));
