import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authService from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getStoredUser());
  // While we confirm the saved token with the server, show nothing protected.
  const [checking, setChecking] = useState(() => !!authService.getStoredUser());

  useEffect(() => {
    if (!authService.getStoredUser()) return;
    authService
      .fetchMe()
      .then((fresh) => setUser(fresh))
      .catch(() => {
        authService.clearSession();
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authService.login(email, password);
    authService.saveSession(data);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    authService.clearSession();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, checking, login, logout }), [user, checking, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};

export const homePathFor = (role) => (role === "admin" ? "/admin" : role === "faculty" ? "/faculty" : "/student");
