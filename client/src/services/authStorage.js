const sessionKey = 'adversa-ai-auth-session';

export function readSession() {
  const local = window.localStorage.getItem(sessionKey);
  const session = local || window.sessionStorage.getItem(sessionKey);
  if (!session) return null;
  try {
    return JSON.parse(session);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    clearSession();
    return null;
  }
}

export function saveSession(session, rememberMe) {
  if (!session?.access_token || !session.refresh_token) {
    throw new Error('Supabase did not return a complete authentication session.');
  }
  clearSession();
  const storage = rememberMe ? window.localStorage : window.sessionStorage;
  storage.setItem(sessionKey, JSON.stringify(session));
}

export function replaceSession(session) {
  const remembered = Boolean(window.localStorage.getItem(sessionKey));
  saveSession(session, remembered);
}

export function clearSession() {
  window.localStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(sessionKey);
}
