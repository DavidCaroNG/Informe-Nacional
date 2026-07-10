export interface UserProfile {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: 'male' | 'female' | 'other';
  goal: 'performance' | 'maintain' | 'lose_fat' | 'gain_muscle';
  gymDaysPerWeek: number;
  gymFocus: string;
  notes: string;
}

export interface StravaActivity {
  id: number;
  name: string;
  type: string;
  sport_type: string;
  start_date: string;
  distance: number;
  moving_time: number;
  total_elevation_gain: number;
  average_heartrate?: number;
  calories?: number;
}

export interface WeeklyStats {
  totalActivities: number;
  totalDistanceKm: number;
  totalMovingTimeHours: number;
  totalElevationM: number;
  estimatedCaloriesBurned: number;
  activityBreakdown: { type: string; count: number; hours: number }[];
}

export interface NutritionAlert {
  id: string;
  type: 'post_workout' | 'daily' | 'recovery' | 'warning';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface NutritionPlan {
  summary: string;
  dailyCalories: number;
  macros: { proteinG: number; carbsG: number; fatG: number };
  hydrationLiters: number;
  mealSuggestions: { meal: string; description: string; timing: string }[];
  alerts: NutritionAlert[];
  trainingInsights: string[];
  generatedAt: string;
}

export interface MeResponse {
  athleteId: number;
  name: string;
  weightFromStrava?: number;
  profile: UserProfile | null;
}
