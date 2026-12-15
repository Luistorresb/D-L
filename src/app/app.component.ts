import { PingComponent } from './ui/ping.component';
import { SendComponent } from './ui/send.component';
import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { GymStore } from './core/gym-store';
import { theme, toggleTheme } from './core/theme';
import { dayKey } from './core/state';
import { AuthComponent } from './features/auth.component';
import { LibraryComponent } from './features/library.component';
import { PlayerComponent } from './features/player.component';
import { ProgressComponent } from './features/progress.component';
import { TeamComponent } from './features/team.component';
import { TodayComponent } from './features/today.component';
import { TripComponent } from './features/trip.component';
import { WeekComponent } from './features/week.component';
import { WhoComponent } from './features/who.component';
import { ExerciseSheetComponent } from './ui/exercise-sheet.component';
import { IconComponent, IconName } from './ui/icon.component';
import { NewsComponent } from './ui/news.component';

type Page = 'today' | 'week' | 'library' | 'progress' | 'team';

@Component({
  selector: 'app-root', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PingComponent, SendComponent, AuthComponent, WhoComponent, TripComponent, NewsComponent, TodayComponent, WeekComponent, LibraryComponent, ProgressComponent, TeamComponent, PlayerComponent, ExerciseSheetComponent, IconComponent],
  templateUrl: './app.component.html', styleUrl: './app.component.scss'
})
export class AppComponent {
  readonly store = inject(GymStore);
  readonly nav: { id: Page; label: string; icon: IconName }[] = [
    { id: 'today', label: 'Hoy', icon: 'today' }, { id: 'week', label: 'Semana', icon: 'week' },
    { id: 'library', label: 'Ejercicios', icon: 'dumbbell' }, { id: 'progress', label: 'Progreso', icon: 'chart' },
    { id: 'team', label: 'Equipo', icon: 'team' }
  ];
  readonly page = signal<Page>('today');
  readonly theme = theme;
  readonly toggleTheme = toggleTheme;
  /** La barra de abajo se esconde al bajar leyendo y vuelve al subir. */
  readonly navHidden = signal(false);
  readonly scrolled = signal(false);
  readonly navIndex = computed(() => this.nav.findIndex(n => n.id === this.page()));
  private lastY = 0;

  @HostListener('window:scroll')
  onScroll(): void {
    const y = scrollY, d = y - this.lastY;
    this.scrolled.set(y > 8);
    if (Math.abs(d) < 6) return;
    this.navHidden.set(d > 0 && y > 140 && innerHeight + y < document.documentElement.scrollHeight - 40);
    this.lastY = y;
  }
  /** Día que se está entrenando a pantalla completa. */
  readonly training = signal<number | null>(null);

  readonly trip = signal(false);

  constructor() {
    history.replaceState({ page: 'today' }, '');
    // La postal del viaje recibe a cada uno la primera vez que entra en el día.
    effect(() => {
      if (!this.store.loggedIn() || this.store.needsSetup() || !this.store.me() || !this.store.tripInfo().active) return;
      const seen = `${dayKey(this.store.today())}|${this.store.me()}`;
      if (localStorage.getItem('dl-postal') === seen) return;
      localStorage.setItem('dl-postal', seen);
      if (this.training() === null) this.trip.set(true);
    }, { allowSignalWrites: true });
  }

  closeTrip(start: boolean): void {
    this.trip.set(false);
    if (start) this.train(this.store.todayIndex());
  }

  go(page: Page): void {
    if (page === this.page()) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    history.pushState({ page }, '');
    this.page.set(page);
    this.navHidden.set(false);
    scrollTo(0, 0);
  }
  train(day: number): void {
    history.pushState({ page: this.page(), training: day }, '');
    this.training.set(day);
  }
  stopTraining(): void { if (history.state?.training != null) history.back(); else this.training.set(null); }

  /** El botón atrás del celular vuelve a la pantalla anterior en vez de cerrar la app. */
  @HostListener('window:popstate', ['$event'])
  onBack(event: PopStateEvent): void {
    this.store.detail.set(null);
    this.trip.set(false);
    this.page.set(event.state?.page ?? 'today');
    this.training.set(event.state?.training ?? null);
  }
}
