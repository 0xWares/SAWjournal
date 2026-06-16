import type {
  ApiResponse,
  PaginatedResponse,
  Trade,
  TradeFilters,
  DashboardSummary,
  EquityCurvePoint,
  PairPerformance,
  SessionPerformance,
  RDistribution,
  JournalEntry,
  JournalFilters,
  Strategy,
  Account,
  User,
} from "@/types";
import { useAuthStore } from "@/store/authStore";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((prom) => {
    if (error || !token) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

class ApiClient {
  private getStoredToken(): string | null {
    try {
      return useAuthStore.getState().accessToken ?? null;
    } catch {
      return null;
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE}${endpoint}`;

    const headers = new Headers({
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    });

    // Attach stored access token to avoid unnecessary 401s
    const token = this.getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const config: RequestInit = {
      ...options,
      credentials: "include",
      headers,
      signal: AbortSignal.timeout(8000),
    };

    try {
      let res = await fetch(url, config);

      // Handle 401 — attempt token refresh
      if (res.status === 401) {
        if (isRefreshing) {
          // Queue this request until refresh completes
          return new Promise<T>((resolve, reject) => {
            failedQueue.push({
              resolve: (token: string) => {
                const headers = new Headers(config.headers);
                headers.set("Authorization", `Bearer ${token}`);
                fetch(url, { ...config, headers })
                  .then((r) => r.json())
                  .then(resolve)
                  .catch(reject);
              },
              reject,
            });
          });
        }

        isRefreshing = true;

        try {
          const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
            method: "POST",
            credentials: "include",
          });

          if (!refreshRes.ok) {
            throw new Error("Refresh failed");
          }

          const refreshData = await refreshRes.json();
          const newToken = refreshData.data.accessToken;

          processQueue(null, newToken);
          isRefreshing = false;
          useAuthStore.getState().setAccessToken(newToken);

          // Retry original request with new token
          const headers = new Headers(config.headers);
          headers.set("Authorization", `Bearer ${newToken}`);
          res = await fetch(url, { ...config, headers });
        } catch (refreshError) {
          processQueue(refreshError, null);
          isRefreshing = false;
          // Token refresh failed — redirect to login
          if (typeof window !== "undefined") {
            window.location.href = "/auth/login";
          }
          throw refreshError;
        }
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const error = new Error(
          errorData.error || errorData.message || `Request failed with status ${res.status}`
        ) as Error & { status: number; errors?: Record<string, string[]> };
        error.status = res.status;
        error.errors = errorData.errors || errorData.details;
        throw error;
      }

      const data = await res.json();
      return data as T;
    } catch (error) {
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        throw new Error(
          "Unable to connect to the server. Please check your connection."
        );
      }
      throw error;
    }
  }

  // ─── Auth ───────────────────────────────────────────────────────

  auth = {
    register: (body: {
      email: string;
      password: string;
      fullName: string;
      timezone?: string;
      preferredCurrency?: string;
    }) =>
      this.request<ApiResponse<{ user: User; accessToken: string }>>(
        "/auth/register",
        { method: "POST", body: JSON.stringify(body) }
      ),

    login: (body: { email: string; password: string }) =>
      this.request<ApiResponse<{ user: User; accessToken: string }>>(
        "/auth/login",
        { method: "POST", body: JSON.stringify(body) }
      ),

    logout: () =>
      this.request<ApiResponse<null>>("/auth/logout", { method: "POST" }),

    refresh: () =>
      this.request<ApiResponse<{ accessToken: string }>>("/auth/refresh", {
        method: "POST",
      }),

    getMe: () => this.request<ApiResponse<User>>("/auth/me"),

    updateProfile: (body: Partial<User>) =>
      this.request<ApiResponse<User>>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(body),
      }),

    changePassword: (body: {
      currentPassword: string;
      newPassword: string;
    }) =>
      this.request<ApiResponse<null>>("/auth/change-password", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    deleteAccount: (body: { password: string }) =>
      this.request<ApiResponse<null>>("/auth/me", {
        method: "DELETE",
        body: JSON.stringify(body),
      }),
  };

  // ─── Trades ─────────────────────────────────────────────────────

  trades = {
    list: (filters?: TradeFilters) => {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== "") {
            if (Array.isArray(value)) {
              value.forEach((v) => params.append(key, v));
            } else {
              params.set(key, String(value));
            }
          }
        });
      }
      const qs = params.toString();
      return this.request<PaginatedResponse<Trade>>(
        `/trades${qs ? `?${qs}` : ""}`
      );
    },

    getById: (id: string) =>
      this.request<ApiResponse<Trade>>(`/trades/${id}`),

    create: (body: Partial<Trade>) =>
      this.request<ApiResponse<Trade>>("/trades", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    update: (id: string, body: Partial<Trade>) =>
      this.request<ApiResponse<Trade>>(`/trades/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),

    delete: (id: string) =>
      this.request<ApiResponse<null>>(`/trades/${id}`, { method: "DELETE" }),

    duplicate: (id: string) =>
      this.request<ApiResponse<Trade>>(`/trades/${id}/duplicate`, {
        method: "POST",
      }),

    toggleArchive: (id: string) =>
      this.request<ApiResponse<Trade>>(`/trades/${id}/archive`, {
        method: "PATCH",
      }),
  };

  // ─── Analytics ──────────────────────────────────────────────────

  analytics = {
    dashboard: (params?: { days?: number; accountId?: string }) => {
      const qs = new URLSearchParams();
      if (params?.days) qs.set("days", String(params.days));
      if (params?.accountId) qs.set("accountId", params.accountId);
      const query = qs.toString();
      return this.request<ApiResponse<DashboardSummary>>(
        `/analytics/dashboard${query ? `?${query}` : ""}`
      );
    },

    equityCurve: (params?: { days?: number; accountId?: string }) => {
      const qs = new URLSearchParams();
      if (params?.days) qs.set("days", String(params.days));
      if (params?.accountId) qs.set("accountId", params.accountId);
      const query = qs.toString();
      return this.request<ApiResponse<EquityCurvePoint[]>>(
        `/analytics/equity-curve${query ? `?${query}` : ""}`
      );
    },

    drawdown: (params?: { days?: number }) => {
      const query = params?.days ? `?days=${params.days}` : "";
      return this.request<ApiResponse<any>>(`/analytics/drawdown${query}`);
    },

    pairPerformance: () =>
      this.request<ApiResponse<PairPerformance[]>>(`/analytics/pairs`),

    sessionPerformance: () =>
      this.request<ApiResponse<SessionPerformance[]>>(`/analytics/sessions`),

    rDistribution: () =>
      this.request<ApiResponse<RDistribution[]>>(
        `/analytics/r-distribution`
      ),
  };

  // ─── Journal ────────────────────────────────────────────────────

  journal = {
    list: (filters?: JournalFilters) => {
      const params = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== "") {
            params.set(key, String(value));
          }
        });
      }
      const qs = params.toString();
      return this.request<PaginatedResponse<JournalEntry>>(
        `/journal${qs ? `?${qs}` : ""}`
      );
    },

    getById: (id: string) =>
      this.request<ApiResponse<JournalEntry>>(`/journal/${id}`),

    getByDate: (date: string) =>
      this.request<ApiResponse<JournalEntry>>(`/journal/date/${date}`),

    create: (body: Partial<JournalEntry>) =>
      this.request<ApiResponse<JournalEntry>>("/journal", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    update: (id: string, body: Partial<JournalEntry>) =>
      this.request<ApiResponse<JournalEntry>>(`/journal/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),

    delete: (id: string) =>
      this.request<ApiResponse<null>>(`/journal/${id}`, {
        method: "DELETE",
      }),
  };

  // ─── Strategies ─────────────────────────────────────────────────

  strategies = {
    list: () => this.request<ApiResponse<Strategy[]>>("/strategies"),

    getById: (id: string) =>
      this.request<ApiResponse<Strategy>>(`/strategies/${id}`),

    create: (body: Partial<Strategy>) =>
      this.request<ApiResponse<Strategy>>("/strategies", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    update: (id: string, body: Partial<Strategy>) =>
      this.request<ApiResponse<Strategy>>(`/strategies/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),

    delete: (id: string) =>
      this.request<ApiResponse<null>>(`/strategies/${id}`, {
        method: "DELETE",
      }),
  };

  // ─── Accounts ───────────────────────────────────────────────────

  accounts = {
    list: () => this.request<ApiResponse<Account[]>>("/accounts"),

    getById: (id: string) =>
      this.request<ApiResponse<Account>>(`/accounts/${id}`),

    create: (body: Partial<Account>) =>
      this.request<ApiResponse<Account>>("/accounts", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    update: (id: string, body: Partial<Account>) =>
      this.request<ApiResponse<Account>>(`/accounts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),

    delete: (id: string) =>
      this.request<ApiResponse<null>>(`/accounts/${id}`, {
        method: "DELETE",
      }),
  };
}

export const api = new ApiClient();
export default api;