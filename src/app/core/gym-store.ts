import { Injectable, computed, inject, signal } from '@angular/core';
import { LIBRARY } from './library';
import { AppState, BodyLog, Day, Exercise, PROFILES, ProfileId, Rx, SetLog, Team } from './models';
import { defaultPlan } from './plan';
import { customExercise, dayKey, emptyState, merge, migrate, setKey } from './state';
import { SupabaseService } from './supabase.service';

const LEGACY_KEY = 'gymduo-v1';
const OWNER_KEY = 'gymdl-registered-email';

export interface Suggestion { kg: number; raised: number; last?: { kg: number; value: number }; }

@Injectable({ providedIn: 'root' })
export class GymStore {
  private readonly supabase = inject(SupabaseService);
  private readonly state = signal<AppState>(emptyState());
  private userId: string | null = null;
  private syncTimer?: ReturnType<typeof setTimeout>;
  private syncing = false;
  private pending = false;

  readonly ready = signal(false);
  readonly loggedIn = signal(false);
  readonly toast = signal('');
  readonly offline = signal(false);
  readonly today = signal(new Date());
  /** Ejercicio abierto en la ficha con la demostración. */
  readonly detail = signal<Exercise | null>(null);

  readonly days = computed(() => this.state().days);
  readonly team = computed(() => this.state().team);
  readonly body = computed(() => this.state().body);
  readonly library = computed(() => [...this.state().custom, ...LIBRARY]);
  readonly sessions = computed(() => this.state().sessions.filter(s => s.done));
  readonly todayIndex = computed(() => (this.today().getDay() + 6) % 7);
  readonly needsSetup = computed(() => this.loggedIn() && !(this.team().names.mujer && this.team().names.hombre));

  private readonly byId = computed(() => new Map(this.library().map(e => [e.id, e])));
  private readonly byName = computed(() => new Map(this.library().map(e => [e.name, e])));
  private readonly doneKeys = computed(() => new Map(this.sessions().map(s => [setKey(s), s])));
  private readonly activeDays = computed(() => new Set(this.sessions().map(s => `${dayKey(s.date)}|${s.profile}`)));

