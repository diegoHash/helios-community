const BASE = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? "/v1" : "http://localhost:4000/v1");
const SESSION = (import.meta.env.VITE_SESSION_URL as string | undefined)?.replace(/\/$/, "");
export const sharedSession = Boolean(SESSION);

// Access tokens exist only in this module's memory.
let accessToken: string | null = null;
let refreshInFlight: Promise<SessionResponse> | null = null;
let generation = 0;

type SessionResponse = { token: string; user: unknown };

async function sessionResult(response: Response, current: number): Promise<SessionResponse> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "SesiÃ³n expirada");
  }
  const data = await response.json() as SessionResponse;
  if (current !== generation || !data.token) throw new Error("SesiÃ³n cerrada");
  accessToken = data.token;
  if (!SESSION) return data;
  try {
    const user = await api<unknown>("/auth/me");
    if (current !== generation) throw new Error("SesiÃ³n cerrada");
    return { ...data, user };
  } catch (error) {
    accessToken = null;
    throw error;
  }
}

export async function loginSession(email: string, password: string): Promise<SessionResponse> {
  const current = generation;
  const response = await fetch(SESSION ? SESSION + "/login" : BASE + "/auth/login", {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(SESSION ? { username: email, password } : { email, password }),
  });
  return sessionResult(response, current);
}

export function refreshSession(): Promise<SessionResponse> {
  if (refreshInFlight) return refreshInFlight;
  const current = generation;
  const operation = (async () => {
    const response = await fetch(SESSION ? SESSION + "/refresh" : BASE + "/auth/refresh", {
      method: "POST", credentials: "include",
    });
    return sessionResult(response, current);
  })();
  refreshInFlight = operation;
  void operation.finally(() => {
    if (refreshInFlight === operation) refreshInFlight = null;
  }).catch(() => {});
  return operation;
}

export async function endSession() {
  generation++;
  accessToken = null;
  // Let an existing rotation finish before clearing its refresh cookie.
  await refreshInFlight?.catch(() => {});
  const response = await fetch(SESSION ? SESSION + "/logout" : BASE + "/auth/logout", {
    method: "POST", credentials: "include",
  });
  if (!response.ok) throw new Error("No fue posible cerrar la sesión en el servidor.");
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const send = () => {
    const headers = new Headers(options.headers);
    if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (accessToken && !headers.has("Authorization")) {
      headers.set("Authorization", "Bearer " + accessToken);
    }
    return fetch(BASE + path, { ...options, credentials: "include", headers });
  };
  let response = await send();
  if (response.status === 401 && accessToken && !path.startsWith("/auth/") &&
      !new Headers(options.headers).has("Authorization")) {
    await refreshSession();
    response = await send();
  }
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(body?.error ?? "No fue posible completar la solicitud");
  return body as T;
}
