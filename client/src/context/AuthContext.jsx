import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('fmc_token'));

  useEffect(() => {
    if (!localStorage.getItem('fmc_token')) return;
    api.get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem('fmc_token'))
      .finally(() => setLoading(false));
  }, []);

  const handle = ({ token, user: u }) => {
    localStorage.setItem('fmc_token', token);
    setUser(u);
    return u;
  };

  const login = async (email, password) => handle((await api.post('/auth/login', { email, password })).data);
  const register = async (data) => handle((await api.post('/auth/register', data)).data);
  const logout = () => {
    localStorage.removeItem('fmc_token');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
