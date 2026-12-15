import { useState } from "react";
import type { ReactNode } from "react";

import { AuthContext } from "./authContext";
import type { AuthContextType } from "./authContext";

import type { User } from "../types/user";

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(() => {
    return sessionStorage.getItem("token");
  });

  const [user, setUser] = useState<User | null>(() => {
    const storedUser = sessionStorage.getItem("user");

    if (!storedUser) return null;

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      sessionStorage.removeItem("user");
      return null;
    }
  });

  function login(userData: User, jwtToken: string) {
    setUser(userData);
    setToken(jwtToken);

    sessionStorage.setItem("user", JSON.stringify(userData));
    sessionStorage.setItem("token", jwtToken);
  }

  function logout() {
    setUser(null);
    setToken(null);

    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
  }

  const value: AuthContextType = {
    user,
    token,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}