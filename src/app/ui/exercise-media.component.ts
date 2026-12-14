import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Exercise } from '../core/models';

/** Demostración en bucle: alterna la posición inicial y la final del movimiento. */
@Component({
  selector: 'app-media', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (exercise().custom) {
      <span class="none display" aria-hidden="true">{{ exercise().name.charAt(0) }}</span>
    } @else {
      <img [src]="src() + '-0.webp'" [alt]="exercise().name + ', posición inicial'" loading="lazy" decoding="async">
      <img class="end" [src]="src() + '-1.webp'" [alt]="exercise().name + ', posición final'" loading="lazy" decoding="async">
    }`,
  host: { '[class.loop]': 'mode() === "loop"', '[class.show-end]': 'mode() === "end"', '[class.cardio]': 'exercise().unit === "min"' },
  styles: `
    :host { position: relative; display: block; overflow: hidden; background: #cfcfda; isolation: isolate }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: grayscale(1) contrast(1.08) brightness(1.08) }
    .end { opacity: 0 }
    :host(.show-end) .end { opacity: 1 }
    :host(.loop) .end { animation: rep 2.6s ease-in-out infinite }
    :host(.loop.cardio) .end { animation-duration: 6s }
    .none { position: absolute; inset: 0; display: grid; place-items: center; font-size: 3rem; color: var(--ink-2) }
    @keyframes rep { 0%, 42% { opacity: 0 } 50%, 90% { opacity: 1 } 98%, 100% { opacity: 0 } }
    @media (prefers-reduced-motion: reduce) { :host(.loop) .end { animation: none; opacity: 1; clip-path: inset(0 0 0 50%) } }`
})
export class ExerciseMediaComponent {
  readonly exercise = input.required<Exercise>();
  readonly mode = input<'loop' | 'start' | 'end'>('loop');
  readonly src = computed(() => `exercises/${this.exercise().id}`);
}
