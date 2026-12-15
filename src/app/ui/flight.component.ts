import { CountDirective } from './count.directive';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GymStore } from '../core/gym-store';

/** El avión avanza de casa a San Andrés con cada día que entrenan. */
@Component({
  selector: 'app-flight', standalone: true, imports: [CountDirective], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flight hud" aria-label="Rumbo a San Andrés">
      <div class="head">
        <p class="tag">Rumbo a San Andrés</p>
        <p class="pct num"><span [count]="pct()"></span>%</p>
      </div>
      <svg viewBox="0 0 320 130" role="img" [attr.aria-label]="'El avión lleva ' + pct() + ' por ciento del camino'">
        <defs>
          <linearGradient id="sea" x1="0" x2="1"><stop offset="0" stop-color="#1b6fa8" /><stop offset=".6" stop-color="#18a7b5" /><stop offset="1" stop-color="#5fe0c8" /></linearGradient>
        </defs>
        <rect x="0" y="0" width="320" height="130" rx="22" fill="url(#sea)" />
        <g class="waves"><path d="M0 100q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" /><path d="M-20 116q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" /></g>
        <g class="home"><rect x="16" y="64" width="34" height="26" rx="4" /><path d="M12 66 33 48l21 18z" /><rect x="28" y="76" width="10" height="14" class="door" /></g>
        <text x="33" y="110" class="lbl">Casa</text>
        <g class="isle"><ellipse cx="282" cy="90" rx="30" ry="9" /><path class="palm" d="M282 88q-3-20 4-34" /><path class="leaf" d="M286 54q14-6 22 4M286 54q-12-8-22 0M286 54q4-12 16-12M286 54q-6-12-18-10" /></g>
        <text x="282" y="112" class="lbl">San Andrés</text>
        <path id="route" class="route" d="M42 58Q160 -10 276 58" pathLength="100" />
        <path class="done" d="M42 58Q160 -10 276 58" pathLength="100" [style.stroke-dasharray]="pct() + ' 100'" />
        <g class="plane" [attr.transform]="'translate(' + spot().x + ' ' + spot().y + ') rotate(' + spot().a + ')'">
          <path d="M-12 0 10-3 14 0 10 3zM-2-1-8-11h4L4-1zM-2 1-8 11h4L4 1zM-12 0-15-5h3l3 5z" />
        </g>
      </svg>
      <p class="muted">{{ line() }}</p>
    </section>`,
  styles: `
    .flight { display: grid; gap: 8px; align-content: start; padding: 16px; border-radius: 26px; background: var(--paper); box-shadow: var(--lift) }
    .head { display: flex; align-items: baseline; justify-content: space-between }
    .kicker { font-weight: 700; font-size: .85rem; text-transform: uppercase; letter-spacing: .06em; color: var(--ink-2) }
    .pct { font-size: 1.6rem }
    svg { width: 100%; max-width: 560px; height: auto; display: block; margin: 0 auto }
    .muted { font-size: .88rem; line-height: 1.3 }
    .waves path { fill: none; stroke: rgba(255, 255, 255, .35); stroke-width: 2; animation: wave 4s linear infinite }
    .waves path + path { animation-duration: 6s; opacity: .6 }
    @keyframes wave { to { transform: translateX(-40px) } }
    .home rect, .home path { fill: #f7efe4 } .home .door { fill: #ec8db9 }
    .isle ellipse { fill: #f3d9a4 } .palm { fill: none; stroke: #7a5230; stroke-width: 3; stroke-linecap: round } .leaf { fill: none; stroke: #2fa36b; stroke-width: 3.500; stroke-linecap: round }
    .lbl { fill: #fff; font: 700 10px var(--body); text-anchor: middle }
    .route { fill: none; stroke: rgba(255, 255, 255, .55); stroke-width: 2; stroke-dasharray: 2 4 }
    .done { fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; transition: stroke-dasharray 1.2s var(--out) }
    .plane { transition: transform 1.2s var(--out) }
    .plane path { fill: #fff; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, .35)); animation: bob 2s ease-in-out infinite alternate }
    @keyframes bob { to { transform: translateY(-3px) } }
    @media (prefers-reduced-motion: reduce) { .waves path, .plane path { animation: none } }`
})
export class FlightComponent {
  readonly store = inject(GymStore);
  readonly pct = computed(() => Math.round(this.store.flight() * 100));
  /** Punto de la curva de casa a la isla, y hacia dónde mira el avión. */
  readonly spot = computed(() => {
    const t = this.store.flight(), p0 = [42, 58], c = [160, -10], p1 = [276, 58];
    const at = (k: number) => (1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * c[k] + t * t * p1[k];
    const d = (k: number) => 2 * (1 - t) * (c[k] - p0[k]) + 2 * t * (p1[k] - c[k]);
    return { x: at(0), y: at(1), a: Math.atan2(d(1), d(0)) * 180 / Math.PI };
  });
  readonly line = computed(() => {
    const p = this.pct(), n = this.store.tripInfo();
    if (p >= 100) return '¡Aterrizaron! Cada entreno los trajo hasta la isla.';
    if (p >= 75) return 'Ya se ve el mar de siete colores por la ventanilla.';
    if (p >= 50) return 'Pasaron la mitad del vuelo. Abróchense el cinturón… y el abdomen.';
    if (p >= 20) return 'El avión ya despegó. Cada día de entreno lo acerca a la isla.';
    return n.active ? 'Cada día que entrenan, el avión avanza. Si no entrenan, se queda quieto.' : 'Cada día que entrenan, el avión avanza.';
  });
}
