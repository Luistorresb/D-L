import { LIBRARY } from './core/library';
import { PROFILES, SetLog } from './core/models';
import { ORIGINAL, RENAMED, defaultPlan } from './core/plan';
import { tripInfo } from './core/trip';
import { ahead, emptyState, merge, migrate } from './core/state';

const log = (over: Partial<SetLog>): SetLog => ({ date: '2026-12-14T15:00:00', profile: 'mujer', exercise: 'Hip thrust', set: 1, reps: 10, weight: 40, done: true, at: 1, ...over });

describe('Rutinas', () => {
  it('conserva todos los ejercicios originales de cada uno, con sus series, pesos y descansos', () => {
    const name = (id: string) => LIBRARY.find(e => e.id === id)!.name;
    defaultPlan().forEach((day, d) => {
      for (const p of PROFILES) {
        const main = day.stations.filter(s => !s.kind && s[p]).map(s => [name(s[p]!.ex), s[p]!.sets, s[p]!.kg, s[p]!.rest]);
        for (const x of ORIGINAL.exercises[ORIGINAL.plans[d][p]] ?? []) expect(main).withContext(`${day.title} ${p}`).toContain([RENAMED[x.name] ?? x.name, x.sets, parseFloat(x.weight), x.rest]);
      }
    });
  });

  it('pone los mismos ejercicios a los dos cada día', () => {
    for (const day of defaultPlan()) for (const s of day.stations) {
      expect(!!s.mujer).toBe(!!s.hombre);
      if (s.mujer) expect(s.mujer.ex).withContext(day.title).toBe(s.hombre!.ex);
    }
  });

  it('no repite un ejercicio el mismo día para la misma persona', () => {
    for (const day of defaultPlan()) for (const p of PROFILES) {
      const ids = day.stations.flatMap(s => s[p] ? [s[p]!.ex] : []);
      expect(new Set(ids).size).withContext(day.title).toBe(ids.length);
    }
  });

  it('recupera las rutinas que ya tenían guardadas, también en un celular nuevo', () => {
    const legacy = { plans: ORIGINAL.plans.map((x, i) => i ? x : { mujer: 'Espalda y bíceps', hombre: 'Descanso' }), exercises: ORIGINAL.exercises };
    const remote = migrate({ ...emptyState(), days: [{ title: 'x', focus: { mujer: '', hombre: '' }, stations: [] }], daysAt: 9, legacy });
    const monday = merge(emptyState(), remote).days[0];
    expect(monday.title).toBe('Espalda y bíceps');
    expect(monday.stations.every(s => !s.hombre)).toBeTrue();
  });

  it('respeta los cambios hechos en la semana', () => {
    const days = defaultPlan(); days[0].stations.pop();
    const state = migrate({ ...emptyState(), days, daysAt: 9 });
    expect(merge(emptyState(), state).days[0].stations.length).toBe(days[0].stations.length);
  });

  it('empieza y termina cada día de entreno con estiramiento guiado para los dos', () => {
    for (const day of defaultPlan().filter(d => d.stations.length)) {
      const first = day.stations[0], last = day.stations[day.stations.length - 1];
      expect(first.mujer?.ex ?? first.hombre?.ex).toBe('estira-inicio');
      expect(last.mujer?.ex ?? last.hombre?.ex).toBe('estira-final');
      expect(last.kind).toBe('cool');
    }
  });
  it('agrega el estiramiento a una semana editada sin perder los cambios', () => {
    const days = defaultPlan().map(d => ({ ...d, rev: 3, stations: d.stations.slice(1, -1) }));
    days[1] = { ...days[1], title: 'Mi día' };
    const state = migrate({ ...emptyState(), days, daysAt: 5 });
    expect(state.days[1].title).toBe('Mi día');
    expect(state.days[1].stations[0].mujer?.ex ?? state.days[1].stations[0].hombre?.ex).toBe('estira-inicio');
    expect(state.daysAt).toBe(5);
  });
  it('solo usa ejercicios que existen en la biblioteca', () => {
    const ids = new Set(LIBRARY.map(e => e.id));
    for (const day of defaultPlan()) for (const s of day.stations) for (const p of PROFILES) if (s[p]) expect(ids.has(s[p]!.ex)).withContext(s[p]!.ex).toBeTrue();
  });
});

