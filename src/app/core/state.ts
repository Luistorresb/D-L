import { AppState, BodyLog, Exercise, ProfileId, SetLog } from './models';
import { defaultPlan } from './plan';

export const DEFAULT_GOALS: Record<ProfileId, string> = {
  mujer: 'Definir, con foco en glúteo y pierna',
  hombre: 'Bajar de peso'
};

export const dayKey = (date: Date | string): string => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const setKey = (s: SetLog): string => `${dayKey(s.date)}|${s.profile}|${s.exercise}|${s.set}`;
const bodyKey = (b: BodyLog): string => `${b.day}|${b.profile}`;

export const emptyState = (): AppState => ({
  version: 2, sessions: [], days: defaultPlan(), daysAt: 0,
  team: { names: { mujer: '', hombre: '' }, goals: { ...DEFAULT_GOALS } }, teamAt: 0,
  custom: [], customAt: 0, body: []
});

export const customExercise = (name: string, muscle = 'Glúteos'): Exercise => ({
  id: `propio-${name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')}`,
  name, muscle, equipment: 'Agregado por ustedes', unit: 'reps', step: 2.5, cues: [], avoid: '', custom: true
});

/** Convierte lo guardado por la primera versión: conserva historial, nombres y ejercicios propios. */
export function migrate(raw: unknown): AppState {
  const data = (raw ?? {}) as Record<string, any>;
  const base = emptyState();
  if (data['version'] === 2) return { ...base, ...data } as AppState;
  if (Array.isArray(data['sessions'])) base.sessions = data['sessions'];
  const names = data['names'];
  const placeholder = names?.mujer === 'Valentina' && names?.hombre === 'Andrés' && data['profileSetupDone'] !== true;
  if (names && !placeholder) { base.team.names = { mujer: names.mujer ?? '', hombre: names.hombre ?? '' }; base.teamAt = 1; }
  const goals = data['goals'];
  if (goals?.mujer && goals.mujer !== 'Fuerza & definición') base.team.goals.mujer = goals.mujer;
  if (goals?.hombre && goals.hombre !== 'Masa muscular') base.team.goals.hombre = goals.hombre;
  const own = data['exercises']?.['Rutina personalizada'];
  if (Array.isArray(own) && own.length) { base.custom = own.map((e: { name: string }) => customExercise(e.name)); base.customAt = 1; }
  if (data['plans'] || data['exercises']) base.legacy = { plans: data['plans'], exercises: data['exercises'], goals };
  return base;
}

function union<T>(a: T[], b: T[], key: (t: T) => string, at: (t: T) => number): T[] {
  const map = new Map<string, T>();
  for (const item of [...a, ...b]) {
    const k = key(item), current = map.get(k);
    if (!current || at(item) > at(current)) map.set(k, item);
  }
  return [...map.values()];
}

/** Une los datos de dos celulares sin que uno borre lo que registró el otro. */
export function merge(local: AppState, remote: AppState): AppState {
  return {
    version: 2,
    sessions: union(local.sessions, remote.sessions, setKey, s => s.at ?? 0).sort((x, y) => y.date.localeCompare(x.date)),
    body: union(local.body, remote.body, bodyKey, b => b.at).sort((x, y) => x.day.localeCompare(y.day)),
    ...(remote.daysAt > local.daysAt ? { days: remote.days, daysAt: remote.daysAt } : { days: local.days, daysAt: local.daysAt }),
    ...(remote.teamAt > local.teamAt ? { team: remote.team, teamAt: remote.teamAt } : { team: local.team, teamAt: local.teamAt }),
    ...(remote.customAt > local.customAt ? { custom: remote.custom, customAt: remote.customAt } : { custom: local.custom, customAt: local.customAt }),
    legacy: local.legacy ?? remote.legacy
  };
}
