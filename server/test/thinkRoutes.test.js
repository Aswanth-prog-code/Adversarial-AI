import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SECRET_KEY;
delete process.env.GEMINI_API_KEY;
const storeFile = path.join(os.tmpdir(), `adversa-think-test-${crypto.randomUUID()}.json`);
process.env.THINK_STORE_FILE = storeFile;

const { createApp } = await import('../app.js');
const { generateCreatorArgument } = await import('../services/creatorEngine.js');
const { validateRegistration } = await import('../services/authService.js');
const app = createApp((req, _res, next) => {
  req.user = { id: 'test-user', email: 'test@example.com', fullName: 'Test User' };
  next();
});
let server;
let baseUrl;

before(async () => {
  await new Promise(resolve => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await fs.rm(storeFile, { force: true });
});

async function request(pathname, options) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  return { status: response.status, body: await response.json() };
}

test('Think routes support challenge, individual roles, history, and analysis details', async () => {
  const input = { idea: 'A neighborhood tool library', category: 'Community', context: 'Pilot in one district.' };

  const creator = await request('/think/creator', { method: 'POST', body: JSON.stringify(input) });
  assert.equal(creator.status, 200);
  assert.equal(creator.body.aiGenerated, false);
  assert.equal(creator.body.provider, 'deterministic-demo');
  assert.equal(typeof creator.body.output.argument, 'string');

  const challenger = await request('/think/challenger', { method: 'POST', body: JSON.stringify(input) });
  assert.equal(challenger.status, 200);
  assert.equal(typeof challenger.body.output.counterargument, 'string');
  assert.ok(challenger.body.output.risks.length);

  const judge = await request('/think/judge', {
    method: 'POST',
    body: JSON.stringify({ ...input, creator: creator.body.output.argument, challenger: challenger.body.output.counterargument })
  });
  assert.equal(judge.status, 200);
  assert.ok(judge.body.output.overallScore >= 0 && judge.body.output.overallScore <= 100);

  const challenge = await request('/think/challenge', { method: 'POST', body: JSON.stringify(input) });
  assert.equal(challenge.status, 201);
  assert.equal(challenge.body.aiGenerated, false);
  assert.equal(challenge.body.arguments.creator.argument.length > 0, true);
  assert.equal(challenge.body.arguments.challenger.counterargument.length > 0, true);
  assert.equal(challenge.body.arguments.judge.overallScore, challenge.body.overallScore);

  const history = await request('/think/history');
  assert.equal(history.status, 200);
  assert.equal(history.body.analyses[0].id, challenge.body.id);

  const detail = await request(`/think/${challenge.body.id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.idea, input.idea);
  assert.equal(detail.body.arguments.judge.verdict, challenge.body.verdict);
});

test('Think routes validate request bodies and analysis IDs', async () => {
  const missingIdea = await request('/think/challenge', {
    method: 'POST',
    body: JSON.stringify({ category: 'Business' })
  });
  assert.equal(missingIdea.status, 400);
  assert.match(missingIdea.body.error, /idea is required/i);

  const missingArguments = await request('/think/judge', {
    method: 'POST',
    body: JSON.stringify({ idea: 'A clear idea' })
  });
  assert.equal(missingArguments.status, 400);

  const invalidId = await request('/think/not-a-uuid');
  assert.equal(invalidId.status, 400);
});

test('auth registration validates required fields, policy, and password confirmation', async () => {
  const missingTerms = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'StrongPass2026',
      confirmPassword: 'StrongPass2026',
      termsAccepted: false
    })
  });
  assert.equal(missingTerms.status, 400);
  assert.match(missingTerms.body.error, /terms and conditions/i);

  const mismatchedPassword = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'StrongPass2026',
      confirmPassword: 'DifferentPass2026',
      termsAccepted: true
    })
  });
  assert.equal(mismatchedPassword.status, 400);
  assert.match(mismatchedPassword.body.error, /passwords do not match/i);

  assert.throws(() => validateRegistration({
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'short',
    confirmPassword: 'short',
    termsAccepted: true
  }), /at least 10 characters/i);

  const missingSupabaseConfig = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'StrongPass2026',
      confirmPassword: 'StrongPass2026',
      termsAccepted: true
    })
  });
  assert.equal(missingSupabaseConfig.status, 503);
});

test('product APIs reject requests without a verified Supabase session', async () => {
  const protectedApp = createApp();
  const protectedServer = await new Promise(resolve => {
    const listener = protectedApp.listen(0, '127.0.0.1', () => resolve(listener));
  });
  const protectedUrl = `http://127.0.0.1:${protectedServer.address().port}/api`;
  try {
    const [think, shield, dashboard] = await Promise.all([
      fetch(`${protectedUrl}/think/history`),
      fetch(`${protectedUrl}/scan/history`),
      fetch(`${protectedUrl}/dashboard/overview`)
    ]);
    assert.equal(think.status, 401);
    assert.equal(shield.status, 401);
    assert.equal(dashboard.status, 401);
  } finally {
    await new Promise((resolve, reject) => protectedServer.close(error => error ? reject(error) : resolve()));
  }
});

test('configured Creator engine uses the Gemini backend path', async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  const previousModel = process.env.GEMINI_MODEL;
  const previousFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = 'test-only-key';
  process.env.GEMINI_MODEL = 'gemini-test-model';
  globalThis.fetch = async (url, options) => {
    assert.equal(new URL(url).searchParams.has('key'), false);
    assert.equal(options.headers['x-goog-api-key'], 'test-only-key');
    assert.equal(options.method, 'POST');
    return {
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify({
          argument: 'A generated supporting case.',
          strengths: ['Test strength'],
          assumptions: ['Test assumption']
        }) }] } }]
      })
    };
  };
  try {
    const result = await generateCreatorArgument({ idea: 'Test idea', category: 'Business', context: '' });
    assert.equal(result.provider, 'gemini');
    assert.equal(result.aiGenerated, true);
    assert.equal(result.output.argument, 'A generated supporting case.');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = previousModel;
  }
});

test('shared overview uses saved records and existing Shield routes remain available', async () => {
  const health = await request('/health');
  assert.equal(health.status, 200);

  const connection = await request('/scan/connection-test', {
    method: 'POST',
    body: JSON.stringify({ demoMode: true })
  });
  assert.equal(connection.status, 200);
  assert.equal(connection.body.ok, true);

  const [shieldHistory, shieldStats, overview] = await Promise.all([
    request('/scan/history'),
    request('/dashboard/stats'),
    request('/dashboard/overview')
  ]);
  assert.equal(shieldHistory.status, 200);
  assert.equal(shieldStats.status, 200);
  assert.equal(overview.status, 200);
  assert.equal(overview.body.think.totalIdeas, 1);
  assert.equal(overview.body.shield.totalScans, shieldStats.body.totalScans);
  assert.equal(overview.body.shield.vulnerabilities, shieldStats.body.vulnerabilities);

  if (shieldHistory.body.scans.length) {
    const scan = await request(`/scan/${shieldHistory.body.scans[0].id}`);
    assert.equal(scan.status, 200);
  }
});
