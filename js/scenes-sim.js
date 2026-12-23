/*
  Adegan yang benar-benar dihitung dengan persamaan Navier-Stokes 2D (fluid.js).
  Setiap adegan hanya menentukan keadaan awal, gaya, dan kekentalannya;
  pergerakannya seluruhnya hasil hitungan.
*/
(function () {
  'use strict';
  const YM = window.YM, F = YM.factories, C = YM.rgb, col = YM.col, rgba = YM.rgba;
  const DT = 1 / 60, TAU = Math.PI * 2;
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

  // Sumber garis warna di tepi kiri; tiga titik rapat supaya garisnya tidak putus-putus.
  const benang = (f, y, r, c) => { for (const x of [0.008, 0.012, 0.016]) f.ink(x, y, r, c, 0, true); };

  // Mesin cadangan lebih kasar, jadi garisnya dibuat lebih jarang supaya tetap terpisah.
  const jarak = (f, k) => (f.kind === 'cpu' ? k : 1);

  /* Membungkus sebuah resep (preset) menjadi adegan. */
  function sim(scene, makePreset) {
    const w = scene.w, h = scene.h, a = w / h;
    const e = { a, w, h, portrait: a < 0.95, step: scene.step, params: scene.params, scene, s: {} };
    let pre = makePreset(e);
    const f = Fluid.create(a, pre.opts);
    let acc = 0, need = pre.warm || 200, black = 1, target = 0, switching = false;
    f.clear(); pre.init && pre.init(f);

    const reset = () => {
      e.s = {}; pre = makePreset(e); f.set(pre.opts); f.clear(); pre.init && pre.init(f); need = pre.warm || 200;
    };
    const advance = () => { pre.step && pre.step(f, DT); f.step(DT); };
    const draw = () => {
      const c = scene.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      f.draw(c, scene.canvas.width, scene.canvas.height, pre.cell ? Math.round(pre.cell() * scene.dpr) : 0);
      c.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
      pre.over && pre.over(c, f);
      if (black > 0.01) { c.fillStyle = rgba(col.latar, black); c.fillRect(0, 0, w, h); }
    };

    return {
      isSim: true, keepOnFreeze: false, fluid: f, env: e,
      frame(dt) {
        if (switching && black > 0.97) { switching = false; target = 0; reset(); if (pre.pre) for (let i = 0; i < pre.pre; i++) advance(); }
        black += (target - black) * Math.min(1, dt * 7);
        acc = Math.min(acc + dt, DT * (f.kind === 'cpu' ? 1.01 : 2.5));
        while (acc >= DT) { acc -= DT; advance(); }
        need = 0; draw();
      },
      settle() {
        if (switching) { switching = false; reset(); }
        black = target = 0;
        for (let i = 0; i < 14 && need > 0; i++, need--) advance();
        if (need > 0) return 'lagi';
        draw();
      },
      onStep(s) { e.step = s; if (pre.resetOnStep) { switching = true; target = 1; } },
      onParam(k, v) { pre.param && pre.param(k, v, f, reset); need = Math.max(need, pre.rewarm || 0); },
      dispose() { pre.off && pre.off(); f.dispose(); }
    };
  }

  Object.assign(YM, { sim, benang, jarak });

  /* ---------------------------------------------------------------- */
  /*  Asap dupa                                                       */
  /* ---------------------------------------------------------------- */

  function plume(e, o) {
    const sx = e.portrait ? e.a * 0.5 : e.a * (o.x || 0.69), sy = e.portrait ? (o.py || 0.40) : (o.y || 0.15);
    const tone = o.tone || C.asap;
    return {
      warm: o.warm || 520, rewarm: 260,
      opts: {
        open: [1, 1, 1, 1], visc: o.visc, buoy: [0, o.lift || 2.6], fade: o.fade == null ? 0.07 : o.fade, heatFade: 0.30,
        grade: { bgA: [0.022, 0.026, 0.034], bgB: [0.018, 0.026, 0.040], expo: 2.1, bloom: 0.75, shade: 0.5 }
      },
      step(f) {
        const t = f.time, k = o.wobble == null ? 1 : o.wobble;
        // Beberapa benang asap tipis; lipatannya terbentuk sendiri oleh aliran.
        const lv = [1.7, 0.45, 0.9, 0.5, 1.0, 0.45, 1.7];
        for (let i = 0; i < 7; i++) for (const d of [0.022, 0.026]) f.ink(sx + (i - 3) * 0.0042, sy + d, 0.0076, mul(tone, lv[i]), 0, true);
        f.ink(sx, sy + 0.020, 0.020, mul(tone, 0.10), 0, true);
        f.ink(sx, sy + 0.012, 0.036, [0, 0, 0], 1, true);
        // Gangguan sangat kecil, seperti udara kamar yang tidak pernah benar-benar diam.
        const n = Math.sin(t * 2.1) + 0.7 * Math.sin(t * 3.7 + 1.3) + 0.5 * Math.sin(t * 6.3 + 0.4);
        f.push(sx + 0.01, sy + 0.10, n * 0.0032 * k, 0, 0.06);
      },
      over(c, f) {
        const x = sx * e.h, y = (1 - sy) * e.h, len = e.h * 0.62;
        c.save(); c.lineCap = 'round';
        // Batang dupa
        let g = c.createLinearGradient(x, y, x - len * 0.10, y + len);
        g.addColorStop(0, '#c9b9a0'); g.addColorStop(0.035, '#6b4a33'); g.addColorStop(0.5, '#2c1f18'); g.addColorStop(1, 'rgba(20,14,12,0)');
        c.strokeStyle = g; c.lineWidth = Math.max(3, e.h * 0.0055);
        c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x - len * 0.10, y + len); c.stroke();
        // Bara
        const p = 0.86 + 0.1 * Math.sin(f.time * 2.2) + 0.04 * Math.sin(f.time * 9.1), r = e.h * 0.085 * p;
        c.globalCompositeOperation = 'lighter';
        g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,150,70,.75)'); g.addColorStop(0.12, 'rgba(255,96,32,.42)'); g.addColorStop(1, 'rgba(255,70,20,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
        c.strokeStyle = 'rgba(255,190,120,.95)'; c.lineWidth = Math.max(3.5, e.h * 0.0062);
        c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x - 0.6, y + 6); c.stroke();
        c.restore();
        o.over && o.over(c, x, y);
      }
    };
  }

  F.dupa = s => sim(s, e => plume(e, { visc: 2.2e-5 }));

  F.dupa2 = s => sim(s, e => {
    // Slider 0..100 menggeser kekentalan, sehingga bilangan Reynolds berubah.
    const visc = () => 6e-3 * Math.pow(2e-5 / 6e-3, (e.params.re == null ? 0 : e.params.re) / 100);
    const p = plume(e, {
      visc: visc(), py: 0.54, over(c, x, y) {
        const re = e.params.re || 0; if (re < 45) return;
        const al = YM.smooth(45, 70, re), X = e.portrait ? e.w - 88 : x + e.h * 0.20 + 12;
        c.globalAlpha = al; c.font = YM.font(e.portrait ? 15 : 18, 600); c.textAlign = 'left';
        const lab = (txt, y0, y1) => {
          c.strokeStyle = 'rgba(243,236,223,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X, y0); c.lineTo(X, y1); c.stroke();
          c.save(); c.shadowColor = '#000'; c.shadowBlur = 10; c.fillStyle = col.teks; c.fillText(txt, X + 12, (y0 + y1) / 2 + 6); c.restore();
        };
        lab('laminar', y - e.h * 0.02, y - e.h * 0.20);
        lab('turbulen', y - e.h * 0.24, Math.max(e.portrait ? 116 : 90, y - e.h * 0.70));
        c.globalAlpha = 1;
      }
    });
    p.param = (k, v, f) => { if (k === 're') f.o.visc = visc(); };
    return p;
  });

  F.tenang = s => sim(s, e => plume(e, { visc: 2.4e-3, lift: 2.2, wobble: 0.35, fade: 0.05, tone: C.hangat, py: 0.46, warm: 420 }));

  /* ---------------------------------------------------------------- */
  /*  Empat wajah yang sudah dikenal: kopi, sungai, napas, angin      */
  /* ---------------------------------------------------------------- */

  function kopi(e) {
    const cx = e.portrait ? e.a * 0.5 : e.a * 0.67, cy = e.portrait ? 0.67 : 0.5, r = e.portrait ? Math.min(e.a * 0.56, 0.36) : 0.60;
    return {
      warm: 420, pre: 30, resetOnStep: true,
      opts: {
        visc: 1.5e-5, fade: 0.035,
        mask(c, w, h) { const k = h; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; c.beginPath(); c.arc(cx * k, (1 - cy) * k, r * k, 0, TAU); c.fill(); },
        grade: { bgA: [0.115, 0.055, 0.028], bgB: [0.135, 0.066, 0.032], expo: 1.25, bloom: 0.18, shade: 0.55, vig: 0.4 }
      },
      step(f, dt) {
        const t = f.time, m = t % 15, w = 2.1, ang = -t * w, rr = r * 0.46;
        if (m < 3.4) {
          const q = m * 1.5, px = cx + Math.cos(q) * r * 0.2 + r * 0.12, py = cy + Math.sin(q * 1.3) * r * 0.22;
          f.ink(px, py, r * 0.085, [0.20, 0.158, 0.105], 0);
          f.push(px, py, 0.05 * Math.sin(q), -0.05, r * 0.13);
        }
        if (m > 1.2 && m < 9) {
          const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr;
          f.push(x, y, Math.sin(ang) * 0.085, -Math.cos(ang) * 0.085, r * 0.16);
        }
      },
      over(c) {
        const X = cx * e.h, Y = (1 - cy) * e.h, R = r * e.h;
        c.save();
        c.beginPath(); c.rect(0, 0, e.w, e.h); c.arc(X, Y, R, 0, TAU, true);
        const g = c.createRadialGradient(X, Y, R, X, Y, R * 1.9);
        g.addColorStop(0, '#14100e'); g.addColorStop(1, '#060505'); c.fillStyle = g; c.fill();
        // Bibir cangkir
        const l = c.createLinearGradient(X - R, Y - R, X + R, Y + R);
        l.addColorStop(0, '#efe4d2'); l.addColorStop(0.45, '#8f8171'); l.addColorStop(1, '#3a322b');
        c.lineWidth = R * 0.05; c.strokeStyle = l; c.beginPath(); c.arc(X, Y, R * 1.022, 0, TAU); c.stroke();
        const i = c.createRadialGradient(X, Y, R * 0.86, X, Y, R);
        i.addColorStop(0, 'rgba(8,4,2,0)'); i.addColorStop(1, 'rgba(8,4,2,.72)'); c.fillStyle = i; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fill();
        c.restore();
      }
    };
  }

  const BATU = e => e.portrait
    ? [[0.34, 0.76, 0.060, 0.045], [0.66, 0.60, 0.075, 0.055], [0.22, 0.50, 0.04, 0.03]]
    : [[0.50, 0.66, 0.095, 0.075], [0.70, 0.36, 0.125, 0.095], [0.36, 0.30, 0.055, 0.045]];

  function sungai(e) {
    const st = BATU(e), n = 30, U = 0.34;
    const shape = (c, k, grow) => { for (const [x, y, rx, ry] of st) { c.beginPath(); c.ellipse(x * e.a * k, (1 - y) * k, rx * k * grow, ry * k * grow, 0.25, 0, TAU); c.fill(); } };
    return {
      warm: 620, pre: 150, resetOnStep: true,
      opts: {
        open: [1, 1, 0, 0], visc: 1.2e-5, fade: 0.02, mask: (c, w, h) => shape(c, h, 1),
        grade: { bgA: [0.008, 0.050, 0.062], bgB: [0.012, 0.070, 0.082], expo: 1.2, bloom: 0.35, shade: 0.6 }
      },
      init(f) { f.hold(e.a / 2, 0.5, e.a * 3, 3, U, 0, 1); },
      step(f) {
        f.hold(0, 0.5, 0.07, 2, U, 0.03 * Math.sin(f.time * 0.8), 0.35);
        for (let i = 0; i < n; i += jarak(f, 6)) {
          const y = (i + 0.5) / n, b = i % 3 === 0 ? 1.25 : 0.42;
          benang(f, y, i % 3 === 0 ? 0.011 : 0.016, mul([0.55, 0.95, 0.98], b));
        }
      },
      over(c) {
        c.save();
        for (const [x, y, rx, ry] of st) {
          const X = x * e.a * e.h, Y = (1 - y) * e.h, R = rx * e.h;
          const g = c.createRadialGradient(X - R * 0.35, Y - R * 0.5, R * 0.05, X, Y, R * 1.15);
          g.addColorStop(0, '#59646a'); g.addColorStop(0.45, '#232b30'); g.addColorStop(1, '#0b1013');
          c.fillStyle = g; c.beginPath(); c.ellipse(X, Y, R * 1.03, ry * e.h * 1.03, 0.25, 0, TAU); c.fill();
        }
        c.restore();
      }
    };
  }

  function napas(e) {
    const P = e.portrait, x0 = P ? e.a * 0.20 : e.a * 0.36, y0 = P ? 0.47 : 0.46;
    return {
      warm: 300, pre: 0, resetOnStep: true,
      opts: {
        open: [1, 1, 1, 1], visc: 1.5e-5, fade: 0.34, heatFade: 0.5, buoy: [0, 0.32],
        grade: { bgA: [0.012, 0.022, 0.050], bgB: [0.020, 0.036, 0.078], expo: 1.9, bloom: 0.75, shade: 0.55 }
      },
      step(f) {
        const m = f.time % (P ? 3.0 : 3.6);
        if (m < 1.35) {
          const s = Math.sin(m / 1.35 * Math.PI);
          const j = 0.012 * Math.sin(f.time * 31) + 0.008 * Math.sin(f.time * 53);
          if (P) f.push(x0 + j, y0, 0.055 * s, 0.13 * s, 0.075); else f.push(x0, y0 + j, 0.21 * s, (0.035 + j * 2) * s, 0.085);
          f.ink(x0, y0 + j, 0.062, mul(C.asap, 0.15 * s), 0.10 * s);
          f.ink(x0, y0 + 0.032 + j, 0.017, mul(C.asap, 0.30 * s), 0);
          f.ink(x0, y0 - 0.032 + j, 0.017, mul(C.asap, 0.30 * s), 0);
        }
      }
    };
  }

  function angin(e) {
    // Siluet atap kampung; angin menumpahkan pusaran di belakangnya.
    const H = e.portrait ? 0.44 : 0.15, s = e.portrait ? 0.62 : 1;
    const homes = e.portrait ? [[0.16, 0.13], [0.52, 0.18], [0.88, 0.12]] : [[0.40, 0.17], [0.60, 0.25], [0.82, 0.16]];
    const path = (c, k) => {
      c.beginPath(); c.moveTo(-5, k + 5); c.lineTo(-5, (1 - H) * k);
      for (const [x, h] of homes) {
        const X = x * e.a * k, w = h * 0.62 * k * s, t = (1 - H - h * s) * k, eave = (1 - H - h * s * 0.42) * k, g = (1 - H) * k;
        c.lineTo(X - w, g); c.lineTo(X - w, eave); c.lineTo(X - w * 1.35, eave); c.lineTo(X - w * 0.22, t); c.lineTo(X + w * 0.22, t);
        c.lineTo(X + w * 1.35, eave); c.lineTo(X + w, eave); c.lineTo(X + w, g);
      }
      c.lineTo(e.a * k + 5, (1 - H) * k); c.lineTo(e.a * k + 5, k + 5); c.closePath();
    };
    return {
      warm: 420, pre: 90, resetOnStep: true,
      opts: {
        open: [1, 1, 0, 1], visc: 1.2e-5, fade: 0.05, mask: (c, w, h) => { path(c, h); c.fill(); },
        grade: { bgA: [0.230, 0.110, 0.060], bgB: [0.020, 0.036, 0.070], expo: 1.2, bloom: 0.45, shade: 0.4 }
      },
      init(f) { f.hold(e.a / 2, 0.5, e.a * 3, 3, 0.55, 0, 1); },
      step(f) {
        const g = 0.62 + 0.2 * Math.sin(f.time * 0.9) + 0.1 * Math.sin(f.time * 2.3);
        f.hold(0, 0.6, 0.06, 0.62, g, 0.05 * Math.sin(f.time * 0.6), 0.35);
        const n = 26;
        for (let i = 0; i < n; i += jarak(f, 4)) {
          const y = H + (1 - H) * (i + 0.5) / n;
          benang(f, y, 0.010 + 0.003 * (i % 2), mul([1.0, 0.80, 0.52], i % 4 === 0 ? 1.0 : 0.32));
        }
      },
      over(c) {
        c.save(); path(c, e.h);
        const g = c.createLinearGradient(0, e.h * 0.5, 0, e.h); g.addColorStop(0, '#0a080a'); g.addColorStop(1, '#040405');
        c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,214,160,.42)'; c.lineWidth = 1.5; c.stroke();
        // Jendela menyala
        c.fillStyle = 'rgba(255,190,104,.9)';
        for (const [x, h] of homes) { const u = h * s * e.h; c.fillRect(x * e.a * e.h - u * 0.09, (1 - H) * e.h - u * 0.30, u * 0.18, u * 0.17); }
        c.restore();
      }
    };
  }

  F.akrab = s => sim(s, e => [kopi, kopi, sungai, napas, angin][Math.min(4, e.step)](e));

  /* ---------------------------------------------------------------- */
  /*  Terbawa arus: pasangan pusaran yang membawa dirinya sendiri     */
  /* ---------------------------------------------------------------- */

  F.arus = s => sim(s, e => ({
    warm: 330,
    opts: { open: [1, 1, 1, 1], visc: 6e-6, fade: 0.10, grade: { bgA: [0.010, 0.030, 0.042], bgB: [0.012, 0.024, 0.036], expo: 1.5, bloom: 0.75, shade: 0.4 } },
    step(f) {
      const T = 4.6, n = Math.floor(f.time / T), m = f.time % T;
      if (m < 0.42) {
        const k = [0, 0.13, -0.10, 0.05][n % 4], j = 0.010 * Math.sin(f.time * 40);
        const c1 = mix(C.arus, [0.8, 1, 1], 0.25), q = 0.30;
        if (e.portrait) {
          const x = e.a * (0.5 + k), y = 0.36;
          f.push(x + j, y, k * -0.12, 0.17, 0.085);
          f.ink(x, y, 0.052, mul(c1, 0.16), 0); f.ink(x - 0.024, y, 0.014, mul(c1, q), 0); f.ink(x + 0.024, y, 0.014, mul(c1, q), 0);
        } else {
          const x = e.a * 0.35, y = 0.54 + k;
          f.push(x, y + j, 0.235, k * -0.16, 0.115);
          f.ink(x, y, 0.070, mul(c1, 0.16), 0); f.ink(x, y - 0.034, 0.018, mul(c1, q), 0); f.ink(x, y + 0.034, 0.018, mul(c1, q), 0);
        }
      }
    }
  }));

  /* ---------------------------------------------------------------- */
  /*  Gaya luar: tinta yang sedikit lebih berat daripada air          */
  /* ---------------------------------------------------------------- */

  F.gaya = s => sim(s, e => ({
    warm: 300,
    opts: { visc: 1.4e-5, fade: 0.10, heatFade: 0.10, buoy: [0, -1.0], grade: { bgA: [0.010, 0.030, 0.022], bgB: [0.016, 0.044, 0.036], expo: 1.9, bloom: 0.7, shade: 0.6 } },
    step(f) {
      const T = 5.6, n = Math.floor(f.time / T), m = f.time % T, xs = e.portrait ? [0.5, 0.3, 0.7] : [0.68, 0.52, 0.84];
      const drop = (x, r, k) => {
        const j = 0.006 * Math.sin(f.time * 17 + x * 9);
        f.ink(x * e.a + j, 0.985, r, mul(C.gaya, 0.8 * k), 1.5 * k, true);
        f.ink(x * e.a + j - r * 0.5, 0.985, r * 0.3, mul([0.85, 1, 0.7], 1.0 * k), 0, true);
        f.ink(x * e.a + j + r * 0.5, 0.985, r * 0.3, mul([0.85, 1, 0.7], 1.0 * k), 0, true);
      };
      if (m < 1.7) drop(xs[n % 3], e.portrait ? 0.06 : 0.105, 1);
      if (m > 2.4 && m < 3.6) drop(xs[(n + 1) % 3] + 0.03, e.portrait ? 0.045 : 0.075, 1);
    }
  }));

  /* ---------------------------------------------------------------- */
  /*  Coba sendiri                                                    */
  /* ---------------------------------------------------------------- */

  const SWATCH = [[0.95, 0.82, 0.60], [0.42, 0.78, 0.95], [0.98, 0.52, 0.32], [0.72, 0.90, 0.80]];

  F.aduk = scene => {
    const cv = scene.canvas;
    let P = null;                       // penunjuk aktif
    const key = { x: 0.5, y: 0.5, on: false, dx: 0, dy: 0 }, held = new Set();
    let touched = false, hue = 0;

    // 0 = encer, 100 = kental. Skala logaritmik karena rentangnya sangat lebar.
    const visc = () => { const v = scene.params.kental || 0; return v <= 0 ? 0 : 4e-6 * Math.pow(1.6e-2 / 4e-6, v / 100); };

    const inst = sim(scene, e => ({
      warm: 200,
      opts: { visc: visc(), fade: 0.012, grade: { bgA: [0.014, 0.020, 0.030], bgB: [0.018, 0.026, 0.038], expo: 1.25, bloom: 0.35, shade: 0.6, vig: 0.35 } },
      init(f) {
        // Pita warna seperti kertas marmer, supaya adukan langsung terlihat.
        f.paint((c, w, h) => {
          const n = e.portrait ? 9 : 11;
          for (let i = 0; i < n; i++) {
            const s = SWATCH[i % 4].map(x => Math.round(x * 255 * 0.8));
            c.strokeStyle = 'rgb(' + s + ')'; c.lineWidth = h / n * (i % 2 ? 0.16 : 0.38);
            c.beginPath();
            for (let x = 0; x <= w; x += 8) { const y = (i + 0.5) / n * h + Math.sin(x / w * 5 + i) * h * 0.012; x ? c.lineTo(x, y) : c.moveTo(x, y); }
            c.stroke();
          }
        }, 1.0);
      },
      step(f) {
        const t = f.time;
        let x, y, vx, vy, on = false;
        if (P && P.moved) {
          x = P.x * e.a; y = P.y; vx = P.vx * e.a; vy = P.vy; on = true; P.vx *= 0.6; P.vy *= 0.6;
        } else if (held.size) {
          key.dx = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
          key.dy = (held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0);
          key.x = YM.clamp(key.x + key.dx * 0.011 / e.a, 0.03, 0.97); key.y = YM.clamp(key.y + key.dy * 0.011, 0.04, 0.96);
          x = key.x * e.a; y = key.y; vx = key.dx * 0.66; vy = key.dy * 0.66; on = true;
        } else if (!touched) {
          // Pengaduk contoh, berhenti begitu pengunjung mulai mengaduk.
          const q = t * 1.25; x = e.a * (0.5 + 0.30 * Math.sin(q)); y = 0.5 + 0.20 * Math.sin(q * 2);
          vx = e.a * 0.30 * Math.cos(q) * 1.25; vy = 0.20 * Math.cos(q * 2) * 2.5; on = true;
          e.s.demo = [x, y];
        }
        if (on) {
          const sp = Math.hypot(vx, vy), lim = 2.6, k = sp > lim ? lim / sp : 1;
          const r = 0.075;
          // Pengaduk "memegang" fluida di sekitarnya; sisanya ditarik oleh kekentalan.
          f.push(x, y, vx * k * 0.28, vy * k * 0.28, r);
          if (touched && sp > 0.05) { hue += 0.004; const i = Math.floor(hue) % 4; f.ink(x, y, 0.026, mul(mix(SWATCH[i], SWATCH[(i + 1) % 4], hue % 1), 0.09), 0); }
        }
      },
      over(c) {
        let x, y;
        if (P && P.moved) { x = P.x * e.w; y = (1 - P.y) * e.h; } else if (key.on) { x = key.x * e.w; y = (1 - key.y) * e.h; }
        else if (!touched && e.s.demo) { x = e.s.demo[0] * e.h; y = (1 - e.s.demo[1]) * e.h; } else return;
        c.save(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.9)'; c.shadowColor = '#000'; c.shadowBlur = 8;
        c.beginPath(); c.arc(x, y, 15, 0, TAU); c.stroke(); c.restore();
      },
      param(k, v, f, reset) { if (k === 'kental') f.o.visc = visc(); if (k === 'ulang') { hue = 0; reset(); } }
    }));

    const at = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, 1 - (ev.clientY - r.top) / r.height]; };
    const begin = () => { if (!touched) { touched = true; cv.dispatchEvent(new Event('mulai-aduk')); } key.on = false; };
    cv.onpointerdown = ev => { const [x, y] = at(ev); P = { x, y, vx: 0, vy: 0, t: ev.timeStamp, id: ev.pointerId }; if (ev.pointerType !== 'mouse') return; begin(); };
    cv.onpointermove = ev => {
      const [x, y] = at(ev);
      if (!P || P.id !== ev.pointerId) { P = { x, y, vx: 0, vy: 0, t: ev.timeStamp, id: ev.pointerId }; return; }
      const dt = Math.max(4, ev.timeStamp - P.t) / 1000;
      P.vx = (x - P.x) / dt; P.vy = (y - P.y) / dt; P.x = x; P.y = y; P.t = ev.timeStamp; P.moved = true;
      begin(); scene.touch(4000);
    };
    cv.onpointerup = ev => { if (ev.pointerType !== 'mouse') P = null; };
    cv.onpointercancel = cv.onpointerleave = () => { P = null; };
    cv.onkeydown = ev => {
      if (/^Arrow/.test(ev.key)) { ev.preventDefault(); begin(); key.on = true; held.add(ev.key); scene.touch(4000); }
    };
    cv.onkeyup = ev => { held.delete(ev.key); };
    cv.onfocus = () => { if (cv.matches(':focus-visible')) { key.on = true; scene.touch(100); } };
    cv.onblur = () => { held.clear(); key.on = false; scene.touch(100); };
    const off = inst.dispose;
    inst.dispose = () => { for (const k of ['down', 'move', 'up', 'cancel', 'leave']) cv['onpointer' + k] = null; cv.onkeydown = cv.onkeyup = cv.onfocus = cv.onblur = null; off(); };
    return inst;
  };

  /* ---------------------------------------------------------------- */
  /*  Air dan madu, diaduk sama kuat                                  */
  /* ---------------------------------------------------------------- */

  F.madu = s => sim(s, e => {
    const P = e.portrait;
    // Layar lebar: air di atas, madu di bawah. Layar tegak: kiri dan kanan.
    const spot = P ? [[e.a * 0.25, 0.70], [e.a * 0.75, 0.70]] : [[e.a * 0.68, 0.75], [e.a * 0.68, 0.25]];
    const R = P ? Math.min(0.10, e.a * 0.14) : 0.12, STIR = 3.2, st = { t0: 0, peak: [0, 0], now: [0, 0], n: 0 };
    const ready = () => !!e.params.buka;
    return {
      warm: 300, rewarm: 300,
      opts: {
        visc: 1.2e-5, visc2: 1.1e-2, split: P ? 1 : 2, fade: 0,
        mask(c, w, h) { const t = Math.max(2, Math.round(h * 0.012)); if (P) c.fillRect(Math.round(w / 2 - t / 2), 0, t, h); else c.fillRect(0, Math.round(h / 2 - t / 2), w, t); },
        grade: { bgA: P ? [0.030, 0.026, 0.024] : [0.060, 0.034, 0.010], bgB: P ? [0.026, 0.028, 0.032] : [0.010, 0.030, 0.044], expo: 1.3, bloom: 0.35, shade: 0.55 }
      },
      init(f) {
        f.paint((c, w, h) => {
          const n = P ? 14 : Math.round(26 * e.a / 1.78), line = (x0, x1, y0, y1, rgb) => { c.fillStyle = rgb; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
          if (P) {
            for (let i = 0; i < 26; i++) { const y = (i + 0.5) / 26 * h, d = h * (i % 2 ? 0.004 : 0.010); line(0, w / 2, y - d, y + d, '#8fd3ea'); line(w / 2, w, y - d, y + d, '#eaa030'); }
          } else for (let i = 0; i < n; i++) {
            const x = (i + 0.5) / n * w, d = h * (i % 2 ? 0.004 : 0.011); line(x - d, x + d, 0, h / 2, '#8fd3ea'); line(x - d, x + d, h / 2, h, '#eaa030');
          }
        }, 0.9);
      },
      step(f) {
        if (!ready()) { st.t0 = f.time; return; }
        const m = f.time - st.t0;
        if (m > 15) { st.t0 = f.time; st.peak = [0, 0]; return; }
        st.m = m;
        if (m < STIR) {
          const q = m * 5.2, k = YM.smooth(0, 0.4, m);
          for (const [x, y] of spot) f.push(x + Math.cos(q) * R, y + Math.sin(q) * R, -Math.sin(q) * 0.16 * k, Math.cos(q) * 0.16 * k, 0.06);
        }
        if (st.n++ % 10 === 0) {
          const nx = 24, ny = 24, v = f.probe(nx, ny), sum = [0, 0];
          for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            const h = P ? (i < nx / 2 ? 0 : 1) : (j >= ny / 2 ? 0 : 1), o = (i + j * nx) * 2; sum[h] += Math.hypot(v[o], v[o + 1]);
          }
          st.now = sum; for (const i of [0, 1]) st.peak[i] = Math.max(st.peak[i], sum[i]);
        }
      },
      over(c) {
        c.save(); const h = e.h;
        c.fillStyle = 'rgba(243,236,223,.30)'; if (P) c.fillRect(e.w / 2 - 1, 0, 2, h); else c.fillRect(0, h / 2 - 1, e.w, 2);
        const m = st.m || 0, name = ['air', 'madu'], tint = ['#a8e2f4', col.kental];
        spot.forEach(([x, y], i) => {
          const q = m * 5.2, on = ready() && m < STIR, X = (x + Math.cos(q) * R * (on ? 1 : 0)) * h, Y = (1 - y - Math.sin(q) * R * (on ? 1 : 0)) * h;
          c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 8; c.textAlign = 'left';
          const lx = P ? x * h - e.w * 0.20 : e.w * 0.955 - 190, ly = P ? 146 : (i ? h * 0.56 : Math.max(96, h * 0.11));
          if (ready()) { c.save(); c.shadowBlur = 0; c.fillStyle = 'rgba(5,7,10,.74)'; c.fillRect(lx - 14, ly - (P ? 27 : 33), (P ? e.w * 0.38 : 190) + 28, P ? 78 : 86); c.restore(); }
          c.fillStyle = tint[i]; c.font = YM.font(P ? 21 : 27, 700); c.fillText(name[i], lx, ly);
          if (ready()) {
            const k = st.peak[i] ? YM.clamp(st.now[i] / st.peak[i], 0, 1) : 0, bw = P ? e.w * 0.38 : 190;
            c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(lx, ly + 12, bw, 7); c.shadowBlur = 0; c.fillStyle = tint[i]; c.fillRect(lx, ly + 12, bw * k, 7);
            c.shadowBlur = 8; c.fillStyle = col.teks; c.font = YM.font(14, 400); c.fillText('sisa gerak ' + Math.round(k * 100) + '%', lx, ly + 39);
          }
          if (on || !ready()) {
            // Pengaduk, dilihat dari atas
            c.beginPath(); c.arc(X, Y, h * 0.018, 0, TAU); c.fillStyle = '#efe6d6'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#7d7466'; c.stroke();
          }
        });
        c.restore();
      },
      param(k, v, f, reset) { if (k === 'buka' || k === 'aduk') { st.t0 = 0; st.m = 0; st.peak = [0, 0]; reset(); } }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Langit yang dibagi menjadi kotak-kotak                          */
  /* ---------------------------------------------------------------- */

  F.cuaca = s => sim(s, e => {
    const P = e.portrait, cx = P ? e.a * 0.5 : e.a * 0.67, cy = P ? 0.68 : 0.5, R = P ? e.a * 0.46 : 0.44;
    const eddies = [[cx, cy, 1, R], [cx - R * 1.5, cy + R * 0.7, -0.55, R * 0.45], [cx + R * 1.15, cy - R * 0.9, -0.5, R * 0.42], [cx - R * 1.7, cy - R * 0.8, 0.5, R * 0.5]];
    let arrows = null, n = 0;
    const cell = () => e.params.buka ? (e.params.kotak || 48) : 0;
    const spin = (f, k) => {
      for (const [x, y, d, r] of eddies) for (let i = 0; i < 14; i++) {
        const q = i / 14 * TAU + f.time; f.push(x + Math.cos(q) * r * 0.42, y + Math.sin(q) * r * 0.42, -Math.sin(q) * d * k, Math.cos(q) * d * k, r * 0.42);
      }
    };
    return {
      warm: 260, rewarm: 2,
      opts: { visc: 1.0e-5, fade: 0.05, grade: { bgA: [0.012, 0.034, 0.070], bgB: [0.016, 0.046, 0.090], expo: 1.25, bloom: 0.2, shade: 0.5, vig: 0.5 } },
      init(f) {
        f.paint((c, w, h) => {
          const k = h; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
          const blob = (x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(226,236,250,' + a + ')'); g.addColorStop(1, 'rgba(226,236,250,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
          for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 60; i++) {
            const t = i / 60, q = arm / 3 * TAU + t * 5.2, r = R * (0.10 + 1.25 * t);
            blob((cx + Math.cos(q) * r + (rnd() - 0.5) * 0.05) * k, (1 - cy - Math.sin(q) * r + (rnd() - 0.5) * 0.05) * k, (0.02 + rnd() * 0.06) * k, 0.5 - 0.3 * t);
          }
          for (let i = 0; i < 90; i++) blob(rnd() * w, rnd() * h, (0.02 + rnd() * 0.07) * k, 0.10 + rnd() * 0.28);
        }, 1.15);
        spin(f, 0.42);
      },
      step(f) {
        spin(f, 0.0022);
        if (f.time % 0.5 < 0.017) {
          const q = f.time * 2.4; for (let a = 0; a < 3; a++) { const g = q + a / 3 * TAU; f.ink(cx + Math.cos(g) * R * 1.0, cy + Math.sin(g) * R * 1.0, 0.07, [0.34, 0.37, 0.41], 0); }
          f.ink((Math.sin(f.time * 3.1) * 0.5 + 0.5) * e.a, Math.cos(f.time * 1.7) * 0.5 + 0.5, 0.06, [0.24, 0.27, 0.31], 0);
        }
      },
      cell,
      over(c, f) {
        const k = cell(); if (k < 30) return;
        const nx = Math.ceil(e.w / k), ny = Math.ceil(e.h / k);
        if (!arrows || arrows.k !== k || n++ % 8 === 0) { arrows = { k, v: f.probe(nx, ny) }; }
        // Satu panah per kotak: hanya inilah yang "diketahui" komputer tentang angin di sana.
        c.save(); c.strokeStyle = 'rgba(255,232,190,.92)'; c.lineWidth = Math.max(1.3, k * 0.028); c.lineCap = 'round'; c.beginPath();
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const o = (i + j * nx) * 2, u = arrows.v[o], v = arrows.v[o + 1], sp = Math.hypot(u, v); if (sp < 0.006) continue;
          const L = k * 0.36 * Math.min(1, 0.35 + sp * 4), dx = u / sp * L, dy = -v / sp * L, x = (i + 0.5) * k, y = e.h - (j + 0.5) * k;
          c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy);
          c.moveTo(x + dx - dx * 0.55 - dy * 0.4, y + dy - dy * 0.55 + dx * 0.4); c.lineTo(x + dx, y + dy); c.lineTo(x + dx - dx * 0.55 + dy * 0.4, y + dy - dy * 0.55 - dx * 0.4);
        }
        c.stroke(); c.restore();
      },
      param() {}
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Terowongan angin                                                */
  /* ---------------------------------------------------------------- */

  F.sayap = s => sim(s, e => {
    const P = e.portrait, ch = P ? e.a * 0.62 : 0.72, x0 = P ? e.a * 0.20 : e.a * 0.46, y0 = P ? 0.70 : 0.60, ang = 0.20, U = P ? 0.36 : 0.52, n = P ? 30 : 34;
    const wing = (c, k) => {
      const q = 26, up = [], lo = [], T = 0.15;
      for (let i = 0; i <= q; i++) {
        const b = i / q, x = 0.5 * (1 - Math.cos(b * Math.PI));
        const y = 5 * T * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x), cam = 0.16 * x * (1 - x);
        up.push([x, cam + y]); lo.unshift([x, cam - y]);
      }
      c.beginPath();
      up.concat(lo).forEach(([x, y], i) => {
        const X = (x0 + ch * (x * Math.cos(ang) + y * Math.sin(ang))) * k, Y = (1 - y0 - ch * (-x * Math.sin(ang) + y * Math.cos(ang))) * k;
        i ? c.lineTo(X, Y) : c.moveTo(X, Y);
      });
      c.closePath();
    };
    return {
      warm: 520,
      opts: {
        open: [1, 1, 0, 0], visc: 8e-6, fade: 0.0, mask: (c, w, h) => { wing(c, h); c.fill(); },
        grade: { bgA: [0.016, 0.022, 0.032], bgB: [0.022, 0.030, 0.044], expo: 1.5, bloom: 0.5, shade: 0.3 }
      },
      init(f) { f.hold(e.a / 2, 0.5, e.a * 3, 3, U, 0, 1); },
      step(f) {
        f.hold(0, 0.5, 0.07, 2, U, 0, 0.4);
        for (let i = 0; i < n; i += jarak(f, 3)) benang(f, (i + 0.5) / n, 0.0092, i % 2 ? [0.70, 0.84, 1.0] : [1.0, 0.92, 0.78]);
      },
      over(c) {
        c.save(); wing(c, e.h);
        const g = c.createLinearGradient(0, (1 - y0 - 0.12) * e.h, 0, (1 - y0 + 0.2) * e.h);
        g.addColorStop(0, '#8d979f'); g.addColorStop(0.4, '#3a434a'); g.addColorStop(1, '#14191d');
        c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.stroke(); c.restore();
      }
    };
  });
})();
