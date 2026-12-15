import { CountDirective } from './count.directive';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { CAT_MOOD, FLAME_NAME, flameLevel } from '../core/fun';
import { GymStore } from '../core/gym-store';
import { PROFILES, ProfileId } from '../core/models';
import { play } from '../core/sound';
import { CatComponent } from './cat.component';
import { ConfettiComponent } from './confetti.component';
import { FlameComponent } from './flame.component';

const PET_LINES: string[][] = [
  ['Miau… me pongo triste sin llama. ¡Enciéndanla hoy!', 'Snif. Un entrenito y vuelvo a ronronear.', 'Les guardo la cobijita hasta que vuelvan a entrenar.'],
  ['¡Prrr! Así se empieza.', 'Miau, sigan así y me pongo moño.', '¿Me dan un coco? Me lo gané animando.', 'Ronroneo oficial de equipo 🐾'],
  ['¡Mi moño brilla por ustedes!', 'Prrr… qué pareja tan constante.', 'Miau miau: ¡a la hoguera vamos!', 'Hoy me siento muy orgullosa.'],
  ['Gafas puestas: modo playa 😎', '¡San Andrés nos espera, miau!', 'Prrr, esto ya es una hoguera.', 'Voy empacando el bloqueador.'],
  ['Su majestad Alanita aprueba este gym 👑', '¡Volcán! Nadie nos para, miau.', 'Prrr real. Sigan así, campeones.', 'Corona puesta. Ustedes son leyenda.']
];

