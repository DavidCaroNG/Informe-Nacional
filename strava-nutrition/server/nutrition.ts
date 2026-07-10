import { GoogleGenAI } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';
import {
  cacheNutritionPlan,
  getCachedNutritionPlan,
  getProfile,
  saveAlerts,
} from './db.js';
import { formatActivityForPrompt } from './strava.js';
import type { NutritionPlan, StravaActivity, UserProfile, WeeklyStats } from './types.js';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? '' });

function defaultProfile(weightFromStrava?: number): UserProfile {
  return {
    weightKg: weightFromStrava ?? 70,
    heightCm: 170,
    age: 30,
    sex: 'male',
    goal: 'performance',
    gymDaysPerWeek: 3,
    gymFocus: 'fuerza e hipertrofia',
    notes: '',
  };
}

function rowToProfile(row: NonNullable<ReturnType<typeof getProfile>>, stravaWeight?: number): UserProfile {
  return {
    weightKg: row.weight_kg || stravaWeight || 70,
    heightCm: row.height_cm,
    age: row.age,
    sex: row.sex as UserProfile['sex'],
    goal: row.goal as UserProfile['goal'],
    gymDaysPerWeek: row.gym_days_per_week,
    gymFocus: row.gym_focus,
    notes: row.notes,
  };
}

