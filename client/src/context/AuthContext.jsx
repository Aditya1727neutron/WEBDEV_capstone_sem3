import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/clinicApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('clinicq_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('clinicq_token')));

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('clinicq_token');
    if (!token) {
      setUser(null);
      setDoctorProfile(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await authApi.getMe();
      const fetchedUser = res.data.data.user;
      setUser(fetchedUser);
      setDoctorProfile(res.data.data.doctorProfile || null);
      localStorage.setItem('clinicq_user', JSON.stringify(fetchedUser));
      return fetchedUser;
    } catch {
      localStorage.removeItem('clinicq_token');
      localStorage.removeItem('clinicq_user');
      setUser(null);
      setDoctorProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const { user: loggedUser, token } = res.data.data;
    localStorage.setItem('clinicq_token', token);
    localStorage.setItem('clinicq_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    await refreshUser();
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    const { user: registeredUser, token } = res.data.data;
    localStorage.setItem('clinicq_token', token);
    localStorage.setItem('clinicq_user', JSON.stringify(registeredUser));
    setUser(registeredUser);
    return registeredUser;
  };

  const logout = () => {
    localStorage.removeItem('clinicq_token');
    localStorage.removeItem('clinicq_user');
    setUser(null);
    setDoctorProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        doctorProfile,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
