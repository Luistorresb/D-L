import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, inject, input, output, viewChild } from '@angular/core';

export type Sky = 'day' | 'sunset' | 'night';
export const skyNow = (hour = new Date().getHours()): Sky => hour >= 6 && hour < 16 ? 'day' : hour >= 16 && hour < 19 ? 'sunset' : 'night';

/** El mar de los siete colores, del horizonte a la orilla. */
const SEA = ['#0d3f94', '#1263b8', '#1688d0', '#18a8d8', '#2bc6cf', '#6cdfd0', '#b4efdb'];
const SKIES: Record<Sky, [number, string][]> = {
  day: [[0, '#4cc0ec'], [.6, '#a5e3f2'], [1, '#e8f9f1']],
  sunset: [[0, '#3a1a5c'], [.55, '#b23a78'], [.85, '#f5795f'], [1, '#ffc27a']],
  night: [[0, '#060a20'], [.7, '#14265c'], [1, '#2d4f96']]
};
const TINT: Record<Sky, string> = { day: 'transparent', sunset: 'rgba(170, 50, 90, .13)', night: 'rgba(5, 10, 40, .5)' };
const PINK = '#ec8db9', BLUE = '#86b9ee';

interface Bit { x: number; y: number; vx: number; vy: number; life: number; size: number; heart: boolean; color: string; }

