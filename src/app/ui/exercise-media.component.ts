import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Exercise } from '../core/models';
import { isStretch } from '../core/stretch';

/** Demostración en bucle: alterna la posición inicial y la final del movimiento. */
@Component({
  selector: 'app-media', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (stretch()) {
      <svg class="fig" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="22" r="8" /><path d="M50 31v28M50 37 30 18M50 37 70 18M50 59 36 86M50 59 64 86" /></svg>
    } @else if (exercise().custom || exercise().photo === '') {
      <span class="none" aria-hidden="true"><b class="display">{{ exercise().name.charAt(0) }}</b><small>{{ exercise().muscle }}</small></span>
    } @else {
      <img [src]="src() + '-0.webp'" [alt]="exercise().name + ', posición inicial'" loading="lazy" decoding="async">
      <img class="end" [src]="src() + '-1.webp'" [alt]="exercise().name + ', posición final'" loading="lazy" decoding="async">
    }`,
  host: { '[class.loop]': 'mode() === "loop"', '[class.show-end]': 'mode() === "end"', '[class.cardio]': 'exercise().unit === "min"' },
  styles: `
    :host { position: relative; display: block; overflow: hidden; background: #1b1e23; isolation: isolate }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: grayscale(1) contrast(1.08) brightness(1.08) }
    .end { opacity: 0 }
    :host(.show-end) .end { opacity: 1 }
    :host(.loop) .end { animation: rep 2.6s ease-in-out infinite }
    :host(.loop.cardio) .end { animation-duration: 6s }
    .fig { position: absolute; inset: 12%; width: 76%; height: 76%; fill: none; stroke: #ec8db9; stroke-width: 6; stroke-linecap: round; animation: reach 2.4s ease-in-out infinite alternate; transform-origin: 50% 90% }
    .fig circle { fill: #ec8db9; stroke: none }
    @keyframes reach { to { transform: rotate(-12deg) scaleY(1.04) } }
    .none { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 2px; color: #cfd3da; background: radial-gradient(circle at 50% 40%, #2b3038, #15171b) }
    .none b { font-size: 3rem; line-height: 1 } .none small { font-size: .62rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; opacity: .7 }
    @keyframes rep { 0%, 42% { opacity: 0 } 50%, 90% { opacity: 1 } 98%, 100% { opacity: 0 } }
    @media (prefers-reduced-motion: reduce) { :host(.loop) .end { animation: none; opacity: 1; clip-path: inset(0 0 0 50%) } }`
})
export class ExerciseMediaComponent {
  readonly exercise = input.required<Exercise>();
  readonly mode = input<'loop' | 'start' | 'end'>('loop');
  readonly stretch = computed(() => isStretch(this.exercise().id));
  readonly src = computed(() => `exercises/${this.exercise().photo || this.exercise().id}`);
}