describe('Viaje', () => {
  it('cuenta hasta enero y luego hasta la fecha que pongan', () => {
    expect(tripInfo('', '2026-12-15')).toEqual({ active: true, days: 29, there: false, unit: 'días para San Andrés', text: 'Faltan 29 días' });
    expect(tripInfo('2027-01-09', '2027-01-08')).toEqual({ active: true, days: 1, there: false, unit: 'día para San Andrés', text: 'Falta 1 día' });
    expect(tripInfo('2027-01-09', '2027-01-09').there).toBeTrue();
    expect(tripInfo('2027-01-09', '2027-01-20').active).toBeFalse();
    expect(tripInfo('', '2027-01-13').text).toBe('¡Llegó el día!');
    expect(tripInfo('', '2027-01-21').active).toBeFalse();
  });
});

describe('Datos', () => {
  it('une las series registradas en dos celulares', () => {
    const a = { ...emptyState(), sessions: [log({ set: 1 })] };
    const b = { ...emptyState(), sessions: [log({ profile: 'hombre', set: 1 })] };
    expect(merge(a, b).sessions.length).toBe(2);
  });

  it('une las estrellas y deja la calificación más reciente', () => {
    const mark = { day: '2026-12-14', profile: 'hombre' as const, exercise: 'Hip thrust', stars: 2, at: 1 };
    const merged = merge({ ...emptyState(), marks: [mark] }, migrate({ ...emptyState(), marks: [{ ...mark, stars: 5, at: 2 }] }));
    expect(merged.marks.map(m => m.stars)).toEqual([5]);
  });

  it('une los retos de equipo de los dos celulares', () => {
    const a = { ...emptyState(), dares: [{ day: '2026-12-15', done: true, at: 2 }] };
    expect(merge(emptyState(), a).dares.length).toBe(1);
    expect(ahead(a, emptyState())).toBeTrue();
  });

  it('une los mensajes en vivo y respeta cuando el otro los vio', () => {
    const ping = { id: 'a', from: 'mujer' as const, to: 'hombre' as const, kind: 'rosa', text: 'Rosa', sent: 1, at: 1 };
    const mine = { ...emptyState(), pings: [ping] }, his = { ...emptyState(), pings: [{ ...ping, seen: 5, at: 5 }] };
    expect(ahead(mine, emptyState())).toBeTrue();
    expect(merge(mine, his).pings[0].seen).toBe(5);
    expect(ahead(his, mine)).toBeTrue();
  });
  it('une premios y canjes de los dos celulares', () => {
    const a = { ...emptyState(), rewards: [{ id: 'r1', title: 'Pizza', cost: 40, at: 1 }] };
    const b = { ...emptyState(), spends: [{ id: 's1', p: 'mujer' as const, title: 'Helado', cost: 40, at: 2 }] };
    const both = merge(a, b);
    expect(both.rewards.length).toBe(1);
    expect(both.spends.length).toBe(1);
  });
  it('sabe cuándo falta guardar algo en la nube', () => {
    const cloud = { ...emptyState(), sessions: [log({ at: 2 })] };
    expect(ahead(emptyState(), cloud)).toBeFalse();
    expect(ahead(merge(emptyState(), cloud), cloud)).toBeFalse();
    expect(ahead({ ...emptyState(), sessions: [log({ done: false, at: 3 })] }, cloud)).toBeTrue();
    expect(ahead({ ...emptyState(), marks: [{ day: '2026-12-14', profile: 'mujer', exercise: 'Hip thrust', stars: 4, at: 1 }] }, cloud)).toBeTrue();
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
