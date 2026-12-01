import { io, Socket } from 'socket.io-client';
import type { ApiResponse, AuthSession, ModuleId, RoleId } from '../types/greenloop';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

let authToken = localStorage.getItem('greenloop_token') || '';

export function setAuthToken(token: string) {
  authToken = token;
  if (token) localStorage.setItem('greenloop_token', token);
  else localStorage.removeItem('greenloop_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

export const api = {
  auth: {
    login: (email: string, password?: string) =>
      request<AuthSession>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (payload: { name: string; email: string; phone: string; role: RoleId; zone: string }) =>
      request<AuthSession>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    requestOtp: (email: string) =>
      request<{ email: string; devOtp: string; expiresInSeconds: number }>('/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    verifyOtp: (email: string, otp: string) =>
      request<AuthSession>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      }),
    switchRole: (role: RoleId) =>
      request<AuthSession>('/auth/switch-role', {
        method: 'POST',
        body: JSON.stringify({ role }),
      }),
    me: () => request<Omit<AuthSession, 'token'>>('/auth/me'),
  },

  dashboard: {
    getOverview: () => request<any>('/dashboard'),
  },

  crud: {
    list: (endpoint: string, params: Record<string, string> = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== '' && v !== 'all'),
      ).toString();
      return request<any[]>(`${endpoint}${qs ? `?${qs}` : ''}`);
    },
    create: (endpoint: string, body: Record<string, unknown>) =>
      request<any>(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    update: (endpoint: string, id: string, body: Record<string, unknown>) =>
      request<any>(`${endpoint}/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (endpoint: string, id: string) =>
      request<any>(`${endpoint}/${id}`, { method: 'DELETE' }),
  },

  actions: {
    optimizeRoute: (id: string) => request<any>(`/routes/${id}/optimize`, { method: 'POST' }),
    classifyWaste: (payload: { itemName: string; description?: string; weightKg: number }) =>
      request<any>('/classification/classify', { method: 'POST', body: JSON.stringify(payload) }),
    listClassifications: () => request<any[]>('/classification'),
    sendBinTelemetry: (id: string, payload: { fillLevel: number; temperatureC?: number; batteryPct?: number }) =>
      request<any>(`/bins/${id}/telemetry`, { method: 'POST', body: JSON.stringify(payload) }),
    getRewards: () => request<any>('/rewards'),
    redeemReward: (rewardId: string) =>
      request<any>('/rewards/redeem', { method: 'POST', body: JSON.stringify({ rewardId }) }),
    orderMarketplace: (id: string, payload: { quantityKg: number; paymentMethod: string }) =>
      request<any>(`/marketplace/${id}/order`, { method: 'POST', body: JSON.stringify(payload) }),
    listNotifications: () => request<any[]>('/notifications'),
    markNotificationRead: (id: string) =>
      request<any>(`/notifications/${id}/read`, { method: 'PATCH' }),
    getAnalytics: (zone = 'all') => request<any>(`/analytics?zone=${encodeURIComponent(zone)}`),
    chatAssistant: (message: string, contextZone = 'All Zones') =>
      request<any>('/ai-assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message, contextZone }),
      }),
    listEducation: () => request<any[]>('/education'),
    completeEducation: (id: string, selectedIndex: number) =>
      request<any>(`/education/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ selectedIndex }),
      }),
    rsvpCampaign: (id: string) => request<any>(`/community/${id}/rsvp`, { method: 'POST' }),
    getSuperAdmin: () => request<any>('/super-admin'),
    updatePlatformConfig: (payload: Record<string, unknown>) =>
      request<any>('/super-admin/config', { method: 'PATCH', body: JSON.stringify(payload) }),
  },
};

export function createRealtimeSocket(): Socket {
  return io(SOCKET_URL || undefined, { transports: ['websocket', 'polling'] });
}

export const MODULE_ORDER: ModuleId[] = [
  'dashboard',
  'waste',
  'reporting',
  'collections',
  'routes',
  'recycling',
  'classification',
  'bins',
  'pollution',
  'carbon',
  'sustainability',
  'rewards',
  'marketplace',
  'organizations',
  'workers',
  'payments',
  'notifications',
  'analytics',
  'ai-assistant',
  'complaints',
  'education',
  'community',
  'users',
  'super-admin',
  'auth',
];
