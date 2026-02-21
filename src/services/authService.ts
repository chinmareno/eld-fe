import { apiFetch } from "../lib/apiFetch";
import { clearAuthTokens, setAuthTokens } from "../lib/authStorage";
import type { LoginResponse, MeResponse } from "../types/auth";

const login = async (username: string, password: string) => {
  clearAuthTokens();
  const data = await apiFetch.post<LoginResponse>("/auth/login/", { username, password });
  if (data.access && data.refresh) {
    setAuthTokens(data.access, data.refresh);
  }
  return data;
};

const logout = async () => {
  try {
    await apiFetch.post<{ detail?: string }>("/auth/logout/");
  } finally {
    clearAuthTokens();
  }
};
const me = () => apiFetch.get<MeResponse>("/auth/me/");

const authService = {
  login,
  logout,
  me,
};

export { authService };
