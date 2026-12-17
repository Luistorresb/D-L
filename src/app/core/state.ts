import { customExercise } from './custom';
import { AppState, BodyLog, Mark, ProfileId, SetLog } from './models';
import { DEFAULT_REST, PLAN_REV, RENAMED, defaultPlan } from './plan';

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

export const markKey = (m: Omit<Mark, 'stars' | 'at'>): string => `${m.day}|${m.profile}|${m.exercise}`;

export const emptyState = (): AppState => ({
  version: 2, sessions: [], days: defaultPlan(), daysAt: 0, rest: DEFAULT_REST, restAt: 0,
  team: { names: { mujer: '', hombre: '' }, goals: { ...DEFAULT_GOALS } }, teamAt: 0,
  custom: [], customAt: 0, body: [], marks: [], trip: { date: '' }, tripAt: 0, dares: [], pings: [], rewards: [], spends: [], videos: []
});

const renamed = (list: SetLog[]): SetLog[] => list.map(s => RENAMED[s.exercise] ? { ...s, exercise: RENAMED[s.exercise] } : s);

/** Convierte lo guardado por versiones anteriores: conserva historial, nombres, rutinas y ejercicios propios. */
export function migrate(raw: unknown): AppState {
  const data = (raw ?? {}) as Record<string, any>;
  const base = emptyState();
  if (data['version'] === 2) {
    const state = { ...base, ...data } as AppState;
    state.sessions = renamed(state.sessions);
    const current = state.daysAt > 0 && state.days.every(d => d.rev === PLAN_REV);
    return current ? state : { ...state, days: defaultPlan(), daysAt: 0 };
  }
  if (Array.isArray(data['sessions'])) base.sessions = renamed(data['sessions']);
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

/** ¿Este celular tiene algo que la nube todavía no? */
export function ahead(local: AppState, remote: AppState): boolean {
  const newer = <T>(a: T[], b: T[], key: (t: T) => string, at: (t: T) => number): boolean => {
    const there = new Map(b.map(x => [key(x), at(x)]));
    return a.some(x => (there.get(key(x)) ?? -1) < at(x));
  };
  return local.daysAt > remote.daysAt || local.teamAt > remote.teamAt || local.customAt > remote.customAt || local.tripAt > remote.tripAt || (local.restAt ?? 0) > (remote.restAt ?? 0)
    || newer(local.sessions, remote.sessions, setKey, s => s.at ?? 0)
    || newer(local.body, remote.body, bodyKey, b => b.at)
    || newer(local.marks, remote.marks, markKey, m => m.at)
    || newer(local.dares, remote.dares, d => d.day, d => d.at)
    || newer(local.pings ?? [], remote.pings ?? [], p => p.id, p => p.at)
    || newer(local.rewards ?? [], remote.rewards ?? [], r => r.id, r => r.at)
    || newer(local.spends ?? [], remote.spends ?? [], r => r.id, r => r.at)
    || newer(local.videos ?? [], remote.videos ?? [], v => v.ex, v => v.at);
}

/** Une los datos de dos celulares sin que uno borre lo que registró el otro. */
export function merge(local: AppState, remote: AppState): AppState {
  const legacy = local.legacy ?? remote.legacy, untouched = !local.daysAt && !remote.daysAt;
  return {
    version: 2,
    sessions: union(local.sessions, remote.sessions, setKey, s => s.at ?? 0).sort((x, y) => y.date.localeCompare(x.date)),
    body: union(local.body, remote.body, bodyKey, b => b.at).sort((x, y) => x.day.localeCompare(y.day)),
    marks: union(local.marks, remote.marks, markKey, m => m.at),
    dares: union(local.dares, remote.dares, d => d.day, d => d.at),
    // Solo se guardan los últimos mensajes: la nube no se llena.
    pings: union(local.pings ?? [], remote.pings ?? [], p => p.id, p => p.at).sort((a, b) => b.sent - a.sent).slice(0, 120),
    rewards: union(local.rewards ?? [], remote.rewards ?? [], r => r.id, r => r.at),
    spends: union(local.spends ?? [], remote.spends ?? [], r => r.id, r => r.at),
    videos: union(local.videos ?? [], remote.videos ?? [], v => v.ex, v => v.at),
    ...(untouched ? { days: defaultPlan(), daysAt: 0 } : remote.daysAt > local.daysAt ? { days: remote.days, daysAt: remote.daysAt } : { days: local.days, daysAt: local.daysAt }),
    ...((remote.restAt ?? 0) > (local.restAt ?? 0) ? { rest: remote.rest, restAt: remote.restAt } : { rest: local.rest ?? DEFAULT_REST, restAt: local.restAt ?? 0 }),
    ...(remote.tripAt > local.tripAt ? { trip: remote.trip, tripAt: remote.tripAt } : { trip: local.trip, tripAt: local.tripAt }),
    ...(remote.teamAt > local.teamAt ? { team: remote.team, teamAt: remote.teamAt } : { team: local.team, teamAt: local.teamAt }),
    ...(remote.customAt > local.customAt ? { custom: remote.custom, customAt: remote.customAt } : { custom: local.custom, customAt: local.customAt }),
    legacy
  };
}
