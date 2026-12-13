import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.SUPABASE_URL = 'https://auth-test.supabase.co';
process.env.SUPABASE_SECRET_KEY = 'test-service-key';
process.env.SUPABASE_ANON_KEY = 'test-anon-key';
process.env.GEMINI_API_KEY = '';

const accounts = new Map();
const accessTokens = new Map();
const refreshTokens = new Map();
let tokenIndex = 0;
const nativeFetch = globalThis.fetch;
const hashTestPassword = password => crypto.createHash('sha256').update(password).digest('hex');

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function createSession(user) {
  tokenIndex += 1;
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const session = {
    access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
      sub: user.id,
      email: user.email,
      role: 'authenticated',
      exp: expiresAt
    })}.test-signature`,
    refresh_token: `mock-refresh-token-${tokenIndex}-abcdefghijklmnop`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    user
  };
  accessTokens.set(session.access_token, user);
  refreshTokens.set(session.refresh_token, user);
  return session;
}

globalThis.fetch = async (input, options = {}) => {
  const url = new URL(input);
  if (url.origin !== 'https://auth-test.supabase.co') return nativeFetch(input, options);
  const path = url.pathname;
  const body = options.body ? JSON.parse(options.body) : {};
  const authorization = options.headers?.Authorization || options.headers?.authorization || '';
  const bearer = authorization.replace(/^Bearer\s+/i, '');

  if (path.endsWith('/auth/v1/signup')) {
    const email = body.email?.toLowerCase();
    if (accounts.has(email)) {
      return jsonResponse({ code: 'user_already_exists', message: 'User already registered' }, 422);
    }
    const user = {
      id: crypto.randomUUID(),
      email,
      user_metadata: body.data || {},
      identities: [{ identity_id: crypto.randomUUID() }],
      created_at: new Date().toISOString()
    };
    accounts.set(email, { user, passwordHash: hashTestPassword(body.password) });
    return jsonResponse({ user, ...createSession(user) });
  }

  if (path.endsWith('/auth/v1/token') && url.searchParams.get('grant_type') === 'password') {
    const account = accounts.get(body.email?.toLowerCase());
    if (!account || account.passwordHash !== hashTestPassword(body.password)) {
      return jsonResponse({ code: 'invalid_credentials', message: 'Invalid login credentials' }, 400);
    }
    return jsonResponse(createSession(account.user));
  }

  if (path.endsWith('/auth/v1/token') && url.searchParams.get('grant_type') === 'refresh_token') {
    const user = refreshTokens.get(body.refresh_token);
    if (!user) return jsonResponse({ code: 'invalid_grant', message: 'Invalid refresh token' }, 400);
    refreshTokens.delete(body.refresh_token);
    return jsonResponse(createSession(user));
  }

  if (path.endsWith('/auth/v1/user') && ['PATCH', 'PUT'].includes(options.method)) {
    const user = accessTokens.get(bearer);
    if (!user) return jsonResponse({ message: 'Invalid JWT' }, 401);
    const account = accounts.get(user.email);
    if (body.password) account.passwordHash = hashTestPassword(body.password);
    return jsonResponse(user);
  }

  if (path.endsWith('/auth/v1/user')) {
    const user = accessTokens.get(bearer);
    return user ? jsonResponse(user) : jsonResponse({ message: 'Invalid JWT' }, 401);
  }

  if (path.endsWith('/auth/v1/recover')) return jsonResponse({});

  if (path.endsWith('/auth/v1/logout')) {
    accessTokens.delete(bearer);
    return new Response(null, { status: 204 });
  }

  if (path.endsWith('/rest/v1/scans')) return jsonResponse([]);
  return jsonResponse({ message: 'Unexpected Supabase test request.' }, 404);
};

const { default: app } = await import('../app.js');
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
});

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  const body = response.status === 204 ? null : await response.json();
  return { status: response.status, body };
}

test('Supabase Auth registration, duplicate protection, login, refresh, reset, and logout', async () => {
  const credentials = {
    fullName: 'Adversa Tester',
    email: 'Tester@Example.com',
    password: 'StrongPass2026',
    confirmPassword: 'StrongPass2026',
    termsAccepted: true
  };
  const registration = await request('/auth/register', { method: 'POST', body: JSON.stringify(credentials) });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.email, 'tester@example.com');
  assert.equal(registration.body.user.fullName, 'Adversa Tester');
  assert.ok(registration.body.session.access_token);

  const duplicate = await request('/auth/register', { method: 'POST', body: JSON.stringify(credentials) });
  assert.equal(duplicate.status, 409);

  const incorrectPassword = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: credentials.email, password: 'WrongPassword2026' })
  });
  assert.equal(incorrectPassword.status, 401);
  assert.equal(incorrectPassword.body.error, 'Invalid email or password.');

  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: credentials.email, password: credentials.password })
  });
  assert.equal(login.status, 200);
  const authorization = token => ({ Authorization: `Bearer ${token}` });

  const currentSession = await request('/auth/session', {
    headers: authorization(login.body.session.access_token)
  });
  assert.equal(currentSession.status, 200);
  assert.equal(currentSession.body.user.id, registration.body.user.id);

  const protectedHistory = await request('/scan/history', {
    headers: authorization(login.body.session.access_token)
  });
  assert.equal(protectedHistory.status, 200);

  const refreshed = await request('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: login.body.session.refresh_token })
  });
  assert.equal(refreshed.status, 200, JSON.stringify(refreshed.body));
  assert.ok(refreshed.body.session.access_token);

  const resetRequest = await request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: credentials.email })
  });
  assert.equal(resetRequest.status, 200, JSON.stringify(resetRequest.body));
  assert.match(resetRequest.body.message, /if an account exists/i);

  const updatedPassword = await request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      access_token: refreshed.body.session.access_token,
      refresh_token: refreshed.body.session.refresh_token,
      password: 'NewStrongPass2026'
    })
  });
  assert.equal(updatedPassword.status, 200, JSON.stringify(updatedPassword.body));
  assert.equal(updatedPassword.body.user.id, registration.body.user.id);

  const logout = await request('/auth/logout', {
    method: 'POST',
    headers: authorization(updatedPassword.body.session.access_token)
  });
  assert.equal(logout.status, 204);
  const expiredSession = await request('/auth/session', {
    headers: authorization(updatedPassword.body.session.access_token)
  });
  assert.equal(expiredSession.status, 401);

  const newPasswordLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: credentials.email, password: 'NewStrongPass2026' })
  });
  assert.equal(newPasswordLogin.status, 200);
});
