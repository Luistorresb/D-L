import { CountDirective } from './count.directive';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { CAT_MOOD, FLAME_NAME, flameLevel } from '../core/fun';
import { GymStore } from '../core/gym-store';
import { PROFILES, ProfileId } from '../core/models';
import { play } from '../core/sound';
import { CatComponent } from './cat.component';
import { ConfettiComponent } from './confetti.component';
import { FlameComponent } from './flame.component';

/** Marcador del equipo: la llama, Alanita, los cocos de cada uno, el duelo de hoy y los premios. */
@Component({
  selector: 'app-game', standalone: true, imports: [CountDirective, CatComponent, ConfettiComponent, FlameComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="game neon" aria-label="Marcador del equipo">
      <div class="flame-box" [class.off]="!flame().days">
        <app-flame [days]="flame().days" [risk]="flame().risk" />
        <div>
          <p class="tag">Llama del equipo</p>
          <p class="big display"><span class="num" [count]="flame().days"></span> {{ flame().days === 1 ? 'día' : 'días' }}</p>
          <p class="name">{{ flameName() }}</p>
        </div>
      </div>
      <p class="status" [class.alert]="flame().risk">{{ status() }}</p>
      <div class="today" aria-label="Quién ya entrenó hoy">
        @for (p of profiles; track p) {
          <span [attr.data-p]="p" [class.on]="store.trained(p, store.today())"><i class="dot"></i>{{ store.name(p) }} {{ store.trained(p, store.today()) ? '🔥' : '⏳' }}</span>
        }
      </div>

      <div class="cat-row">
        <app-cat [level]="catLevel()" [awake]="catLevel() > 0" />
        <p>{{ mood() }}</p>
      </div>

      <div class="coins">
        @for (p of profiles; track p) {
          <div class="coin" [attr.data-p]="p">
            <span class="who"><i class="dot"></i>{{ store.name(p) }}</span>
            <b class="num"><span [count]="store.coins(p)"></span> <span aria-hidden="true">🥥</span></b>
            @if (gain()[p]; as g) { @for (k of [g.key]; track k) { <span class="gain num" aria-hidden="true">+{{ g.n }} 🥥</span> } }
          </div>
        }
        <button class="btn" (click)="shop.set(true)">🎁 Premios</button>
      </div>

      <div class="duel">
        <p class="tag">Duelo de hoy</p>
        <div class="bar" role="img" [attr.aria-label]="duelText()">
          <i data-p="mujer" [style.flex-grow]="duel().mujer + .5"><b class="num">{{ duel().mujer }}</b></i>
          <i data-p="hombre" [style.flex-grow]="duel().hombre + .5"><b class="num">{{ duel().hombre }}</b></i>
        </div>
        <p class="muted">{{ duelText() }}</p>
      </div>
    </section>

    @if (shop()) {
      <div class="back" (click)="shop.set(false)"></div>
      <section class="sheet" role="dialog" aria-modal="true" aria-label="Premios">
        @if (party()) { <app-confetti [hearts]="true" /> }
        <header><h2 class="display">Premios 🥥</h2><button class="x" (click)="shop.set(false)" aria-label="Cerrar">✕</button></header>
        <p class="muted">Ganan cocos con cada serie (1), cada día completo (10), cada reto (5) y cada día que entrenan juntos (3).</p>
        @if (buyer(); as p) {
          <p class="wallet" [attr.data-p]="p"><i class="dot"></i>{{ store.name(p) }} tiene <b class="num">{{ store.coins(p) }}</b> 🥥</p>
        } @else {
          <div class="who" role="group" aria-label="Quién canjea">
            @for (p of profiles; track p) { <button [class.on]="pick() === p" [attr.data-p]="p" (click)="pick.set(p)">{{ store.name(p) }} · {{ store.coins(p) }} 🥥</button> }
          </div>
        }
        <ul class="list">
          @for (r of store.rewards(); track r.id) {
            <li>
              <span>{{ r.title }}</span>
              <button class="buy" [disabled]="!payer() || store.coins(payer()!) < r.cost" (click)="buy(r.title, r.cost)">{{ r.cost }} 🥥</button>
              <button class="del" (click)="store.removeReward(r.id)" [attr.aria-label]="'Quitar ' + r.title">✕</button>
            </li>
          }
        </ul>
        <form (submit)="$event.preventDefault(); add()">
          <input [value]="title()" (input)="title.set($any($event.target).value)" maxlength="60" placeholder="Nuevo premio, ej. Noche de pizza" aria-label="Nuevo premio">
          <input class="cost num" type="number" min="5" [value]="cost()" (input)="cost.set(+$any($event.target).value)" aria-label="Cocos que cuesta">
          <button class="go" [disabled]="!title().trim()">Agregar</button>
        </form>
        @if (store.spends().length) {
          <h3>Canjeados</h3>
          <ul class="list spent">
            @for (s of store.spends().slice(0, 6); track s.id) {
              <li><span><i class="dot" [attr.data-p]="s.p"></i> {{ store.name(s.p) }}: {{ s.title }}</span><button class="del" (click)="store.undoSpend(s.id)" aria-label="Deshacer canje">↶</button></li>
            }
          </ul>
        }
      </section>
    }`,
  styles: `
    .game { display: grid; gap: 12px; padding: 16px; border-radius: 26px; background: radial-gradient(120% 90% at 10% 0%, rgba(255, 140, 50, .18), transparent 60%), var(--paper) }
    .flame-box { display: grid; grid-template-columns: 70px 1fr; align-items: center; gap: 12px }
    app-flame { height: 82px }
    .kicker { font-weight: 700; font-size: .85rem; text-transform: uppercase; letter-spacing: .06em; color: var(--ink-2) }
    .big { font-size: clamp(2rem, 9vw, 2.8rem); text-shadow: 0 0 24px rgba(255, 140, 50, .35) }
    .name { font-weight: 700; color: var(--warn) }
    .off .name { color: var(--ink-2) }
    .status { font-weight: 650; font-size: .92rem; line-height: 1.3 }
    .status.alert { color: var(--warn); animation: blink 1.6s ease-in-out infinite }
    @keyframes blink { 50% { opacity: .55 } }
    .today { display: flex; flex-wrap: wrap; align-items: flex-start; align-content: flex-start; gap: 8px }
    .today span { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; font-size: .88rem; border-radius: 999px; background: var(--ground); font-weight: 650; opacity: .7 }
    .today span.on { opacity: 1; box-shadow: inset 0 0 0 2px var(--c) }
    .cat-row { display: grid; grid-template-columns: 62px 1fr; align-items: center; gap: 10px; padding: 6px 12px; border-radius: 18px; font-size: .9rem; background: var(--ground); --c: var(--ink); --on: var(--ella) }
    .cat-row app-cat { height: 52px }
    .cat-row p { font-weight: 650 }
    .coins { display: grid; grid-template-columns: 1fr 1fr; gap: 8px }
    .coin { position: relative; display: grid; gap: 0; padding: 9px 12px; border-radius: 16px; background: color-mix(in srgb, var(--c) 18%, var(--ground)) }
    .who { display: flex; align-items: center; gap: 6px; font-weight: 650; font-size: .9rem }
    .coin b { font-size: 1.4rem }
    .gain { position: absolute; right: 12px; top: 8px; font-weight: 800; color: var(--c); animation: gain 1.6s var(--out) both }
    @keyframes gain { 0% { transform: translateY(10px) scale(.5); opacity: 0 } 30% { transform: translateY(-4px) scale(1.2); opacity: 1 } 100% { transform: translateY(-30px); opacity: 0 } }
    .coins .btn { grid-column: 1 / -1 }
    .duel { display: grid; gap: 8px }
    .bar { display: flex; height: 28px; border-radius: 999px; overflow: hidden; gap: 3px }
    .bar i { display: flex; align-items: center; padding: 0 12px; background: var(--c); color: var(--on); flex-basis: 0; transition: flex-grow .8s var(--out); min-width: 40px }
    .bar i + i { justify-content: flex-end }
    .back { position: fixed; inset: 0; z-index: 80; background: rgba(5, 6, 8, .6) }
    .sheet { position: fixed; left: 0; right: 0; bottom: 0; z-index: 81; max-height: 88dvh; overflow: auto; display: grid; gap: 14px; padding: 20px 18px calc(20px + env(safe-area-inset-bottom)); border-radius: 28px 28px 0 0; background: var(--paper); box-shadow: var(--lift); animation: up .45s var(--out) both }
    @media (min-width: 700px) { .sheet { left: 50%; width: 560px; transform: translateX(-50%); bottom: 20px; border-radius: 28px; animation: none } }
    @keyframes up { from { transform: translateY(100%) } }
    .sheet::before { content: ''; justify-self: center; width: 44px; height: 5px; margin: -8px 0 2px; border-radius: 9px; background: var(--line) }
    .sheet { box-shadow: var(--float) }
    .back { backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px) }
    header { display: flex; align-items: center; justify-content: space-between }
    h2 { font-size: 2rem }
    h3 { font-size: .95rem; color: var(--ink-2) }
    .x { width: 44px; height: 44px; border-radius: 50%; background: var(--ground); font-weight: 800 }
    .wallet { display: flex; align-items: center; gap: 8px; font-weight: 650 }
    .who button { min-height: 44px }
    .list { display: grid; gap: 8px; list-style: none; margin: 0; padding: 0 }
    .list li { display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 8px; padding: 8px 8px 8px 14px; border-radius: 16px; background: var(--ground); font-weight: 600 }
    .spent li { grid-template-columns: 1fr auto }
    .buy { min-height: 44px; padding: 0 14px; border-radius: 999px; background: #ffb12a; color: #1b1205; font-weight: 800 }
    .buy:disabled { opacity: .35 }
    .del { width: 40px; height: 40px; border-radius: 50%; color: var(--ink-2) }
    form { display: grid; grid-template-columns: 1fr 76px auto; gap: 8px }
    input { min-width: 0; height: 48px; padding: 0 12px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--ground); font-size: 1rem }
    .go { padding: 0 14px; border-radius: 14px; background: var(--ink); color: var(--on-ink); font-weight: 750 }
    .go:disabled { opacity: .4 }
    @media (min-width: 900px) { .game { padding: 28px 32px; grid-template-columns: 1fr 1fr; } .flame-box, .status, .today { grid-column: 1 } }`
})
export class GameComponent {
  readonly store = inject(GymStore);
  readonly profiles = PROFILES;
  readonly flame = this.store.flame;
  readonly shop = signal(false);
  readonly party = signal(false);
  readonly pick = signal<ProfileId>('mujer');
  readonly title = signal('');
  readonly cost = signal(50);
  readonly gain = signal<Partial<Record<ProfileId, { n: number; key: number }>>>({});

  readonly flameName = computed(() => FLAME_NAME[flameLevel(this.flame().days)]);
  readonly catLevel = computed(() => flameLevel(this.flame().days));
  readonly mood = computed(() => CAT_MOOD[this.catLevel()]);
  readonly buyer = computed<ProfileId | null>(() => { const me = this.store.me(); return me === 'mujer' || me === 'hombre' ? me : null; });
  readonly payer = computed(() => this.buyer() ?? this.pick());
  readonly status = computed(() => {
    const f = this.flame(), next = [0, 3, 7, 14, Infinity][flameLevel(f.days)];
    if (f.risk && f.todayCount === 1) return '¡Ojo! Ya entrenó uno. Si el otro no entrena hoy, la llama se apaga.';
    if (f.risk) return 'Hoy toca entrenar: si no van los dos, la llama se apaga.';
    if (!f.days) return 'La llama está apagada. El próximo día de entreno la vuelven a encender juntos.';
    const day = this.store.days()[this.store.todayIndex()];
    const rest = !day.stations.length ? 'Hoy es descanso: la llama aguanta. ' : '¡Hoy cumplieron los dos! ';
    return next === Infinity ? rest + 'Están en modo volcán. Nadie los para.' : `${rest}Faltan ${next - f.days} para ${FLAME_NAME[flameLevel(next)]}.`;
  });
  readonly duel = computed(() => ({ mujer: this.store.week().mujer.today, hombre: this.store.week().hombre.today }));
  readonly duelText = computed(() => {
    const d = this.duel(), [a, b] = [this.store.name('mujer'), this.store.name('hombre')];
    if (!d.mujer && !d.hombre) return 'Nadie ha hecho series hoy. ¿Quién arranca?';
    if (d.mujer === d.hombre) return `Empate a ${d.mujer} series. ¡Qué pareja tan pareja!`;
    const [win, lose] = d.mujer > d.hombre ? [a, b] : [b, a];
    return `${win} va ganando por ${Math.abs(d.mujer - d.hombre)}. ${lose}, ¡a remontar!`;
  });

  constructor() {
    let last: Record<ProfileId, number> | null = null;
    effect(() => {
      const now = { mujer: this.store.coins('mujer'), hombre: this.store.coins('hombre') };
      untracked(() => {
        if (last) for (const p of PROFILES) if (now[p] > last[p]) this.gain.update(g => ({ ...g, [p]: { n: now[p] - last![p], key: Date.now() } }));
        last = now;
      });
    });
  }

  buy(title: string, cost: number): void {
    const p = this.payer();
    if (!p || !this.store.redeem(p, title, cost)) return;
    play('fanfare');
    this.party.set(true);
    this.store.notify(`¡Canjeado! ${this.store.name(p === 'mujer' ? 'hombre' : 'mujer')} ya se enteró 🎁`);
    setTimeout(() => this.party.set(false), 3500);
  }
  add(): void {
    const t = this.title().trim();
    if (!t) return;
    this.store.addReward(t, Math.max(5, Math.round(this.cost() || 50)));
    this.title.set('');
  }
}
