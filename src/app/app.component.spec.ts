import { LIBRARY } from './core/library';
import { PROFILES, SetLog } from './core/models';
import { defaultPlan } from './core/plan';
import { emptyState, merge, migrate } from './core/state';

const log = (over: Partial<SetLog>): SetLog => ({ date: '2026-12-14T15:00:00', profile: 'mujer', exercise: 'Hip thrust', set: 1, reps: 10, weight: 40, done: true, at: 1, ...over });

describe('Plan recomendado', () => {
  it('solo usa ejercicios que existen en la biblioteca', () => {
    const ids = new Set(LIBRARY.map(e => e.id));
    for (const day of defaultPlan()) for (const s of day.stations) for (const p of PROFILES) if (s[p]) expect(ids.has(s[p]!.ex)).withContext(s[p]!.ex).toBeTrue();
  });
});

describe('Datos', () => {
  it('une las series registradas en dos celulares', () => {
    const a = { ...emptyState(), sessions: [log({ set: 1 })] };
    const b = { ...emptyState(), sessions: [log({ profile: 'hombre', set: 1 })] };
    expect(merge(a, b).sessions.length).toBe(2);
  });

  it('respeta la corrección más reciente de una misma serie', () => {
    const a = { ...emptyState(), sessions: [log({ done: false, at: 5 })] };
    const b = { ...emptyState(), sessions: [log({ at: 2 })] };
    const merged = merge(a, b).sessions;
    expect(merged.length).toBe(1);
    expect(merged[0].done).toBeFalse();
  });

  it('conserva historial, nombres y ejercicios propios de la versión anterior', () => {
    const state = migrate({
      plans: [], sessions: [log({ at: undefined })], names: { mujer: 'Ana', hombre: 'Leo' }, goals: { mujer: 'Fuerza & definición', hombre: 'Masa muscular' },
      exercises: { 'Rutina personalizada': [{ name: 'Remo en TRX' }] }, profileSetupDone: true
    });
    expect(state.sessions.length).toBe(1);
    expect(state.team.names).toEqual({ mujer: 'Ana', hombre: 'Leo' });
    expect(state.team.goals.hombre).toBe('Bajar de peso');
    expect(state.custom[0].name).toBe('Remo en TRX');
  });
});
