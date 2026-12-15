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
}
