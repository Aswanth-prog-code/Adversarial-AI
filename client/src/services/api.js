import axios from 'axios';
import { clearSession, readSession, replaceSession } from './authStorage.js';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 150000,
  headers: { 'Content-Type': 'application/json' }
});

let refreshRequest;

api.interceptors.request.use(config => {
  const session = readSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

api.interceptors.response.use(response => response, async error => {
  const request = error.config;
  const authEndpoint = request?.url?.includes('/auth/');
  if (error.response?.status !== 401 || !request || request.__authRetried || authEndpoint) {
    return Promise.reject(error);
  }

  const stored = readSession();
  if (!stored?.refresh_token) {
    clearSession();
    window.dispatchEvent(new Event('adversa:unauthorized'));
    return Promise.reject(error);
  }

  request.__authRetried = true;
  try {
    if (!refreshRequest) {
      refreshRequest = axios.post(`${api.defaults.baseURL}/auth/refresh`, {
        refresh_token: stored.refresh_token
      }, { timeout: 30000 }).then(({ data }) => data.session)
        .finally(() => { refreshRequest = null; });
    }
    const refreshed = await refreshRequest;
    if (readSession()?.refresh_token !== stored.refresh_token) {
      return Promise.reject(error);
    }
    replaceSession(refreshed);
    request.headers.Authorization = `Bearer ${refreshed.access_token}`;
    return api(request);
  } catch (refreshError) {
    if ([400, 401].includes(refreshError.response?.status)) {
      clearSession();
      window.dispatchEvent(new Event('adversa:unauthorized'));
    }
    return Promise.reject(refreshError);
  }
});

export function getErrorMessage(error) {
  return error.response?.data?.error || error.message || 'Something went wrong.';
}

export default api;
