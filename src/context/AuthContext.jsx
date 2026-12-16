
import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const bootAuth = async () => {
      const token = localStorage.getItem("novacare_token");

      if (!token) {
        if (!cancelled) setBooting(false);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");

        if (cancelled) return;

        setUser(data.user);
        localStorage.setItem(
          "novacare_user",
          JSON.stringify(data.user)
        );
      } catch (err) {
        if (cancelled) return;

        localStorage.removeItem("novacare_token");
        localStorage.removeItem("novacare_user");
        setUser(null);
      } finally {
        if (!cancelled) setBooting(false);
      }
    };

    bootAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  // LOGIN
  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", {
      email,
      password,
    });

    localStorage.setItem("novacare_token", data.token);
    localStorage.setItem("novacare_user", JSON.stringify(data.user));

    setUser(data.user);

    return data;
  };

  // REGISTER
  const register = async (userData) => {
    const { data } = await api.post("/auth/register", userData);

    // Doctors and nurses must wait for admin approval.
    if (data.requiresApproval) {
      return data;
    }

    // Patients can log in immediately.
    localStorage.setItem("novacare_token", data.token);
    localStorage.setItem("novacare_user", JSON.stringify(data.user));

    setUser(data.user);

    return data;
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("novacare_token");
    localStorage.removeItem("novacare_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, login, register, logout, booting }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
