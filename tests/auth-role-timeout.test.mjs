import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import worker, {checkActiveSession} from '../worker/src/index.js';

const env = {
  BOT_TOKEN: 'fixture-bot',
  SESSION_SECRET: 'fixture-session',
  DATA_REPO: 'fixture/snapshot',
  GITHUB_TOKEN: 'fixture-github',
  TELEGRAM_CHAT_ID: '123',
};

function authRequest() {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify({ id: 42 }),
  });
  const key = createHmac('sha256', 'WebAppData').update(env.BOT_TOKEN).digest();
  const fields = Array.from(params, ([k, v]) => k + '=' + v).join('\n');
  params.set('hash', createHmac('sha256', key).update(fields).digest('hex'));
  return new Request('https://worker.test/auth', {
    method: 'POST', body: JSON.stringify({ initData: params.toString() }),
  });
}

for (const scenario of ['slow','left','kicked','member','restricted','administrator']) {
  test('authenticated CRM participant with Telegram role lookup ' + scenario, {timeout: 8000}, async t => {
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      if (new URL(url).hostname === 'api.github.com') {
        return Response.json({ participants: [{ telegramId: '42', chatState: '\u0412 \u0447\u0430\u0442\u0435' }] });
      }
      assert.equal(new URL(url).pathname, '/botfixture-bot/getChatMember');
      if (scenario !== 'slow') return Response.json({ ok: true, result: { status: scenario } });
      return new Promise((_, reject) => {
        options.signal.addEventListener('abort', () => reject(options.signal.reason), { once:true });
      });
    });
    const response = await worker.fetch(authRequest(), env);
    const body = await response.json();
    if (['slow','left','kicked','restricted'].includes(scenario)) {
      assert.equal(response.status, scenario === 'slow' ? 503 : 403);
      assert.equal(body.session, undefined);
      return;
    }
    assert.equal(response.status, 200);
    assert.equal(body.access, true);
    assert.ok(body.session);
    assert.equal(body.role.isChatAdmin, scenario === 'administrator');
    assert.equal(body.role.adminCheck, 'OK');
  });
}

test('an existing admin session loses authority on demotion and exit', async t => {
  let status = 'administrator';
  t.mock.method(globalThis, 'fetch', async url => {
    if (new URL(url).hostname === 'api.github.com') {
      return Response.json({participants:[{telegramId:'42',chatState:'В чате'}]});
    }
    return Response.json({ok:true,result:{status}});
  });
  const login = await (await worker.fetch(authRequest(),env)).json();
  assert.ok(login.session);
  const request = new Request('https://worker.test/admin-data',{headers:{Authorization:'Bearer '+login.session}});
  assert.equal(await checkActiveSession(request,env),null);
  status = 'member';
  assert.equal((await (await checkActiveSession(request,env)).json()).error,'ROLE_CHANGED');
  status = 'left';
  assert.equal((await (await checkActiveSession(request,env)).json()).error,'NOT_IN_CHAT');
});

for (const first of ['network','upstream','rate-limit','malformed']) {
  test('membership recovers from one transient '+first+' failure without a cached verdict', async t => {
    let calls=0;
    t.mock.method(globalThis,'fetch',async url=>{
      if(new URL(url).hostname==='api.github.com')return Response.json({participants:[{telegramId:'42',chatState:'В чате'}]});
      calls++;
      if(calls===1){
        if(first==='network')throw new TypeError('network unavailable');
        if(first==='malformed')return Response.json({});
        return Response.json({ok:false,error_code:first==='rate-limit'?429:502,parameters:{retry_after:0}},{status:first==='rate-limit'?429:502});
      }
      return Response.json({ok:true,result:{status:'member'}});
    });
    const response=await worker.fetch(authRequest(),env);assert.equal(response.status,200);assert.equal((await response.json()).access,true);assert.equal(calls,2);
  });
}
test('a definitive Telegram denial is not retried or replaced by an earlier success',async t=>{
  let calls=0;
  t.mock.method(globalThis,'fetch',async url=>{
    if(new URL(url).hostname==='api.github.com')return Response.json({participants:[{telegramId:'42',chatState:'В чате'}]});
    calls++;return Response.json({ok:true,result:{status:calls===1?'member':'left'}});
  });
  assert.equal((await worker.fetch(authRequest(),env)).status,200);
  const denied=await worker.fetch(authRequest(),env);assert.equal(denied.status,403);assert.equal((await denied.json()).error,'NOT_IN_CHAT');assert.equal(calls,2);
});
test('permanent Bot API errors fail closed without a retry storm',async t=>{
  let calls=0;t.mock.method(globalThis,'fetch',async url=>{
    if(new URL(url).hostname==='api.github.com')return Response.json({participants:[{telegramId:'42',chatState:'В чате'}]});
    calls++;return Response.json({ok:false,error_code:400},{status:400});
  });
  const response=await worker.fetch(authRequest(),env);const data=await response.json();assert.equal(response.status,503);assert.equal(data.retryable,false);assert.equal(data.session,undefined);assert.equal(calls,1);
});
test('membership deadline also bounds a stalled response body', {timeout:8000},async t=>{
  let calls=0;t.mock.method(globalThis,'fetch',async url=>{
    if(new URL(url).hostname==='api.github.com')return Response.json({participants:[{telegramId:'42',chatState:'В чате'}]});
    calls++;return {ok:true,status:200,json:()=>new Promise(()=>{})};
  });
  const response=await worker.fetch(authRequest(),env);const data=await response.json();assert.equal(response.status,503);assert.equal(data.session,undefined);assert.equal(data.retryable,true);assert.equal(calls,2);
});
