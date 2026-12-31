/* 首页开场动画：星空 + 烟花（牡丹 / 环形 / 柳 / 菊花 / 心形）→ 小羊 → 淡出显示信封首页。
   纯 canvas，无依赖；点击 / 按键可跳过；?intro=skip|fire|sheep 供预览截图。 */
(() => {
  'use strict';
  const intro = document.getElementById('mcIntro');
  if (!intro) return;
  const sky = document.getElementById('mcIntroSky');
  const fx = document.getElementById('mcIntroFx');
  if (!sky || !fx) return;
  const mode = new URLSearchParams(location.search).get('intro') || '';
  if (mode === 'skip') { intro.remove(); return; }
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const snap = mode === 'fire' || mode === 'sheep';
  const T_FIRE = reduce ? 520 : 2750;   // 小羊出现、心形烟花绽放的时刻
  const T_END = reduce ? 1500 : 6300;   // 小羊阶段结束、开始淡出

  let W = 0, H = 0, DPR = 1, unit = 1;
  let sctx = sky.getContext('2d');
  let fctx = fx.getContext('2d');
  let clock = 0, last = 0, raf = 0, started = false, finished = false;
  let rockets = [], sparks = [], smokes = [], queue = [];
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- 工具 ----------
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rgba(hex, a) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  const sprites = new Map();
  function sprite(color) {
    let c = sprites.get(color);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 48;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    rg.addColorStop(0, 'rgba(255,255,255,.7)');
    rg.addColorStop(.1, rgba(color, .62));
    rg.addColorStop(.26, rgba(color, .26));
    rg.addColorStop(.55, rgba(color, .06));
    rg.addColorStop(1, rgba(color, 0));
    g.fillStyle = rg; g.fillRect(0, 0, 48, 48);
    sprites.set(color, c);
    return c;
  }

  // ---------- 星空背景 ----------
  function paintSky() {
    const g = sctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04030c'); g.addColorStop(.36, '#0d0822'); g.addColorStop(.66, '#1c1037');
    g.addColorStop(.88, '#2a1546'); g.addColorStop(1, '#190c2b');
    sctx.fillStyle = g; sctx.fillRect(0, 0, W, H);
    // 星云
    const nebs = [
      [.80, .15, .62, '255,120,190', .15],
      [.12, .30, .55, '120,110,255', .13],
      [.55, .88, .70, '255,150,120', .06],
      [.24, .76, .52, '160,120,255', .09],
    ];
    sctx.globalCompositeOperation = 'lighter';
    for (const [nx, ny, nr, rgb, a] of nebs) {
      const r = Math.max(W, H) * nr * .72;
      const rg = sctx.createRadialGradient(nx * W, ny * H, 0, nx * W, ny * H, r);
      rg.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
      rg.addColorStop(.5, 'rgba(' + rgb + ',' + (a * .42) + ')');
      rg.addColorStop(1, 'rgba(' + rgb + ',0)');
      sctx.fillStyle = rg; sctx.fillRect(0, 0, W, H);
    }
    sctx.globalCompositeOperation = 'source-over';
    // 星星
    const r = mulberry(20260101 + Math.round(W));
    const count = Math.round(W * H / 5000);
    const tints = ['#ffffff', '#fff3df', '#ffd9ec', '#e2d8ff', '#cfeeff', '#ffe9b8'];
    for (let i = 0; i < count; i++) {
      const x = r() * W, y = r() * H * .95;
      const big = r() < .05;
      const rad = big ? 1.1 + r() * 1.1 : .35 + r() * .8;
      const a = big ? .75 + r() * .25 : .22 + r() * .55;
      const tint = tints[(r() * tints.length) | 0];
      sctx.globalAlpha = a; sctx.fillStyle = tint;
      sctx.beginPath(); sctx.arc(x, y, rad, 0, TAU); sctx.fill();
      if (big) {
        sctx.globalAlpha = a * .5; sctx.strokeStyle = tint; sctx.lineWidth = .7;
        sctx.beginPath();
        sctx.moveTo(x - rad * 5, y); sctx.lineTo(x + rad * 5, y);
        sctx.moveTo(x, y - rad * 5); sctx.lineTo(x, y + rad * 5);
        sctx.stroke();
      }
    }
    // 银河星尘
    for (let i = 0; i < Math.round(W * .95); i++) {
      const t = r();
      const bx = t * W * 1.15 - W * .06;
      const by = H * .10 + t * H * .44 + (r() - .5) * H * .16;
      if (by < 0 || by > H || bx < 0 || bx > W) continue;
      sctx.globalAlpha = .07 + r() * .22;
      sctx.fillStyle = r() < .3 ? '#ffd9ec' : (r() < .5 ? '#d9d2ff' : '#ffffff');
      sctx.beginPath(); sctx.arc(bx, by, .3 + r() * .7, 0, TAU); sctx.fill();
    }
    sctx.globalAlpha = 1;
  }

  // ---------- 烟花 ----------
  const PAL = {
    rose: ['#ff6fb5', '#ff9fd0', '#ffc9e6', '#ffe6a8', '#ffffff'],
    gold: ['#ffcf6e', '#ffe2a6', '#fff3d6', '#ffb347', '#ffffff'],
    violet: ['#a98bff', '#c9b6ff', '#8fd4ff', '#e8e0ff', '#ffffff'],
    cyan: ['#6fd6ff', '#a6e8ff', '#e3f8ff', '#b79bff', '#ffffff'],
  };
  // [发射时刻 ms, x, y, 类型, 配色]
  const SHOW = [
    [140, .27, .30, 'peony', 'rose'],
    [380, .73, .25, 'peony', 'gold'],
    [700, .50, .21, 'ring', 'violet'],
    [980, .16, .33, 'willow', 'gold'],
    [1180, .84, .31, 'peony', 'cyan'],
    [1500, .36, .19, 'chrys', 'rose'],
    [1640, .64, .26, 'ring', 'rose'],
    [1820, .50, .15, 'peony', 'violet'],
    [2150, .50, .345, 'heart', 'rose'],
    [1980, .13, .40, 'peony', 'gold'],
    [2030, .87, .38, 'peony', 'rose'],
  ];

  function resetShow() {
    rockets = []; sparks = []; smokes = []; queue = []; clock = 0;
    const list = reduce ? [[40, .5, .34, 'peony', 'rose']] : SHOW;
    for (const [t, nx, ny, type, pal] of list) {
      queue.push({
        t: t * (reduce ? .5 : 1), nx, ny, type, pal,
        x0n: nx + rnd(-.05, .05), dur: 520 + Math.random() * 150,
        sway: rnd(-.02, .02) * W, launched: false,
      });
    }
    queue.sort((a, b) => a.t - b.t);
  }

  function burst(x, y, type, palName) {
    const cols = PAL[palName] || PAL.rose;
    const pick = () => cols[(Math.random() * cols.length) | 0];
    const u = unit;
    const push = (vx, vy, o) => {
      sparks.push({
        x, y, px: x, py: y, vx: vx * u, vy: vy * u,
        life: o.life, max: o.life, size: o.size,
        color: o.color || pick(),
        drag: o.drag == null ? .985 : o.drag,
        grav: o.grav == null ? .03 : o.grav,
        flick: !!o.flick, glit: !!o.glit,
      });
    };
    // 爆点：小而亮的闪光，几帧就收掉
    sparks.push({ x, y, px: x, py: y, vx: 0, vy: 0, life: 5, max: 5, size: 1.35 + Math.random() * .4, color: '#fff6e2', drag: 1, grav: 0, flick: false });
    // 爆后残留的一团烟雾光晕：慢慢扩散、变淡
    smokes.push({ x, y, r: 10 * u, grow: (44 + Math.random() * 30) * u, life: 92 + Math.random() * 34, max: 126, a: .085, color: cols[2] || cols[1] || cols[0] });
    // 星屑余烬：贴着爆点慢慢飘，一闪一闪留得更久
    const embers = reduce ? 6 : 30;
    for (let i = 0; i < embers; i++) {
      const a = Math.random() * TAU, rr = Math.pow(Math.random(), .55) * 4.6;
      push(Math.cos(a) * rr, Math.sin(a) * rr, { life: 72 + Math.random() * 74, size: .42 + Math.random() * .48, drag: .975, grav: .022, color: Math.random() < .5 ? '#fff3d9' : cols[2], flick: true, glit: true });
    }
    if (type === 'peony') {
      const n = Math.round((reduce ? 34 : 132) + Math.random() * 24);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + Math.random() * .16;
        const sp = (.3 + Math.pow(Math.random(), .42) * .7) * 5.9;
        push(Math.cos(a) * sp, Math.sin(a) * sp, { life: 62 + Math.random() * 46, size: .56 + Math.random() * .7, drag: .983, grav: .034, flick: Math.random() < .3 });
      }
      // 花心：换一种颜色、范围小一圈，层次更像真烟花
      const m = reduce ? 10 : 36;
      for (let i = 0; i < m; i++) {
        const a = Math.random() * TAU, sp = (.2 + Math.random() * .42) * 5.2;
        push(Math.cos(a) * sp, Math.sin(a) * sp, { life: 40 + Math.random() * 30, size: .5 + Math.random() * .46, drag: .984, grav: .03, color: cols[3] });
      }
    } else if (type === 'ring') {
      const n = reduce ? 32 : 104;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        push(Math.cos(a) * 4.6, Math.sin(a) * 4.6, { life: 56 + Math.random() * 22, size: .62 + Math.random() * .52, drag: .986, grav: .026 });
      }
      for (let i = 0; i < Math.round(n * .4); i++) {
        const a = Math.random() * TAU, sp = .3 + Math.random() * 1.3;
        push(Math.cos(a) * sp, Math.sin(a) * sp, { life: 38 + Math.random() * 28, size: .5 + Math.random() * .42, drag: .98, grav: .024, color: '#fff6ff' });
      }
    } else if (type === 'willow') {
      const n = reduce ? 30 : 112;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rnd(-.09, .09);
        const sp = .9 + Math.random() * 2.7;
        push(Math.cos(a) * sp, Math.sin(a) * sp, { life: 100 + Math.random() * 60, size: .52 + Math.random() * .54, drag: .991, grav: .06, flick: Math.random() < .38 });
      }
    } else if (type === 'chrys') {
      const layers = [[72, 5.4], [52, 3.1], [32, 1.5]];
      for (const [n0, sp0] of layers) {
        const n = reduce ? Math.round(n0 * .32) : n0;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + Math.random() * .2;
          const sp = sp0 * (.86 + Math.random() * .26);
          push(Math.cos(a) * sp, Math.sin(a) * sp, { life: 58 + Math.random() * 42, size: .56 + Math.random() * .6, drag: .984, grav: .03, color: i % 6 === 0 ? '#fff3d6' : undefined, flick: Math.random() < .26 });
        }
      }
    } else if (type === 'heart') {
      const n = reduce ? 40 : 140;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        push((hx / 16) * 4.9 + rnd(-.05, .05), (hy / 16) * 4.9 + rnd(-.05, .05), {
          life: 78 + Math.random() * 32, size: .62 + Math.random() * .62, drag: .984, grav: .028,
          color: Math.random() < .15 ? '#ffe6a8' : (Math.random() < .5 ? '#ff7ab8' : '#ffa8d4'),
          flick: Math.random() < .32,
        });
      }
      for (let i = 0; i < (reduce ? 12 : 40); i++) {
        const a = Math.random() * TAU, rr = Math.pow(Math.random(), .6) * 2.1;
        push(Math.cos(a) * rr, Math.sin(a) * rr - .5, { life: 44 + Math.random() * 34, size: .46 + Math.random() * .46, drag: .978, grav: .024, color: Math.random() < .5 ? '#fff1d8' : '#ffd1e8', flick: Math.random() < .4 });
      }
    }
  }

  // dt 以 60fps 的一帧为单位
  function step(dt) {
    clock += dt * 16.667;
    for (const q of queue) {
      if (q.launched || clock < q.t) continue;
      q.launched = true;
      const x0 = q.x0n * W, y0 = H + 14, x1 = q.nx * W + q.sway, y1 = q.ny * H;
      rockets.push({ x0, y0, x1, y1, t0: clock, dur: q.dur, type: q.type, pal: q.pal, x: x0, y: y0, px: x0, py: y0, emit: 0, alive: true });
    }
    // 拖尾擦除（destination-out，保留底层星空）；擦得慢，长拖尾像真的烟花
    fctx.globalCompositeOperation = 'destination-out';
    fctx.fillStyle = 'rgba(0,0,0,' + (reduce ? .4 : .155) + ')';
    fctx.fillRect(0, 0, W, H);
    fctx.globalCompositeOperation = 'lighter';
    fctx.lineCap = 'round';

    // 烟雾光晕：慢慢扩散、变淡
    for (let i = smokes.length - 1; i >= 0; i--) {
      const sm = smokes[i];
      sm.life -= dt;
      if (sm.life <= 0) { smokes.splice(i, 1); continue; }
      const t = 1 - sm.life / sm.max;
      const rr = sm.r + sm.grow * t;
      fctx.globalAlpha = sm.a * Math.sin(Math.min(1, t * 2.2) * Math.PI * .5) * (1 - t);
      fctx.drawImage(sprite(sm.color), sm.x - rr, sm.y - rr * .92, rr * 2, rr * 1.84);
    }
    fctx.globalAlpha = 1;

    for (const r of rockets) {
      if (!r.alive) continue;
      const p = Math.min(1, (clock - r.t0) / r.dur);
      const e = 1 - (1 - p) * (1 - p);
      r.px = r.x; r.py = r.y;
      r.x = r.x0 + (r.x1 - r.x0) * e;
      r.y = r.y0 + (r.y1 - r.y0) * e;
      r.emit += dt;
      while (r.emit > 1.1) {
        r.emit -= 1.1;
        sparks.push({
          x: r.x + rnd(-1.3, 1.3) * unit, y: r.y + 3, px: r.x, py: r.y + 3,
          vx: rnd(-.32, .32) * unit, vy: rnd(.25, .8) * unit,
          life: rnd(10, 24), max: 24, size: .3 + Math.random() * .35,
          color: Math.random() < .5 ? '#ffe2a6' : '#fff3d6', drag: .97, grav: .012, flick: Math.random() < .5,
        });
      }
      // 上升尾焰：细亮线 + 一点暖光，而不是一颗大白球
      fctx.strokeStyle = rgba('#ffd9a0', .5); fctx.lineWidth = 1.2;
      fctx.beginPath(); fctx.moveTo(r.px, r.py); fctx.lineTo(r.x, r.y); fctx.stroke();
      fctx.strokeStyle = 'rgba(255,255,255,.8)'; fctx.lineWidth = .8;
      fctx.beginPath(); fctx.moveTo(r.x - (r.x - r.px) * 1.8, r.y - (r.y - r.py) * 1.8); fctx.lineTo(r.x, r.y); fctx.stroke();
      const rr = 3 + p * .7;
      fctx.globalAlpha = .65;
      fctx.drawImage(sprite('#ffe9c0'), r.x - rr, r.y - rr, rr * 2, rr * 2);
      fctx.globalAlpha = 1;
      fctx.fillStyle = 'rgba(255,250,235,.95)';
      fctx.beginPath(); fctx.arc(r.x, r.y, 1.25, 0, TAU); fctx.fill();
      if (p >= 1) { r.alive = false; burst(r.x, r.y, r.type, r.pal); }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.px = s.x; s.py = s.y;
      const d = Math.pow(s.drag, dt);
      s.vx *= d; s.vy = s.vy * d + s.grav * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0 || s.y > H + 40) { sparks.splice(i, 1); continue; }
      const a = Math.max(0, Math.min(1, s.life / s.max));
      let al = a * a * (3 - 2 * a);
      // 余烬/星屑：亮度随相位变化，一闪一闪
      if (s.flick) al *= .35 + .65 * Math.abs(Math.sin(clock * (s.glit ? .055 : .075) + s.max * 1.7));
      if (al <= .012) continue;
      // 细拖尾：越靠近亮头越亮越粗
      if (s.vx !== 0 || s.vy !== 0) {
        fctx.strokeStyle = rgba(s.color, al * .52);
        fctx.lineWidth = Math.max(.35, s.size * .5 * (.3 + a * .7));
        fctx.beginPath(); fctx.moveTo(s.px, s.py); fctx.lineTo(s.x, s.y); fctx.stroke();
      }
      // 小一些的柔光
      const rr = s.size * (2 + 1.4 * a);
      fctx.globalAlpha = Math.min(1, al * .66);
      fctx.drawImage(sprite(s.color), s.x - rr, s.y - rr, rr * 2, rr * 2);
      fctx.globalAlpha = 1;
      // 亮核：小而尖，不要大白点
      if (a > .52) {
        fctx.fillStyle = 'rgba(255,255,255,' + ((a - .52) * 1.25).toFixed(3) + ')';
        fctx.beginPath(); fctx.arc(s.x, s.y, Math.max(.32, s.size * .32), 0, TAU); fctx.fill();
      }
    }
    if (rockets.length > 16) rockets = rockets.filter((r) => r.alive);
  }

  // ---------- 尺寸 / 生命周期 ----------
  function resize() {
    // 手机端把渲染分辨率封顶到 1.5x，减轻中低端机的 GPU 负担；桌面仍用 2x
    DPR = Math.min(window.innerWidth < 700 ? 1.5 : 2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    unit = Math.min(W, H) / 430;
    for (const c of [sky, fx]) {
      c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
      c.style.width = W + 'px'; c.style.height = H + 'px';
    }
    sctx = sky.getContext('2d'); fctx = fx.getContext('2d');
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    paintSky();
  }
  function onResize() { if (!finished) resize(); }
  function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip(); }
  function skip() { if (snap || finished || !started) return; finish(); }
  function finish() {
    if (finished) return;
    finished = true;
    if (raf) cancelAnimationFrame(raf);
    intro.classList.add('mc-out');
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    intro.removeEventListener('pointerdown', skip);
    setTimeout(() => { if (intro.parentNode) intro.remove(); }, 1300);
  }
  function frame(now) {
    if (!last) last = now;
    let dt = (now - last) / 16.667;
    last = now;
    if (dt > 3) dt = 3;
    if (dt < .05) dt = .05;
    step(dt);
    if (clock >= T_FIRE) intro.classList.add('mc-sheep');
    if (clock >= T_END) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }
  function begin() {
    if (started) return;
    started = true;
    resize();
    resetShow();
    intro.classList.add('mc-fire');
    if (snap) {
      const target = mode === 'fire' ? T_FIRE + 360 : T_FIRE + 420;
      let guard = 0;
      while (clock < target && guard++ < 40000) step(1);
      if (mode === 'sheep') intro.classList.add('mc-sheep');
      return;
    }
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  intro.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin, { once: true });
  else begin();
})();
