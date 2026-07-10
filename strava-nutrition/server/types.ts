export interface StravaTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: {
    id: number;
    firstname: string;
    lastname: string;
    weight?: number;
  };
}

export interface StravaActivity {
  id: number;
  name: string;
  type: string;
  sport_type: string;
  start_date: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  average_heartrate?: number;
  max_heartrate?: number;
  suffer_score?: number;
  calories?: number;
  kilojoules?: number;
}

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
  macros: {
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  hydrationLiters: number;
  mealSuggestions: {
    meal: string;
    description: string;
    timing: string;
  }[];
  alerts: NutritionAlert[];
  trainingInsights: string[];
  generatedAt: string;
}

export interface WeeklyStats {
  totalActivities: number;
  totalDistanceKm: number;
  totalMovingTimeHours: number;
  totalElevationM: number;
  estimatedCaloriesBurned: number;
  activityBreakdown: { type: string; count: number; hours: number }[];
}
