import {test} from 'node:test';import assert from 'node:assert/strict';
import worker,{handle} from './worker.mjs';
const site='https://app.vsph.in',render='https://vsph-portal-test.onrender.com',token='a'.repeat(64);
const env={PORTAL_SITE:site,PORTAL_RENDER_ORIGIN:render,PORTAL_EDGE_SECRET:token,PASSTHROUGH:'yes'};
const request=(path,headers={},method='GET')=>new Request(site+path,{method,headers:{'CF-Connecting-IP':'192.0.2.1',...headers}});
test('legacy routes and non-portal siblings pass through untouched',async()=>{
  for(const path of ['/crm/v2/login','/lms/login','/dashboard','/accept-invite','/portal-news','/login-other','/portal-api-news','/assets/abc.js']){
    const req=request(path);const r=await handle(req,env,async arg=>{assert.equal(arg,req);return new Response('original')});assert.equal(await r.text(),'original');
  }
});
test('owned HTML and API route, cookie and forward-header isolation, no response caching',async()=>{
  for(const path of ['/','/?x=y','/login','/portal/dashboard','/portal-api/session']){
    const api=path.includes('/portal-api/'),req=request(path,{Cookie:'crm=secret; __Secure-vsph-portal-session=fixture; __Secure-vsph-portal-csrf=fixture','X-Portal-Edge-Token':'spoof','X-Forwarded-For':'spoof','X-Portal-Client-IP':'spoof'});
    const r=await handle(req,env,async(target,init)=>{
      assert.equal(target,render+path);assert.equal(init.headers.get('X-Portal-Edge-Token'),token);
      assert.equal(init.headers.get('X-Portal-Client-IP'),'192.0.2.1');assert.equal(init.headers.get('X-Forwarded-For'),null);
      assert.equal(init.headers.get('Cookie'),api?'__Secure-vsph-portal-session=fixture; __Secure-vsph-portal-csrf=fixture':null);
      const h=new Headers();h.append('Set-Cookie','crm=bad; Path=/');h.append('Set-Cookie','__Secure-vsph-portal-session=ok; Path=/portal-api/; Secure; HttpOnly; SameSite=Strict');return new Response('ok',{headers:h});
    });assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'private, no-store');assert.equal(r.headers.getSetCookie().length,api?1:0);
  }
});
test('unsafe paths, wrong origin, unavailable direct and unsafe redirects fail closed',async()=>{
  const fetcher=async()=>{throw Error('must not call')};
  assert.equal((await handle(request('/portal/%252f'),env,fetcher)).status,404);
  assert.equal((await handle(request('/portal-api/session',{Origin:'https://elsewhere.invalid'}),env,fetcher)).status,403);
  assert.equal((await handle(request('/login',{},'POST'),env,fetcher)).status,405);
  assert.equal((await handle(request('/portal-api/session'),env,async()=>Response.redirect('https://evil.invalid/'))).status,502);
});

test("actual Worker entry ignores execution context instead of treating it as fetch",async t=>{
  const mock=t.mock.method(globalThis,"fetch",async target=>{assert.equal(target,render+"/login");return new Response("ok");});
  try{const r=await worker.fetch(request("/login"),env,{waitUntil(){}});assert.equal(r.status,200);assert.equal(await r.text(),"ok");}finally{mock.mock.restore();}
});
