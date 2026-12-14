import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const PATHS = {
  today: 'M13 2 4 14h7l-1 8 9-12h-7z',
  week: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5',
  dumbbell: 'M6.5 6v12M3 9v6M17.5 6v12M21 9v6M6.5 12h11',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  team: 'M9 15.5a6 6 0 1 1 0-12 6 6 0 0 1 0 12zM15 20.500a6 6 0 1 1 0-12 6 6 0 0 1 0 12z',
  play: 'M7 4.500v15l12-7.500z',
  pause: 'M8 5v14M16 5v14',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'M4.500 12.500l5 5 10-11',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  right: 'M5 12h14M13 6l6 6-6 6',
  left: 'M19 12H5M11 6l-6 6 6 6',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  video: 'M3 6h12v12H3zM15 10.500l6-3.500v10l-6-3.500',
  logout: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM16 16l5 5',
  swap: 'M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
  undo: 'M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9'
} as const;
export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="path()" /></svg>`,
  styles: `:host { display: inline-flex; flex: none; width: 1.35em; height: 1.35em } svg { width: 100%; height: 100% }`
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly path = computed(() => PATHS[this.name()]);
}
