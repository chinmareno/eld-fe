import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
} from "./authStorage";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type ApiFetchOptions = {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);
const DEFAULT_ERROR_MESSAGE = "Request failed.";
const AUTH_LOGIN_PATH = "/auth/login/";
const AUTH_REFRESH_PATH = "/auth/refresh/";

let refreshInFlight: Promise<string | null> | null = null;

const getDefaultApiBaseUrl = () =>
  `${window.location.protocol}//${window.location.hostname}:8000/api`;

const getErrorMessage = (data: unknown) => {
  if (typeof data !== "object" || data === null || !("detail" in data)) {
    return DEFAULT_ERROR_MESSAGE;
  }

  const detail = (data as { detail?: unknown }).detail;
  return typeof detail === "string" ? detail : DEFAULT_ERROR_MESSAGE;
};

const getApiBaseUrl = () => {
  const defaultBaseUrl = getDefaultApiBaseUrl();
  const envBaseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!envBaseUrl) {
    return defaultBaseUrl;
  }

  try {
    const parsed = new URL(envBaseUrl);
    const browserHost = window.location.hostname;
    const envHost = parsed.hostname;

    // In local dev, keep API host aligned with the current browser host.
    if (LOCAL_HOSTS.has(browserHost) && LOCAL_HOSTS.has(envHost) && browserHost !== envHost) {
      parsed.hostname = browserHost;
      return parsed.toString().replace(/\/$/, "");
    }

    return envBaseUrl;
  } catch {
    return defaultBaseUrl;
  }
};

const API_BASE_URL = getApiBaseUrl();

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseJsonSafely = async (response: Response) => {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }
  return response.json();
};

const shouldAttachAuthHeader = (path: string) =>
  !path.startsWith(AUTH_LOGIN_PATH) && !path.startsWith(AUTH_REFRESH_PATH);

const withAuthHeader = (headers: Record<string, string>, path: string) => {
  if (!shouldAttachAuthHeader(path)) {
    return headers;
  }

  const accessToken = getAccessToken();
  if (!accessToken) {
    return headers;
  }

  return {
    ...headers,
    Authorization: `Bearer ${accessToken}`,
  };
};

const refreshAccessToken = async () => {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      return null;
    }

    try {
      const response = await fetch(`${API_BASE_URL}${AUTH_REFRESH_PATH}`, {
        method: "POST",
        credentials: "omit",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      const data = await parseJsonSafely(response);
      if (!response.ok || !isPlainObject(data) || typeof data.access !== "string") {
        clearAuthTokens();
        return null;
      }

      setAccessToken(data.access);
      return data.access;
    } catch {
      clearAuthTokens();
      return null;
    }
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
};

const request = async <T>(
  path: string,
  options: ApiFetchOptions = {},
  allowTokenRefresh = true,
): Promise<T> => {
  const { method = "GET", body, headers = {}, signal } = options;

  const requestHeaders = withAuthHeader(
    {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    path,
  );

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "omit",
    signal,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await parseJsonSafely(response);
  if (!response.ok) {
    if (
      allowTokenRefresh &&
      response.status === 401 &&
      shouldAttachAuthHeader(path)
    ) {
      const refreshedAccessToken = await refreshAccessToken();
      if (refreshedAccessToken) {
        return request<T>(path, options, false);
      }
    }

    throw new ApiError(getErrorMessage(data), response.status, data);
  }

  return data as T;
};

const apiFetch = {
  request,
  get: <T>(path: string, headers?: Record<string, string>, signal?: AbortSignal) =>
    request<T>(path, { method: "GET", headers, signal }),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) =>
    request<T>(path, { method: "POST", body, headers }),
};

export { ApiError, apiFetch };
