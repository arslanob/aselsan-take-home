import { createContext, useContext, useMemo, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { attachAuth } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");

  const [user, setUser] = useState(() => {
    const t = localStorage.getItem("token");
    if (!t) return null;
    try {
      return jwtDecode(t);
    } catch {
      return null;
    }
  });

  // İlk yüklemede interceptor bağla
  useMemo(() => {
    attachAuth(token);
  }, [token]);

  const login = (newToken) => {
    setToken(newToken);
    localStorage.setItem("token", newToken);
    try {
      setUser(jwtDecode(newToken));
    } catch {
      setUser(null);
    }
  };

  const logout = () => {
    setToken("");
    setUser(null);
    localStorage.removeItem("token");
  };

  const value = { token, user, login, logout };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
