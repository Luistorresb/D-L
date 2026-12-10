import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GymDuoState, SupabaseService } from './core/supabase.service';

type ProfileId = 'mujer' | 'hombre';
type Exercise = { name: string; sets: number; reps: string; weight: string; rest: number; muscle: string; note?: string; shared?: boolean };
type DayPlan = { mujer: string; hombre: string; };
type Session = { date: string; profile: ProfileId; exercise: string; set: number; reps: number; weight: number; done: boolean };

@Component({
  selector: 'app-root', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html', styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  readonly weekdays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  readonly navItems = [
    { id: 'dashboard', label: 'Inicio', short: 'Inicio', icon: '◫' }, { id: 'training', label: 'Entrenamiento', short: 'Entreno', icon: '↗' },
    { id: 'calendar', label: 'Calendario', short: 'Plan', icon: '▦' }, { id: 'routines', label: 'Rutinas', short: 'Rutinas', icon: '▤' },
    { id: 'exercises', label: 'Ejercicios', short: 'Ejerc.', icon: '◎' }, { id: 'progress', label: 'Progreso', short: 'Progreso', icon: '⌁' },
    { id: 'history', label: 'Historial', short: 'Hist.', icon: '◷' }, { id: 'settings', label: 'Ajustes', short: 'Ajustes', icon: '⚙' }
  ];
  page = 'dashboard';
  today = new Date();
  selectedDay = this.dayIndex(this.today);
  selectedProfile: ProfileId = 'mujer';
  query = '';
  toast = '';
  timerSeconds = 0;
  timerRunning = false;
  private timer?: ReturnType<typeof setInterval>;
  plans: DayPlan[] = [
    { mujer: 'Cuádriceps y glúteos', hombre: 'Cuádriceps y glúteos' },
    { mujer: 'Pecho, hombros y tríceps', hombre: 'Pecho, hombros y tríceps' },
    { mujer: 'Femorales y glúteos', hombre: 'Espalda y bíceps' },
    { mujer: 'Descanso', hombre: 'Descanso' },
    { mujer: 'Espalda, hombros y brazos', hombre: 'Espalda, hombros y brazos' },
    { mujer: 'Glúteos y cuádriceps', hombre: 'Femorales y pierna' },
    { mujer: 'Descanso', hombre: 'Descanso' }
  ];
  names: Record<ProfileId, string> = { mujer: 'Valentina', hombre: 'Andrés' };
  goals: Record<ProfileId, string> = { mujer: 'Fuerza & definición', hombre: 'Masa muscular' };
  exercises: Record<string, Exercise[]> = {
    'Cuádriceps y glúteos': [
      { name: 'Sentadilla con barra', sets: 4, reps: '8–10', weight: '40 kg', rest: 90, muscle: 'Cuádriceps', shared: true },
      { name: 'Prensa inclinada', sets: 4, reps: '10–12', weight: '80 kg', rest: 75, muscle: 'Cuádriceps', shared: true },
      { name: 'Hip thrust', sets: 4, reps: '10–12', weight: '50 kg', rest: 90, muscle: 'Glúteos' },
      { name: 'Extensión de piernas', sets: 3, reps: '12–15', weight: '25 kg', rest: 60, muscle: 'Cuádriceps' }
    ],
    'Pecho, hombros y tríceps': [
      { name: 'Press de banca', sets: 4, reps: '8–10', weight: '30 kg', rest: 90, muscle: 'Pecho', shared: true },
      { name: 'Press militar', sets: 3, reps: '10–12', weight: '15 kg', rest: 75, muscle: 'Hombros', shared: true },
      { name: 'Elevaciones laterales', sets: 3, reps: '12–15', weight: '6 kg', rest: 60, muscle: 'Hombros' },
      { name: 'Extensión de tríceps', sets: 3, reps: '12', weight: '15 kg', rest: 60, muscle: 'Tríceps' }
    ],
    'Femorales y glúteos': [
      { name: 'Peso muerto rumano', sets: 4, reps: '8–10', weight: '35 kg', rest: 90, muscle: 'Femorales' },
      { name: 'Curl femoral', sets: 4, reps: '10–12', weight: '25 kg', rest: 75, muscle: 'Femorales' },
      { name: 'Patada de glúteo', sets: 3, reps: '12–15', weight: '12 kg', rest: 60, muscle: 'Glúteos' }
    ],
    'Espalda y bíceps': [
      { name: 'Jalón al pecho', sets: 4, reps: '8–12', weight: '35 kg', rest: 75, muscle: 'Espalda' },
      { name: 'Remo sentado', sets: 4, reps: '10–12', weight: '30 kg', rest: 75, muscle: 'Espalda' },
      { name: 'Curl de bíceps', sets: 3, reps: '10–12', weight: '8 kg', rest: 60, muscle: 'Bíceps' }
    ],
    'Espalda, hombros y brazos': [
      { name: 'Remo con barra', sets: 4, reps: '8–10', weight: '30 kg', rest: 90, muscle: 'Espalda', shared: true },
      { name: 'Jalón al pecho', sets: 3, reps: '10–12', weight: '35 kg', rest: 75, muscle: 'Espalda', shared: true },
      { name: 'Face pull', sets: 3, reps: '12–15', weight: '12 kg', rest: 60, muscle: 'Hombros' }
    ],
    'Glúteos y cuádriceps': [
      { name: 'Hip thrust', sets: 4, reps: '8–10', weight: '55 kg', rest: 90, muscle: 'Glúteos' },
      { name: 'Sentadilla búlgara', sets: 3, reps: '10 c/p', weight: '8 kg', rest: 75, muscle: 'Cuádriceps' },
      { name: 'Abducción de cadera', sets: 3, reps: '15', weight: '30 kg', rest: 60, muscle: 'Glúteos' }
    ],
    'Femorales y pierna': [
      { name: 'Peso muerto rumano', sets: 4, reps: '8–10', weight: '45 kg', rest: 90, muscle: 'Femorales' },
      { name: 'Curl femoral', sets: 4, reps: '10–12', weight: '35 kg', rest: 75, muscle: 'Femorales' },
      { name: 'Prensa de pierna', sets: 3, reps: '10–12', weight: '100 kg', rest: 90, muscle: 'Cuádriceps' }
    ]
  };
  sessions: Session[] = [];
  checked: Record<string, boolean> = {};
  setValues: Record<string, { reps: number; weight: number }> = {};
  newExercise = '';
  loggedIn = false;
  authMode: 'login' | 'register' = 'login';
  authEmail = '';
  authPassword = '';
  showPassword = false;
  authError = '';
  showProfileSetup = false;
  profileSetupDone = false;
  private userId: string | null = null;
  private syncErrorShown = false;

  constructor(private readonly supabase: SupabaseService) {}

  ngOnInit(): void {
    localStorage.removeItem('gymdl-account');
    localStorage.removeItem('gymdl-session');
    this.authMode = localStorage.getItem('gymdl-registered-email') ? 'login' : 'register';
    try {
      const saved = localStorage.getItem('gymduo-v1');
      if (saved) { const data = JSON.parse(saved); this.plans = data.plans ?? this.plans; this.sessions = data.sessions ?? []; this.checked = data.checked ?? {}; this.setValues = data.setValues ?? {}; this.names = data.names ?? this.names; this.goals = data.goals ?? this.goals; this.exercises = data.exercises ?? this.exercises; }
    } catch { /* Keep the initial plan if browser storage is unavailable. */ }
    if (this.names.mujer !== 'Valentina' || this.names.hombre !== 'Andrés') this.profileSetupDone = true;
    this.updateDate();
    void this.restoreSupabaseSession();
  }
  ngOnDestroy(): void { this.stopTimer(); }
  dayIndex(date: Date): number { return (date.getDay() + 6) % 7; }
  private isToday(isoDate: string): boolean { return new Date(isoDate).toDateString() === this.today.toDateString(); }
  private updateDate(): void { this.today = new Date(); }
  get dateLabel(): string { return new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(this.today); }
  get weekLabel(): string { const d = new Date(this.today); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `Semana del ${d.getDate()} ${new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(d)}`; }
  get todayPlan(): DayPlan { return this.plans[this.dayIndex(this.today)] ?? this.plans[0]; }
  get currentPlan(): DayPlan { return this.plans[this.selectedDay]; }
  get isRestDay(): boolean { return this.todayPlan.mujer === 'Descanso' && this.todayPlan.hombre === 'Descanso'; }
  get sessionProgress(): number { const all = this.todayExercises; if (!all.length) return 0; return Math.round(all.filter(({ profile, exercise }) => this.isDone(profile, exercise.name)).length / all.length * 100); }
  get todayExercises(): { profile: ProfileId; exercise: Exercise }[] { return (['mujer', 'hombre'] as ProfileId[]).flatMap(profile => this.listExercises(this.todayPlan[profile]).map(exercise => ({ profile, exercise }))); }
  get totalExercises(): number { return Object.values(this.exercises).reduce((sum, list) => sum + list.length, 0); }
  get completedSessions(): number { return this.sessions.filter(s => s.done).length; }
  get filteredExercises(): { routine: string; exercise: Exercise }[] { return Object.entries(this.exercises).flatMap(([routine, list]) => list.filter(e => `${e.name} ${e.muscle}`.toLowerCase().includes(this.query.toLowerCase())).map(exercise => ({ routine, exercise }))); }
  listExercises(routine: string): Exercise[] { return this.exercises[routine] ?? []; }
  nav(id: string): void { this.page = id; }
  dayName(index: number): string { return this.weekdays[index]; }
  selectDay(index: number): void { this.selectedDay = index; }
  isCurrentDay(index: number): boolean { return index === this.dayIndex(this.today); }
  isDone(profile: ProfileId, exercise: string): boolean { return !!this.checked[`${this.today.toDateString()}-${profile}-${exercise}`]; }
  seriesKey(profile: ProfileId, exercise: string, set: number): string { return `${this.today.toDateString()}-${profile}-${exercise}-${set}`; }
  seriesValue(profile: ProfileId, exercise: Exercise, set: number): { reps: number; weight: number } {
    const key = this.seriesKey(profile, exercise.name, set);
    return this.setValues[key] ?? (this.setValues[key] = { reps: Number(exercise.reps.match(/[\d]+/)?.[0] ?? 10), weight: Number(exercise.weight.match(/[\d.]+/)?.[0] ?? 0) });
  }
  isSetDone(profile: ProfileId, exercise: string, set: number): boolean { return this.sessions.some(s => s.profile === profile && s.exercise === exercise && s.set === set && this.isToday(s.date) && s.done); }
  updateSetValue(profile: ProfileId, exercise: Exercise, set: number, field: 'reps' | 'weight', value: number): void { const current = this.seriesValue(profile, exercise, set); current[field] = value; }
  saveSet(profile: ProfileId, exercise: Exercise, set: number): void {
    const key = this.seriesKey(profile, exercise.name, set);
    if (!this.setValues[key]) this.seriesValue(profile, exercise, set);
    const value = this.setValues[key];
    const existing = this.sessions.find(s => s.profile === profile && s.exercise === exercise.name && s.set === set && this.isToday(s.date));
    if (existing) { existing.reps = value.reps; existing.weight = value.weight; existing.done = !existing.done; }
    else this.sessions.unshift({ date: new Date().toISOString(), profile, exercise: exercise.name, set, reps: value.reps, weight: value.weight, done: true });
    this.checked[`${this.today.toDateString()}-${profile}-${exercise.name}`] = Array.from({ length: exercise.sets }, (_, i) => this.isSetDone(profile, exercise.name, i + 1)).every(Boolean);
    this.persist();
  }
  toggleExercise(profile: ProfileId, exercise: string): void {
    const key = `${this.today.toDateString()}-${profile}-${exercise}`; this.checked[key] = !this.checked[key];
    const planExercise = this.listExercises(this.todayPlan[profile]).find(e => e.name === exercise);
    if (planExercise) {
      if (this.checked[key]) for (let set = 1; set <= planExercise.sets; set++) { if (!this.isSetDone(profile, exercise, set)) this.sessions.unshift({ date: new Date().toISOString(), profile, exercise, set, reps: Number(planExercise.reps.match(/[\d]+/)?.[0] ?? 10), weight: Number(planExercise.weight.match(/[\d.]+/)?.[0] ?? 0), done: true }); }
      else this.sessions = this.sessions.filter(s => !(this.isToday(s.date) && s.profile === profile && s.exercise === exercise));
    }
    this.persist();
  }
  setRoutine(profile: ProfileId, value: string): void { this.plans[this.selectedDay][profile] = value || 'Descanso'; this.persist(); }
  addExercise(): void { const name = this.newExercise.trim(); if (!name) return; const list = this.exercises['Rutina personalizada'] ?? (this.exercises['Rutina personalizada'] = []); list.push({ name, sets: 3, reps: '10–12', weight: '0 kg', rest: 60, muscle: 'General' }); this.newExercise = ''; this.persist(); this.notify('Ejercicio agregado a rutina personalizada'); }
  removeExercise(routine: string, index: number): void { this.exercises[routine]?.splice(index, 1); this.persist(); this.notify('Ejercicio eliminado'); }
  startTimer(seconds = 60): void { this.stopTimer(); this.timerSeconds = seconds; this.timerRunning = true; this.timer = setInterval(() => { if (this.timerSeconds > 0) this.timerSeconds--; else { this.stopTimer(); this.notify('¡Descanso terminado!'); } }, 1000); }
  pauseTimer(): void { if (this.timerRunning) { this.stopTimer(); } else { this.timerRunning = true; this.timer = setInterval(() => { if (this.timerSeconds > 0) this.timerSeconds--; else { this.stopTimer(); this.notify('¡Descanso terminado!'); } }, 1000); } }
  stopTimer(): void { if (this.timer) clearInterval(this.timer); this.timer = undefined; this.timerRunning = false; }
  get timerLabel(): string { return `${Math.floor(this.timerSeconds / 60).toString().padStart(2, '0')}:${(this.timerSeconds % 60).toString().padStart(2, '0')}`; }
  private snapshot(): GymDuoState { return { plans: this.plans, sessions: this.sessions, checked: this.checked, setValues: this.setValues, exercises: this.exercises, names: this.names, goals: this.goals, profileSetupDone: this.profileSetupDone }; }
  private applySnapshot(data: GymDuoState): void {
    if (Array.isArray(data.plans)) this.plans = data.plans as DayPlan[];
    if (Array.isArray(data.sessions)) this.sessions = data.sessions as Session[];
    if (data.checked && typeof data.checked === 'object') this.checked = data.checked as Record<string, boolean>;
    if (data.setValues && typeof data.setValues === 'object') this.setValues = data.setValues as Record<string, { reps: number; weight: number }>;
    if (data.exercises && typeof data.exercises === 'object') this.exercises = data.exercises as Record<string, Exercise[]>;
    if (data.names && typeof data.names === 'object') this.names = data.names as Record<ProfileId, string>;
    if (data.goals && typeof data.goals === 'object') this.goals = data.goals as Record<ProfileId, string>;
    this.profileSetupDone = data.profileSetupDone === true || this.names.mujer !== 'Valentina' || this.names.hombre !== 'Andrés';
  }
  private async restoreSupabaseSession(): Promise<void> {
    try { const user = await this.supabase.currentUser(); if (user) await this.activateUser(user.id); }
    catch { this.notify('No se pudo comprobar la sesión de Supabase. Intenta iniciar sesión.'); }
  }
  private async activateUser(userId: string): Promise<void> {
    this.userId = userId;
    this.loggedIn = true;
    try {
      const remoteState = await this.supabase.loadState(userId);
      if (remoteState) { this.applySnapshot(remoteState); this.saveLocalSnapshot(); }
      else await this.supabase.saveState(userId, this.snapshot());
      this.showProfileSetup = !this.profileSetupDone;
      this.syncErrorShown = false;
    } catch {
      this.showProfileSetup = !this.profileSetupDone;
      this.notify('Cuenta conectada. Ejecuta el SQL de Supabase para activar la sincronización de datos.');
    }
  }
  private saveLocalSnapshot(): void { try { localStorage.setItem('gymduo-v1', JSON.stringify(this.snapshot())); } catch { /* Remote storage remains authoritative when available. */ } }
  private persist(): void {
    this.saveLocalSnapshot();
    if (this.userId) void this.supabase.saveState(this.userId, this.snapshot()).then(() => this.syncErrorShown = false).catch(() => {
      if (!this.syncErrorShown) { this.syncErrorShown = true; this.notify('No se pudo sincronizar. Revisa la configuración de Supabase.'); }
    });
  }
  saveSettings(): void {
    if (this.names.mujer.trim() && this.names.hombre.trim()) this.profileSetupDone = true;
    this.persist();
    this.notify('Perfiles actualizados');
  }
  saveProfileNames(): void {
    this.names.mujer = this.names.mujer.trim();
    this.names.hombre = this.names.hombre.trim();
    if (!this.names.mujer || !this.names.hombre) { this.notify('Escriban ambos nombres para continuar'); return; }
    this.profileSetupDone = true;
    this.showProfileSetup = false;
    this.persist();
    this.notify('¡El equipo D&L está listo!');
  }
  async authenticate(): Promise<void> {
    this.authError = '';
    const email = this.authEmail.trim().toLowerCase();
    if (!email || !this.authPassword) { this.authError = 'Ingresa tu correo y contraseña para continuar.'; return; }
    if (this.authMode === 'register' && this.authPassword.length < 8) { this.authError = 'Usa una contraseña de al menos 8 caracteres.'; return; }
    try {
      const result = this.authMode === 'register'
        ? await this.supabase.signUp(email, this.authPassword)
        : await this.supabase.signIn(email, this.authPassword);
      if (result.error) { this.authError = this.authMessage(result.error.message); return; }
      localStorage.setItem('gymdl-registered-email', email);
      this.authPassword = '';
      if (!result.data.session) {
        this.authMode = 'login';
        this.authError = 'Cuenta creada. Confirma tu correo electrónico y luego inicia sesión.';
        return;
      }
      await this.activateUser(result.data.session.user.id);
    } catch { this.authError = 'No se pudo conectar con Supabase. Comprueba tu conexión e inténtalo de nuevo.'; }
  }
  private authMessage(message: string): string {
    if (/invalid login credentials/i.test(message)) return 'El correo o la contraseña no coinciden.';
    if (/already registered/i.test(message)) return 'Este correo ya tiene cuenta. Inicia sesión.';
    if (/email not confirmed/i.test(message)) return 'Confirma tu correo desde el enlace que te enviamos.';
    if (/password should be at least/i.test(message)) return 'Usa una contraseña de al menos 8 caracteres.';
    return message;
  }
  async logout(): Promise<void> {
    try { await this.supabase.signOut(); }
    catch { this.notify('No se pudo cerrar sesión en Supabase.'); }
    finally { this.userId = null; this.loggedIn = false; this.page = 'dashboard'; }
  }
  notify(message: string): void { this.toast = message; setTimeout(() => this.toast = '', 2400); }
}
