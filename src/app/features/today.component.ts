import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { STARS, helloText } from '../core/cheers';
import { isShared, kindText, rxText } from '../core/format';
import { GymStore } from '../core/gym-store';
import { Exercise, PROFILES, ProfileId, Rx } from '../core/models';
import { WEEKDAYS } from '../core/plan';
import { CelebrationComponent, Finished } from '../ui/celebration.component';
import { ExerciseMediaComponent } from '../ui/exercise-media.component';
import { IconComponent } from '../ui/icon.component';
import { SeaComponent } from '../ui/sea.component';

@Component({
  selector: 'app-today', standalone: true, imports: [CelebrationComponent, SeaComponent, ExerciseMediaComponent, IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './today.component.html', styleUrl: './today.component.scss'
})
export class TodayComponent {
  readonly store = inject(GymStore);
  readonly train = output<number>();
  readonly edit = output();
  readonly progress = output();
  readonly trip = output();
  readonly profiles = PROFILES;
  readonly weekdays = WEEKDAYS;
  readonly isShared = isShared;
  readonly kindText = kindText;

  readonly picked = signal<number | null>(null);
  readonly index = computed(() => this.picked() ?? this.store.todayIndex());
  readonly day = computed(() => this.store.days()[this.index()]);
  readonly date = computed(() => this.store.dateOf(this.index()));
  readonly isToday = computed(() => this.index() === this.store.todayIndex());
  readonly shared = computed(() => this.day().stations.filter(isShared).length);
  /** Mitad abierta del panel doble. */
  readonly open = signal<ProfileId | null>(null);
  readonly focus = signal<Record<ProfileId, number>>({ mujer: 0, hombre: 0 });

  readonly started = computed(() => PROFILES.some(p => this.store.progress(p, this.day(), this.date()) > 0));
  readonly finished = computed(() => PROFILES.every(p => this.store.progress(p, this.day(), this.date()) === 100));
  readonly next = computed(() => {
    for (let i = 1; i <= 7; i++) {
      const at = (this.index() + i) % 7;
      if (this.store.days()[at].stations.length) return at;
    }
    return null;
  });

  readonly hello = computed(() => {
    const me = this.store.me();
    if (me === 'mujer' || me === 'hombre') return { name: this.store.name(me), text: helloText(this.store.voice(me), this.store.today().getDate()) };
    return { name: `${this.store.name('mujer')} y ${this.store.name('hombre')}`, text: 'Juntos llegan más lejos. Vamos con toda.' };
  });
  /** Ejercicio recién terminado, con su celebración abierta. */
  readonly finishedItem = signal<Finished | null>(null);

  /** Marca el ejercicio como hecho sin cronómetro. Si ya lo estaba, reabre las estrellas. */
  finish(p: ProfileId, rx: Rx): void {
    const { value, kg } = this.store.planned(p, rx), sets = this.store.finish(p, rx, value, kg);
    this.finishedItem.set({ p, rx, sets: sets.length ? sets : Array.from({ length: rx.sets }, (_, i) => i + 1) });
  }
  isDone(p: ProfileId, rx: Rx): boolean { return this.store.doneSets(p, rx, this.date()) === rx.sets; }
  stars(p: ProfileId, rx: Rx): number { return this.store.stars(p, rx, this.date()); }
  markLabel(p: ProfileId, rx: Rx): string {
    const stars = this.stars(p, rx), what = `${this.store.exercise(rx.ex).name}, ${this.store.name(p)}`;
    return !this.isDone(p, rx) ? `Marcar como hecho ${what}` : stars ? `${what}: ${STARS[stars - 1]}. Cambiar calificación` : `Calificar ${what}`;
  }
  markText(p: ProfileId, rx: Rx): string {
    const stars = this.stars(p, rx);
    return !this.isDone(p, rx) ? 'Marcar hecho' : stars ? '★'.repeat(stars) : 'Hecho';
  }

  pick(i: number): void { this.picked.set(i); this.open.set(null); this.focus.set({ mujer: 0, hombre: 0 }); }
  toggle(p: ProfileId): void { this.open.update(o => o === p ? null : p); }
  show(p: ProfileId, i: number): void { this.focus.update(f => ({ ...f, [p]: i })); }

  list(p: ProfileId): { ex: Exercise; rx: Rx; done: number }[] {
    return this.day().stations.flatMap(s => {
      const rx = s[p];
      return rx ? [{ ex: this.store.exercise(rx.ex), rx, done: this.store.doneSets(p, rx, this.date()) }] : [];
    });
  }
  hero(p: ProfileId): Exercise | undefined {
    const list = this.list(p);
    // Él arranca mostrando otro ejercicio, para que las dos mitades no se vean iguales.
    const start = p === 'hombre' ? list.findIndex((item, i) => item.ex.id !== this.list('mujer')[i]?.ex.id) : 0;
    const at = this.focus()[p] || (this.open() === p ? 0 : Math.max(0, start));
    return (list[at] ?? list[0])?.ex;
  }
  text(p: ProfileId, rx: Rx): string { return rxText(rx, this.store.exercise(rx.ex), this.store.suggest(p, rx).kg); }
  raised(p: ProfileId, rx: Rx): number { return this.store.suggest(p, rx).raised; }
}
