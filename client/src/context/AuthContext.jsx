import React, { createContext, useState, useEffect } from "react";
import { getProfile, switchMode as switchUserMode } from "../services/authService";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState(() => {
    try {
      const stored = localStorage.getItem("viewMode");
      return stored || undefined;
    } catch { return undefined; }
  });

  const getToken = () => localStorage.getItem("token") || sessionStorage.getItem("token");
  const getStorage = () => localStorage.getItem("token") ? localStorage : sessionStorage;

  useEffect(() => {
    const initAuth = async () => {
      const token = getToken();
      const storage = getStorage();
      const storedUser = storage.getItem("user");

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const res = await getProfile(token);
        if (res.success) {
          setUser(res.user);
          storage.setItem("user", JSON.stringify(res.user));
          const stored = localStorage.getItem("viewMode");
          if (!stored && res.user?.role === "supplier") {
            setViewMode("supplier");
            localStorage.setItem("viewMode", "supplier");
          } else if (stored) {
            setViewMode(stored);
          }
        } else {
          storage.removeItem("token");
          storage.removeItem("user");
          setUser(null);
        }
      } catch (_err) {
        if (storedUser) setUser(JSON.parse(storedUser));
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, []);

  const login = (userData, token, rememberMe = true) => {
    const storage = rememberMe ? localStorage : sessionStorage;
    if (token) storage.setItem("token", token);
    storage.setItem("user", JSON.stringify(userData));
    setUser(userData);
    const stored = localStorage.getItem("viewMode");
    if (!stored && userData?.role === "supplier") {
      setViewMode("supplier");
      localStorage.setItem("viewMode", "supplier");
    }
  };

  const clearAuth = () => {
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    localStorage.removeItem("viewMode");
  };

  const logout = () => {
    clearAuth();
  };

  const refreshUser = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await getProfile(token);
      if (res.success) {
        setUser(res.user);
        const storage = getStorage();
        storage.setItem("user", JSON.stringify(res.user));
      } else {
        clearAuth();
      }
    } catch (err) {
      console.error("Refresh User Error:", err);
    }
  };

  const switchMode = async (mode) => {
    const token = localStorage.getItem("token");
    const res = await switchUserMode(token, mode);
    if (res.success && res.user) {
      setUser(res.user);
    }
    return res;
  };

  const toggleViewMode = (forceMode) => {
    const current = forceMode || viewMode || (user?.role === 'supplier' ? 'supplier' : 'client');
    const next = current === 'supplier' ? 'client' : 'supplier';
    setViewMode(next);
    try { localStorage.setItem('viewMode', next); } catch (_e) { /* storage unavailable */ }
    return next;
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, loading, refreshUser, switchMode, viewMode, toggleViewMode }}>
      {children}
    </AuthContext.Provider>
  );
};
