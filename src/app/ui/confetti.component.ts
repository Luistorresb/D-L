import { ChangeDetectionStrategy, Component, input } from '@angular/core';

const COLORS = ['#ffffff', '#f4b0ce', '#9ccbf3', '#ffd86b', '#0d0f12'];

/** Lluvia de papelitos que cae una sola vez. Es decoración: no bloquea los toques. */
@Component({
  selector: 'app-confetti', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (c of pieces; track $index) {
    <i [style.left.%]="c.x" [style.background]="c.color" [style.--drift]="c.drift" [style.--turn]="c.turn" [style.animation-delay.ms]="c.delay" [style.animation-duration.ms]="c.time" [class.round]="c.round && !hearts()" [class.heart]="hearts() && c.round"></i>
  }`,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host { position: absolute; inset: 0; overflow: hidden; pointer-events: none }
    i { position: absolute; top: -24px; width: 10px; height: 18px; border-radius: 2px; animation: fall 3s cubic-bezier(.25, .5, .6, 1) both }
    .round { width: 12px; height: 12px; border-radius: 50% }
    .heart { width: 22px; height: 20px; border-radius: 0; background: #ff5d8f !important; clip-path: path('M11 19C5 14.500 0 11 0 6 0 2.500 2.600 0 5.700 0 8 0 10 1.400 11 3.300 12 1.400 14 0 16.300 0 19.400 0 22 2.500 22 6 22 11 17 14.500 11 19z') }
    @keyframes fall { 80% { opacity: 1 } 100% { transform: translate(var(--drift), 106dvh) rotate(var(--turn)); opacity: 0 } }
    @media (prefers-reduced-motion: reduce) { :host { display: none } }`
})
export class ConfettiComponent {
  /** En el último ejercicio del día, uno de cada dos papelitos es un corazón. */
  readonly hearts = input(false);
  readonly pieces = Array.from({ length: 70 }, (_, i) => ({
    x: Math.random() * 100, color: COLORS[i % COLORS.length], round: i % 2 === 0, delay: Math.random() * 700, time: 2200 + Math.random() * 1800,
    drift: `${Math.round(Math.random() * 160 - 80)}px`, turn: `${Math.round(Math.random() * 1400 - 700)}deg`
  }));
}
