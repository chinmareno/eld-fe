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

    // In local dev, force API host to match the browser host so auth cookies persist across reloads.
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

const parseJsonSafely = async (response: Response) => {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }
  return response.json();
};

const request = async <T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> => {
  const { method = "GET", body, headers = {}, signal } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "include",
    signal,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await parseJsonSafely(response);
  if (!response.ok) {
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