export async function generateNutritionPlan(
  athleteId: number,
  activities: StravaActivity[],
  weeklyStats: WeeklyStats,
  stravaWeight?: number,
  forceRefresh = false,
): Promise<NutritionPlan> {
  if (!forceRefresh) {
    const cached = getCachedNutritionPlan(athleteId);
    if (cached) return JSON.parse(cached) as NutritionPlan;
  }

  const profileRow = getProfile(athleteId);
  const profile = profileRow ? rowToProfile(profileRow, stravaWeight) : defaultProfile(stravaWeight);

  const activitySummary = activities.map(formatActivityForPrompt);
  const today = new Date().toISOString().split('T')[0];

  const prompt = `Eres un nutricionista deportivo experto. Analiza los datos de entrenamiento del atleta y genera un plan de nutrición personalizado en español.

PERFIL DEL ATLETA:
${JSON.stringify(profile, null, 2)}

ESTADÍSTICAS ÚLTIMOS 7 DÍAS:
${JSON.stringify(weeklyStats, null, 2)}

ACTIVIDADES RECIENTES (Strava):
${JSON.stringify(activitySummary, null, 2)}

INSTRUCCIONES:
1. Calcula calorías diarias orientativas según gasto por entrenamiento + metabolismo + objetivo.
2. Define macros en gramos (proteína, carbohidratos, grasas).
3. Sugiere 4-5 comidas con timing (pre/post entreno cuando aplique).
4. Genera 2-4 alertas útiles tipo coach (post-entreno, recuperación, hidratación, advertencia si parece que come poco).
5. Da 3 insights sobre su carga de entrenamiento vs nutrición probable.
6. Sé motivador pero honesto. Si la carga es alta y probablemente no come suficiente, dilo claro.
7. Considera que también entrena en gym ${profile.gymDaysPerWeek} días/semana enfocado en: ${profile.gymFocus}.

Responde SOLO con JSON válido con esta estructura exacta:
{
  "summary": "string",
  "dailyCalories": number,
  "macros": { "proteinG": number, "carbsG": number, "fatG": number },
  "hydrationLiters": number,
  "mealSuggestions": [{ "meal": "string", "description": "string", "timing": "string" }],
  "alerts": [{ "type": "post_workout|daily|recovery|warning", "title": "string", "message": "string" }],
  "trainingInsights": ["string"]
}`;

  if (!process.env.GEMINI_API_KEY) {
    const fallback = buildFallbackPlan(profile, weeklyStats, activities);
    cacheNutritionPlan(athleteId, JSON.stringify(fallback));
    saveAlerts(athleteId, fallback.alerts.map((a) => ({
      id: a.id,
      type: a.type,
      title: a.title,
      message: a.message,
      createdAt: a.createdAt,
    })));
    return fallback;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  const parsed = JSON.parse(response.text || '{}') as Omit<NutritionPlan, 'generatedAt' | 'alerts'> & {
    alerts: { type: NutritionPlan['alerts'][0]['type']; title: string; message: string }[];
  };

  const plan: NutritionPlan = {
    ...parsed,
    generatedAt: today,
    alerts: parsed.alerts.map((alert) => ({
      ...alert,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      read: false,
    })),
  };

  cacheNutritionPlan(athleteId, JSON.stringify(plan));
  saveAlerts(athleteId, plan.alerts.map((a) => ({
    id: a.id,
    type: a.type,
    title: a.title,
    message: a.message,
    createdAt: a.createdAt,
  })));

  return plan;
}

function buildFallbackPlan(
  profile: UserProfile,
  weeklyStats: WeeklyStats,
  activities: StravaActivity[],
): NutritionPlan {
  const baseCalories = profile.sex === 'female' ? 1800 : 2200;
  const trainingBonus = weeklyStats.estimatedCaloriesBurned / 7;
  const dailyCalories = Math.round(baseCalories + trainingBonus);
  const proteinG = Math.round(profile.weightKg * 2);
  const fatG = Math.round(profile.weightKg * 1);
  const carbsG = Math.round((dailyCalories - proteinG * 4 - fatG * 9) / 4);

  const lastActivity = activities[0];
  const alerts = [];

  if (weeklyStats.totalMovingTimeHours > 6) {
    alerts.push({
      id: uuidv4(),
      type: 'warning' as const,
      title: 'Alta carga de entrenamiento',
      message: `Llevas ${weeklyStats.totalMovingTimeHours}h esta semana. Asegúrate de comer ${dailyCalories} kcal/día mínimo y dormir 7-8h.`,
      createdAt: new Date().toISOString(),
      read: false,
    });
  }

  if (lastActivity) {
    alerts.push({
      id: uuidv4(),
      type: 'post_workout' as const,
      title: `Post-entreno: ${lastActivity.name}`,
      message: 'En la próxima 1-2h: 30-40g proteína + carbohidratos (arroz, plátano o avena) y 500ml agua.',
      createdAt: new Date().toISOString(),
      read: false,
    });
  }

  alerts.push({
    id: uuidv4(),
    type: 'daily' as const,
    title: 'Meta de hoy',
    message: `Objetivo: ${dailyCalories} kcal — ${proteinG}g proteína, ${carbsG}g carbos, ${fatG}g grasas.`,
    createdAt: new Date().toISOString(),
    read: false,
  });

  return {
    summary: `Plan basado en ${weeklyStats.totalActivities} actividades esta semana (${weeklyStats.totalDistanceKm} km, ${weeklyStats.totalMovingTimeHours}h). Ajustado para ${profile.goal}.`,
    dailyCalories,
    macros: { proteinG, carbsG, fatG },
    hydrationLiters: weeklyStats.totalMovingTimeHours > 4 ? 3 : 2.5,
    mealSuggestions: [
      { meal: 'Desayuno', description: 'Avena, plátano, yogur griego y nueces', timing: '7:00 - 8:00' },
      { meal: 'Almuerzo', description: 'Arroz, pollo/pescado, verduras y aceite de oliva', timing: '12:30 - 13:30' },
      { meal: 'Pre-entreno', description: 'Tostada con miel o plátano 1h antes', timing: 'Según horario de entreno' },
      { meal: 'Post-entreno', description: 'Batido proteína + fruta o comida con carbohidratos', timing: 'Dentro de 2h post-entreno' },
      { meal: 'Cena', description: 'Huevos o pescado, patata/quinoa y ensalada', timing: '19:30 - 20:30' },
    ],
    alerts,
    trainingInsights: [
      `Gasto estimado semanal: ~${weeklyStats.estimatedCaloriesBurned} kcal por actividades Strava.`,
      `Combinas cardio (${weeklyStats.activityBreakdown.map((a) => a.type).join(', ') || 'vario'}) con gym ${profile.gymDaysPerWeek}x/semana — necesitas carbohidratos suficientes.`,
      weeklyStats.totalMovingTimeHours > 5
        ? 'Tu volumen es alto. Si sientes fatiga, prioriza sueño y no recortes carbohidratos.'
        : 'Buen volumen. Mantén proteína alta para recuperar entre sesiones.',
    ],
    generatedAt: new Date().toISOString(),
  };
}
