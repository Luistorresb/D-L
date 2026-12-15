import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { flameLevel } from '../core/fun';

/** La llama del equipo: crece con los días seguidos y se apaga (con humito) si alguno falla. */
@Component({
  selector: 'app-flame', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-level]': 'level()', '[class.risk]': 'risk()', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 100 120">
      @if (level() === 0) {
        <g class="smoke"><circle cx="50" cy="70" r="7" /><circle cx="56" cy="52" r="9" /><circle cx="46" cy="32" r="11" /></g>
        <ellipse class="ember" cx="50" cy="104" rx="20" ry="6" />
      } @else {
        <g class="fire" [style.--s]="scale()">
          <path class="outer" d="M50 6C62 30 84 44 84 74a34 34 0 0 1-68 0c0-16 8-26 14-32 2 10 6 16 12 18C40 40 42 22 50 6Z" />
          <path class="mid" d="M50 40c8 14 22 22 22 40a22 22 0 0 1-44 0c0-10 6-16 10-20 2 6 4 9 8 10-2-12 0-20 4-30Z" />
          <path class="core" d="M50 70c5 7 12 11 12 20a12 12 0 0 1-24 0c0-6 4-10 6-12 1 3 3 4 5 5 0-5 0-9 1-13Z" />
        </g>
        @if (level() >= 3) { @for (s of sparks; track $index) { <circle class="spark" [attr.cx]="s.x" cy="40" r="2.400" [style.animation-delay.s]="s.d" /> } }
      }
      <ellipse class="base" cx="50" cy="112" rx="30" ry="5" />
    </svg>`,
  styles: `
    :host { display: block; width: 100%; height: 100% }
    svg { width: 100%; height: 100%; overflow: visible }
    .fire { transform-origin: 50px 110px; transform-box: view-box; animation: dance 1.1s ease-in-out infinite alternate }
    .fire path { transform-origin: 50px 110px; transform-box: view-box }
    .outer { fill: #ff7a2f; animation: lick 0.8s ease-in-out infinite alternate }
    .mid { fill: #ffb12a; animation: lick 0.6s .1s ease-in-out infinite alternate-reverse }
    .core { fill: #fff1a8 }
    :host([data-level='4']) .outer { fill: #ff4f6d } :host([data-level='4']) .mid { fill: #ff9b2f }
    @keyframes dance { from { transform: scale(var(--s, 1)) skewX(-3deg) } to { transform: scale(var(--s, 1)) skewX(3deg) scaleY(1.04) } }
    @keyframes lick { to { transform: scaleY(1.08) scaleX(.95) } }
    .fire { filter: drop-shadow(0 0 10px rgba(255, 140, 40, .55)) }
    :host([data-level='4']) .fire { filter: drop-shadow(0 0 18px rgba(255, 80, 100, .7)) }
    :host(.risk) .fire { animation-duration: .35s }
    .spark { fill: #ffd36b; animation: spark 1.6s ease-out infinite }
    @keyframes spark { from { transform: translateY(0); opacity: 1 } to { transform: translateY(-40px); opacity: 0 } }
    .smoke circle { fill: #8a8f99; opacity: .4; animation: smoke 3s ease-in-out infinite }
    .smoke circle:nth-child(2) { animation-delay: .6s } .smoke circle:nth-child(3) { animation-delay: 1.2s }
    @keyframes smoke { 0% { transform: translateY(10px); opacity: 0 } 40% { opacity: .45 } 100% { transform: translateY(-24px); opacity: 0 } }
    .ember { fill: #5a3a30 }
    .base { fill: rgba(0, 0, 0, .25) }
    @media (prefers-reduced-motion: reduce) { .fire, .fire path, .spark, .smoke circle { animation: none } }`
})
export class FlameComponent {
  readonly days = input(0);
  readonly risk = input(false);
  readonly level = computed(() => flameLevel(this.days()));
  readonly scale = computed(() => [0, .55, .72, .88, 1][this.level()]);
  readonly sparks = [{ x: 34, d: 0 }, { x: 62, d: .5 }, { x: 46, d: 1 }, { x: 70, d: 1.3 }];
}
