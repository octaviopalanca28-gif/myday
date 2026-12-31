import type {
  AdminOverviewResponse,
  AppConfig,
  AuthResponse,
  UserDataBundle,
  UserProfile,
  UserRole,
  SuggestedActivity,
  VisualProfile,
} from '../types';

export interface ApiError extends Error {
  status?: number;
}

async function request<T>(url: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = {};
  }
  if (!res.ok) {
    const err = new Error(String(json.error || `Erro HTTP ${res.status}`)) as ApiError;
    err.status = res.status;
    throw err;
  }
  return json as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string; roleTitle?: string; visualProfile?: VisualProfile }) {
    return request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  },
  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
  },
  me(token: string) {
    return request<{ user: UserProfile; data: UserDataBundle }>('/api/auth/me', {}, token);
  },
  updateProfile(token: string, patch: Partial<UserProfile>) {
    return request<{ user: UserProfile }>('/api/auth/profile', { method: 'PUT', body: JSON.stringify(patch) }, token);
  },
  logout(token: string) {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token);
  },
  deleteAccount(token: string) {
    return request<{ ok: boolean }>('/api/auth/account', { method: 'DELETE' }, token);
  },
  saveCollection<K extends keyof UserDataBundle>(token: string, collection: K, items: UserDataBundle[K]) {
    return request<{ ok: boolean; count: number }>(
      `/api/data/${collection}`,
      { method: 'PUT', body: JSON.stringify({ items }) },
      token
    );
  },
  importData(token: string, data: Partial<UserDataBundle>) {
    return request<{ ok: boolean; data: UserDataBundle }>(
      '/api/data/import',
      { method: 'POST', body: JSON.stringify({ data }) },
      token
    );
  },
  searchBooks(token: string, query: string) {
    return request<{
      results: Array<{
        externalKey: string;
        title: string;
        author: string;
        coverUrl: string;
        totalPages: number;
        year: number | null;
        description: string;
      }>;
    }>(`/api/books/search?q=${encodeURIComponent(query)}`, {}, token);
  },
  fetchYouTubeMeta(token: string, url: string) {
    return request<{
      videoId: string;
      url: string;
      title: string;
      channel: string;
      thumbnailUrl: string;
    }>(`/api/youtube/metadata?url=${encodeURIComponent(url)}`, {}, token);
  },
  askAssistant(
    token: string,
    payload: {
      prompt: string;
      todayDate: string;
      currentTime: string;
      contextSummary: {
        activities: unknown[];
        goals: unknown[];
        habits: unknown[];
        books: unknown[];
        wakeTime?: string;
        sleepTime?: string;
      };
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    }
  ) {
    return request<{ reply: string; suggestions: SuggestedActivity[] }>(
      '/api/assistant',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },
  getAppConfig() {
    return request<AppConfig>('/api/app-config');
  },
  getAdminOverview(token: string) {
    return request<AdminOverviewResponse>('/api/admin/overview', {}, token);
  },
  updateUserStatus(token: string, userId: string, suspended: boolean) {
    return request<{ ok: boolean; user: UserProfile }>(
      `/api/admin/users/${encodeURIComponent(userId)}/status`,
      { method: 'PUT', body: JSON.stringify({ suspended }) },
      token
    );
  },
  updateUserRole(token: string, userId: string, role: UserRole) {
    return request<{ ok: boolean; user: UserProfile }>(
      `/api/admin/users/${encodeURIComponent(userId)}/role`,
      { method: 'PUT', body: JSON.stringify({ role }) },
      token
    );
  },
  deleteUserAdmin(token: string, userId: string) {
    return request<{ ok: boolean }>(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
      token
    );
  },
  updateAppConfig(token: string, patch: Partial<AppConfig>) {
    return request<{ ok: boolean; appConfig: AppConfig }>(
      '/api/admin/config',
      { method: 'PUT', body: JSON.stringify(patch) },
      token
    );
  },
};
