import { apiFetch } from "../lib/apiFetch";
import type { LoginResponse, MeResponse } from "../types/auth";

const login = (username: string, password: string) =>
  apiFetch.post<LoginResponse>("/auth/login/", { username, password });

const logout = () => apiFetch.post<{ detail?: string }>("/auth/logout/");
const me = () => apiFetch.get<MeResponse>("/auth/me/");

const authService = {
  login,
  logout,
  me,
};

export { authService };
