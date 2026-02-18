import { apiFetch } from "../lib/apiFetch";
import type { LoginResponse } from "../types/auth";

const login = (username: string, password: string) =>
  apiFetch.post<LoginResponse>("/auth/login/", { username, password });

const logout = () => apiFetch.post<{ detail?: string }>("/auth/logout/");

const authService = {
  login,
  logout,
};

export { authService };
