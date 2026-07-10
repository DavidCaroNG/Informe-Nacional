import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Apple,
  Bell,
  ChevronRight,
  Droplets,
  Flame,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  Settings,
  User,
  Zap,
} from 'lucide-react';
import {
  clearSession,
  connectStrava,
  getAlerts,
  getHealth,
  getMe,
  getNutrition,
  getSessionId,
  markAlertRead,
  saveProfile,
  setSessionId,
} from './api';
import type { NutritionAlert, NutritionPlan, StravaActivity, UserProfile, WeeklyStats } from './types';

type Tab = 'home' | 'nutrition' | 'alerts' | 'profile';

const DEFAULT_PROFILE: UserProfile = {
  weightKg: 70,
  heightCm: 170,
  age: 30,
  sex: 'male',
  goal: 'performance',
  gymDaysPerWeek: 3,
  gymFocus: 'fuerza e hipertrofia',
  notes: '',
};

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m} min`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
}

const alertColors: Record<NutritionAlert['type'], string> = {
  post_workout: 'border-orange-500/50 bg-orange-500/10',
  daily: 'border-sky-500/50 bg-sky-500/10',
  recovery: 'border-emerald-500/50 bg-emerald-500/10',
  warning: 'border-amber-500/50 bg-amber-500/10',
};

export default function App() {
  const [sessionId, setSession] = useState<string | null>(getSessionId());
  const [tab, setTab] = useState<Tab>('home');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [activities, setActivities] = useState<StravaActivity[]>([]);
  const [plan, setPlan] = useState<NutritionPlan | null>(null);
  const [alerts, setAlerts] = useState<NutritionAlert[]>([]);
  const [health, setHealth] = useState<{ stravaConfigured: boolean; geminiConfigured: boolean } | null>(null);

  // OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = params.get('session');
    const err = params.get('error');
    if (session) {
      setSessionId(session);
      setSession(session);
      window.history.replaceState({}, '', window.location.pathname);
    }
    if (err) {
      setError(decodeURIComponent(err));
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const loadData = useCallback(async (forceRefresh = false) => {
    if (!getSessionId()) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [me, nutrition, alertsData] = await Promise.all([
        getMe(),
        getNutrition(forceRefresh),
        getAlerts(),
      ]);
      setName(me.name);
      if (me.profile) setProfile(me.profile);
      else if (me.weightFromStrava) setProfile((p) => ({ ...p, weightKg: me.weightFromStrava! }));
      setWeeklyStats(nutrition.weeklyStats);
      setActivities(nutrition.activities);
      setPlan(nutrition.plan);
      setAlerts(alertsData.alerts);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    getHealth().then(setHealth).catch(() => null);
    loadData();
  }, [loadData, sessionId]);

  const handleConnect = async () => {
    try {
      setError(null);
      await connectStrava();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadData(true);
  };

  const handleSaveProfile = async () => {
    try {
      await saveProfile(profile);
      setError(null);
      await loadData(true);
      setTab('home');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setPlan(null);
    setActivities([]);
    setWeeklyStats(null);
    setAlerts([]);
  };

  const unreadAlerts = alerts.filter((a) => !a.read).length;

  // --- Not connected ---
  if (!sessionId) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 safe-bottom">
        <div className="w-20 h-20 rounded-3xl bg-[#fc4c02] flex items-center justify-center mb-8 shadow-lg shadow-orange-500/30">
          <Activity className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-extrabold text-center mb-3">Nutrition Coach</h1>
        <p className="text-slate-400 text-center max-w-sm mb-8 leading-relaxed">
          Conecta tu Strava y recibe un plan de nutrición personalizado según tus entrenamientos y gym.
        </p>

        {error && (
          <div className="w-full max-w-sm mb-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {health && !health.stravaConfigured && (
          <div className="w-full max-w-sm mb-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
            El servidor aún no tiene configuradas las credenciales de Strava. Sigue las instrucciones del README para activar la conexión.
          </div>
        )}

        <button
          onClick={handleConnect}
          className="w-full max-w-sm py-4 px-6 rounded-2xl bg-[#fc4c02] hover:bg-[#e34402] text-white font-bold text-lg flex items-center justify-center gap-3 transition-colors active:scale-[0.98]"
        >
          <Zap className="w-5 h-5" />
          Conectar con Strava
        </button>

        <p className="text-slate-500 text-xs text-center mt-8 max-w-xs">
          Solo leemos tus actividades. No publicamos nada en tu nombre.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-[#fc4c02]" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-24 safe-bottom">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-slate-900/90 backdrop-blur-lg border-b border-slate-800 px-5 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-widest">Hola</p>
            <h1 className="text-xl font-bold">{name || 'Atleta'}</h1>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2.5 rounded-xl bg-slate-800 text-slate-300 active:bg-slate-700"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {error && (
        <div className="mx-5 mt-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          {error}
        </div>
      )}

      <main className="px-5 pt-5 space-y-5">
        {tab === 'home' && (
          <>
            {/* Weekly stats */}
            {weeklyStats && (
              <section className="grid grid-cols-2 gap-3">
                <StatCard icon={Activity} label="Actividades" value={String(weeklyStats.totalActivities)} sub="esta semana" />
                <StatCard icon={MapPin} label="Distancia" value={`${weeklyStats.totalDistanceKm} km`} sub="7 días" />
                <StatCard icon={Flame} label="Tiempo" value={`${weeklyStats.totalMovingTimeHours}h`} sub="en movimiento" />
                <StatCard icon={Zap} label="Gasto est." value={`${weeklyStats.estimatedCaloriesBurned}`} sub="kcal/semana" />
              </section>
            )}

            {/* Quick nutrition summary */}
            {plan && (
              <section className="rounded-3xl bg-gradient-to-br from-[#fc4c02]/20 to-orange-900/20 border border-orange-500/20 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Apple className="w-5 h-5 text-orange-400" />
                  <h2 className="font-bold">Tu meta de hoy</h2>
                </div>
                <p className="text-3xl font-extrabold text-orange-300">{plan.dailyCalories} kcal</p>
                <div className="flex gap-4 mt-3 text-sm text-slate-300">
                  <span>P: <strong className="text-white">{plan.macros.proteinG}g</strong></span>
                  <span>C: <strong className="text-white">{plan.macros.carbsG}g</strong></span>
                  <span>G: <strong className="text-white">{plan.macros.fatG}g</strong></span>
                </div>
                <button onClick={() => setTab('nutrition')} className="mt-4 text-orange-400 text-sm font-semibold flex items-center gap-1">
                  Ver plan completo <ChevronRight className="w-4 h-4" />
                </button>
              </section>
            )}

            {/* Recent activities */}
            <section>
              <h2 className="font-bold mb-3 text-slate-300">Entrenamientos recientes</h2>
              {activities.length === 0 ? (
                <p className="text-slate-500 text-sm p-4 rounded-2xl bg-slate-800/50">No hay actividades en los últimos 7 días.</p>
              ) : (
                <div className="space-y-2">
                  {activities.map((a) => (
                    <div key={a.id} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-800/60 border border-slate-700/50">
                      <div className="w-10 h-10 rounded-xl bg-[#fc4c02]/20 flex items-center justify-center">
                        <Activity className="w-5 h-5 text-[#fc4c02]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{a.name}</p>
                        <p className="text-xs text-slate-400">
                          {formatDate(a.start_date)} · {a.sport_type || a.type} · {formatDuration(a.moving_time)}
                          {a.distance > 0 && ` · ${(a.distance / 1000).toFixed(1)} km`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'nutrition' && plan && (
          <>
            <section className="rounded-3xl bg-slate-800/60 border border-slate-700/50 p-5">
              <h2 className="font-bold text-lg mb-2">Resumen</h2>
              <p className="text-slate-300 text-sm leading-relaxed">{plan.summary}</p>
            </section>

            <section className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-800/60 border border-slate-700/50 p-4 text-center">
                <p className="text-2xl font-bold text-orange-300">{plan.dailyCalories}</p>
                <p className="text-xs text-slate-400 mt-1">kcal / día</p>
              </div>
              <div className="rounded-2xl bg-slate-800/60 border border-slate-700/50 p-4 text-center">
                <p className="text-2xl font-bold text-sky-300">{plan.hydrationLiters}L</p>
                <p className="text-xs text-slate-400 mt-1">agua / día</p>
              </div>
            </section>

            <section>
              <h2 className="font-bold mb-3 flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-400" /> Comidas sugeridas
              </h2>
              <div className="space-y-2">
                {plan.mealSuggestions.map((meal, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/50">
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-semibold">{meal.meal}</p>
                      <span className="text-xs text-slate-500">{meal.timing}</span>
                    </div>
                    <p className="text-sm text-slate-400">{meal.description}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="font-bold mb-3">Insights de entrenamiento</h2>
              <div className="space-y-2">
                {plan.trainingInsights.map((insight, i) => (
                  <p key={i} className="text-sm text-slate-300 p-3 rounded-xl bg-slate-800/40 border-l-2 border-[#fc4c02]">
                    {insight}
                  </p>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'alerts' && (
          <section className="space-y-3">
            <h2 className="font-bold text-lg">Alertas de tu coach</h2>
            {alerts.length === 0 ? (
              <p className="text-slate-500 text-sm">No hay alertas. Actualiza tu plan para generar recomendaciones.</p>
            ) : (
              alerts.map((alert) => (
                <button
                  key={alert.id}
                  onClick={() => {
                    markAlertRead(alert.id);
                    setAlerts((prev) => prev.map((a) => (a.id === alert.id ? { ...a, read: true } : a)));
                  }}
                  className={`w-full text-left p-4 rounded-2xl border ${alertColors[alert.type]} ${!alert.read ? 'ring-1 ring-white/10' : 'opacity-70'}`}
                >
                  <div className="flex items-start gap-3">
                    <Bell className={`w-5 h-5 shrink-0 ${!alert.read ? 'text-orange-400' : 'text-slate-500'}`} />
                    <div>
                      <p className="font-semibold">{alert.title}</p>
                      <p className="text-sm text-slate-300 mt-1">{alert.message}</p>
                      <p className="text-xs text-slate-500 mt-2">{formatDate(alert.createdAt)}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </section>
        )}

        {tab === 'profile' && (
          <section className="space-y-4">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <User className="w-5 h-5" /> Tu perfil
            </h2>

            <Field label="Peso (kg)">
              <input type="number" value={profile.weightKg} onChange={(e) => setProfile({ ...profile, weightKg: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Altura (cm)">
              <input type="number" value={profile.heightCm} onChange={(e) => setProfile({ ...profile, heightCm: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Edad">
              <input type="number" value={profile.age} onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Sexo">
              <select value={profile.sex} onChange={(e) => setProfile({ ...profile, sex: e.target.value as UserProfile['sex'] })} className="input">
                <option value="male">Masculino</option>
                <option value="female">Femenino</option>
                <option value="other">Otro</option>
              </select>
            </Field>
            <Field label="Objetivo">
              <select value={profile.goal} onChange={(e) => setProfile({ ...profile, goal: e.target.value as UserProfile['goal'] })} className="input">
                <option value="performance">Rendimiento</option>
                <option value="maintain">Mantener peso</option>
                <option value="lose_fat">Perder grasa</option>
                <option value="gain_muscle">Ganar músculo</option>
              </select>
            </Field>
            <Field label="Días de gym / semana">
              <input type="number" min={0} max={7} value={profile.gymDaysPerWeek} onChange={(e) => setProfile({ ...profile, gymDaysPerWeek: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Enfoque de gym">
              <input type="text" value={profile.gymFocus} onChange={(e) => setProfile({ ...profile, gymFocus: e.target.value })} className="input" placeholder="Ej: fuerza, piernas, full body" />
            </Field>
            <Field label="Notas (alergias, preferencias...)">
              <textarea value={profile.notes} onChange={(e) => setProfile({ ...profile, notes: e.target.value })} className="input h-24 resize-none" />
            </Field>

            <button onClick={handleSaveProfile} className="w-full py-4 rounded-2xl bg-[#fc4c02] font-bold text-white active:scale-[0.98]">
              Guardar y actualizar plan
            </button>

            <button onClick={handleLogout} className="w-full py-3 rounded-2xl border border-slate-700 text-slate-400 flex items-center justify-center gap-2">
              <LogOut className="w-4 h-4" /> Desconectar Strava
            </button>
          </section>
        )}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-lg border-t border-slate-800 safe-bottom">
        <div className="flex justify-around py-2">
          {([
            ['home', Activity, 'Inicio'],
            ['nutrition', Apple, 'Nutrición'],
            ['alerts', Bell, 'Alertas'],
            ['profile', Settings, 'Perfil'],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors ${
                tab === id ? 'text-[#fc4c02]' : 'text-slate-500'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {id === 'alerts' && unreadAlerts > 0 && (
                  <span className="absolute -top-1 -right-2 w-4 h-4 rounded-full bg-[#fc4c02] text-[10px] font-bold flex items-center justify-center">
                    {unreadAlerts}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <style>{`
        .input {
          width: 100%;
          padding: 0.75rem 1rem;
          border-radius: 0.75rem;
          background: rgb(30 41 59 / 0.6);
          border: 1px solid rgb(51 65 85 / 0.5);
          color: white;
          font-size: 1rem;
        }
        .input:focus {
          outline: none;
          border-color: #fc4c02;
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="text-xs text-slate-400 uppercase tracking-wider mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub }: { icon: typeof Activity; label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-slate-800/60 border border-slate-700/50 p-4">
      <Icon className="w-4 h-4 text-slate-500 mb-2" />
      <p className="text-xl font-bold">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-[10px] text-slate-600">{sub}</p>
    </div>
  );
}
