/**
 * page.js — the page controller.
 *
 * Custom cursor · Munich clock · scroll-drawn route and sideways card reveal ·
 * smooth in-page navigation · the wiring for the globe (js/globe.js), the hero
 * wall (<photo-mosaic>, js/mosaic.js) and the shell (js/terminal.js) · the
 * globe's chapter HUD.
 *
 * index.html is plain HTML. This module finds what it drives by two hooks:
 *   data-ref="name"      an element it holds on to (see REFS below)
 *   data-action="name"   a click it handles (nav · theme · term-focus · release)
 * and keeps the three parts of the page that change with state up to date:
 * the clock text, the shell's scrollback, and the HUD (a <template> it clones).
 *
 * It loads as a module at the end of <body>, after the deferred element scripts
 * (photos.js, photo-slot.js, mosaic.js), so <photo-mosaic> is already upgraded.
 * The clock and the hero's fit are first set by the small inline script after
 * the hero, before first paint; this module keeps both current.
 */
import * as term from './terminal.js';

const ref = name => document.querySelector(`[data-ref="${name}"]`);

// The route's node circles, in data-ref order (node0, node1, …), as [x, y] in
// the stage's 1200px coordinates. Every node sits on a TURNING POINT of the
// curve — that is what lets the 30px label rule work (see README). A stop
// added between two of these lands where the curve runs flat and its label
// cannot clear the line; branch it off a node instead, as boas.lab does.
const NODES = [[150,120],[820,340],[250,560],[830,1100],[270,1360],[800,1600],[300,1830],[900,1990],[830,740]];

// prefers-reduced-motion: cards are simply in place (no slide-in) and in-page
// links jump instead of gliding. What follows the visitor's own pointer and
// scroll (the cursor, the route drawing to the scroll position) stays; the
// globe and the wall hold still on their own (js/globe.js, js/mosaic.js).
const STILL = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

class Page {
  // Munich wall clock + terminal scrollback ({ text, cls } per line; cls is
  // jos-echo for what you typed, jos-out for the reply) + the focused city
  clock = '';
  focus = null;
  termLines = [{ text: "~/jack shell — try 'help'", cls: 'jos-echo' }];
  // input that cancels an in-flight glideTo()
  glideBreak = ['wheel', 'touchstart', 'keydown'];
  // Cursor ring geometry. ringMax is its layout size in index.html and the
  // size it rasterizes at; ringRest is the resting scale, so the ring reads
  // as 32px idle and ringMax on [data-hot]. Change these together.
  ringMax = 64;              // layout px — integer so the border isn't quantized
  ringRest = 32 / 64;        // idle: renders as the original 32px / 1.5px ring
  ringHot = 60.8 / 64;       // [data-hot]: the original 1.9× — still ≤ 1
  wantCursor = true;         // custom cursor on
  wantGlow = true;           // background glow on

  constructor() {
    this.dotEl = ref('dot'); this.ringEl = ref('ring'); this.glowEl = ref('glow');
    this.pathEl = ref('path'); this.travelerEl = ref('traveler'); this.storyEl = ref('story');
    this.heroEl = ref('hero'); this.globeEl = ref('globe'); this.mosaicEl = ref('mosaic');
    this.stageEl = ref('stage'); this.termIn = ref('termIn'); this.termBox = ref('termLines');
    this.clockEl = ref('clock'); this.hudTpl = ref('hud');
    // timeline node circles, lit in updateScroll() as the route draws
    this.nodes = NODES.map((_, i) => ref('node' + i));
  }

