import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import worker from '../src/index.js';

const ORIGIN = 'https://pinesandpixelsweb.com';
const env = {
  ALLOWED_ORIGINS: `${ORIGIN},https://www.pinesandpixelsweb.com`,
  TO_EMAIL: 'ben.deloach@pinesandpixelsweb.com',
  FROM_EMAIL: 'Quotes <quotes@pinesandpixelsweb.com>',
  RESEND_API_KEY: 're_test'
};
const valid = {
  name: 'Jane Doe',
  business: 'Doe Plumbing',
  email: 'jane@example.com',
  service: 'New website',
  details: 'Line one\nLine two'
};
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

function post(body, origin = ORIGIN) {
  return new Request('https://worker.example/', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
}

function mockResend(status = 200) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response('{}', { status });
  };
  return calls;
}

test('sends a valid quote through Resend with reply-to set', async () => {
  const calls = mockResend();
  const response = await worker.fetch(post({ ...valid, business: 'Doe\r\nBcc: x@evil.test' }), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer re_test');
  const sent = JSON.parse(calls[0].init.body);
  assert.deepEqual(sent.to, ['ben.deloach@pinesandpixelsweb.com']);
  assert.equal(sent.reply_to, 'jane@example.com');
  assert.equal(sent.subject, 'Website quote request: New website - Doe Bcc: x@evil.test');
  assert.match(sent.text, /Anything else:\nLine one\nLine two/);
});

test('rejects disallowed origins without sending', async () => {
  const calls = mockResend();
  const response = await worker.fetch(post(valid, 'https://evil.test'), env);
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal(calls.length, 0);
  const noOrigin = new Request('https://worker.example/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(valid) });
  assert.equal((await worker.fetch(noOrigin, env)).status, 403);
  assert.equal((await worker.fetch(post(valid, 'null'), env)).status, 403);
});

test('answers allowed preflight requests', async () => {
  const request = new Request('https://worker.example/', { method: 'OPTIONS', headers: { Origin: ORIGIN } });
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Methods'), 'POST, OPTIONS');
});

test('rejects invalid submissions', async () => {
  const calls = mockResend();
  const response = await worker.fetch(post({ ...valid, email: 'nope', service: 'Something else' }), env);
  assert.equal(response.status, 400);
  const { error } = await response.json();
  assert.match(error, /Email is not valid/);
  assert.match(error, /Request type is not valid/);
  assert.equal(calls.length, 0);
});

test('rejects oversized and malformed bodies', async () => {
  const calls = mockResend();
  assert.equal((await worker.fetch(post({ ...valid, details: 'x'.repeat(21_000) }), env)).status, 413);
  assert.equal((await worker.fetch(post('{bad json'), env)).status, 400);
  assert.equal(calls.length, 0);
});

test('silently accepts honeypot submissions without sending', async () => {
  const calls = mockResend();
  const response = await worker.fetch(post({ ...valid, company_site: 'spam' }), env);
  assert.equal(response.status, 200);
  assert.equal(calls.length, 0);
});

test('returns 429 when the rate limiter blocks the client', async () => {
  const calls = mockResend();
  const limited = { ...env, QUOTE_RATE_LIMITER: { limit: async () => ({ success: false }) } };
  assert.equal((await worker.fetch(post(valid), limited)).status, 429);
  assert.equal(calls.length, 0);
});

test('sends a free checkup request with blank fields listed as not provided', async () => {
  const calls = mockResend();
  const checkup = {
    name: 'Jane Doe',
    business: 'Doe Plumbing',
    email: 'jane@example.com',
    website: '',
    service: 'Free Online Checkup',
    details: 'Google listing has old hours.'
  };
  const response = await worker.fetch(post(checkup), env);
  assert.equal(response.status, 200);
  assert.equal(calls.length, 1);
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.subject, 'Website quote request: Free Online Checkup - Doe Plumbing');
  assert.match(sent.text, /Current website: Not provided/);
  assert.match(sent.text, /Preferred platform: Not provided/);
  assert.match(sent.text, /Anything else:\nGoogle listing has old hours\./);
});

test('returns a generic 502 when Resend fails', async () => {
  mockResend(500);
  const response = await worker.fetch(post(valid), env);
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /re_test/);
});
