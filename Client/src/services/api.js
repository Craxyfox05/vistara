const API_BASE = '/api';

const AUTH_KEYS = {
  ACCESS: 'auth_access_token',
  REFRESH: 'auth_refresh_token',
  USER: 'auth_user',
};

function getAccessToken() {
  return localStorage.getItem(AUTH_KEYS.ACCESS);
}

function getRefreshToken() {
  return localStorage.getItem(AUTH_KEYS.REFRESH);
}

function setTokens(accessToken, refreshToken) {
  localStorage.setItem(AUTH_KEYS.ACCESS, accessToken);
  if (refreshToken) {
    localStorage.setItem(AUTH_KEYS.REFRESH, refreshToken);
  }
}

function clearAuth() {
  localStorage.removeItem(AUTH_KEYS.ACCESS);
  localStorage.removeItem(AUTH_KEYS.REFRESH);
  localStorage.removeItem(AUTH_KEYS.USER);
}

function storeUser(user) {
  localStorage.setItem(AUTH_KEYS.USER, JSON.stringify(user));
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEYS.USER));
  } catch {
    return null;
  }
}

let refreshPromise = null;

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;

    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        clearAuth();
        return null;
      }

      const body = await res.json();
      setTokens(body.data.accessToken, body.data.refreshToken);
      return body.data.accessToken;
    } catch {
      clearAuth();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request(endpoint, options = {}) {
  const { body, method = 'GET', noAuth = false } = options;

  const headers = { 'Content-Type': 'application/json' };

  if (!noAuth) {
    const token = getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  let res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && !noAuth) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers['Authorization'] = `Bearer ${newToken}`;
      res = await fetch(`${API_BASE}${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    } else {
      window.location.href = '/login';
      throw new Error('Session expired');
    }
  }

  const data = await res.json();

  if (!res.ok) {
    const err = new Error(data.message || 'Something went wrong');
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get: (endpoint, opts) => request(endpoint, { ...opts, method: 'GET' }),
  post: (endpoint, body, opts) => request(endpoint, { ...opts, method: 'POST', body }),
  patch: (endpoint, body, opts) => request(endpoint, { ...opts, method: 'PATCH', body }),
  delete: (endpoint, opts) => request(endpoint, { ...opts, method: 'DELETE' }),
};

export const auth = {
  login: async (email, password) => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email, password },
      noAuth: true,
    });
    const { user, accessToken, refreshToken } = res.data;
    setTokens(accessToken, refreshToken);
    storeUser(user);
    return res.data;
  },

  logout: async () => {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      clearAuth();
    }
  },

  getMe: async () => {
    const res = await request('/auth/me');
    storeUser(res.data.user);
    return res.data.user;
  },

  getUser: getStoredUser,
  isAuthenticated: () => !!getAccessToken(),
  clearAuth,
};
