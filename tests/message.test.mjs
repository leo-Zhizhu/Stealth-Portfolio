import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker/index.ts';

const origin = 'https://portfolio.example.org';
const valid = { text: 'Hello Leo! 你好 👋', token: 'a-single-use-token', reply: 'reader@example.org' };
const verified = { success: true, hostname: 'portfolio.example.org', action: 'portfolio_message' };

function setup(t) {
  const mail = [];
  const env = {
    SITE_ORIGIN: origin,
    CONTACT_FROM: 'contact@portfolio.example.org',
    TURNSTILE_SITE_KEY: 'public-key',
    TURNSTILE_SECRET_KEY: 'secret-key',
    CONTACT_LIMIT: { limit: async () => ({ success: true }) },
    EMAIL: { send: async data => { mail.push(data); } },
  };
  const verify = t.mock.method(globalThis, 'fetch', async () => Response.json(verified));
  function send(input = valid, headers = {}, method = 'POST') {
    return worker.fetch(new Request(origin + '/api/message', {
      method, headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.3', ...headers },
      body: method === 'GET' ? undefined : typeof input === 'string' ? input : JSON.stringify(input),
    }), env);
  }
  return { send, env, verify, mail };
}

test('public settings omit secrets and fail closed without credentials', async t => {
  const {send, env, verify} = setup(t);
  const res = await send(null, {}, 'GET');
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await res.json(), { sitekey: 'public-key', local: false });
  for (const value of ['', '1x0000000000000000000000000000000AA']) {
    env.TURNSTILE_SECRET_KEY = value;
    assert.equal((await send()).status, 503);
  }
  assert.equal(verify.mock.callCount(), 0);
});

test('sends Unicode and untrusted content only as text to the configured mailbox', async t => {
  const {send, verify, mail} = setup(t);
  const text = valid.text + '\nBcc: visitor@example.com\n<script>alert(0)</script>';
  assert.deepEqual(await (await send({...valid, text})).json(), { sent: true, local: false });
  const [url, opts] = verify.mock.calls[0].arguments;
  assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.deepEqual(Object.fromEntries(opts.body), { secret: 'secret-key', response: valid.token });
  assert.deepEqual(mail, [{
    from: 'contact@portfolio.example.org', to: 'zhizhu0730@gmail.com',
    subject: 'New message from your portfolio',
    text: 'Reply address (unverified) — reader@example.org\n\nVisitor message\n\n' + text,
  }]);
});

test('rejects cross-origin requests, unsafe payloads, and throttled senders before verification', async t => {
  const {send, env, verify, mail} = setup(t);
  assert.equal((await send(valid, {}, 'PUT')).status, 405);
  assert.equal((await send(valid, {Origin: 'https://other.example.org'})).status, 403);
  assert.equal((await send(valid, {'Content-Type': 'text/plain'})).status, 415);
  assert.equal((await send(valid, {'Content-Length': '13000'})).status, 413);
  for (const data of [
    'malformed', 'x'.repeat(13000), null, {}, { ...valid, text: ' ' }, { ...valid, text: 'a'.repeat(1501) },
    { ...valid, text: 'a\0b' }, { ...valid, token: '' }, { ...valid, token: 'a'.repeat(2049) },
    { ...valid, to: 'other@example.org' }, { ...valid, reply: 'a@b.org\r\nBcc: visitor@example.org' },
  ]) assert.equal((await send(data)).status, 400);
  env.CONTACT_LIMIT.limit = async () => ({ success: false });
  const res = await send();
  assert.equal(res.status, 429);
  assert.equal(res.headers.get('Retry-After'), '60');
  assert.equal(verify.mock.callCount(), 0);
  assert.equal(mail.length, 0);
});

test('requires verified action, production token and matching hostname', async t => {
  const { send, verify, mail } = setup(t);
  for (const result of [
    {...verified, success: false}, {...verified, action: 'login'}, {...verified, hostname: 'other.example.org'},
    {...verified, metadata: { result_with_testing_key: true }},
  ]) {
    verify.mock.mockImplementation(async () => Response.json(result));
    assert.equal((await send()).status, 403);
  }
  assert.equal(mail.length, 0);
});

test('provider failures return a safe error without a false receipt', async t => {
  const {send, env, verify} = setup(t);
  env.EMAIL.send = async () => { throw new Error('private data'); };
  const res = await send();
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: 'service' });
  verify.mock.mockImplementation(async () => new Response(null, {status: 502}));
  assert.equal((await send()).status, 503);
});

test('canonical redirects retain deep links and never redirect to a path-supplied host', async () => {
  for (const base of ['https://www.ez4hal.com', 'http://ez4hal.com']) {
    for (const path of ['/', '/music?track=5', '//other.example/test']) {
      const response = await worker.fetch(new Request(base + path), {});
      assert.equal(response.status, 308);
      assert.equal(response.headers.get('location'), 'https://ez4hal.com' + path);
    }
  }
});