/** Escena viva en canvas: el dedo levanta olas, cada toque salpica y los dos flotadores se acercan con `near`. */
@Component({
  selector: 'app-sea', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas aria-hidden="true" (pointermove)="move($event)" (pointerdown)="down($event)"></canvas>`,
  styles: `:host { display: block; overflow: hidden } canvas { display: block; width: 100%; height: 100%; touch-action: pan-y }`
})
export class SeaComponent implements AfterViewInit, OnDestroy {
  /** Nombres de los dos integrantes. */
  readonly names = input.required<[string, string]>();
  /** 0 = lejos, 1 = juntos. */
  readonly near = input(0);
  readonly compact = input(false);
  readonly sky = input<Sky>(skyNow());
  readonly touched = output();

  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private ctx!: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private t = 0;
  private last = 0;
  private frame = 0;
  private visible = true;
  private gap = 0;
  private hug = false;
  private hop = [0, 0];
  private swell = { x: 0, power: 0 };
  private bits: Bit[] = [];
  private floats = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  private resize?: ResizeObserver;
  private watch?: IntersectionObserver;

  ngAfterViewInit(): void {
    this.ctx = this.canvas().nativeElement.getContext('2d')!;
    this.zone.runOutsideAngular(() => {
      this.resize = new ResizeObserver(() => this.fit());
      this.resize.observe(this.host.nativeElement);
      this.watch = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.play(); });
      this.watch.observe(this.host.nativeElement);
      this.fit();
    });
  }
  ngOnDestroy(): void { cancelAnimationFrame(this.frame); this.resize?.disconnect(); this.watch?.disconnect(); }

  private fit(): void {
    const el = this.canvas().nativeElement, dpr = Math.min(2, devicePixelRatio || 1);
    this.w = this.host.nativeElement.clientWidth; this.h = this.host.nativeElement.clientHeight;
    if (!this.w || !this.h) return;
    el.width = this.w * dpr; el.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.play();
    if (this.still) this.draw();
  }
  private play(): void {
    if (this.still) return;
    cancelAnimationFrame(this.frame);
    this.last = performance.now();
    const loop = (now: number): void => {
      if (!this.visible) return;
      const dt = Math.min(.05, (now - this.last) / 1000);
      this.last = now; this.t += dt;
      this.step(dt); this.draw();
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  // --- Toques ---------------------------------------------------------------
  move(e: PointerEvent): void { this.swell = { x: e.offsetX, power: Math.min(1, this.swell.power + .12) }; }
  down(e: PointerEvent): void {
    const x = e.offsetX, y = e.offsetY, hit = this.floats.findIndex(f => Math.hypot(f.x - x, f.y - y) < 52);
    this.swell = { x, power: 1 };
    if (hit >= 0) { this.hop[hit] = 1; this.burst(this.floats[hit].x, this.floats[hit].y - 20, 9, true); }
    else this.burst(x, y, 16, false);
    navigator.vibrate?.(15);
    this.touched.emit();
  }
  private burst(x: number, y: number, n: number, heart: boolean): void {
    if (this.still) return;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = heart ? 60 + Math.random() * 90 : 110 + Math.random() * 170;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, size: heart ? 8 + Math.random() * 10 : 2 + Math.random() * 4, heart, color: heart ? (i % 2 ? '#ffcf3f' : '#ffe08a') : '#f2fffc' });
    }
  }

  private step(dt: number): void {
    this.swell.power *= Math.pow(.25, dt);
    this.hop = this.hop.map(v => Math.max(0, v - dt * 1.5));
    this.gap += (this.near() - this.gap) * Math.min(1, dt * 1.3);
    const hug = this.near() >= 1 && this.gap > .97;
    if (hug && (!this.hug || Math.random() < dt * 1.6)) this.burst((this.floats[0].x + this.floats[1].x) / 2, this.floats[0].y - 26, this.hug ? 1 : 14, true);
    this.hug = hug;
    for (const b of this.bits) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt * (b.heart ? .55 : 1.1);
      b.vy += (b.heart ? -8 : 420) * dt; if (b.heart) b.vx *= Math.pow(.3, dt);
    }
    this.bits = this.bits.filter(b => b.life > 0);
  }

  // --- Dibujo ---------------------------------------------------------------
  private get horizon(): number { return this.h * (this.compact() ? .34 : .58); }
  private get shore(): number { return this.compact() ? this.h * 1.02 : Math.min(this.h * .86, this.h - 128); }
  private wave(x: number, i: number): number {
    const amp = (1.5 + i * 1.25) * (this.compact() ? .7 : 1), t = this.t;
    const base = this.horizon + (this.shore - this.horizon) * Math.pow(i / 7, 1.25);
    const lift = this.swell.power * (6 + i * 4) * Math.exp(-(((x - this.swell.x) / 95) ** 2)) * Math.cos(t * 7 - i * .7);
    return base + Math.sin(x * (.021 - i * .0016) + t * (1 + i * .13) + i * 1.9) * amp + Math.sin(x * .009 - t * .7 + i) * amp * .7 + lift;
  }

  private draw(): void {
    const { ctx, w, h } = this, sky = this.sky(), hor = this.horizon;
    const g = ctx.createLinearGradient(0, 0, 0, hor);
    for (const [stop, color] of SKIES[sky]) g.addColorStop(stop, color);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (sky === 'night') this.stars();
    this.sun(hor, sky);

    for (let i = 0; i < 7; i++) {
      this.layer(i, SEA[i], sky);
      if (i === 3) this.drawFloats();
    }
    if (!this.compact()) { this.sand(sky); this.palm(); }
    for (const b of this.bits) {
      ctx.globalAlpha = Math.min(1, b.life * 1.6); ctx.fillStyle = b.color;
      if (b.heart) this.heart(b.x, b.y, b.size); else { ctx.beginPath(); ctx.arc(b.x, b.y, b.size, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  private layer(i: number, color: string, sky: Sky): void {
    const { ctx, w, h } = this;
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, this.wave(x, i));
    ctx.lineTo(w + 8, h); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    if (sky !== 'day') { ctx.fillStyle = TINT[sky]; ctx.fill(); }
    // Brillos que corren sobre cada franja
    ctx.fillStyle = sky === 'sunset' ? 'rgba(255, 214, 150, .55)' : 'rgba(255, 255, 255, .4)';
    for (let k = 0; k < w / 70; k++) {
      const x = ((k * 97 + i * 53 + this.t * (9 + i * 3)) % (w + 60)) - 30, shine = Math.sin(this.t * 2 + k * 2.3 + i);
      if (shine > .1) { ctx.globalAlpha = shine; ctx.beginPath(); ctx.ellipse(x, this.wave(x, i) + 6 + i, 7 + i * 1.6, 1 + i * .12, 0, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  private sun(hor: number, sky: Sky): void {
    const { ctx, w } = this, r = this.compact() ? 26 : Math.min(w * .17, 92);
    const x = w * (this.compact() ? .84 : .72), y = hor - (sky === 'sunset' ? r * .35 : r * (this.compact() ? .5 : 1.15));
    const color = sky === 'night' ? '#f4f1dc' : sky === 'sunset' ? '#ffd98a' : '#fff3b8';
    const halo = ctx.createRadialGradient(x, y, r * .6, x, y, r * (2.5 + Math.sin(this.t) * .15));
    halo.addColorStop(0, color); halo.addColorStop(1, 'rgba(255, 240, 190, 0)');
    ctx.globalAlpha = .45; ctx.fillStyle = halo; ctx.fillRect(0, 0, w, hor + 20);
    ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }

  private stars(): void {
    const { ctx, w } = this;
    ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 46; k++) {
      ctx.globalAlpha = .25 + .6 * Math.abs(Math.sin(this.t * .8 + k * 1.7));
      ctx.beginPath(); ctx.arc((k * 137.5) % w, (k * 61.3) % (this.horizon * .85), k % 5 ? 1 : 1.8, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawFloats(): void {
    const { ctx, w } = this, small = this.compact(), r = small ? 17 : 30;
    const gap = this.still ? this.near() : this.gap, center = w * (small ? .8 : .4);
    const half = r * .86 + (1 - gap) * (small ? w * .07 : Math.min(w * .27, 210) - r * .86);
    [PINK, BLUE].forEach((color, i) => {
      const x = center + (i ? half : -half), hop = Math.sin(this.hop[i] * Math.PI) * 46;
      const y = this.wave(x, 3) - (small ? 1 : 3) - hop, tilt = (this.wave(x + 14, 3) - this.wave(x - 14, 3)) / 40 + (this.hop[i] ? Math.sin(this.hop[i] * 9) * .25 : 0);
      this.floats[i] = { x, y };
      ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(1, .52);
      const ring = (a: number, b: number): void => { ctx.beginPath(); ctx.arc(0, 0, r * .76, a, b); ctx.stroke(); };
      ctx.lineWidth = r * .5;
      ctx.translate(0, r * .16); ctx.strokeStyle = 'rgba(6, 30, 70, .3)'; ring(0, 7); ctx.translate(0, -r * .16);
      ctx.strokeStyle = color; ring(0, 7);
      ctx.strokeStyle = '#ffffff';
      for (let s = 0; s < 4; s++) ring(s * Math.PI / 2 + .25, s * Math.PI / 2 + .75);
      ctx.restore();
    });
    if (!small) this.labels(gap);
  }
  private labels(gap: number): void {
    const { ctx } = this, [a, b] = this.floats, names = this.names();
    ctx.font = '700 14px "Hanken Grotesk Variable", sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    const tag = (text: string, x: number, y: number, color: string): void => {
      const width = ctx.measureText(text).width + 22, cx = Math.min(this.w - width / 2 - 6, Math.max(width / 2 + 6, x));
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(cx - width / 2, y - 14, width, 28, 14); ctx.fill();
      ctx.fillStyle = '#19131a'; ctx.fillText(text, cx, y + 1);
    };
    if (gap > .8) { tag(`${names[0]} y ${names[1]}`, (a.x + b.x) / 2, Math.min(a.y, b.y) - 40, '#ffffff'); return; }
    tag(names[0], a.x, a.y - 38, PINK); tag(names[1], b.x, b.y - 38, BLUE);
  }

  private sand(sky: Sky): void {
    const { ctx, w, h } = this, y = (x: number): number => this.shore + Math.sin(x * .012 + 1) * 7 + Math.sin(this.t * .9 + x * .004) * 7;
    const path = (lift: number): void => { ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, y(x) - lift); ctx.lineTo(w + 8, h); ctx.closePath(); };
    path(7); ctx.fillStyle = 'rgba(255, 255, 255, .85)'; ctx.fill();
    path(0); ctx.fillStyle = { day: '#f3dfb4', sunset: '#f0c8a0', night: '#b5b3b8' }[sky]; ctx.fill();
  }

  private palm(): void {
    const { ctx, w, h } = this, sway = Math.sin(this.t * .9) * 5 + this.swell.power * 5, size = Math.min(w * .3, 150);
    const bx = w + 6, by = h * .93, tx = w - size * .62 + sway, ty = this.horizon + (this.shore - this.horizon) * .68;
    ctx.strokeStyle = '#12312b'; ctx.lineCap = 'round'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(w - size * .12, (by + ty) / 2, tx, ty); ctx.stroke();
    ctx.fillStyle = '#12312b';
    for (let k = 0; k < 8; k++) {
      const a = Math.PI + k * Math.PI / 7 + Math.sin(this.t * 1.1 + k) * .05, len = size * (.8 + (k % 3) * .1);
      const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * .5 + len * .34, mx = tx + Math.cos(a) * len * .55, my = ty + Math.sin(a) * len * .75 - 10;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my - 9, ex, ey); ctx.quadraticCurveTo(mx, my + 15, tx, ty + 6); ctx.fill();
    }
    ctx.lineCap = 'butt';
  }

  /** Estrella de cinco puntas: la chispa del equipo. */
  private heart(x: number, y: number, s: number): void {
    const { ctx } = this;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? s * .45 : s, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  }
}
