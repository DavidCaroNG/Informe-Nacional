import type { SessionRow } from './db.js';
import { upsertSession } from './db.js';
import type { StravaActivity, StravaTokens, WeeklyStats } from './types.js';

const STRAVA_API = 'https://www.strava.com/api/v3';
const STRAVA_OAUTH = 'https://www.strava.com/oauth';

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

export function getStravaAuthUrl(state: string): string {
  const clientId = getEnv('STRAVA_CLIENT_ID');
  const redirectUri = `${getEnv('APP_URL')}/api/strava/callback`;
  const scope = 'read,activity:read_all,profile:read_all';
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    approval_prompt: 'auto',
    scope,
    state,
  });
  return `${STRAVA_OAUTH}/authorize?${params.toString()}`;
}

export async function exchangeCodeForTokens(code: string): Promise<StravaTokens> {
  const response = await fetch(`${STRAVA_OAUTH}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: getEnv('STRAVA_CLIENT_ID'),
      client_secret: getEnv('STRAVA_CLIENT_SECRET'),
      code,
      grant_type: 'authorization_code',
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Strava token exchange failed: ${text}`);
  }

  return response.json() as Promise<StravaTokens>;
}

export async function refreshAccessToken(refreshToken: string): Promise<StravaTokens> {
  const response = await fetch(`${STRAVA_OAUTH}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: getEnv('STRAVA_CLIENT_ID'),
      client_secret: getEnv('STRAVA_CLIENT_SECRET'),
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Strava token refresh failed: ${text}`);
  }

  return response.json() as Promise<StravaTokens>;
}

export async function getValidAccessToken(session: SessionRow): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (session.expires_at > now + 300) {
    return session.access_token;
  }

  const tokens = await refreshAccessToken(session.refresh_token);
  upsertSession({
    id: session.id,
    athleteId: session.athlete_id,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: tokens.expires_at,
    firstname: tokens.athlete.firstname,
    lastname: tokens.athlete.lastname,
    weight: tokens.athlete.weight,
  });

  return tokens.access_token;
}

export async function fetchActivities(accessToken: string, days = 7): Promise<StravaActivity[]> {
  const after = Math.floor((Date.now() - days * 24 * 60 * 60 * 1000) / 1000);
  const response = await fetch(
    `${STRAVA_API}/athlete/activities?after=${after}&per_page=50`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to fetch activities: ${text}`);
  }

  return response.json() as Promise<StravaActivity[]>;
}

function estimateCalories(activity: StravaActivity, weightKg = 70): number {
  if (activity.calories) return activity.calories;
  if (activity.kilojoules) return Math.round(activity.kilojoules / 4.184);

  const hours = activity.moving_time / 3600;
  const metByType: Record<string, number> = {
    Run: 9,
    Ride: 8,
    VirtualRide: 7,
    Swim: 8,
    WeightTraining: 5,
    Workout: 6,
    Walk: 4,
    Hike: 6,
    Yoga: 3,
    Crossfit: 8,
  };
  const met = metByType[activity.sport_type] ?? metByType[activity.type] ?? 6;
  return Math.round(met * weightKg * hours);
}

export function computeWeeklyStats(activities: StravaActivity[], weightKg = 70): WeeklyStats {
  const breakdown = new Map<string, { count: number; hours: number }>();

  let totalDistanceKm = 0;
  let totalMovingTimeHours = 0;
  let totalElevationM = 0;
  let estimatedCaloriesBurned = 0;

  for (const activity of activities) {
    totalDistanceKm += activity.distance / 1000;
    totalMovingTimeHours += activity.moving_time / 3600;
    totalElevationM += activity.total_elevation_gain;
    estimatedCaloriesBurned += estimateCalories(activity, weightKg);

    const type = activity.sport_type || activity.type;
    const current = breakdown.get(type) ?? { count: 0, hours: 0 };
    current.count += 1;
    current.hours += activity.moving_time / 3600;
    breakdown.set(type, current);
  }

  return {
    totalActivities: activities.length,
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
    totalMovingTimeHours: Math.round(totalMovingTimeHours * 10) / 10,
    totalElevationM: Math.round(totalElevationM),
    estimatedCaloriesBurned: Math.round(estimatedCaloriesBurned),
    activityBreakdown: Array.from(breakdown.entries()).map(([type, data]) => ({
      type,
      count: data.count,
      hours: Math.round(data.hours * 10) / 10,
    })),
  };
}

export function formatActivityForPrompt(activity: StravaActivity) {
  const hours = Math.floor(activity.moving_time / 3600);
  const mins = Math.floor((activity.moving_time % 3600) / 60);
  return {
    name: activity.name,
    type: activity.sport_type || activity.type,
    date: activity.start_date,
    distanceKm: Math.round((activity.distance / 1000) * 100) / 100,
    duration: `${hours}h ${mins}m`,
    elevationM: activity.total_elevation_gain,
    avgHr: activity.average_heartrate,
    sufferScore: activity.suffer_score,
    calories: estimateCalories(activity),
  };
}
