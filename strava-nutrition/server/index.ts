import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import {
  getAlerts,
  getProfile,
  getSessionById,
  markAlertRead,
  upsertProfile,
  upsertSession,
} from './db.js';
import { generateNutritionPlan } from './nutrition.js';
import {
  computeWeeklyStats,
  exchangeCodeForTokens,
  fetchActivities,
  getStravaAuthUrl,
  getValidAccessToken,
} from './strava.js';
import type { UserProfile } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;
const isProd = process.env.NODE_ENV === 'production';

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

function requireSession(req: express.Request, res: express.Response, next: express.NextFunction) {
  const sessionId = req.headers['x-session-id'] as string | undefined;
  if (!sessionId) {
    res.status(401).json({ error: 'No autenticado. Conecta tu Strava primero.' });
    return;
  }
  const session = getSessionById(sessionId);
  if (!session) {
    res.status(401).json({ error: 'Sesión inválida. Vuelve a conectar Strava.' });
    return;
  }
  (req as express.Request & { session: NonNullable<ReturnType<typeof getSessionById>> }).session = session;
  next();
}

// --- Strava OAuth ---

app.get('/api/strava/connect', (_req, res) => {
  try {
    const state = uuidv4();
    const authUrl = getStravaAuthUrl(state);
    res.json({ authUrl, state });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.get('/api/strava/callback', async (req, res) => {
  const code = req.query.code as string | undefined;
  const error = req.query.error as string | undefined;

  if (error || !code) {
    res.redirect(`${process.env.APP_URL}/?error=${encodeURIComponent(error || 'auth_cancelled')}`);
    return;
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    const sessionId = uuidv4();
    upsertSession({
      id: sessionId,
      athleteId: tokens.athlete.id,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: tokens.expires_at,
      firstname: tokens.athlete.firstname,
      lastname: tokens.athlete.lastname,
      weight: tokens.athlete.weight,
    });

    if (tokens.athlete.weight) {
      upsertProfile(tokens.athlete.id, {
        weightKg: tokens.athlete.weight,
        heightCm: 170,
        age: 30,
        sex: 'male',
        goal: 'performance',
        gymDaysPerWeek: 3,
        gymFocus: 'fuerza e hipertrofia',
        notes: '',
      });
    }

    res.redirect(`${process.env.APP_URL}/?session=${sessionId}`);
  } catch (err) {
    res.redirect(`${process.env.APP_URL}/?error=${encodeURIComponent((err as Error).message)}`);
  }
});

// --- API ---

app.get('/api/me', requireSession, (req, res) => {
  const session = (req as express.Request & { session: NonNullable<ReturnType<typeof getSessionById>> }).session;
  const profile = getProfile(session.athlete_id);
  res.json({
    athleteId: session.athlete_id,
    name: `${session.athlete_firstname ?? ''} ${session.athlete_lastname ?? ''}`.trim(),
    weightFromStrava: session.athlete_weight,
    profile: profile
      ? {
          weightKg: profile.weight_kg,
          heightCm: profile.height_cm,
          age: profile.age,
          sex: profile.sex,
          goal: profile.goal,
          gymDaysPerWeek: profile.gym_days_per_week,
          gymFocus: profile.gym_focus,
          notes: profile.notes,
        }
      : null,
  });
});

app.put('/api/profile', requireSession, (req, res) => {
  const session = (req as express.Request & { session: NonNullable<ReturnType<typeof getSessionById>> }).session;
  const body = req.body as UserProfile;

  upsertProfile(session.athlete_id, {
    weightKg: body.weightKg,
    heightCm: body.heightCm,
    age: body.age,
    sex: body.sex,
    goal: body.goal,
    gymDaysPerWeek: body.gymDaysPerWeek,
    gymFocus: body.gymFocus,
    notes: body.notes ?? '',
  });

  res.json({ ok: true });
});

app.get('/api/activities', requireSession, async (req, res) => {
  try {
    const session = (req as express.Request & { session: NonNullable<ReturnType<typeof getSessionById>> }).session;
    const days = Number(req.query.days) || 7;
    const accessToken = await getValidAccessToken(session);
    const activities = await fetchActivities(accessToken, days);
    const profile = getProfile(session.athlete_id);
    const weight = profile?.weight_kg ?? session.athlete_weight ?? 70;
    const weeklyStats = computeWeeklyStats(activities, weight);

    res.json({ activities, weeklyStats });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.get('/api/nutrition', requireSession, async (req, res) => {
  try {
    const session = (req as express.Request & { session: NonNullable<ReturnType<typeof getSessionById>> }).session;
    const forceRefresh = req.query.refresh === 'true';
    const accessToken = await getValidAccessToken(session);
    const activities = await fetchActivities(accessToken, 7);
    const profile = getProfile(session.athlete_id);
    const weight = profile?.weight_kg ?? session.athlete_weight ?? 70;
    const weeklyStats = computeWeeklyStats(activities, weight);
    const plan = await generateNutritionPlan(
      session.athlete_id,
      activities,
      weeklyStats,
      session.athlete_weight ?? undefined,
      forceRefresh,
    );

    res.json({ plan, weeklyStats, activities: activities.slice(0, 10) });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.get('/api/alerts', requireSession, (req, res) => {
  const session = (req as express.Request & { session: NonNullable<ReturnType<typeof getSessionById>> }).session;
  const alerts = getAlerts(session.athlete_id).map((a) => ({
    ...a,
    read: Boolean(a.read),
  }));
  res.json({ alerts });
});

app.post('/api/alerts/:id/read', requireSession, (req, res) => {
  const session = (req as express.Request & { session: NonNullable<ReturnType<typeof getSessionById>> }).session;
  markAlertRead(req.params.id, session.athlete_id);
  res.json({ ok: true });
});

app.get('/api/health', (_req, res) => {
  const hasStrava = Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  res.json({
    ok: true,
    stravaConfigured: hasStrava,
    geminiConfigured: hasGemini,
    appUrl: process.env.APP_URL ?? 'not set',
  });
});

// Serve frontend in production
if (isProd) {
  const distPath = path.join(__dirname, '..', 'dist');
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Strava Nutrition Coach API en http://0.0.0.0:${PORT}`);
});
