// src/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from 'react';
import { api, getRefreshToken, onLogout, refreshAccessToken, setAccessToken, setRefreshToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [pengguna, setPengguna] = useState(null);
  const [memuat, setMemuat] = useState(true);

  function keluarLokal() {
    setAccessToken(null);
    setRefreshToken(null);
    setPengguna(null);
  }

  useEffect(() => {
    onLogout(keluarLokal);
    // Memulihkan sesi dari refresh token yang tersimpan.
    if (!getRefreshToken()) {
      setMemuat(false);
      return;
    }
    refreshAccessToken()
      .then(() => api('/api/auth/profil'))
      .then((res) => setPengguna(res.data))
      .catch(keluarLokal)
      .finally(() => setMemuat(false));
  }, []);

  async function login(email, password) {
    const res = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    setAccessToken(res.data.access_token);
    setRefreshToken(res.data.refresh_token);
    setPengguna({ ...res.data.pengguna, name: res.data.pengguna.nama });
  }

  async function logout() {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) await api('/api/auth/logout', { method: 'POST', body: { refresh_token: refreshToken } });
    } finally {
      keluarLokal();
    }
  }

  return (
    <AuthContext.Provider value={{ pengguna, memuat, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
