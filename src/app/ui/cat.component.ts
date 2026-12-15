import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Alanita en versión dibujo: duerme durante el descanso y se despierta cuando ya casi toca seguir. */
@Component({
  selector: 'app-cat', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.awake]': 'awake()', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 120 100">
      <g class="body">
        <path class="tail" d="M88 78c18 2 26-8 22-20" />
        <ellipse cx="60" cy="78" rx="34" ry="18" />
        <g class="head">
          <path d="M30 40 34 14 50 30ZM90 40 86 14 70 30Z" />
          <circle cx="60" cy="46" r="27" />
          <path class="inner" d="M35 34 36 21 45 30ZM85 34 84 21 75 30Z" />
          <g class="closed"><path d="M44 46q5 4 10 0M66 46q5 4 10 0" /></g>
          <g class="open"><circle cx="49" cy="45" r="4.200" /><circle cx="71" cy="45" r="4.200" /><circle cx="50.500" cy="43.500" r="1.300" class="shine" /><circle cx="72.500" cy="43.500" r="1.300" class="shine" /></g>
          <path class="nose" d="M57 54h6l-3 3.500z" />
          <path class="whisk" d="M40 56H24M40 60l-14 4M80 56h16M80 60l14 4" />
          @if (level() === 0) { <path class="tear" d="M47 50q-2 5 0 7q2-2 0-7z" /> }
          @if (level() >= 2) { <g class="bow"><path d="M70 22l-10-8v16zM70 22l10-8v16z" /><circle cx="70" cy="22" r="3.500" /></g> }
          @if (level() >= 3) { <g class="shades"><rect x="38" y="39" width="20" height="12" rx="5" /><rect x="62" y="39" width="20" height="12" rx="5" /><path d="M58 44h4" /></g> }
          @if (level() >= 4) { <path class="crown" d="M42 18 46 2l8 10 6-12 6 12 8-10 4 16z" /> }
        </g>
      </g>
      <g class="zz"><text x="92" y="24">z</text><text x="102" y="12">z</text></g>
    </svg>`,
  styles: `
    :host { display: block; color: var(--on) }
    svg { width: 100%; height: 100%; overflow: visible }
    .body { fill: currentColor; transform-origin: 60px 90px; animation: breathe 2.6s ease-in-out infinite }
    .inner { fill: #f4b0ce }
    .tail { fill: none; stroke: currentColor; stroke-width: 7; stroke-linecap: round; transform-origin: 88px 78px; animation: wag 3s ease-in-out infinite }
    .closed path, .whisk { fill: none; stroke: var(--c); stroke-width: 2.400; stroke-linecap: round }
    .open circle { fill: var(--c) } .open .shine { fill: currentColor }
    .nose { fill: #f4b0ce }
    .tear { fill: #8fd3ff }
    .bow path, .bow circle { fill: #ff5c8a }
    .shades rect { fill: #111 } .shades path { stroke: #111; stroke-width: 3 }
    .crown { fill: #ffcf3f; stroke: #b8860b; stroke-width: 1.500; animation: shine 2s ease-in-out infinite alternate }
    @keyframes shine { to { filter: brightness(1.3) } }
    .open { display: none }
    .zz { fill: currentColor; font: 800 14px var(--display) }
    .zz text { animation: zz 2.4s ease-in-out infinite } .zz text + text { animation-delay: 1.2s; font-size: 18px }
    :host(.awake) .open { display: block } :host(.awake) .closed, :host(.awake) .zz { display: none }
    :host(.awake) .head { transform-origin: 60px 50px; animation: perk .6s var(--out) both, tilt 1.4s .6s ease-in-out infinite alternate }
    :host(.awake) .tail { animation-duration: .5s }
    @keyframes breathe { 50% { transform: scaleY(.95) } }
    @keyframes wag { 50% { transform: rotate(14deg) } }
    @keyframes zz { from { opacity: 0; transform: translate(-6px, 8px) } 40% { opacity: 1 } to { opacity: 0; transform: translate(4px, -10px) } }
    @keyframes perk { from { transform: translateY(8px) } 60% { transform: translateY(-6px) } }
    @keyframes tilt { to { transform: rotate(-8deg) } }`
})
export class CatComponent {
  readonly awake = input(false);
  /** Ánimo según la llama: 0 triste, 2 moño, 3 gafas, 4 corona. */
  readonly level = input(1);
}
