import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { GymStore } from './core/gym-store';
import { AuthComponent } from './features/auth.component';
import { LibraryComponent } from './features/library.component';
import { PlayerComponent } from './features/player.component';
import { ProgressComponent } from './features/progress.component';
import { TeamComponent } from './features/team.component';
import { TodayComponent } from './features/today.component';
import { WeekComponent } from './features/week.component';
import { WhoComponent } from './features/who.component';
import { ExerciseSheetComponent } from './ui/exercise-sheet.component';
import { IconComponent, IconName } from './ui/icon.component';

type Page = 'today' | 'week' | 'library' | 'progress' | 'team';

@Component({
  selector: 'app-root', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthComponent, WhoComponent, TodayComponent, WeekComponent, LibraryComponent, ProgressComponent, TeamComponent, PlayerComponent, ExerciseSheetComponent, IconComponent],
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
  /** Día que se está entrenando a pantalla completa. */
  readonly training = signal<number | null>(null);

  constructor() { history.replaceState({ page: 'today' }, ''); }

  go(page: Page): void {
    if (page === this.page()) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    history.pushState({ page }, '');
    this.page.set(page);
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
    this.page.set(event.state?.page ?? 'today');
    this.training.set(event.state?.training ?? null);
  }
}
