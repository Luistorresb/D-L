import { signal } from '@angular/core';

/** Tema claro u oscuro. Si nunca lo eligen, sigue al del celular. */
export type Theme = 'light' | 'dark';
const KEY = 'dl-tema';
const media = matchMedia('(prefers-color-scheme: light)');
const saved = (): Theme | null => { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; };

export const theme = signal<Theme>(saved() ?? (media.matches ? 'light' : 'dark'));

function apply(t: Theme): void {
  const root = document.documentElement;
  root.classList.add('theming');
  root.dataset['theme'] = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#eef0f6' : '#07080c');
  setTimeout(() => root.classList.remove('theming'), 450);
}
apply(theme());
media.addEventListener('change', e => { if (!saved()) { theme.set(e.matches ? 'light' : 'dark'); apply(theme()); } });

export function toggleTheme(): void {
  theme.set(theme() === 'light' ? 'dark' : 'light');
  localStorage.setItem(KEY, theme());
  apply(theme());
}
