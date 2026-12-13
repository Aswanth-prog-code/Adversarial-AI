import { supabase, supabaseUrl, createSupabaseAuthClient, getSupabaseAuthApiKey } from '../config/supabase.js';

const minimumPasswordLength = 10;

export function validateRegistration({ fullName, email, password, confirmPassword, termsAccepted }) {
  const name = typeof fullName === 'string' ? fullName.trim() : '';
  const normalizedEmail = normalizeEmail(email);
  validateEmail(normalizedEmail);
  if (name.length < 2 || name.length > 100) throw inputError('Full name must be between 2 and 100 characters.');
  validatePassword(password);
  if (password !== confirmPassword) throw inputError('Passwords do not match.');
  if (termsAccepted !== true) throw inputError('You must accept the Terms and Conditions.');
  return { fullName: name, email: normalizedEmail, password };
}

export async function registerUser({ fullName, email, password }) {
  const client = createSupabaseAuthClient();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, terms_accepted_at: new Date().toISOString() } }
  });
  if (error) throw mapAuthError(error, 'register');
  if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
    throw authError('An account with this email already exists.', 409);
  }
  return {
    user: mapUser(data.user),
    session: mapSession(data.session),
    confirmationRequired: !data.session
  };
}

export async function loginUser({ email, password }) {
  const client = createSupabaseAuthClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw mapAuthError(error, 'login');
  if (!data.session || !data.user) throw authError('Email verification is required before signing in.', 401);
  return { user: mapUser(data.user), session: mapSession(data.session) };
}

export async function refreshUserSession(refreshToken) {
  if (typeof refreshToken !== 'string' || refreshToken.length < 20 || refreshToken.length > 4096) {
    throw inputError('A valid refresh token is required.');
  }
  const client = createSupabaseAuthClient();
  const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session || !data.user) throw mapAuthError(error, 'refresh');
  return { user: mapUser(data.user), session: mapSession(data.session) };
}

export async function validateAccessToken(accessToken) {
  if (!supabase) {
    throw authError('Backend Supabase credentials are not configured.', 503);
  }
  const { data, error } = await supabase.auth.getUser(accessToken);
  if (error) {
    if (error.name === 'AuthRetryableFetchError') {
      throw authError('Supabase Auth is temporarily unavailable.', 503);
    }
    throw authError('Your session is invalid or has expired.', 401);
  }
  if (!data.user) throw authError('Your session is invalid or has expired.', 401);
  return mapUser(data.user);
}

export async function logoutUser(accessToken, refreshToken) {
  if (!accessToken) return;
  const apiKey = getSupabaseAuthApiKey();
  if (!supabaseUrl || !apiKey) {
    throw authError('Supabase Auth is not configured on the server.', 503);
  }
  let response;
  try {
    response = await fetch(`${supabaseUrl}/auth/v1/logout`, {
      method: 'POST',
      headers: { apikey: apiKey, Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(15000)
    });
  } catch {
    throw authError('Unable to reach Supabase Auth to end this session.', 502);
  }
  if (response.status === 401 && typeof refreshToken === 'string' && refreshToken.length >= 20 && refreshToken.length <= 4096) {
    const refreshed = await refreshUserSession(refreshToken);
    try {
      response = await fetch(`${supabaseUrl}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: apiKey, Authorization: `Bearer ${refreshed.session.access_token}` },
        signal: AbortSignal.timeout(15000)
      });
    } catch {
      throw authError('Unable to reach Supabase Auth to end this session.', 502);
    }
  }
  if (!response.ok && response.status !== 401) {
    throw authError('Supabase could not end this session.', 502);
  }
}

export async function sendPasswordReset(email) {
  const client = createSupabaseAuthClient();
  const redirectTo = `${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/reset-password`;
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw mapAuthError(error, 'reset');
}

export async function updatePassword({ accessToken, refreshToken, password }) {
  if (typeof accessToken !== 'string' || accessToken.length > 4096 ||
      typeof refreshToken !== 'string' || refreshToken.length > 4096) {
    throw inputError('A valid password-reset session is required.');
  }
  validatePassword(password);
  const client = createSupabaseAuthClient();
  const { data: sessionData, error: sessionError } = await client.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken
  });
  if (sessionError || !sessionData.session) throw authError('This password-reset link is invalid or has expired.', 401);
  const { data, error } = await client.auth.updateUser({ password });
  if (error) throw mapAuthError(error, 'reset');
  const { data: currentSession } = await client.auth.getSession();
  if (!currentSession.session || !data.user) throw authError('Password changed, but a new session could not be established.', 502);
  return { user: mapUser(data.user), session: mapSession(currentSession.session) };
}

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function validateEmail(email) {
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw inputError('Enter a valid email address.');
  }
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < minimumPasswordLength) {
    throw inputError(`Password must contain at least ${minimumPasswordLength} characters.`);
  }
  if (password.length > 128) throw inputError('Password cannot exceed 128 characters.');
}

function mapUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.user_metadata?.full_name || user.user_metadata?.name || ''
  };
}

function mapSession(session) {
  if (!session) return null;
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    token_type: session.token_type,
    expires_in: session.expires_in,
    expires_at: session.expires_at
  };
}

function mapAuthError(error, operation) {
  if (!error) return authError('Supabase Auth did not return a valid session.', 502);
  const description = `${error.code || ''} ${error.message || ''}`.toLowerCase();
  if (operation === 'register' && (description.includes('user_already_exists') ||
      description.includes('already registered') || description.includes('already exists'))) {
    return authError('An account with this email already exists.', 409);
  }
  if (operation === 'login' && (description.includes('invalid login credentials') ||
      description.includes('invalid_credentials') || error.status === 400 || error.status === 401)) {
    return authError('Invalid email or password.', 401);
  }
  if (error.status === 429) return authError('Too many authentication attempts. Try again shortly.', 429);
  if (operation === 'reset' && error.status === 422) {
    return authError('Password does not meet the configured requirements.', 400);
  }
  if (error.status >= 500 || error.name === 'AuthRetryableFetchError') {
    return authError('Supabase Auth is temporarily unavailable.', 503);
  }
  return authError('Supabase could not complete the authentication request.', 400);
}

function inputError(message) {
  return authError(message, 400);
}

function authError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}
