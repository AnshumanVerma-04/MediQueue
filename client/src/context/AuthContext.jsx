import { createContext, useContext, useEffect, useState } from 'react';
import {
  changePasswordRequest,
  fetchCurrentUserRequest,
  loginRequest,
  logoutRequest,
  registerPatientRequest,
} from '../services/authService';

const AuthContext = createContext(null);

function normalizeUser(rawUser, token = null) {
  if (!rawUser) return null;
  const initials = (rawUser.name || 'MQ')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0]?.toUpperCase())
    .slice(0, 2)
    .join('');

  const mrn = rawUser.patientProfile?.mrn || rawUser.mrn;
  const department = rawUser.doctorProfile?.department?.name || rawUser.department;
  const room = rawUser.doctorProfile?.roomNumber || rawUser.room;

  let subtitle = rawUser.subtitle;
  if (!subtitle) {
    if (rawUser.role === 'patient') subtitle = mrn ? `Patient · ${mrn}` : 'Patient Portal';
    else if (rawUser.role === 'doctor') subtitle = department ? `${department} · ${room || ''}` : 'Physician';
    else if (rawUser.role === 'receptionist') subtitle = 'Front Desk Coordinator';
    else if (rawUser.role === 'admin') subtitle = 'Hospital Administrator';
  }

  return {
    ...rawUser,
    id: rawUser._id || rawUser.id,
    mrn,
    department,
    room,
    avatarInitials: rawUser.avatarInitials || initials || 'MQ',
    subtitle,
    ...(token ? { token } : {}),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('mediqueue_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);

  const persistUser = (nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem('mediqueue_user', JSON.stringify(nextUser));
    } else {
      localStorage.removeItem('mediqueue_user');
    }
  };

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const savedRaw = localStorage.getItem('mediqueue_user');
      if (!savedRaw) {
        if (active) setAuthLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(savedRaw);
        const data = await fetchCurrentUserRequest();
        if (active && data?.user) {
          persistUser(normalizeUser(data.user, parsed.token));
        }
      } catch {
        if (active) persistUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const login = async ({ email, password, role }) => {
    const data = await loginRequest({ email, password, role });
    const authenticatedUser = normalizeUser(data.user, data.token);
    persistUser(authenticatedUser);
    return authenticatedUser;
  };

  const registerPatient = async (payload) => {
    const data = await registerPatientRequest(payload);
    const newUser = normalizeUser(data.user, data.token);
    persistUser(newUser);
    return newUser;
  };

  const refreshCurrentUser = async () => {
    const data = await fetchCurrentUserRequest();
    const updated = normalizeUser(data.user, user?.token);
    persistUser(updated);
    return updated;
  };

  const changePassword = async (payload) => {
    const data = await changePasswordRequest(payload);
    if (data?.token && user) {
      persistUser({ ...user, token: data.token });
    }
    return data;
  };

  const logout = async () => {
    try {
      if (user) {
        await logoutRequest();
      }
    } catch {
      // Clear local session even if server is unreachable
    } finally {
      persistUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        login,
        registerPatient,
        refreshCurrentUser,
        changePassword,
        logout,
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
