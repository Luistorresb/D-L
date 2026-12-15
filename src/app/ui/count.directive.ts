import { Directive, ElementRef, effect, inject, input, untracked } from '@angular/core';

/** Cuenta animada: el número sube (o baja) hasta su valor en lugar de cambiar de golpe. */
@Directive({ selector: '[count]', standalone: true })
export class CountDirective {
  readonly count = input.required<number>();
  private readonly el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private shown = 0;
  private frame = 0;

  constructor() {
    effect(() => {
      const to = Math.round(this.count());
      untracked(() => this.run(to));
    });
  }

  private run(to: number): void {
    cancelAnimationFrame(this.frame);
    const from = this.shown, start = performance.now(), len = Math.min(1200, 300 + Math.abs(to - from) * 12);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) { this.paint(to); return; }
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / len), e = 1 - (1 - t) ** 3;
      this.paint(Math.round(from + (to - from) * e));
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  private paint(n: number): void { this.shown = n; this.el.textContent = n.toLocaleString('es-CO'); }
}
