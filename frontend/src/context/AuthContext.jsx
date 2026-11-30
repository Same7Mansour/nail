import { createContext, useEffect, useState } from "react";

const STORAGE_KEY = "nail-health-session";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : { token: "", user: null };
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }, [session]);

  const value = {
    token: session.token,
    user: session.user,
    isAuthenticated: Boolean(session.token && session.user),
    login: (nextSession) => setSession(nextSession),
    logout: () => setSession({ token: "", user: null }),
    updateUser: (user) => setSession((current) => ({ ...current, user })),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