  constructor() {
    setInterval(() => this.refreshToday(), 20_000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { this.refreshToday(); void this.sync(false); }
    });
    void this.restore();
  }

  private refreshToday(): void { if (dayKey(new Date()) !== dayKey(this.today())) this.today.set(new Date()); }

  // --- Consultas -----------------------------------------------------------
  name(p: ProfileId): string { return this.team().names[p] || (p === 'mujer' ? 'Ella' : 'Él'); }
  exercise(id: string): Exercise { return this.byId().get(id) ?? { ...customExercise(id), id }; }
  exerciseByName(name: string): Exercise | undefined { return this.byName().get(name); }

  dateOf(dayIndex: number): Date {
    const d = new Date(this.today());
    d.setDate(d.getDate() + dayIndex - this.todayIndex());
    return d;
  }
  log(p: ProfileId, rx: Rx, set: number, date: Date): SetLog | undefined {
    return this.doneKeys().get(`${dayKey(date)}|${p}|${this.exercise(rx.ex).name}|${set}`);
  }
  doneSets(p: ProfileId, rx: Rx | undefined, date: Date): number {
    let n = 0;
    for (let i = 1; i <= (rx?.sets ?? 0); i++) if (this.log(p, rx!, i, date)) n++;
    return n;
  }
  progress(p: ProfileId, day: Day, date: Date): number {
    let done = 0, total = 0;
    for (const s of day.stations) { const rx = s[p]; if (rx) { total += rx.sets; done += this.doneSets(p, rx, date); } }
    return total ? Math.round(done / total * 100) : 0;
  }
  trained(p: ProfileId, date: Date): boolean { return this.activeDays().has(`${dayKey(date)}|${p}`); }

  /** Peso para hoy según lo que esa persona hizo la última vez. */
  suggest(p: ProfileId, rx: Rx): Suggestion {
    const ex = this.exercise(rx.ex), today = dayKey(this.today());
    const past = this.sessions().filter(s => s.profile === p && s.exercise === ex.name && dayKey(s.date) < today);
    const lastDay = past.map(s => dayKey(s.date)).sort().pop();
    if (!lastDay) return { kg: rx.kg, raised: 0 };
    const sets = past.filter(s => dayKey(s.date) === lastDay);
    const last = { kg: Math.max(...sets.map(s => s.weight)), value: Math.max(...sets.map(s => s.reps)) };
    const allTop = ex.unit === 'reps' && sets.length >= rx.sets && sets.every(s => s.reps >= rx.max && s.weight === last.kg);
    const raised = allTop ? ex.step : 0;
    return { kg: last.kg + raised, raised, last };
  }

  /** Días con entrenamiento seguidos, sin contar los descansos planeados. */
  readonly streak = computed(() => {
    const active = this.activeDays();
    if (!active.size) return 0;
    const first = [...active].sort()[0].slice(0, 10);
    let streak = 0;
    for (let i = 0; i < 1000; i++) {
      const d = new Date(this.today());
      d.setDate(d.getDate() - i);
      if (dayKey(d) < first) break;
      if (PROFILES.some(p => active.has(`${dayKey(d)}|${p}`))) streak++;
      else if (i > 0 && this.days()[(d.getDay() + 6) % 7].stations.length) break;
    }
    return streak;
  });

  // --- Cambios -------------------------------------------------------------
  saveSet(p: ProfileId, rx: Rx, set: number, reps: number, weight: number): void {
    this.refreshToday();
    this.putLog({ date: new Date().toISOString(), profile: p, exercise: this.exercise(rx.ex).name, set, reps, weight, done: true, at: Date.now() });
  }
  undoSet(log: SetLog): void { this.putLog({ ...log, done: false, at: Date.now() }); }
  private putLog(log: SetLog): void {
    const key = setKey(log);
    this.patch(s => ({ sessions: [log, ...s.sessions.filter(x => setKey(x) !== key)] }));
  }
  updateDays(fn: (days: Day[]) => void): void {
    this.patch(s => { const days = structuredClone(s.days); fn(days); return { days, daysAt: Date.now() }; });
  }
  restorePlan(): void { this.patch(() => ({ days: defaultPlan(), daysAt: Date.now() })); this.notify('Plan recomendado restaurado'); }
  saveTeam(team: Team): void { this.patch(() => ({ team, teamAt: Date.now() })); }
  saveBody(entry: Omit<BodyLog, 'at'>): void {
    const same = (b: BodyLog) => b.day === entry.day && b.profile === entry.profile;
    this.patch(s => ({
      body: [...s.body.filter(b => !same(b)), { ...s.body.find(same), ...entry, at: Date.now() }].sort((a, b) => a.day.localeCompare(b.day))
    }));
  }
  addExercise(name: string, muscle: string): boolean {
    if (this.exerciseByName(name)) return false;
    this.patch(s => ({ custom: [customExercise(name, muscle), ...s.custom], customAt: Date.now() }));
    return true;
  }
  removeExercise(id: string): void {
    this.patch(s => ({
      custom: s.custom.filter(e => e.id !== id), customAt: Date.now(),
      days: s.days.map(d => ({
        ...d, stations: d.stations
          .map(x => ({ id: x.id, mujer: x.mujer?.ex === id ? undefined : x.mujer, hombre: x.hombre?.ex === id ? undefined : x.hombre }))
          .filter(x => x.mujer || x.hombre)
      })),
      daysAt: Date.now()
    }));
  }
  notify(message: string): void {
    this.toast.set(message);
    setTimeout(() => { if (this.toast() === message) this.toast.set(''); }, 2800);
  }

  private patch(fn: (s: AppState) => Partial<AppState>): void {
    this.state.update(s => ({ ...s, ...fn(s) }));
    this.saveLocal();
    clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => void this.sync(true), 700);
  }

  // --- Cuenta y sincronización ----------------------------------------------
  private saveLocal(): void {
    try { localStorage.setItem(`dl-v2-${this.userId}`, JSON.stringify(this.state())); } catch { /* La nube sigue siendo la copia principal. */ }
  }

  private async restore(): Promise<void> {
    try { const user = await this.supabase.currentUser(); if (user) await this.activate(user.id, user.email ?? ''); }
    catch { this.notify('No se pudo comprobar la sesión. Inicia sesión de nuevo.'); }
    finally { this.ready.set(true); }
  }

  async activate(userId: string, email: string): Promise<void> {
    this.userId = userId;
    this.state.set(this.readLocal(email));
    const loaded = await this.sync(true);
    if (loaded) localStorage.removeItem(LEGACY_KEY);
    if (email) localStorage.setItem(OWNER_KEY, email);
    this.loggedIn.set(true);
  }

  /** Cada cuenta tiene su copia. Los datos de la versión anterior solo se heredan si eran de este mismo correo. */
  private readLocal(email: string): AppState {
    try {
      const own = localStorage.getItem(`dl-v2-${this.userId}`);
      if (own) return migrate(JSON.parse(own));
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy && email && localStorage.getItem(OWNER_KEY) === email) return migrate(JSON.parse(legacy));
    } catch { /* Copia local dañada: se usa la de la nube. */ }
    return emptyState();
  }

  /** Siempre lee y une antes de guardar, para no pisar lo del otro celular. */
  async sync(push: boolean): Promise<boolean> {
    const user = this.userId;
    if (!user) return false;
    if (this.syncing) { this.pending ||= push; return false; }
    this.syncing = true;
    try {
      const remote = await this.supabase.loadState(user);
      if (this.userId !== user) return false;
      if (remote) this.state.set(merge(this.state(), migrate(remote)));
      this.saveLocal();
      if (push) await this.supabase.saveState(user, this.state());
      this.offline.set(false);
      return true;
    } catch {
      if (!this.offline()) this.notify('Sin conexión. Todo queda guardado en este dispositivo.');
      this.offline.set(true);
      return false;
    } finally {
      this.syncing = false;
      if (this.pending) { this.pending = false; void this.sync(true); }
    }
  }

  async logout(): Promise<void> {
    clearTimeout(this.syncTimer);
    await this.sync(true);
    try { await this.supabase.signOut(); } catch { this.notify('No se pudo cerrar la sesión en la nube.'); }
    this.userId = null;
    this.loggedIn.set(false);
    this.state.set(emptyState());
  }
}
