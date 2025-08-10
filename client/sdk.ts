
// Minimal typed SDK for your frontend
export type ApiError = { error: any };
export type ApiResult<T> = T | ApiError;

const base = "";

async function http<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(base + path, {
      headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
      ...init,
    });
    const data = await res.json();
    if (!res.ok) return { error: data?.error || res.statusText };
    return data as T;
  } catch (e: any) {
    return { error: e?.message || "Network error" };
  }
}

export const api = {
  ping: () => http<{ ok: boolean; message: string }>("/api/ping"),
  auth: {
    magicLink: (email: string) =>
      http<{ ok: true; data: any }>("/api/auth/magic-link", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
  },
  products: {
    list: (params?: { page?: number; pageSize?: number }) => {
      const q = new URLSearchParams();
      if (params?.page) q.set("page", String(params.page));
      if (params?.pageSize) q.set("pageSize", String(params.pageSize));
      const qs = q.toString() ? `?${q.toString()}` : "";
      return http<{ ok: true; page: number; pageSize: number; total: number; products: any[] }>(`/api/products${qs}`);
    },
    create: (input: { name: string; price: number; imageUrls?: string[] }) =>
      http<{ ok: true; product: any }>("/api/products", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  },
};

export const auth = {
  setToken(token: string) {
    (globalThis as any).__AUTH_TOKEN__ = token;
  },
  get headers() {
    const token = (globalThis as any).__AUTH_TOKEN__;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
};

async function authed<T>(path: string, init?: RequestInit) {
  return http<T>(path, { ...(init||{}), headers: { ...(init?.headers||{}), ...auth.headers } });
}

export const uploads = {
  presign: (key: string, contentType: string) =>
    authed<{ ok: true; url: string; method: string; headers: Record<string,string>; publicUrl: string | null }>(
      "/api/uploads/presign", { method: "POST", body: JSON.stringify({ key, contentType }) }
    ),
};


export const checkout = {
  createSession: (params: { lineItems: Array<{ price?: string; quantity?: number; amount?: number; currency?: string; name?: string }>; successUrl: string; cancelUrl: string; orderId?: string }) =>
    authed<{ ok: true; id: string; url: string }>("/api/checkout/create", { method: "POST", body: JSON.stringify(params) }),
};


export const crud = {
  list: (table: string, params?: { page?: number; pageSize?: number }) => {
    const q = new URLSearchParams();
    if (params?.page) q.set("page", String(params.page));
    if (params?.pageSize) q.set("pageSize", String(params.pageSize));
    const qs = q.toString() ? `?${q.toString()}` : "";
    return http<{ ok: true; page: number; pageSize: number; total: number; items: any[] }>(`/api/${table}${qs}`);
  },
  get: (table: string, id: string) =>
    http<{ ok: true; item: any }>(`/api/${table}/${id}`),
  create: (table: string, input: any) =>
    authed<{ ok: true; item: any }>(`/api/${table}`, { method: "POST", body: JSON.stringify(input) }),
  update: (table: string, id: string, input: any) =>
    authed<{ ok: true; item: any }>(`/api/${table}/${id}`, { method: "PUT", body: JSON.stringify(input) }),
  remove: (table: string, id: string) =>
    authed<{ ok: true }>(`/api/${table}/${id}`, { method: "DELETE" }),
};
