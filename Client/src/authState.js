export const ACCESS_TOKEN_KEY = 'access_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';
export const USER_KEY = 'user';
export const AUTH_CHANGED_EVENT = 'vistara:auth-changed';

const hasWindow = typeof window !== 'undefined';
const hasSessionStorage = () => hasWindow && typeof window.sessionStorage !== 'undefined';

export const getAccessToken = () => {
  if (!hasSessionStorage()) return '';
  return window.sessionStorage.getItem(ACCESS_TOKEN_KEY) || '';
};

export const getRefreshToken = () => {
  if (!hasSessionStorage()) return '';
  return window.sessionStorage.getItem(REFRESH_TOKEN_KEY) || '';
};

export const getSessionUser = () => {
  if (!hasSessionStorage()) return null;
  try {
    const value = window.sessionStorage.getItem(USER_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

export const saveSession = ({ accessToken, refreshToken, user } = {}) => {
  if (!hasSessionStorage()) return;

  if (accessToken) {
    window.sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  }
  if (refreshToken) {
    window.sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
  if (user !== undefined) {
    if (user) {
      window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(USER_KEY);
    }
  }
};

export const clearSession = () => {
  if (!hasSessionStorage()) return;
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
};

/**
 * The application has one public entry point: `/`.
 * Never send the browser to `/login`; a real document request to that path
 * can be rejected by the hosting provider before React gets a chance to run.
 */
export const redirectToHome = () => {
  if (!hasWindow) return;

  if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
    window.location.replace('/');
    return;
  }

  // At `/`, reload would not help the router observe a cleared session.
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
};
