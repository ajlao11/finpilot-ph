export type Tokens = { accessToken: string; refreshToken: string };
export type User = { id: string; email: string };
export class ApiError extends Error {
  constructor(publicStatus: number) {
    super("Request failed");
    this.status = publicStatus;
  }
  status: number;
}

export function createClient(base: string, cookies: boolean,
  persist: (value: Tokens | null) => Promise<void>, expired: () => void) {
  let tokens: Tokens | null = null;
  let owner = "";
  let refreshing: Promise<void> | undefined;
  let closed = false;
  async function request<T>(path: string, method = "GET", body?: unknown, auth = true): Promise<T> {
    if (closed) throw new ApiError(401);
    const headers: Record<string, string> = { "X-FinPilot": "1" };
    if (auth && owner) headers["X-FinPilot-User"] = owner;
    if (auth && tokens) headers.Authorization = "Bearer " + tokens.accessToken;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(base + "/api/" + path, {
      method, headers, credentials: cookies ? "include" : "omit",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new ApiError(response.status);
    const text = await response.text();
    if (text && !response.headers.get("content-type")?.includes("json"))
      throw new Error("Expected a JSON API response");
    return (text ? JSON.parse(text) : undefined) as T;
  }
  async function save(next: Tokens | null) {
    if (closed) return;
    tokens = next;
    await persist(next);
  }
  async function close() {
    closed = true;
    tokens = null;
    try { await persist(null); } finally { expired(); }
  }
  async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const current = tokens;
    try { return await request<T>(path, method, body); }
    catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401 || closed) throw e;
      try {
        if (!tokens) throw e;
        if (current === tokens) {
          refreshing ??= request<Tokens>("auth/refresh", "POST", { refreshToken: tokens.refreshToken }, false)
            .then(save).finally(() => { refreshing = undefined; });
          await refreshing;
        }
        return await request<T>(path, method, body);
      } catch (retry) {
        if (retry instanceof ApiError && retry.status === 401 && !closed) await close();
        throw retry;
      }
    }
  }
  return {
    api,
    endSession: close,
    publicPost: (path: string, body: unknown) => request("auth/" + path, "POST", body, false),
    async identify(restored?: Tokens) {
      if (restored) tokens = restored;
      const user = await api<User>("auth/me");
      owner = user.id;
      return user;
    },
    async login(email: string, password: string) {
      const result = await request<Tokens>("auth/login" + (cookies ? "?useCookies=true" : ""),
        "POST", { email, password }, false);
      if (!cookies) await save(result);
      return this.identify();
    },
    async logout() {
      await api("auth/logout-all", "POST");
      await close();
    }
  };
}
export type Client = ReturnType<typeof createClient>;