  mount() {
    // the globe module is the heavy one; it arrives on its own and is fitted then
    import('./globe.js').then(m => {
      this.globe = new m.GlobeRenderer(this.globeEl);
      this.globe.onFocusChange = c => { this.focus = c; this.renderHud(); };   // drives the chapter HUD
      this.layoutHero();   // hands the fitted size to the globe's own setSize
    });
    // clicks: status-bar nav, the HUD's "open chapter", theme, shell focus, HUD release
    this.onClick = e => {
      const el = e.target.closest && e.target.closest('[data-action]');
      if (!el) return;
      const act = el.getAttribute('data-action');
      if (act === 'nav') this.nav(e, el);
      else if (act === 'theme') window.jackTheme && window.jackTheme.toggle();
      else if (act === 'term-focus') this.termIn && this.termIn.focus();
      else if (act === 'release') this.globe && this.globe.setFocus(null);
    };
    document.addEventListener('click', this.onClick);
    this.termIn.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const v = e.target.value.trim();
      e.target.value = '';
      if (v) this.runCmd(v);
    });
    // custom cursor: dot / ring / background glow ease toward the pointer at different rates
    // A coarse pointer has no resting position: parking it off-screen keeps
    // the mosaic's cursor light and the background glow from burning a hole
    // in the middle of the hero on a phone.
    this.fine = !window.matchMedia || matchMedia('(pointer:fine)').matches;
    this.mx = this.fine ? innerWidth / 2 : -1e4;
    this.my = this.fine ? innerHeight / 2 : -1e4;
    this.dx = this.mx; this.dy = this.my; this.rx = this.mx; this.ry = this.my;
    this.gx = this.mx; this.gy = this.my; this.sc = this.ringRest; this.hot = false;
    this.onMove = e => {
      this.mx = e.clientX; this.my = e.clientY;
      this.hot = !!(e.target && e.target.closest && e.target.closest('[data-hot]'));   // ring locks onto [data-hot]
      if (this.globe) this.globe.pointerMove(e.clientX, e.clientY);
    };
    window.addEventListener('pointermove', this.onMove);
    // A finger is a pointer that only exists while it is down. On lift there
    // is nowhere for the cursor, the glow or the mosaic's light to be, so
    // they are hidden and the pointer is parked off-screen — otherwise they
    // stay burning at whatever the last touch position was.
    this.onDown = e => {
      if (!e || e.pointerType === 'mouse') return;
      this.touching = true;
      this.mx = e.clientX; this.my = e.clientY;
      // snap the eased layers onto the finger rather than flying them in
      this.dx = this.rx = this.gx = this.mx;
      this.dy = this.ry = this.gy = this.my;
      this.syncPointer();
    };
    this.onUp = e => {
      if (this.globe) this.globe.endDrag();   // runs after the globe's own pointerup
      if (!e || e.pointerType === 'mouse') return;
      this.touching = false;
      this.mx = -1e4; this.my = -1e4; this.hot = false;
      if (this.globe) this.globe.pointerMove(-1e4, -1e4);
      this.syncPointer();
    };
    window.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.onKey = e => { if (e.key === 'Escape' && this.globe) this.globe.setFocus(null); };
    window.addEventListener('keydown', this.onKey);
    this.onScroll = () => { this.scrollDirty = true; };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    if (STILL.addEventListener) STILL.addEventListener('change', this.onScroll);   // settle or release the cards
    // one handler for both layouts; rAF-coalesced so a window drag doesn't
    // run the hero's measure-and-fit pass on every intermediate pixel
    this.onResize = () => {
      if (this.resizeRaf) return;
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = 0;
        this.layoutHero(); this.layoutStage();
        this.flyStale = true;        // re-derive slide directions for the new width
        this.scrollDirty = true;
      });
    };
    window.addEventListener('resize', this.onResize);
    this.tickClock = () => { this.clockEl.textContent = window.jackClock(); };
    this.tickClock();
    this.clockInt = setInterval(this.tickClock, 1000);
    // scroll-drawn route: measure the SVG path once; find each node's fraction along it
    if (this.pathEl) {
      this.pathLen = this.pathEl.getTotalLength();
      this.pathEl.style.strokeDasharray = String(this.pathLen);
      this.pathEl.style.strokeDashoffset = String(this.pathLen);
      // One pass of 401 samples serves both tables. getPointAtLength walks the
      // path on every call, so sampling once instead of once per node is what
      // keeps this off the critical path (~10x fewer calls, identical result).
      const samples = [];
      for (let i = 0; i <= 400; i++) samples.push(this.pathEl.getPointAtLength(this.pathLen * i / 400));
      // y-lookup table: inverts "document y → fraction along the path" so the
      // drawn tip can be pinned to a fixed viewport height (y is monotonic here)
      this.ys = [];
      let ymax = -1e9;
      for (const p of samples) { ymax = Math.max(ymax, p.y); this.ys.push(ymax); }
      // each node's fraction: the nearest sample to it
      this.fr = NODES.map(([x, y]) => {
        let best = 0, bd = Infinity;
        samples.forEach((p, i) => {
          const d = (p.x - x) ** 2 + (p.y - y) ** 2;
          if (d < bd) { bd = d; best = i / 400; }
        });
        return best;
      });
    }
    if (this.globeEl) this.globeEl.addEventListener('pointerdown', e => { e.preventDefault(); this.globe && this.globe.startDrag(e.clientX, e.clientY); });
    this.syncPointer();
    this.layoutStage();
    // Space Grotesk / JetBrains Mono arrive after first paint, and the hero's
    // fixed-height parts measure differently in the fallback faces — so the
    // globe gets re-fitted once the real fonts are in.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { this.layoutHero(); this.scrollDirty = true; });
    }
    this.scrollDirty = true;
    // One rAF loop drives cursor easing, globe frames, and scroll updates. It
    // measures everything it needs first and only then writes styles, so no
    // frame makes the browser recompute layout halfway through.
    const loop = (now) => {
      const globeBox = this.globe ? this.globeEl.getBoundingClientRect() : null;
      const wallBox = this.mosaicEl && this.mosaicEl.frame ? this.mosaicEl.getBoundingClientRect() : null;
      if (this.scrollDirty) { this.scrollDirty = false; this.updateScroll(); }   // reads, then writes, on its own
      this.dx += (this.mx - this.dx) * .4; this.dy += (this.my - this.dy) * .4;
      this.rx += (this.mx - this.rx) * .16; this.ry += (this.my - this.ry) * .16;
      this.gx += (this.mx - this.gx) * .07; this.gy += (this.my - this.gy) * .07;
      // The ring scales DOWN to rest and up to 1 — never past it. will-change
      // promotes it to its own compositor layer, which is rasterized once at
      // its layout size and then stretched by the GPU; scaling a 32px raster
      // up to 1.9 showed exactly that, a blown-up 32px bitmap with a soft
      // edge and a chunky border. Rastering at full size and downscaling
      // stays sharp at both ends for the same composited cost.
      this.sc += ((this.hot ? this.ringHot : this.ringRest) - this.sc) * .2;
      if (this.dotEl) this.dotEl.style.transform = `translate(${this.dx - 3}px,${this.dy - 3}px)`;
      if (this.ringEl) {
        const c = this.ringMax / 2;
        this.ringEl.style.transform = `translate(${this.rx - c}px,${this.ry - c}px) scale(${this.sc})`;
        if (this.hot !== this.ringHotShown) {
          this.ringHotShown = this.hot;
          this.ringEl.style.borderColor = this.hot ? 'rgba(var(--accent-rgb),.9)' : 'rgba(var(--ink-rgb),.5)';
        }
      }
      if (this.glowEl) this.glowEl.style.transform = `translate(${this.gx - 260}px,${this.gy - 260}px)`;
      if (this.globe) this.globe.frame(globeBox);
      // the mosaic's sweep + cursor light share this loop and the pointer
      // position already tracked for the custom cursor
      if (wallBox) this.mosaicEl.frame(this.mx, this.my, now || performance.now(), wallBox);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /**
   * Fit the hero to the viewport: the globe gets whatever the rest of the
   * column doesn't use. The measuring lives in window.jackFitHero (the inline
   * script after the hero in index.html), which already sized the canvas
   * before first paint; once the globe exists it sizes through the globe, so
   * the retina backing store follows.
   */
  layoutHero() {
    if (!window.jackFitHero) return;
    window.jackFitHero(this.globe ? s => this.globe.setSize(s) : undefined);
  }
  /**
   * Between 1100 and 1260px the flight-path stage is scaled down whole
   * rather than reflowed, so the composition holds. Its layout box keeps
   * the unscaled 1200px width, so the height has to be corrected by hand or
   * the section leaves a gap the size of the shrink.
   */
  layoutStage() {
    const st = this.stageEl;
    if (!st) return;
    // Read the authored height once instead of hardcoding it — this used to
    // carry its own copy of the number, which silently overrode the markup
    // the moment the stage grew. Parsed from the inline style, NOT from
    // getComputedStyle: below 1100px the stylesheet forces height:auto, so
    // the computed value there is the content height, not the design height.
    if (!this.stageH) {
      const m = /height:\s*([\d.]+)px/.exec(st.getAttribute('style') || '');
      this.stageH = m ? parseFloat(m[1]) : 0;
    }
    if (innerWidth <= 1100) { st.style.transform = ''; st.style.height = ''; return; }
    const s = Math.min(1, (innerWidth - 32) / 1200);
    st.style.transform = s < 1 ? `scale(${s})` : '';
    st.style.height = Math.round(this.stageH * s) + 'px';
  }
  /**
   * Click on any in-page anchor (status-bar nav, the globe's "open chapter"):
   * cancel the browser's instant jump and fly there instead.
   */
  nav(e, link) {
    const href = link.getAttribute('href');
    if (!href || href[0] !== '#') return;
    const el = document.querySelector(href);
    if (!el) return;
    e.preventDefault();
    history.replaceState(null, '', href);   // URL stays honest, no jump
    if (this.globe) this.globe.setFocus(null);   // the chapter HUD closes behind you
    // [data-center] targets are single cards — land them mid-screen, where
    // the eye already is. Section links park at the top, since a whole
    // section centred just shows you its middle.
    this.glideTo(el, link.hasAttribute('data-center'));
  }
  /**
   * Ease the page to `el`, parking it clear of the fixed status bar.
   * Duration scales with distance so a short hop isn't sluggish and a
   * full-page flight isn't a blur. The route/card scroll animations run
   * off the ordinary scroll event, so they play out during the flight.
   */
  glideTo(el, center) {
    const OFFSET = 84;   // status bar + a little air above the target
    const r = el.getBoundingClientRect();
    // A [data-fly] card is mid-slide when you click, and it will have settled
    // by the time we arrive — so aim at where it will BE, not where it is.
    const f = this.flyEls && this.flyEls.find(x => x.el === el);
    const top = r.top - (f ? f.ty : 0) + window.scrollY;
    const shift = center ? Math.max(OFFSET, (innerHeight - r.height) / 2) : OFFSET;
    this.glideToY(top - shift);
  }
  /** The easing itself, on a raw document Y. `cd ~` has no element to aim at. */
  glideToY(y) {
    const start = window.scrollY;
    const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const end = Math.max(0, Math.min(max, y));
    const dist = end - start;
    this.cancelGlide();
    if (Math.abs(dist) < 2) return;
    if (STILL.matches) { window.scrollTo(0, end); return; }   // reduced motion: jump
    const dur = Math.min(1400, Math.max(420, Math.abs(dist) * .42));
    const t0 = performance.now();
    // Any real input hands control straight back — a page that keeps flying
    // after you've grabbed the wheel is the worst version of this feature.
    this.glideStop = () => this.cancelGlide();
    this.glideBreak.forEach(t => window.addEventListener(t, this.glideStop, { passive: true }));
    const step = now => {
      const q = Math.min(1, (now - t0) / dur);
      const k = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;   // ease-in-out cubic
      window.scrollTo(0, start + dist * k);
      if (q < 1) this.glideRaf = requestAnimationFrame(step);
      else this.cancelGlide();
    };
    this.glideRaf = requestAnimationFrame(step);
  }
  cancelGlide() {
    if (this.glideRaf) { cancelAnimationFrame(this.glideRaf); this.glideRaf = 0; }
    if (this.glideStop) {
      this.glideBreak.forEach(t => window.removeEventListener(t, this.glideStop));
      this.glideStop = null;
    }
  }
  /**
   * Show the pointer layers only while there is actually a pointer: a mouse
   * always is one, a finger only while it is touching. cursor:none is left
   * to fine pointers alone — on a hybrid it would hide a real mouse cursor,
   * and on a phone there is nothing to hide. (The layers start display:none
   * in the markup, so nothing shows before this first runs.)
   */
  syncPointer() {
    const live = this.fine || this.touching;
    const cur = this.wantCursor && live;
    document.body.classList.toggle('jos-cursor', this.wantCursor && this.fine);
    if (this.dotEl) this.dotEl.style.display = cur ? 'block' : 'none';
    if (this.ringEl) this.ringEl.style.display = cur ? 'block' : 'none';
    if (this.glowEl) this.glowEl.style.display = this.wantGlow && live ? 'block' : 'none';
  }
  /** Redraw the shell's scrollback: one line per entry, above the input row. */
  renderTerm() {
    const box = this.termBox, input = box.lastElementChild;
    while (box.firstElementChild !== input) box.firstElementChild.remove();
    for (const ln of this.termLines) {
      const d = document.createElement('div');
      d.className = ln.cls;
      d.style.lineHeight = '1.5';
      d.textContent = ln.text;
      box.insertBefore(d, input);
    }
  }
  /** Show, fill or remove the chapter HUD for the focused city. */
  renderHud() {
    const c = this.focus;
    if (!c) { if (this.hudEl) { this.hudEl.remove(); this.hudEl = null; } return; }
    if (!this.hudEl) {
      this.hudEl = this.hudTpl.content.firstElementChild.cloneNode(true);
      this.hudTpl.after(this.hudEl);
    }
    this.hudEl.querySelector('[data-slot="name"]').textContent = c.n;
    this.hudEl.querySelector('[data-slot="desc"]').textContent = c.desc;
    this.hudEl.querySelector('[data-action="nav"]').setAttribute('href', c.href);
  }
  /** Run a shell command through js/terminal.js and append to the scrollback. */
  runCmd(v) {
    let resp = term.respond(v);
    if (resp === term.CLEAR) { this.termLines = []; this.renderTerm(); return; }
    // GOTO is an action, not a reply: print a confirmation line, then fly
    // there on the same easing the status-bar nav uses, so arriving by shell
    // and arriving by click look identical.
    let go = null;
    if (resp.startsWith(term.GOTO)) {
      const target = resp.slice(term.GOTO.length);
      go = target === 'TOP' ? 'TOP' : document.querySelector(target);
      resp = go ? `→ ${target === 'TOP' ? '~' : target}` : `no such section: ${target}`;
    }
    this.termLines = [...this.termLines,
      { text: '$ ' + v, cls: 'jos-echo' },   // echo
      { text: resp, cls: 'jos-out' }          // reply
    ].slice(-6);                              // keep the shell short
    this.renderTerm();
    if (!go) return;
    // let the reply paint before the page starts moving under it
    requestAnimationFrame(() => {
      if (go === 'TOP') {
        history.replaceState(null, '', location.pathname + location.search);
        this.glideToY(0);
      } else {
        history.replaceState(null, '', '#' + go.id);
        this.glideTo(go);
      }
    });
  }
  /** Draw the route to match scroll progress; move the traveler; light passed nodes. */
  updateScroll() {
    if (!this.storyEl || !this.pathEl || !this.pathLen) return;
    const vh = window.innerHeight;
    // pin the drawn tip to the middle of the viewport: find how far along the
    // path the mid-screen line sits and light exactly that much
    // The stage may be scaled (layoutStage) or the route hidden entirely
    // (mobile column layout), so map viewport px into path units via the
    // SVG's own rendered width rather than assuming 1:1.
    const svgRect = this.pathEl.ownerSVGElement.getBoundingClientRect();
    const drawn = svgRect.width > 0;
    const scale = drawn ? svgRect.width / 1200 : 1;
    const yT = (vh * .5 - svgRect.top) / scale;   // viewport middle in path coordinates
    let p;
    const ys = this.ys, N = ys.length - 1;
    if (yT <= ys[0]) p = 0;
    else if (yT >= ys[N]) p = 1;
    else {
      let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; ys[m] <= yT ? lo = m : hi = m; }
      p = (lo + (yT - ys[lo]) / (ys[hi] - ys[lo] || 1)) / N;
    }
    if (!drawn) p = 1;   // no route on screen: leave every node lit, skip the draw
    // scroll reveal v2: [data-fly] elements slide in from their own side of the
    // page (left-half from the left, right-half from the right; near-centered
    // ones alternate), easing into place by mid-viewport.
    // data-fly = speed multiplier · data-fly-rot = preserved authored rotation
    if (!this.flyEls || this.flyStale) {
      // Measured where they sit untranslated: any offset they already carry
      // (a resize mid-reveal) is taken back out, and kept, so the next frame
      // continues from it instead of jumping.
      const mid = window.innerWidth / 2;
      const prev = new Map((this.flyEls || []).map(f => [f.el, f]));
      this.flyEls = Array.from(document.querySelectorAll('[data-fly]')).map((el, i) => {
        const was = prev.get(el) || { tx: 0, ty: 0 };
        const er = el.getBoundingClientRect();
        const off = er.left - was.tx + er.width / 2 - mid;
        const sign = Math.abs(off) < 60 ? (i % 2 ? 1 : -1) : (off < 0 ? -1 : 1);
        return { el, sign, tx: was.tx, ty: was.ty,
          sp: parseFloat(el.getAttribute('data-fly')) || 1,
          rot: el.getAttribute('data-fly-rot') || '' };
      });
      this.flyStale = false;
    }
    // every read happens before the first write below
    const tops = this.flyEls.map(f => f.el.getBoundingClientRect().top - f.ty);   // untranslated positions
    const pt = drawn && this.travelerEl ? this.pathEl.getPointAtLength(this.pathLen * p) : null;
    const maxScroll = document.documentElement.scrollHeight - vh;
    const atEnd = maxScroll - scrollY < 40;   // force-settle at the very bottom

    this.pathEl.style.strokeDashoffset = String(this.pathLen * (1 - p));
    if (pt) this.travelerEl.setAttribute('transform', `translate(${pt.x},${pt.y})`);
    this.nodes.forEach((n, i) => {
      if (!n || !this.fr) return;
      const lit = p >= this.fr[i] - .004;
      n.style.fill = lit ? 'var(--accent)' : 'var(--node)';
      n.style.stroke = lit ? 'var(--accent)' : 'rgba(var(--hair-rgb),.3)';
    });
    // A 170px sideways entry needs a page wide enough to have sides. In the
    // mobile column every card is full-bleed, so it would only shove content
    // past the edge — there, the reveal is a short lift instead.
    const narrow = innerWidth <= 1100;
    const dx = narrow ? 0 : 170;
    const dy = narrow ? 16 : 28;
    const still = STILL.matches;
    this.flyEls.forEach((f, i) => {
      // starts entering at the fold, fully settled by ~57% viewport height
      const q = atEnd || still ? 1 : Math.min(1, Math.max(0, (vh * .95 - tops[i]) / (vh * .38)));
      const e = 1 - Math.pow(1 - q, 3);   // ease-out: fast entry, smooth landing
      f.tx = (1 - e) * dx * f.sign * f.sp;
      f.ty = (1 - e) * dy * f.sp;
      f.el.style.transform = `translate(${f.tx}px,${f.ty}px)${f.rot}`;
      // fade in while travelling; clear when settled so hover styles take over
      f.el.style.opacity = q >= 1 ? '' : String(.04 + .96 * q);
    });
  }
}

/** The one controller; exported so a console (or a visual-diff check) can reach it. */
export const page = new Page();
page.mount();
