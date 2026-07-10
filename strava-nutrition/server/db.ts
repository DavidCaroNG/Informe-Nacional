import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'strava-nutrition.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    athlete_id INTEGER NOT NULL UNIQUE,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    athlete_firstname TEXT,
    athlete_lastname TEXT,
    athlete_weight REAL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS profiles (
    athlete_id INTEGER PRIMARY KEY,
    weight_kg REAL NOT NULL DEFAULT 70,
    height_cm REAL NOT NULL DEFAULT 170,
    age INTEGER NOT NULL DEFAULT 30,
    sex TEXT NOT NULL DEFAULT 'male',
    goal TEXT NOT NULL DEFAULT 'performance',
    gym_days_per_week INTEGER NOT NULL DEFAULT 3,
    gym_focus TEXT NOT NULL DEFAULT 'fuerza e hipertrofia',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS nutrition_cache (
    athlete_id INTEGER PRIMARY KEY,
    plan_json TEXT NOT NULL,
    generated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    athlete_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0
  );
`);

export interface SessionRow {
  id: string;
  athlete_id: number;
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete_firstname: string | null;
  athlete_lastname: string | null;
  athlete_weight: number | null;
}

export function getSessionByAthleteId(athleteId: number): SessionRow | undefined {
  return db.prepare('SELECT * FROM sessions WHERE athlete_id = ?').get(athleteId) as SessionRow | undefined;
}

export function getSessionById(sessionId: string): SessionRow | undefined {
  return db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as SessionRow | undefined;
}

export function upsertSession(data: {
  id: string;
  athleteId: number;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  firstname?: string;
  lastname?: string;
  weight?: number;
}): void {
  db.prepare(`
    INSERT INTO sessions (id, athlete_id, access_token, refresh_token, expires_at, athlete_firstname, athlete_lastname, athlete_weight, updated_at)
    VALUES (@id, @athleteId, @accessToken, @refreshToken, @expiresAt, @firstname, @lastname, @weight, CURRENT_TIMESTAMP)
    ON CONFLICT(athlete_id) DO UPDATE SET
      access_token = excluded.access_token,
      refresh_token = excluded.refresh_token,
      expires_at = excluded.expires_at,
      athlete_firstname = excluded.athlete_firstname,
      athlete_lastname = excluded.athlete_lastname,
      athlete_weight = COALESCE(excluded.athlete_weight, sessions.athlete_weight),
      updated_at = CURRENT_TIMESTAMP
  `).run({
    id: data.id,
    athleteId: data.athleteId,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    expiresAt: data.expiresAt,
    firstname: data.firstname ?? null,
    lastname: data.lastname ?? null,
    weight: data.weight ?? null,
  });
}

export function getProfile(athleteId: number) {
  return db.prepare('SELECT * FROM profiles WHERE athlete_id = ?').get(athleteId) as {
    athlete_id: number;
    weight_kg: number;
    height_cm: number;
    age: number;
    sex: string;
    goal: string;
    gym_days_per_week: number;
    gym_focus: string;
    notes: string;
  } | undefined;
}

export function upsertProfile(athleteId: number, profile: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: string;
  goal: string;
  gymDaysPerWeek: number;
  gymFocus: string;
  notes: string;
}): void {
  db.prepare(`
    INSERT INTO profiles (athlete_id, weight_kg, height_cm, age, sex, goal, gym_days_per_week, gym_focus, notes, updated_at)
    VALUES (@athleteId, @weightKg, @heightCm, @age, @sex, @goal, @gymDaysPerWeek, @gymFocus, @notes, CURRENT_TIMESTAMP)
    ON CONFLICT(athlete_id) DO UPDATE SET
      weight_kg = excluded.weight_kg,
      height_cm = excluded.height_cm,
      age = excluded.age,
      sex = excluded.sex,
      goal = excluded.goal,
      gym_days_per_week = excluded.gym_days_per_week,
      gym_focus = excluded.gym_focus,
      notes = excluded.notes,
      updated_at = CURRENT_TIMESTAMP
  `).run({ athleteId, ...profile });
}

export function cacheNutritionPlan(athleteId: number, planJson: string): void {
  db.prepare(`
    INSERT INTO nutrition_cache (athlete_id, plan_json, generated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(athlete_id) DO UPDATE SET plan_json = excluded.plan_json, generated_at = CURRENT_TIMESTAMP
  `).run(athleteId, planJson);
}

export function getCachedNutritionPlan(athleteId: number, maxAgeHours = 6): string | null {
  const row = db.prepare(`
    SELECT plan_json, generated_at FROM nutrition_cache
    WHERE athlete_id = ? AND datetime(generated_at) > datetime('now', ?)
  `).get(athleteId, `-${maxAgeHours} hours`) as { plan_json: string } | undefined;
  return row?.plan_json ?? null;
}

export function saveAlerts(athleteId: number, alerts: { id: string; type: string; title: string; message: string; createdAt: string }[]): void {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO alerts (id, athlete_id, type, title, message, created_at, read)
    VALUES (@id, @athleteId, @type, @title, @message, @createdAt, 0)
  `);
  const tx = db.transaction((items) => {
    for (const alert of items) {
      insert.run({ ...alert, athleteId });
    }
  });
  tx(alerts);
}

export function getAlerts(athleteId: number, limit = 20) {
  return db.prepare(`
    SELECT id, type, title, message, created_at as createdAt, read
    FROM alerts WHERE athlete_id = ?
    ORDER BY created_at DESC LIMIT ?
  `).all(athleteId, limit) as { id: string; type: string; title: string; message: string; createdAt: string; read: number }[];
}

export function markAlertRead(alertId: string, athleteId: number): void {
  db.prepare('UPDATE alerts SET read = 1 WHERE id = ? AND athlete_id = ?').run(alertId, athleteId);
}

export default db;
