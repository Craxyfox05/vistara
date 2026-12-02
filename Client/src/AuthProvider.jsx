import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AUTH_CHANGED_EVENT,
  clearSession,
  getAccessToken,
  getRefreshToken,
  getSessionUser,
  saveSession,
} from './authState';
import { getCurrentUser } from './apiService';
import { AuthContext } from './authContext';

const unauthenticatedState = {
  status: 'unauthenticated',
  user: null,
};

function AuthProvider({ children }) {
  const [state, setState] = useState(() => (
    getAccessToken() || getRefreshToken()
      ? { status: 'checking', user: getSessionUser() }
      : unauthenticatedState
  ));

  const setSession = useCallback((session = {}) => {
    saveSession(session);
    setState({
      status: 'authenticated',
      user: session.user || getSessionUser(),
    });
  }, []);

  const clearAuth = useCallback(() => {
    clearSession();
    setState(unauthenticatedState);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const validateSession = async () => {
      const hasCredentials = getAccessToken() || getRefreshToken();
      if (!hasCredentials) {
        if (!cancelled) {
          clearSession();
          setState(unauthenticatedState);
        }
        return;
      }

      if (!cancelled) {
        setState({ status: 'checking', user: getSessionUser() });
      }

      try {
        // /auth/me also exercises the shared refresh interceptor when the
        // access token has expired, so a valid session survives a page reload.
        const user = await getCurrentUser();
        if (cancelled) return;
        if (!user?.id || !user?.role) throw new Error('No authenticated user returned');

        saveSession({ user });
        setState({ status: 'authenticated', user });
      } catch {
        if (cancelled) return;
        clearSession();
        setState(unauthenticatedState);
      }
    };

    validateSession();

    const handleAuthChanged = () => {
      if (!getAccessToken() && !getRefreshToken()) {
        setState(unauthenticatedState);
      } else {
        validateSession();
      }
    };

    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, []);

  const value = useMemo(() => ({
    ...state,
    setSession,
    clearAuth,
  }), [state, setSession, clearAuth]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
