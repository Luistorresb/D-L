import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GymStore } from '../core/gym-store';
import { PROFILES } from '../core/models';
import { ExerciseMediaComponent } from '../ui/exercise-media.component';

/** Una sola cuenta para los dos: aquí cada celular dice de quién es. */
@Component({
  selector: 'app-who', standalone: true, imports: [ExerciseMediaComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="display">¿Quién eres?</h1>
    <div class="halves">
      @for (p of profiles; track p) {
        <button class="half" [attr.data-p]="p" (click)="store.setMe(p)">
          <app-media [exercise]="store.exercise(p === 'mujer' ? 'hip-thrust' : 'swing')" />
          <span class="display">{{ store.name(p) }}</span>
        </button>
      }
    </div>
    <button class="btn ghost" (click)="store.setMe('duo')">Estamos los dos en este celular</button>`,
  styles: `
    :host { display: grid; grid-template-rows: auto 1fr auto; gap: 22px; min-height: 100dvh; max-width: 1240px; margin: 0 auto; padding: 36px 20px calc(24px + env(safe-area-inset-bottom)) }
    h1 { font-size: clamp(2.3rem, 9vw, 4.5rem) }
    .halves { display: grid; border-radius: 28px; overflow: hidden }
    .half { position: relative; overflow: hidden; min-height: 180px; background: var(--c); color: var(--on) }
    .half:focus-visible { outline-color: var(--on); outline-offset: -8px }
    app-media { position: absolute; inset: 0; background: none; mix-blend-mode: luminosity; opacity: .4; transition: transform .6s var(--out) }
    .half:hover app-media { transform: scale(1.05) }
    .half span { position: relative; display: block; padding: 0 16px; font-size: clamp(2.2rem, 11vw, 5rem); overflow-wrap: anywhere }
    .btn { justify-self: center; white-space: normal }
    @media (min-width: 800px) { .halves { grid-template-columns: 1fr 1fr } .half span { font-size: clamp(2.6rem, 5vw, 5rem) } }`
})
export class WhoComponent {
  readonly store = inject(GymStore);
  readonly profiles = PROFILES;
}
