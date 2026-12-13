import {
  loginUser,
  logoutUser,
  normalizeEmail,
  refreshUserSession,
  registerUser,
  sendPasswordReset,
  updatePassword,
  validateEmail,
  validatePassword,
  validateRegistration
} from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const credentials = validateRegistration(req.body || {});
    const result = await registerUser(credentials);
    res.status(result.confirmationRequired ? 202 : 201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw inputError('Request body must be a JSON object.');
    }
    const email = normalizeEmail(req.body.email);
    validateEmail(email);
    if (typeof req.body.password !== 'string' || !req.body.password || req.body.password.length > 128) {
      throw inputError('Enter your password.');
    }
    res.json(await loginUser({ email, password: req.body.password }));
  } catch (error) {
    next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw inputError('Request body must be a JSON object.');
    }
    res.json(await refreshUserSession(req.body.refresh_token));
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const token = readBearerToken(req.get('authorization'));
    await logoutUser(token, req.body?.refresh_token);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw inputError('Request body must be a JSON object.');
    }
    const email = normalizeEmail(req.body.email);
    validateEmail(email);
    await sendPasswordReset(email);
    res.json({ message: 'If an account exists for that email, a password reset link has been sent.' });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw inputError('Request body must be a JSON object.');
    }
    validatePassword(req.body.password);
    res.json(await updatePassword({
      accessToken: req.body.access_token,
      refreshToken: req.body.refresh_token,
      password: req.body.password
    }));
  } catch (error) {
    next(error);
  }
}

export function currentSession(req, res) {
  res.json({ user: req.user });
}

function readBearerToken(header) {
  const match = typeof header === 'string' ? header.match(/^Bearer\s+([^\s]+)$/i) : null;
  return match?.[1] || '';
}

function inputError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}
