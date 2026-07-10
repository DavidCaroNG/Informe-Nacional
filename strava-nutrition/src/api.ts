import type { MeResponse, NutritionAlert, NutritionPlan, StravaActivity, UserProfile, WeeklyStats } from './types';

const SESSION_KEY = 'strava_nutrition_session';

export function getSessionId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function setSessionId(id: string): void {
  localStorage.setItem(SESSION_KEY, id);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const sessionId = getSessionId();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (sessionId) headers['x-session-id'] = sessionId;

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Error de API');
  }
  return res.json() as Promise<T>;
}

export async function connectStrava(): Promise<void> {
  const { authUrl } = await apiFetch<{ authUrl: string }>('/api/strava/connect');
  window.location.href = authUrl;
}

export async function getMe() {
  return apiFetch<MeResponse>('/api/me');
}

export async function saveProfile(profile: UserProfile) {
  return apiFetch('/api/profile', { method: 'PUT', body: JSON.stringify(profile) });
}

export async function getNutrition(refresh = false) {
  return apiFetch<{
    plan: NutritionPlan;
    weeklyStats: WeeklyStats;
    activities: StravaActivity[];
  }>(`/api/nutrition${refresh ? '?refresh=true' : ''}`);
}

export async function getAlerts() {
  return apiFetch<{ alerts: NutritionAlert[] }>('/api/alerts');
}

export async function markAlertRead(id: string) {
  return apiFetch(`/api/alerts/${id}/read`, { method: 'POST' });
}

export async function getHealth() {
  return apiFetch<{ ok: boolean; stravaConfigured: boolean; geminiConfigured: boolean }>('/api/health');
}