/** Marcador del equipo: la llama, Alanita, los cocos de cada uno, el duelo de hoy y los premios. */
@Component({
  selector: 'app-game', standalone: true, imports: [CountDirective, CatComponent, ConfettiComponent, FlameComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="game neon" [attr.data-lv]="lv()" aria-label="Marcador del equipo">
      <div class="col">
        <div class="reactor" [class.off]="!flame().days" [class.risk]="flame().risk">
          <p class="tag">Llama del equipo</p>
          <button class="core" [class.boost]="heat() > 0" [style.--heat]="heat()" (click)="stoke()" [attr.aria-label]="'Avivar la llama: ' + flame().days + ' días seguidos'">
            <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
              <circle class="track" cx="60" cy="60" r="54" pathLength="100" />
              <circle class="prog" cx="60" cy="60" r="54" pathLength="100" [style.stroke-dasharray]="progress() + ' 100'" />
            </svg>
            <i class="orbit o1"></i><i class="orbit o2"></i><i class="glow"></i>
            @if (flame().days) { @for (e of embers; track $index) { <i class="ember" [style.--x.px]="e.x" [style.--d.s]="e.d" [style.--t.s]="e.t"></i> } }
            @for (k of [burst()]; track k) { @if (k) { @for (a of rays; track a) { <i class="ray" [style.--a.deg]="a"></i> } } }
            <app-flame [days]="flame().days" [risk]="flame().risk" />
          </button>
          <p class="count"><b class="display num" [count]="flame().days"></b><span>{{ flame().days === 1 ? 'día seguido' : 'días seguidos' }}</span></p>
          <span class="badge">{{ icons[lv()] }} {{ flameName() }}</span>
          @if (combo() >= 3) { @for (k of [combo()]; track k) { <span class="combo num" aria-live="polite">x{{ combo() }} {{ combo() >= 10 ? '¡Arde!' : '' }}</span> } }
        </div>

        <ol class="path" aria-label="Niveles de la llama">
          @for (n of names; track $index) {
            <li [class.done]="$index < lv()" [class.now]="$index === lv()"><i>{{ icons[$index] }}</i><span>{{ n }}</span></li>
          }
        </ol>

        <p class="status" [class.alert]="flame().risk">{{ status() }}</p>

        <div class="pair" [class.half]="todayCount() === 1" [class.full]="todayCount() === 2" aria-label="Quién ya entrenó hoy">
          @for (p of profiles; track p; let i = $index) {
            @if (i === 1) { <span class="link" aria-hidden="true"><i></i></span> }
            <div class="av" [attr.data-p]="p" [class.on]="store.trained(p, store.today())">
              <span class="face display">{{ store.name(p).charAt(0) }}<em>{{ store.trained(p, store.today()) ? '🔥' : '⏳' }}</em></span>
              <small>{{ store.name(p) }}</small>
            </div>
          }
        </div>
      </div>

      <div class="col">
        <div class="alana" [class.purr]="purr()">
          <button class="kitty" (click)="pet()" aria-label="Mimar a Alanita">
            <span class="halo" aria-hidden="true"></span>
            <span class="cushion" aria-hidden="true"></span>
            <app-cat [level]="catLevel()" [awake]="catLevel() > 0 || !!purr()" />
            @for (k of [purr()]; track k) { @if (k) { @for (h of hearts; track $index) { <i class="heart" aria-hidden="true" [style.--x.px]="h.x" [style.--d.s]="h.d">{{ h.e }}</i> } } }
          </button>
          <div class="talk">
            <p class="tag">Alanita</p>
            @for (k of [line()]; track k) { <p class="bubble" aria-live="polite">{{ line() || mood() }}</p> }
            <div class="meter" role="img" [attr.aria-label]="'Ánimo ' + catLevel() + ' de 4'">
              @for (i of [1, 2, 3, 4]; track i) { <i [class.on]="catLevel() >= i">♥</i> }
            </div>
            <small class="muted">Tócala para mimarla · {{ pets() }} {{ pets() === 1 ? 'mimo' : 'mimos' }}</small>
          </div>
        </div>

        <div class="coins">
          @for (p of profiles; track p) {
            <div class="coin" [attr.data-p]="p">
              <i class="ico" aria-hidden="true">🥥</i>
              <span class="nm">{{ store.name(p) }}</span>
              <b class="num" [count]="store.coins(p)"></b>
              @if (gain()[p]; as g) { @for (k of [g.key]; track k) { <span class="gain num" aria-hidden="true">+{{ g.n }} 🥥</span> } }
            </div>
          }
          <button class="prize" (click)="shop.set(true)"><span aria-hidden="true">🎁</span> Canjear premios</button>
        </div>

        <div class="duel">
          <p class="tag">Duelo de hoy</p>
          <div class="vs">
            <div class="side" data-p="mujer" [class.win]="duel().mujer > duel().hombre"><small>{{ store.name('mujer') }}</small><b class="display num" [count]="duel().mujer"></b><span>series</span></div>
            <span class="vsb display" aria-hidden="true">VS</span>
            <div class="side" data-p="hombre" [class.win]="duel().hombre > duel().mujer"><small>{{ store.name('hombre') }}</small><b class="display num" [count]="duel().hombre"></b><span>series</span></div>
          </div>
          <div class="bar" role="img" [attr.aria-label]="duelText()">
            <i data-p="mujer" [style.flex-grow]="duel().mujer + .5"></i>
            <i data-p="hombre" [style.flex-grow]="duel().hombre + .5"></i>
          </div>
          <p class="muted">{{ duelText() }}</p>
        </div>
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
    .game { --h: #8b95a5; --h2: #5d6675; display: grid; gap: 14px; padding: 16px; border-radius: 26px; overflow: hidden; background: radial-gradient(130% 70% at 50% 0%, color-mix(in srgb, var(--h) 22%, transparent), transparent 62%), var(--paper) }
    .game[data-lv='1'] { --h: #ffc04d; --h2: #ff8a2a } .game[data-lv='2'] { --h: #ff9a2e; --h2: #ff5a1f }
    .game[data-lv='3'] { --h: #ff6a2b; --h2: #ff2d55 } .game[data-lv='4'] { --h: #ff3d7f; --h2: #8a3dff }
    .col { display: grid; gap: 14px; align-content: start; min-width: 0 }
    .reactor { position: relative; display: grid; justify-items: center; gap: 4px; text-align: center }
    .core { position: relative; display: grid; place-items: center; width: min(190px, 52vw); aspect-ratio: 1; margin-top: 6px; border-radius: 50%; -webkit-tap-highlight-color: transparent; transition: transform .35s var(--spring) }
    .core:active { transform: scale(.94) }
    .core app-flame { position: relative; width: 52%; height: 62%; transform: scale(calc(1 + var(--heat, 0) * .012)); transition: transform .3s var(--spring); filter: drop-shadow(0 6px 22px color-mix(in srgb, var(--h) 60%, transparent)) }
    .core.boost app-flame { animation: jump .35s var(--spring) }
    @keyframes jump { 40% { transform: scale(calc(1.12 + var(--heat, 0) * .012)) translateY(-6px) } }
    .ring { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible }
    .ring circle { fill: none; stroke-width: 5; stroke-linecap: round }
    .track { stroke: color-mix(in srgb, var(--ink) 10%, transparent) }
    .prog { stroke: var(--h); filter: drop-shadow(0 0 6px var(--h)); transition: stroke-dasharray 1.2s var(--out) }
    .orbit { position: absolute; border-radius: 50%; border: 1.5px dashed color-mix(in srgb, var(--h) 55%, transparent); pointer-events: none }
    .o1 { inset: 9%; animation: spin 14s linear infinite } .o2 { inset: 17%; border-style: dotted; border-width: 2px; animation: spin 9s linear infinite reverse }
    @keyframes spin { to { transform: rotate(1turn) } }
    .glow { position: absolute; inset: 22%; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--h) 55%, transparent), transparent 70%); filter: blur(10px); animation: pulse 2.4s ease-in-out infinite }
    .off .glow, .off .o1, .off .o2 { animation-play-state: paused; opacity: .45 }
    .risk .glow { animation-duration: .7s }
    @keyframes pulse { 50% { transform: scale(1.18); opacity: .7 } }
    .ember { position: absolute; left: 50%; bottom: 30%; width: 5px; height: 5px; border-radius: 50%; background: var(--h); box-shadow: 0 0 8px var(--h), 0 0 2px #fff; opacity: 0; animation: rise var(--t) var(--d) ease-out infinite; pointer-events: none }
    @keyframes rise { 0% { opacity: 0; transform: translate(0, 0) scale(1) } 15% { opacity: 1 } 100% { opacity: 0; transform: translate(var(--x), -95px) scale(.2) } }
    .ray { position: absolute; left: 50%; top: 50%; width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: var(--h2); box-shadow: 0 0 12px var(--h); animation: ray .7s var(--out) forwards; pointer-events: none }
    @keyframes ray { from { transform: rotate(var(--a)) translateY(-20px) scale(1.4) } to { opacity: 0; transform: rotate(var(--a)) translateY(-96px) scale(.2) } }
    .count { display: flex; align-items: baseline; gap: 8px; margin-top: 2px }
    .count b { font-size: clamp(2.8rem, 14vw, 3.8rem); line-height: .9; background: linear-gradient(180deg, var(--ink) 30%, var(--h)); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 0 18px color-mix(in srgb, var(--h) 45%, transparent)) }
    .count span { font-weight: 700; color: var(--ink-2); font-size: .85rem; text-transform: uppercase; letter-spacing: .1em }
    .badge { padding: 5px 14px; border-radius: 999px; font-weight: 800; font-size: .85rem; letter-spacing: .04em; color: #fff; background: linear-gradient(90deg, var(--h), var(--h2)); box-shadow: 0 6px 20px -6px var(--h); text-transform: uppercase }
    .off .badge { background: var(--ground); color: var(--ink-2); box-shadow: none }
    .combo { position: absolute; top: 34px; right: 4%; padding: 4px 10px; border-radius: 12px; font-weight: 900; color: #fff; background: var(--h2); box-shadow: 0 0 18px var(--h); animation: pop .4s var(--spring) both; rotate: 8deg }
    @keyframes pop { from { transform: scale(.3); opacity: 0 } }
    .path { display: grid; grid-template-columns: repeat(5, 1fr); list-style: none; margin: 0; padding: 0; position: relative }
    .path::before { content: ''; position: absolute; left: 10%; right: 10%; top: 17px; height: 3px; border-radius: 3px; background: color-mix(in srgb, var(--ink) 10%, transparent) }
    .path li { position: relative; display: grid; justify-items: center; gap: 4px; font-size: .64rem; font-weight: 700; color: var(--ink-2); text-align: center }
    .path li i { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; font-style: normal; font-size: 1rem; background: var(--ground); box-shadow: inset 0 0 0 1.5px var(--line); filter: grayscale(1); opacity: .55; transition: .4s var(--out) }
    .path li.done i { filter: none; opacity: 1; box-shadow: inset 0 0 0 2px var(--h) }
    .path li.now i { filter: none; opacity: 1; background: linear-gradient(135deg, var(--h), var(--h2)); box-shadow: 0 0 0 4px color-mix(in srgb, var(--h) 25%, transparent), 0 0 22px var(--h); animation: beat 1.6s ease-in-out infinite }
    .path li.now span { color: var(--ink) }
    @keyframes beat { 50% { transform: scale(1.12) } }
    .status { font-weight: 650; font-size: .92rem; line-height: 1.35; text-align: center; padding: 10px 12px; border-radius: 16px; background: color-mix(in srgb, var(--h) 10%, var(--ground)) }
    .status.alert { color: var(--warn); box-shadow: inset 0 0 0 1.5px var(--warn); animation: blink 1.6s ease-in-out infinite }
    @keyframes blink { 50% { opacity: .6 } }
    .pair { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 6px; padding: 0 6px }
    .av { display: grid; justify-items: center; gap: 4px; font-weight: 700; font-size: .8rem }
    .face { position: relative; display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; font-size: 1.5rem; color: var(--c); background: color-mix(in srgb, var(--c) 14%, var(--ground)); box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--c) 35%, transparent); opacity: .7; transition: .4s var(--out) }
    .face em { position: absolute; right: -6px; bottom: -4px; font-style: normal; font-size: .95rem }
    .av.on .face { opacity: 1; color: var(--on); background: var(--c); box-shadow: 0 0 0 4px color-mix(in srgb, var(--c) 28%, transparent), 0 0 24px var(--c) }
    .link { position: relative; height: 6px; border-radius: 6px; background: color-mix(in srgb, var(--ink) 10%, transparent); overflow: hidden }
    .link i { position: absolute; inset: 0; width: 0; background: linear-gradient(90deg, var(--ella, #ff5c8a), var(--h), var(--el, #3d8bff)); transition: width .8s var(--out) }
    .half .link i { width: 50% } .full .link i { width: 100%; box-shadow: 0 0 14px var(--h) }
    .full .link::after { content: ''; position: absolute; top: 0; bottom: 0; width: 30%; background: linear-gradient(90deg, transparent, #fff9, transparent); animation: flow 1.4s linear infinite }
    @keyframes flow { from { left: -30% } to { left: 100% } }
    .alana { display: grid; grid-template-columns: 118px 1fr; align-items: center; gap: 12px; padding: 12px; border-radius: 22px; background: linear-gradient(135deg, color-mix(in srgb, var(--ella, #ff5c8a) 16%, var(--ground)), var(--ground)); box-shadow: inset 0 0 0 1px var(--line) }
    .kitty { position: relative; display: grid; place-items: end center; height: 108px; -webkit-tap-highlight-color: transparent; --c: var(--ink); --on: var(--ella) }
    .kitty app-cat { position: relative; width: 104px; height: 88px; transition: transform .3s var(--spring) }
    .kitty:active app-cat { transform: scale(.92) }
    .purr app-cat { animation: hop .5s var(--spring) }
    @keyframes hop { 40% { transform: translateY(-14px) rotate(-6deg) } }
    .halo { position: absolute; inset: 6px 4px 14px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--ella, #ff5c8a) 35%, transparent), transparent 70%); animation: pulse 3s ease-in-out infinite }
    .cushion { position: absolute; bottom: 0; left: 6%; right: 6%; height: 22px; border-radius: 50%; background: linear-gradient(180deg, #c9a8ff, #7a4dff); box-shadow: 0 8px 18px -6px #7a4dff }
    .heart { position: absolute; left: 50%; top: 30%; font-style: normal; font-size: 1.1rem; opacity: 0; animation: love 1.2s var(--d) var(--out) forwards; pointer-events: none }
    @keyframes love { 0% { opacity: 0; transform: translate(0, 10px) scale(.4) } 25% { opacity: 1 } 100% { opacity: 0; transform: translate(var(--x), -70px) scale(1.2) } }
    .talk { display: grid; gap: 6px; min-width: 0 }
    .bubble { position: relative; padding: 9px 12px; border-radius: 16px 16px 16px 4px; font-weight: 650; font-size: .9rem; line-height: 1.3; background: var(--paper); box-shadow: var(--lift); animation: pop .35s var(--spring) both }
    .meter { display: flex; gap: 4px }
    .meter i { font-style: normal; font-size: 1.05rem; color: color-mix(in srgb, var(--ink) 18%, transparent); transition: .4s var(--spring) }
    .meter i.on { color: var(--ella, #ff5c8a); text-shadow: 0 0 10px var(--ella, #ff5c8a); transform: scale(1.1) }
    .talk small { font-size: .74rem }
    .coins { display: grid; grid-template-columns: 1fr 1fr; gap: 8px }
    .coin { position: relative; display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto; column-gap: 10px; align-items: center; padding: 10px 12px; border-radius: 18px; background: linear-gradient(135deg, color-mix(in srgb, var(--c) 26%, var(--ground)), var(--ground)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 30%, transparent); overflow: hidden }
    .coin .ico { grid-row: span 2; font-style: normal; font-size: 1.6rem; animation: flip 4s ease-in-out infinite }
    @keyframes flip { 0%, 80% { transform: rotateY(0) } 90% { transform: rotateY(180deg) } 100% { transform: rotateY(360deg) } }
    .coin .nm { font-weight: 700; font-size: .78rem; color: var(--ink-2) }
    .coin b { font-size: 1.45rem; line-height: 1 }
    .gain { position: absolute; right: 10px; top: 6px; font-weight: 800; color: var(--c); animation: gain 1.6s var(--out) both }
    @keyframes gain { 0% { transform: translateY(10px) scale(.5); opacity: 0 } 30% { transform: translateY(-4px) scale(1.2); opacity: 1 } 100% { transform: translateY(-30px); opacity: 0 } }
    .prize { grid-column: 1 / -1; position: relative; overflow: hidden; min-height: 48px; border-radius: 999px; font-weight: 800; color: #1b1205; background: linear-gradient(90deg, #ffcf3f, #ffb12a, #ff8a2a); box-shadow: 0 10px 24px -10px #ff8a2a; transition: transform .3s var(--spring) }
    .prize::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, #fff8 50%, transparent 65%); animation: sweep 3s ease-in-out infinite }
    @keyframes sweep { from { transform: translateX(-120%) } 50%, to { transform: translateX(120%) } }
    .prize:active { transform: scale(.96) }
    .duel { display: grid; gap: 8px; padding: 12px; border-radius: 22px; background: var(--ground) }
    .vs { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px }
    .side { display: grid; justify-items: center; padding: 8px; border-radius: 16px; transition: .4s var(--out) }
    .side small { font-weight: 700; font-size: .78rem; color: var(--ink-2) }
    .side b { font-size: 2.1rem; line-height: 1; color: var(--c) }
    .side span { font-size: .68rem; text-transform: uppercase; letter-spacing: .1em; color: var(--ink-2) }
    .side.win { background: color-mix(in srgb, var(--c) 14%, transparent); box-shadow: inset 0 0 0 1.5px var(--c), 0 0 20px -6px var(--c) }
    .side.win small::before { content: '👑 ' }
    .vsb { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; font-size: .95rem; font-weight: 900; color: #fff; background: linear-gradient(135deg, var(--ella, #ff5c8a), var(--el, #3d8bff)); box-shadow: 0 0 18px -2px var(--ella, #ff5c8a); animation: beat 2s ease-in-out infinite }
    .bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; gap: 3px }
    .bar i { background: var(--c); flex-basis: 0; transition: flex-grow .8s var(--out); box-shadow: 0 0 10px var(--c) }
    .duel .muted { font-size: .85rem; text-align: center }
    @media (prefers-reduced-motion: reduce) { .game *, .game *::before, .game *::after { animation: none !important } }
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
    @media (min-width: 900px) { .game { padding: 28px 32px; grid-template-columns: 1fr 1fr; column-gap: 28px } }`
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
  readonly lv = this.catLevel;
  readonly names = FLAME_NAME;
  readonly icons = ['💨', '✨', '🔥', '☄️', '🌋'];
  readonly progress = computed(() => { const d = this.flame().days, next = [3, 3, 7, 14, 0][this.lv()]; return next ? Math.min(100, Math.round(d / next * 100)) : 100; });
  readonly todayCount = computed(() => this.profiles.filter(p => this.store.trained(p, this.store.today())).length);
  readonly embers = Array.from({ length: 9 }, (_, i) => ({ x: Math.round(Math.sin(i * 2.3) * 46), d: +(i * .37).toFixed(2), t: +(1.8 + (i % 4) * .45).toFixed(2) }));
  readonly rays = Array.from({ length: 12 }, (_, i) => i * 30);
  readonly hearts = ['💗', '💖', '🐾', '💕', '✨', '💗'].map((e, i) => ({ e, x: (i - 2.5) * 22, d: i * .07 }));
  readonly burst = signal(0);
  readonly heat = signal(0);
  readonly combo = signal(0);
  readonly purr = signal(0);
  readonly pets = signal(+(localStorage.getItem('dl-mimos') ?? 0) || 0);
  readonly line = signal('');
  private comboTimer = 0;
  private lineTimer = 0;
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

  /** Tocar la llama la aviva: chispas, saltito y combo si tocan rápido. */
  stoke(): void {
    this.burst.set(Date.now());
    this.combo.update(c => c + 1);
    this.heat.set(Math.min(20, this.combo()));
    play(this.combo() % 10 === 0 ? 'boom' : 'pop');
    navigator.vibrate?.(12);
    clearTimeout(this.comboTimer);
    this.comboTimer = window.setTimeout(() => { this.combo.set(0); this.heat.set(0); }, 1200);
  }
  /** Tocar a Alanita: maúlla, salta, suelta corazones y dice algo. */
  pet(): void {
    this.purr.set(Date.now());
    this.pets.update(n => n + 1);
    localStorage.setItem('dl-mimos', String(this.pets()));
    play('meow');
    navigator.vibrate?.(20);
    const pool = PET_LINES[this.lv()], prev = this.line();
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (next === prev) next = pool[(pool.indexOf(next) + 1) % pool.length];
    this.line.set(next);
    clearTimeout(this.lineTimer);
    this.lineTimer = window.setTimeout(() => { this.line.set(''); this.purr.set(0); }, 4000);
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
