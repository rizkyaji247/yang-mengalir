/*
  Ilustrasi dan perhitungan sederhana di canvas 2D.
  Ini BUKAN simulasi Navier-Stokes penuh; jenisnya ditulis di sudut setiap adegan.
*/
(function () {
  'use strict';
  const YM = window.YM, F = YM.factories, col = YM.col, rgba = YM.rgba, { clamp, lerp, smooth, font } = YM;
  const TAU = Math.PI * 2;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* Pembungkus: draw(c, dt, t) dipanggil tiap bingkai; warm = detik maju saat diam. */
  function flat(scene, make) {
    // Di panel (HP, halaman 2) canvas hanya 44% layar; tata letak tegak memang hanya memakai bagian atas itu.
    const panel = YM.panel && YM.panel(scene), H = panel ? scene.h / 0.44 : scene.h;
    const e = { w: scene.w, h: H, portrait: panel || scene.w / scene.h < 0.95, scene, params: scene.params, step: scene.step };
    const d = make(e); let t = 0, first = true;
    const go = dt => {
      t += dt; const c = scene.ctx; c.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
      if (!d.keep) c.clearRect(0, 0, e.w, e.h);
      e.step = scene.step; e.progress = scene.progress; d.draw(c, dt, t); first = false;
    };
    return {
      followScroll: d.followScroll,
      frame: go,
      settle() { e.still = true; const n = first ? (d.warm || 3) * 30 : (d.rewarm || 1) * 30; for (let i = 0; i < n; i++) go(1 / 30); e.still = false; },
      onParam(k, v) { d.param && d.param(k, v); },
      onStep(s) { d.onStep && d.onStep(s); }
    };
  }

  function arrow(c, x0, y0, x1, y1, width, color, head) {
    const L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return;
    const u = (x1 - x0) / L, v = (y1 - y0) / L, h = Math.min(head || width * 3.4, L * 0.7);
    c.strokeStyle = c.fillStyle = color; c.lineWidth = width; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - u * h * 0.8, y1 - v * h * 0.8); c.stroke();
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - u * h - v * h * 0.5, y1 - v * h + u * h * 0.5); c.lineTo(x1 - u * h + v * h * 0.5, y1 - v * h - u * h * 0.5); c.closePath(); c.fill();
  }
  function dot(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function glow(c, x, y, r, color, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function text(c, s, x, y, px, color, weight, align) {
    c.save(); c.font = font(px, weight || 400); c.textAlign = align || 'left'; c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 10;
    c.fillStyle = color || col.teks; c.fillText(s, x, y); c.fillText(s, x, y); c.restore();
  }

  Object.assign(YM, { flat, gambar: { arrow, dot, glow, text } });

  /* ---------------------------------------------------------------- */
  /*  Benda padat dan fluida sama-sama didorong                       */
  /* ---------------------------------------------------------------- */

  F.geser = s => flat(s, e => {
    const P = e.portrait, X = P ? e.w * 0.08 : e.w * 0.42, W = P ? e.w * 0.84 : e.w * 0.52, H = P ? e.h * 0.20 : e.h * 0.29;
    const Y1 = P ? e.h * 0.13 : e.h * 0.15, Y2 = P ? e.h * 0.42 : e.h * 0.58, n = P ? 13 : 20, gap = W / n;
    const dots = Array.from({ length: 420 }, () => ({ x: rnd(), y: rnd(), a: rnd() * TAU, b: rnd() * TAU, w: 1 + rnd() * 2 }));
    let gas = 0;
    const T = 9;
    return {
      warm: 5, rewarm: 2,
      draw(c, dt, t) {
        const m = t % T, on = smooth(0.6, 1.1, m) * (1 - smooth(8.2, 8.6, m)), st = e.step;
        gas += ((st >= 3 ? 1 : 0) - gas) * Math.min(1, dt * 2.2);
        const focus = st === 1 ? 0 : st >= 2 ? 1 : -1, fa = i => (focus < 0 || focus === i ? 1 : 0.42);
        const q = Math.max(0, m - 0.6), tilt = 0.17 * H * on * (1 - Math.exp(-q * 5) * Math.cos(q * 11));
        const D = W * 0.115 * Math.max(0, Math.min(m, 8.4) - 0.8), fd = 1 - smooth(8.4, 8.95, m);

        // Padat: garis tegak miring sedikit lalu berhenti.
        c.save(); c.globalAlpha = fa(0);
        c.beginPath(); c.moveTo(X, Y1 + H); c.lineTo(X + W, Y1 + H); c.lineTo(X + W + tilt, Y1); c.lineTo(X + tilt, Y1); c.closePath();
        c.fillStyle = 'rgba(255,196,140,.10)'; c.fill();
        c.strokeStyle = rgba(col.bara, 0.95); c.lineWidth = 2.2; c.beginPath();
        for (let i = 0; i <= n; i++) { c.moveTo(X + i * gap, Y1 + H); c.lineTo(X + i * gap + tilt, Y1); }
        c.stroke();
        c.strokeStyle = rgba(col.bara, 0.34); c.lineWidth = 1.2; c.beginPath();
        for (let j = 0; j <= 6; j++) { const f = j / 6; c.moveTo(X + tilt * f, Y1 + H * (1 - f)); c.lineTo(X + W + tilt * f, Y1 + H * (1 - f)); }
        c.stroke();
        c.restore();

        // Fluida: garis yang sama terus memanjang selama didorong.
        c.save(); c.globalAlpha = fa(1);
        c.save(); c.beginPath(); c.rect(X, Y2, W, H); c.clip();
        const g = c.createLinearGradient(0, Y2, 0, Y2 + H); g.addColorStop(0, 'rgba(120,190,255,.20)'); g.addColorStop(1, 'rgba(120,190,255,.05)');
        c.fillStyle = g; c.fillRect(X, Y2, W, H);
        c.strokeStyle = rgba(col.dingin, 0.95 * fd * (1 - gas)); c.lineWidth = 2.2; c.beginPath();
        for (let i = Math.floor(-D / gap); i <= n; i++) { c.moveTo(X + i * gap, Y2 + H); c.lineTo(X + i * gap + D, Y2); }
        c.stroke();
        const cnt = Math.round(lerp(420, 130, gas)), jit = lerp(0.6, 9, gas), r = lerp(1.5, 2.6, gas);
        for (let i = 0; i < cnt; i++) {
          const p = dots[i], x = ((p.x * W + D * (1 - p.y)) % W + W) % W, k = lerp(1, 5, gas);
          dot(c, X + x + Math.sin(t * p.w * k + p.a) * jit, Y2 + p.y * H + Math.cos(t * p.w * k * 0.9 + p.b) * jit, r, rgba('#d8e8ff', lerp(0.38, 0.95, gas)));
        }
        c.restore();
        c.strokeStyle = rgba(col.dingin, 0.5); c.lineWidth = 1.2; c.beginPath(); c.moveTo(X, Y2); c.lineTo(X, Y2 + H); c.moveTo(X + W, Y2); c.lineTo(X + W, Y2 + H); c.stroke();
        c.restore();

        // Lempeng yang mendorong dari atas, dan lantai yang diam.
        const plate = (y, off, i, move) => {
          c.save(); c.globalAlpha = fa(i);
          c.fillStyle = '#e9dfcf'; c.fillRect(X + (i ? 0 : off), y - 11, W, 9);
          c.fillStyle = '#4a443d'; const gp = 26; for (let k = -1; k * gp < W; k++) { const x = k * gp + (move % gp); if (x > 0 && x < W - 3) c.fillRect(X + (i ? 0 : off) + x, y - 11, 3, 9); }
          c.fillStyle = '#5a534b'; c.fillRect(X - 4, y + H + 2, W + 8, 5);
          const L = (P ? 46 : 84) * on; if (L > 6) arrow(c, X + W * 0.5 - L + (i ? 0 : off), y - 27, X + W * 0.5 + L + (i ? 0 : off), y - 27, P ? 4 : 6, col.teks);
          c.restore();
        };
        plate(Y1, tilt, 0, 0); plate(Y2, 0, 1, D);
        const px = P ? 16 : 20;
        text(c, tilt > 0.12 * H && m > 2 ? 'padat: berhenti di sini' : 'padat', X, Y1 + H + px + 12, px, rgba(col.bara, fa(0)), 700);
        text(c, gas > 0.5 ? 'gas: ikut bergeser juga' : (D > W * 0.12 ? 'fluida: masih terus bergeser' : 'fluida'), X, Y2 + H + px + 12, px, rgba('#b9d3ff', fa(1)), 700);
      }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Mengikuti satu tetes                                            */
  /* ---------------------------------------------------------------- */

  F.tetes = s => flat(s, e => {
    const P = e.portrait, { w, h } = e, N = P ? 480 : 1300, U = P ? 0.13 : 0.17;
    // Aliran buatan yang meliuk; satuan tinggi layar.
    // Diturunkan dari satu fungsi arus, jadi tidak ada air yang hilang atau muncul.
    const A = 0.040, B = 0.012, k1 = 3.1, k2 = 6.3, PI = Math.PI;
    const vel = (x, y, t) => {
      const p = k1 * x - 0.45 * t, q = k2 * x + 0.8 * t;
      return [U + A * PI * Math.sin(p) * Math.cos(PI * y) + B * 2 * PI * Math.sin(q) * Math.cos(2 * PI * y),
        -(A * k1 * Math.cos(p) * Math.sin(PI * y) + B * k2 * Math.cos(q) * Math.sin(2 * PI * y))];
    };
    const a = w / h, ps = Array.from({ length: N }, () => ({ x: rnd() * a, y: rnd(), h: [] }));
    const home = P ? [a * 0.06, 0.70] : [a * 0.40, 0.56], mid = P ? [a * 0.5, 0.64] : [a * 0.70, 0.54];
    let D = { x: home[0], y: home[1], h: [] }, clock = 0, tm = 0, w1 = 0, w2 = 0;
    return {
      warm: 3.6, rewarm: 1,
      draw(c, dt, t) {
        const st = e.step; clock += dt;
        w1 += ((st === 1 || st === 2 ? 1 : 0) - w1) * Math.min(1, dt * 3); w2 += ((st >= 3 ? 1 : 0) - w2) * Math.min(1, dt * 3);
        const cyc = clock % 5.2, ask = st === 0 ? smooth(3.0, 3.3, cyc) * (1 - smooth(4.9, 5.2, cyc)) : 0;
        const slow = st === 0 ? 1 - ask : (st < 3 ? 0.13 : 0.7), k = dt * Math.max(0.02, slow); tm += k;
        c.fillStyle = '#070c12'; c.fillRect(0, 0, w, h);
        const move = (p, len, edge) => {
          const v = vel(p.x, p.y, tm), m = vel(p.x + v[0] * k * 0.5, p.y + v[1] * k * 0.5, tm);
          p.x += m[0] * k; p.y += m[1] * k; p.v = m;
          if (k > dt * 0.1) p.h.push(p.x, p.y); while (p.h.length > len * 2) p.h.splice(0, 2);
          return p.x > a + edge || p.y < -0.05 || p.y > 1.05;
        };
        c.lineCap = 'round'; c.lineWidth = P ? 1.3 : 1.6;
        const bins = [[], [], []];
        for (const p of ps) {
          if (move(p, 18, 0.05)) { p.x = -0.02 - rnd() * 0.03; p.y = rnd(); p.h = []; }
          const sp = Math.hypot(p.v[0], p.v[1]); bins[sp < 0.13 ? 0 : sp < 0.22 ? 1 : 2].push(p);
        }
        const dim = 1 - 0.35 * w1 - 0.35 * w2;
        bins.forEach((b, i) => {
          c.strokeStyle = 'rgba(' + ['96,140,176', '132,182,214', '190,224,240'][i] + ',' + [0.42, 0.56, 0.75][i] * dim + ')'; c.beginPath();
          for (const p of b) { if (p.h.length < 4) continue; c.moveTo(p.h[0] * h, (1 - p.h[1]) * h); for (let j = 2; j < p.h.length; j += 2) c.lineTo(p.h[j] * h, (1 - p.h[j + 1]) * h); }
          c.stroke();
        });

        // Panah di setiap titik
        if (w2 > 0.02) {
          const g = P ? 40 : 58; c.save(); c.globalAlpha = w2;
          for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) {
            const v = vel(x / h, 1 - y / h, tm), sp = Math.hypot(v[0], v[1]), L = g * 0.42 * Math.min(1, 0.35 + sp * 3), u = v[0] / sp * L, q = -v[1] / sp * L;
            arrow(c, x - u, y - q, x + u, y + q, P ? 1.6 : 2.1, 'rgba(255,226,178,' + clamp(0.35 + sp * 2.4, 0, 0.95) + ')', P ? 7 : 10);
          }
          c.restore();
        }

        // Saat tetangganya digambar, tetes dijaga tetap di tengah pandangan.
        const near = w1 > 0.05 && st < 3 && Math.abs(D.x - mid[0]) + Math.abs(D.y - mid[1]) > 0.22;
        if (move(D, 90, P ? -0.05 : -0.16) || near || (P && D.y < 0.47)) { const o = near ? mid : home; D = { x: o[0], y: o[1], h: [], v: vel(o[0], o[1], tm) }; }
        const X = D.x * h, Y = (1 - D.y) * h;
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let j = 2; j < D.h.length; j += 2) {
          const f = j / D.h.length; c.strokeStyle = 'rgba(255,214,140,' + f * 0.85 + ')'; c.lineWidth = 1 + f * 5;
          c.beginPath(); c.moveTo(D.h[j - 2] * h, (1 - D.h[j - 1]) * h); c.lineTo(D.h[j] * h, (1 - D.h[j + 1]) * h); c.stroke();
        }
        glow(c, X, Y, h * 0.12, '#ffcf87', 0.55); c.restore();

        // Kemungkinan "sedetik lagi"
        if (ask > 0.02) {
          c.save(); c.globalAlpha = ask; c.setLineDash([2, 11]); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = '#ffe2b0';
          const b = Math.atan2(-D.v[1], D.v[0]), L = h * (P ? 0.16 : 0.24);
          for (const q of [-0.75, -0.25, 0.25, 0.75]) {
            c.beginPath(); c.moveTo(X, Y); const ex = X + Math.cos(b + q) * L, ey = Y + Math.sin(b + q) * L;
            c.quadraticCurveTo(X + Math.cos(b + q * 0.2) * L * 0.55, Y + Math.sin(b + q * 0.2) * L * 0.55, ex, ey); c.stroke();
            text(c, '?', ex + Math.cos(b + q) * 20, ey + Math.sin(b + q) * 20 + 10, P ? 24 : 34, '#ffe2b0', 700, 'center');
          }
          c.restore();
        }

        // Tetangga yang mendorong
        if (w1 > 0.02) {
          c.save(); c.globalAlpha = w1; const R = h * (P ? 0.105 : 0.175), back = st === 2;
          let fx = 0, fy = 0;
          for (let i = 0; i < 8; i++) {
            const q = i / 8 * TAU + 0.3, m = 0.55 + 0.45 * Math.sin(clock * 0.9 + i * 1.7), nx = X + Math.cos(q) * R, ny = Y + Math.sin(q) * R;
            glow(c, nx, ny, R * 0.42, '#9fc6e6', 0.35); dot(c, nx, ny, R * 0.14, '#cfe5f5');
            const r0 = R * 0.80, r1 = r0 - R * 0.46 * m; fx -= Math.cos(q) * m; fy -= Math.sin(q) * m;
            if (back) arrow(c, X + Math.cos(q) * (r0 - R * 0.46), Y + Math.sin(q) * (r0 - R * 0.46), X + Math.cos(q) * (r0 - R * 0.46 + R * 0.46 * m), Y + Math.sin(q) * (r0 - R * 0.46 + R * 0.46 * m), 3, '#ffcf87', 9);
            else arrow(c, X + Math.cos(q) * r0, Y + Math.sin(q) * r0, X + Math.cos(q) * r1, Y + Math.sin(q) * r1, 3, '#cfe5f5', 9);
          }
          if (!back) arrow(c, X, Y, X + fx * R * 0.95, Y + fy * R * 0.95, P ? 5 : 7, '#ffcf87', P ? 16 : 22);
          c.restore();
        }
        dot(c, X, Y, h * 0.0125, '#fff3da');
      }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Tekanan: dari yang tinggi ke yang rendah                        */
  /* ---------------------------------------------------------------- */

  F.tekanan = s => flat(s, e => {
    const P = e.portrait, { w, h } = e, gx = P ? w * 0.42 : w * 0.60, gy = P ? h * 0.36 : h * 0.47, gap = P ? h * 0.034 : h * 0.055, wall = P ? 12 : 20;
    const N = P ? 620 : 1500, Q = P ? 70 * h * 0.30 : 92 * h * 0.42;
    const ps = [];
    const born = p => { p.x = rnd() * gx * 0.96; p.y = rnd() * h; p.jet = false; p.h = []; return p; };
    for (let i = 0; i < N; i++) ps.push(born({ s: rnd() }));
    return {
      warm: 6, rewarm: 1,
      draw(c, dt, t) {
        const pulse = 1 + 0.16 * Math.sin(t * 1.4);
        c.fillStyle = '#0a0809'; c.fillRect(0, 0, w, h);
        // Ruang bertekanan tinggi menyala; makin dekat celah makin redup.
        let g = c.createRadialGradient(gx, gy, gap * 0.5, gx, gy, Math.max(gx, h * 0.75));
        g.addColorStop(0, 'rgba(120,40,28,.10)'); g.addColorStop(0.3, 'rgba(190,62,40,.34)'); g.addColorStop(1, 'rgba(255,104,72,.62)');
        c.fillStyle = g; c.fillRect(0, 0, gx, h);
        // Garis-garis tekanan sama
        c.save(); c.beginPath(); c.rect(0, 0, gx, h); c.clip(); c.lineWidth = 1.4;
        for (let i = 1; i < 9; i++) { c.strokeStyle = 'rgba(255,186,164,' + (0.10 + i * 0.035) + ')'; c.beginPath(); c.arc(gx, gy, gap * Math.pow(1.52, i) * (1 + 0.012 * Math.sin(t * 2 + i)), 0, TAU); c.stroke(); }
        c.restore();

        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        const A = [], B = [], K = [];
        for (const p of ps) {
          let vx, vy;
          if (!p.jet) {
            const dx = gx - p.x, dy = gy - p.y, r = Math.max(gap * 0.55, Math.hypot(dx, dy)), v = Q * pulse / r * 1.0;
            vx = dx / r * v; vy = dy / r * v;
            const j = 10; vx += Math.sin(t * 7 * (0.5 + p.s) + p.s * 90) * j; vy += Math.cos(t * 6 * (0.5 + p.s) + p.s * 70) * j;
            if (p.x > gx - 3) { p.jet = true; p.o = (rnd() * 2 - 1) * 1.05; p.h = []; }
          } else {
            const d = p.x - gx, wd = gap * (0.62 + d / (gap * 4.2)), U = Q * pulse / gap * 0.62 / Math.sqrt(1 + d / (gap * 4.2));
            const o = clamp(p.o, -1.2, 1.2); vx = U * Math.exp(-o * o * 0.7);
            const ty = gy + o * wd + Math.sin(d / (gap * 3.1) - t * 4 + p.s * 2.4) * d * 0.05; vy = (ty - p.y) * 10;
          }
          p.x += vx * dt; p.y += vy * dt; p.h.push(p.x, p.y); while (p.h.length > (p.jet ? 12 : 10)) p.h.splice(0, 2);
          if (p.x > w + 30 || p.y < -20 || p.y > h + 20) born(p);
          (p.jet ? (p.x < gx + (w - gx) * 0.5 ? B : K) : A).push(p);
        }
        const run = (L, color, lw) => { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); for (const p of L) { if (p.h.length < 4) continue; c.moveTo(p.h[0], p.h[1]); for (let j = 2; j < p.h.length; j += 2) c.lineTo(p.h[j], p.h[j + 1]); } c.stroke(); };
        run(A, 'rgba(255,170,146,.85)', P ? 2 : 2.8); run(B, 'rgba(255,214,196,.95)', P ? 1.8 : 2.4); run(K, 'rgba(255,166,140,.62)', P ? 1.5 : 2);
        c.beginPath(); c.moveTo(gx, gy - gap); c.lineTo(w, gy - gap - (w - gx) * 0.26); c.lineTo(w, gy + gap + (w - gx) * 0.26); c.lineTo(gx, gy + gap); c.closePath();
        g = c.createLinearGradient(gx, 0, w, 0); g.addColorStop(0, rgba(col.tekanan, 0.42)); g.addColorStop(1, rgba(col.tekanan, 0)); c.fillStyle = g; c.fill();
        c.restore();

        c.fillStyle = '#17181b'; c.fillRect(gx, -2, wall, gy - gap + 2); c.fillRect(gx, gy + gap, wall, h - gy - gap + 2);
        c.fillStyle = 'rgba(255,190,170,.75)'; c.fillRect(gx, 0, 2, gy - gap); c.fillRect(gx, gy + gap, 2, h - gy - gap);
        const px = P ? 16 : 22;
        text(c, 'tekanan tinggi', gx - (P ? 14 : 36), P ? gy - h * 0.17 : gy - h * 0.27, px, '#ffd6cb', 700, 'right');
        text(c, 'tekanan rendah', gx + wall + (P ? 14 : 36), P ? gy - h * 0.17 : gy - h * 0.27, px, '#ffb5a3', 700);
      }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Kekentalan: persamaan difusi kecepatan yang dihitung sungguhan  */
  /* ---------------------------------------------------------------- */

  F.kental = s => flat(s, e => {
    const P = e.portrait, { w, h } = e, n = 72;
    const box = P ? [{ y: h * 0.13, h: h * 0.19 }, { y: h * 0.355, h: h * 0.19 }] : [{ y: h * 0.10, h: h * 0.37 }, { y: h * 0.56, h: h * 0.37 }];
    const halves = [{ nu: 7, tint: '#ffe3a8' }, { nu: 330, tint: col.kental }].map((q, i) => ({
      ...q, ...box[i], u: new Float32Array(n), ps: Array.from({ length: P ? 230 : 520 }, () => ({ x: rnd() * w, y: rnd() }))
    }));
    const T = 8.5; let last = -1;
    return {
      warm: 3.4, rewarm: 0.05,
      draw(c, dt, t) {
        const m = t % T, k = Math.floor(t / T);
        c.fillStyle = '#0b0906'; c.fillRect(0, 0, w, h);
        if (k !== last) { last = k; for (const q of halves) q.u.fill(0); }
        for (const [i, q] of halves.entries()) {
          // Dorongan yang sama untuk keduanya: hanya lapisan tengah yang digerakkan.
          if (m < 1.0) for (let j = 0; j < n; j++) { const d = (j / (n - 1) - 0.5) / 0.085; q.u[j] = Math.max(q.u[j], Math.exp(-d * d) * smooth(0, 0.6, m)); }
          else {
            const sub = Math.ceil(q.nu * dt / 0.4), a = q.nu * dt / sub;
            for (let z = 0; z < sub; z++) { let prev = 0; for (let j = 0; j < n; j++) { const cur = q.u[j], nx = j < n - 1 ? q.u[j + 1] : 0; q.u[j] = cur + a * (prev - 2 * cur + nx); prev = cur; } }
          }
          const S = P ? w * 0.62 : w * 0.36, x0 = P ? w * 0.10 : w * 0.42;
          c.save(); c.beginPath(); c.rect(0, q.y, w, q.h); c.clip();
          const g = c.createLinearGradient(0, q.y, 0, q.y + q.h); const ba = i ? 0.24 : 0.09;
          g.addColorStop(0, rgba(col.kental, ba * 0.5)); g.addColorStop(0.5, rgba(col.kental, ba)); g.addColorStop(1, rgba(col.kental, ba * 0.5));
          c.fillStyle = g; c.fillRect(0, q.y, w, q.h);
          c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
          for (let b = 0; b < 4; b++) {
            c.strokeStyle = rgba(q.tint, [0.26, 0.45, 0.7, 0.95][b]); c.lineWidth = P ? 1.8 : 2.4; c.beginPath();
            for (const p of q.ps) {
              const v = q.u[Math.min(n - 1, Math.floor(p.y * n))]; if (Math.min(3, Math.floor(v * 4)) !== b) continue;
              p.x += v * w * 0.42 * dt; if (p.x > w + 60) p.x = -60 * rnd();
              const Y = q.y + p.y * q.h; c.moveTo(p.x, Y); c.lineTo(p.x - 1 - v * (P ? 46 : 100), Y);
            }
            c.stroke();
          }
          // Lidah kecepatan: makin menonjol, makin cepat lapisan itu.
          c.globalCompositeOperation = 'source-over';
          const path = () => { c.beginPath(); for (let j = 0; j < n; j++) { const X = x0 + q.u[j] * S, Y = q.y + (j + 0.5) / n * q.h; j ? c.lineTo(X, Y) : c.moveTo(X, Y); } };
          path(); c.lineTo(x0, q.y + q.h); c.lineTo(x0, q.y); c.closePath(); c.fillStyle = rgba(col.kental, 0.15); c.fill();
          path(); c.strokeStyle = rgba(col.kental, 0.35); c.lineWidth = 10; c.stroke(); path(); c.strokeStyle = '#fff0cd'; c.lineWidth = 3; c.stroke();
          c.restore();
          text(c, i ? 'kental' : 'encer', P ? w * 0.95 : w * 0.965, q.y + (P ? 24 : 36), P ? 18 : 26, col.kental, 700, 'right');
        }
      }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Sungai menyempit                                                */
  /* ---------------------------------------------------------------- */

  F.sempit = s => flat(s, e => {
    const P = e.portrait, { w, h } = e, cy = P ? h * 0.33 : h * 0.5, H0 = P ? h * 0.20 : h * 0.36, xc = P ? w * 0.5 : w * 0.68, sg = P ? w * 0.22 : w * 0.13;
    let nw = e.params.buka ? (e.params.lebar || 40) / 100 : 1;
    const half = x => H0 * (1 - (1 - nw) * Math.exp(-Math.pow((x - xc) / sg, 2) * 1.0));
    const mid = x => cy + Math.sin(x / w * 5.5) * h * 0.022, N = P ? 420 : 1000;
    const ps = Array.from({ length: N }, () => ({ x: rnd() * w, s: rnd() * 2 - 1, k: rnd() })), U = P ? 46 : 92;
    const tufts = Array.from({ length: P ? 130 : 320 }, () => [rnd() * w, rnd() * h, rnd()]);
    return {
      warm: 4, rewarm: 1.5,
      draw(c, dt, t) {
        const goal = e.params.buka ? (e.params.lebar == null ? 40 : e.params.lebar) / 100 : 1; nw += (goal - nw) * Math.min(1, dt * 5);
        c.fillStyle = '#0a100c'; c.fillRect(0, 0, w, h);
        const bank = (d, sgn) => { c.beginPath(); for (let x = -10; x <= w + 10; x += 10) { const y = mid(x) + sgn * (half(x) + d); x < 0 ? c.moveTo(x, y) : c.lineTo(x, y); } };
        for (let i = 7; i > 0; i--) for (const q of [-1, 1]) { bank(i * i * 3.0, q); c.strokeStyle = 'rgba(126,160,112,' + (0.30 - i * 0.034) + ')'; c.lineWidth = 1.2; c.stroke(); }
        for (const [x, y, k] of tufts) { const d = Math.abs(y - mid(x)) - half(x); if (d > 16) dot(c, x, y, 1 + k * 3, 'rgba(98,134,86,' + (0.14 + k * 0.28) + ')'); }
        // Badan air
        c.beginPath(); for (let x = -10; x <= w + 10; x += 10) { const y = mid(x) - half(x); x < 0 ? c.moveTo(x, y) : c.lineTo(x, y); }
        for (let x = w + 10; x >= -10; x -= 10) c.lineTo(x, mid(x) + half(x)); c.closePath();
        const g = c.createLinearGradient(0, 0, w, 0), pk = clamp((xc) / w, 0, 1); g.addColorStop(0, '#06252f'); g.addColorStop(pk, nw < 0.85 ? '#0c4757' : '#072a35'); g.addColorStop(1, '#06252f');
        c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(178,232,240,.55)'; c.lineWidth = 2; c.stroke();
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        const bins = [[], [], [], []];
        for (const p of ps) {
          // Air yang lewat tiap detik tetap, jadi laju = tetapan dibagi lebar.
          const v = U * H0 / half(p.x); p.x += v * dt; if (p.x > w + 40) { p.x = -rnd() * 40; p.s = rnd() * 2 - 1; } p.v = v;
          bins[Math.min(3, Math.floor((v / U - 1) * 1.6))].push(p);
        }
        bins.forEach((b, i) => {
          c.strokeStyle = ['rgba(104,190,206,.55)', 'rgba(140,220,232,.68)', 'rgba(186,240,246,.82)', 'rgba(236,253,255,.95)'][i]; c.lineWidth = (P ? 1.5 : 2) + i * 0.3; c.beginPath();
          for (const p of b) { const x1 = p.x - p.v * 0.22; c.moveTo(p.x, mid(p.x) + p.s * half(p.x) * 0.95); c.lineTo(p.x - p.v * 0.11, mid(p.x - p.v * 0.11) + p.s * half(p.x - p.v * 0.11) * 0.95); c.lineTo(x1, mid(x1) + p.s * half(x1) * 0.95); }
          c.stroke();
        });
        c.restore();
        if (e.params.buka) {
          const L = xc, r = 1 / nw, y1 = mid(L) - half(L) - 10, y2 = mid(L) + half(L) + 10;
          c.strokeStyle = 'rgba(243,236,223,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L - 12, y1); c.lineTo(L + 12, y1); c.moveTo(L - 12, y2); c.lineTo(L + 12, y2); c.stroke();
          text(c, YM.id(r, 1) + '× lebih cepat', L, Math.max(P ? 86 : 100, y1 - 18), P ? 20 : 30, col.teks, 700, 'center');
        }
      }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Sejarah: lima aliran yang bertemu menjadi satu                  */
  /* ---------------------------------------------------------------- */

  F.sejarah = s => flat(s, e => {
    const P = e.portrait, { w, h } = e;
    // k = posisi sepanjang aliran (0..1), o = simpangan melintang (-1..1)
    const at = P ? (k, o) => [w * 0.5 + o * w * 0.40, h * ((h < 700 ? 0.19 : 0.15) + k * 0.35)] : (k, o) => [w * (0.36 + k * 0.62), h * 0.5 + o * h * 0.38];
    const T = [
      { n: 'Navier', y: '1822', k: 0.02, o: 0.02, s: 0 }, { n: 'Cauchy', y: '1828', k: 0.10, o: -0.88, s: 1 }, { n: 'Poisson', y: '1829', k: 0.15, o: 0.90, s: 1 },
      { n: 'Saint-Venant', y: '1843', k: 0.29, o: -0.62, s: 1 }, { n: 'Stokes', y: '1845', k: P ? 0.43 : 0.35, o: 0.60, s: 2 }
    ];
    const J = 0.56, C4 = [col.arus, col.tekanan, col.kental, col.gaya], vis = T.map(() => 0); let v3 = 0, v4 = 0;
    const lane = (tr, k, t) => { const f = smooth(tr.k, J, k); return tr.o * (1 - f) + 0.022 * Math.sin(k * 26 - t * 1.6 + tr.o * 5) * (0.4 + f); };
    return {
      warm: 4, rewarm: 3,
      draw(c, dt, t) {
        const st = e.step, ez = Math.min(1, dt * 1.7);
        T.forEach((tr, i) => { vis[i] += ((st >= tr.s ? 1 : 0) - vis[i]) * ez; });
        v3 += ((st >= 3 ? 1 : 0) - v3) * ez; v4 += ((st >= 4 ? 1 : 0) - v4) * ez;
        c.fillStyle = '#07090d'; c.fillRect(0, 0, w, h);
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
        T.forEach((tr, i) => {
          const a = vis[i]; if (a < 0.01) return;
          const end = lerp(tr.k, J, smooth(0, 1, a));
          for (let b = -3; b <= 3; b++) {
            c.beginPath(); let f = true;
            for (let k = tr.k; k <= end + 1e-6; k += 0.006) { const q = at(k, lane(tr, k, t) + b * 0.012 * (1 + Math.sin(k * 14 + b * 2 + t * 0.6)) * (1 - smooth(tr.k, J, k) * 0.4)); f ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); f = false; }
            c.strokeStyle = 'rgba(243,226,196,' + (b ? 0.38 : 0.9) * a + ')'; c.lineWidth = b ? 1.8 : 3.4; c.stroke();
          }
        });
        // Setelah bertemu: empat warna dalam satu rumus. Ujungnya belum diketahui.
        if (vis[4] > 0.4) {
          const a = smooth(0.4, 1, vis[4]), stop = lerp(J, 0.80, a), tail = lerp(stop, 1.02, v3);
          for (let b = 0; b < 12; b++) {
            const f = b / 11 * 2 - 1;
            c.beginPath(); let first = true;
            for (let k = J - 0.05; k <= tail; k += 0.006) {
              const fr = smooth(0.80, 1.04, k), o = 0.05 * f * Math.sin(k * 20 - t * 1.3 + b) + fr * fr * f * (0.50 + 0.35 * v4) + fr * 0.10 * Math.sin(k * 60 - t * 2.2 + b * 2.1), q = at(k, o);
              first ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); first = false;
            }
            const A = at(J, 0), B = at(1.02, 0), g = c.createLinearGradient(A[0], A[1], B[0], B[1]), cc = C4[b % 4];
            g.addColorStop(0, rgba('#f3e2c4', 0.75 * a)); g.addColorStop(0.18, rgba(cc, 0.85 * a)); g.addColorStop(0.6, rgba(cc, 0.8 * a)); g.addColorStop(1, rgba(cc, 0.02));
            c.strokeStyle = g; c.lineWidth = 3; c.stroke();
          }
        }
        c.restore();
        T.forEach((tr, i) => {
          const a = vis[i]; if (a < 0.02) return; const [x, y] = at(tr.k, lane(tr, tr.k, t));
          c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; glow(c, x, y, 40, '#ffd9a0', 0.8); c.restore();
          dot(c, x, y, 5, 'rgba(255,244,222,' + a + ')');
          const up = P ? 0 : (tr.o > 0.3 ? 34 : -20), dx = P ? (tr.o > 0.3 ? -12 : 12) : 0, al = P ? (tr.o > 0.3 ? 'right' : 'left') : 'left';
          text(c, tr.n + ' ' + tr.y, x + dx, y + (P ? -14 : up), P ? 15 : 20, rgba(col.teks, a), 700, al);
        });
        if (v3 > 0.05) { const [x, y] = at(P ? 0.96 : 0.955, 0); text(c, '?', x, y + (P ? 12 : 34), P ? 50 : 120, rgba(col.teks, v3), 300, 'center'); }
      }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Awal hampir sama, akhir jauh berbeda (persamaan Lorenz 1963)    */
  /* ---------------------------------------------------------------- */

  F.ramal = s => flat(s, e => {
    const P = e.portrait, { w, h } = e, M = P ? 16 : 26, STEPS = 900, LEN = 9.5;
    const X0 = P ? 0 : w * 0.0, W = w - X0, cy = P ? h * 0.365 : h * 0.52, S = (P ? h * 0.15 : h * 0.33) / 20;
    let runs, k0 = -1;
    const build = k => {
      const st = [[-5.2, -7.1, 20.5], [3.1, 5.4, 15.2], [-9.0, -4.0, 32.0]][k % 3]; runs = [];
      for (let m = 0; m < M; m++) {
        const eps = m ? (m / M - 0.5) * 0.05 : 0; let x = st[0] + eps, y = st[1], z = st[2]; const A = new Float32Array(STEPS), d = LEN / STEPS;
        const f = (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z];
        for (let i = 0; i < STEPS; i++) {
          A[i] = x; const a = f(x, y, z), b = f(x + a[0] * d / 2, y + a[1] * d / 2, z + a[2] * d / 2), q = f(x + b[0] * d / 2, y + b[1] * d / 2, z + b[2] * d / 2), r = f(x + q[0] * d, y + q[1] * d, z + q[2] * d);
          x += d / 6 * (a[0] + 2 * b[0] + 2 * q[0] + r[0]); y += d / 6 * (a[1] + 2 * b[1] + 2 * q[1] + r[1]); z += d / 6 * (a[2] + 2 * b[2] + 2 * q[2] + r[2]);
        }
        runs.push(A);
      }
    };
    const T = 13;
    return {
      warm: 8.8, rewarm: 0.05,
      draw(c, dt, t) {
        const k = Math.floor(t / T), m = t % T; if (k !== k0) { k0 = k; build(k); }
        const upto = Math.floor(STEPS * clamp(m / 8.5, 0.01, 1)), fade = 1 - smooth(T - 0.9, T, m);
        c.fillStyle = '#07090e'; c.fillRect(0, 0, w, h);
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
        const sx = i => X0 + (0.03 + 0.95 * i / STEPS) * W;
        for (let r = M - 1; r >= 0; r--) {
          const A = runs[r], q = r / (M - 1); c.beginPath();
          for (let i = 0; i < upto; i += 2) { const x = sx(i), y = cy - A[i] * S; i ? c.lineTo(x, y) : c.moveTo(x, y); }
          c.strokeStyle = r ? 'rgba(' + Math.round(lerp(120, 255, q)) + ',' + Math.round(lerp(176, 190, q)) + ',' + Math.round(lerp(255, 120, q)) + ',' + 0.34 * fade + ')' : 'rgba(255,248,234,' + 0.95 * fade + ')';
          c.lineWidth = r ? 1.8 : 3; c.stroke();
          if (upto < STEPS) dot(c, sx(upto - 1), cy - A[upto - 1] * S, r ? 2.6 : 5, r ? 'rgba(200,214,240,.8)' : '#fff8ea');
        }
        c.restore();
        const ty = P ? h * 0.175 : Math.max(96, h * 0.13);
        text(c, 'awal yang nyaris sama', sx(0) + (P ? 4 : 10), ty, P ? 15 : 20, rgba(col.teks, fade), 700);
        if (m > 6) text(c, 'hasil yang jauh berbeda', w - (P ? 14 : 40), ty, P ? 15 : 20, rgba(col.teks, fade * smooth(6, 7, m)), 700, 'right');
      }
    };
  });

  /* ---------------------------------------------------------------- */
  /*  Laboratorium rumus: satu animasi untuk tiap simbol              */
  /* ---------------------------------------------------------------- */

  F.rumus = s => flat(s, e => {
    const { w, h } = e, cx = w / 2, cy = h / 2, u = Math.min(w, h * 1.7) / 100, C = col;
    const pts = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd(), a: rnd() * TAU, s: rnd() }));
    const grid = (c, nx, ny, fn, color, lw) => { const gx = w / nx, gy = h / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * gx, y = (j + 0.5) * gy, v = fn(x, y); arrow(c, x - v[0] / 2, y - v[1] / 2, x + v[0] / 2, y + v[1] / 2, lw, color, lw * 4); } };
    const nx = Math.max(6, Math.round(w / 74)), ny = Math.max(4, Math.round(h / 62)), cell = Math.min(w / nx, h / ny) * 0.8;
    const big = Math.max(15, Math.min(20, w / 32));

    const M = {
      rho(c, t) { // dorongan sama, isi berbeda
        const m = t % 5, on = Math.min(m, 4.4), A = [[-0.21, 26, 0.090], [0.21, 170, 0.020]];
        A.forEach(([oy, n, acc], i) => {
          const y = cy + oy * h, r = h * 0.15, x = w * 0.22 + Math.min(w * 0.56, acc * w * on * on * 0.42);
          c.fillStyle = 'rgba(243,236,223,.07)'; c.strokeStyle = 'rgba(243,236,223,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
          for (let k = 0; k < n; k++) { const p = pts[k], q = Math.sqrt(p.x) * r * 0.9; dot(c, x + Math.cos(p.a) * q, y + Math.sin(p.a) * q, Math.max(1.8, u * 0.45), C.teks); }
          arrow(c, x - r - u * 15, y, x - r - u * 2, y, u * 1.1, C.gaya, u * 4);
          text(c, i ? 'isi padat: berat digerakkan' : 'isi renggang: mudah digerakkan', w * 0.06, y - r - 10, big * 0.9, C.redup === undefined ? C.teks : '#d5d0c6');
        });
      },
      dudt(c, t) { // satu pos jaga, panahnya berubah dari waktu ke waktu
        const v = k => [Math.cos(k * 0.9) * 0.5 + 0.8, Math.sin(k * 1.3) * 0.75];
        for (let k = 0; k < 26; k++) { const q = v(t - k * 0.16), L = Math.min(w * 0.34, h * 0.5); c.strokeStyle = 'rgba(243,236,223,' + 0.20 * (1 - k / 26) + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - w * 0.14, cy); c.lineTo(cx - w * 0.14 + q[0] * L, cy + q[1] * L); c.stroke(); }
        const q = v(t), L = Math.min(w * 0.34, h * 0.5); arrow(c, cx - w * 0.14, cy, cx - w * 0.14 + q[0] * L, cy + q[1] * L, u * 1.6, C.teks, u * 6);
        c.strokeStyle = C.teks; c.lineWidth = 2; c.beginPath(); c.arc(cx - w * 0.14, cy, u * 3, 0, TAU); c.stroke(); dot(c, cx - w * 0.14, cy, u * 1.2, C.teks);
        text(c, 'titik yang diam', cx - w * 0.14 - u * 4.5, cy + big * 0.35, big, C.teks, 400, 'right');
      },
      u(c, t) { grid(c, nx, ny, (x, y) => { const a = Math.sin(x / w * 5 + t * 0.7) * 0.7 + Math.cos(y / h * 4 - t * 0.5) * 0.5, L = cell * (0.55 + 0.45 * Math.sin(y / h * 3.1)); return [Math.cos(a) * L, Math.sin(a) * L]; }, C.teks, Math.max(2, u * 0.45)); },
      adv(c, t) { // aliran tetap, tapi tetes dipercepat karena berpindah tempat
        const hw = x => h * (0.36 - 0.24 * Math.exp(-Math.pow((x / w - 0.56) / 0.16, 2)));
        c.beginPath(); for (let x = 0; x <= w; x += 8) x ? c.lineTo(x, cy - hw(x)) : c.moveTo(x, cy - hw(x)); for (let x = w; x >= 0; x -= 8) c.lineTo(x, cy + hw(x)); c.closePath(); c.fillStyle = rgba(C.arus, 0.10); c.fill(); c.strokeStyle = rgba(C.arus, 0.65); c.lineWidth = 2; c.stroke();
        c.strokeStyle = rgba(C.arus, 0.5); c.lineWidth = 2; c.lineCap = 'round';
        const U = w * 0.10, adv = p => { let x = p.x * w; return x; };
        for (const p of pts) { const v = U * h * 0.36 / hw(adv(p)); p.x += v / w * e.dt; if (p.x > 1.03) p.x = -0.03; const x = p.x * w, y = cy + (p.y * 2 - 1) * hw(x) * 0.92; c.beginPath(); c.moveTo(x, y); c.lineTo(x - v * 0.10, y); c.stroke(); }
        e.dx = (e.dx == null || e.dx > w * 0.97) ? w * 0.06 : e.dx; const v = U * h * 0.36 / hw(e.dx); e.dx += v * e.dt;
        glow(c, e.dx, cy, u * 11, C.arus, 0.8); arrow(c, e.dx, cy, e.dx + v * 0.95, cy, u * 1.4, '#e9fbff', u * 5); dot(c, e.dx, cy, u * 1.9, '#fff');
      },
      grad(c, t) { // arah paling curam pada bukit tekanan
        const px = cx + Math.cos(t * 0.4) * w * 0.12, py = cy + Math.sin(t * 0.55) * h * 0.10, g = c.createRadialGradient(px, py, 0, px, py, w * 0.45);
        g.addColorStop(0, rgba(C.tekanan, 0.75)); g.addColorStop(1, rgba(C.tekanan, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h);
        for (let i = 1; i < 7; i++) { c.strokeStyle = rgba(C.tekanan, 0.42); c.lineWidth = 1.4; c.beginPath(); c.ellipse(px, py, i * w * 0.062, i * w * 0.062, 0, 0, TAU); c.stroke(); }
        grid(c, nx, ny, (x, y) => { const dx = x - px, dy = y - py, r = Math.hypot(dx, dy) + 1, s = w * 0.2, L = cell * 1.2 * (r / s) * Math.exp(0.5 - r * r / (2 * s * s)); return [dx / r * L, dy / r * L]; }, '#ffe3da', Math.max(2, u * 0.45));
      },
      p(c, t) { // desakan dari segala arah
        const q = 0.5 + 0.5 * Math.sin(t * 1.1), r = Math.min(w, h) * (0.20 + 0.16 * q); glow(c, cx, cy, r * 1.9, C.tekanan, 0.75 - 0.5 * q);
        c.strokeStyle = '#ffd6cb'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
        for (let k = 0; k < 190; k++) { const p = pts[k], a = p.a + Math.sin(t * (1 + p.s * 2) + k) * 0.35, z = Math.sqrt(p.x) * r * 0.93; dot(c, cx + Math.cos(a) * z, cy + Math.sin(a) * z, Math.max(1.8, u * 0.42), '#ffb9a6'); }
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, L = u * (3 + 9 * (1 - q)); arrow(c, cx + Math.cos(a) * (r + u * 2), cy + Math.sin(a) * (r + u * 2), cx + Math.cos(a) * (r + u * 2 + L), cy + Math.sin(a) * (r + u * 2 + L), u * 0.8, C.tekanan, u * 3); }
        text(c, q < 0.35 ? 'terdesak: tekanan tinggi' : q > 0.65 ? 'longgar: tekanan rendah' : ' ', cx, h - 24, big, C.teks, 700, 'center');
      },
      mu(c, t) { // tetesan jatuh dari sendok: encer dan kental
        const f = [[0.28, 'encer: μ kecil', 1, 4], [0.72, 'kental: μ besar', 0.16, 11]];
        for (const [x, s, v, r] of f) {
          const X = w * x, top = h * 0.12, bot = h * 0.80; c.strokeStyle = rgba(C.kental, 0.9); c.lineCap = 'round';
          if (v === 1) for (let k = 0; k < 7; k++) { const q = (t * 0.9 + k / 7) % 1, y = lerp(top, bot, q * q); glow(c, X, y, u * 5, C.kental, 0.4); dot(c, X + Math.sin(k * 3) * 2, y, Math.max(3, u * 1.1), '#ffe3a8'); }
          else { c.beginPath(); for (let y = top; y <= bot; y += 5) { const k = (y - top) / (bot - top); y === top ? c.moveTo(X, y) : c.lineTo(X + Math.sin(y * 0.09 - t * 3) * smooth(0.72, 1, k) * u * 3.4, y); } c.lineWidth = u * 2.6; c.stroke(); c.strokeStyle = '#ffe9bd'; c.lineWidth = u * 0.7; c.stroke(); c.fillStyle = rgba(C.kental, 0.85); c.beginPath(); c.ellipse(X, bot + u, u * 11, u * 2.6, 0, 0, TAU); c.fill(); }
          text(c, s, X, h - 24, big, C.teks, 700, 'center'); c.fillStyle = '#6c665d'; c.fillRect(X - u * 9, top - u * 2, u * 18, u * 1.6);
        }
      },
      lap(c, t) { // satu panah ditarik ke rata-rata tetangganya
        const m = t % 4, L = Math.min(w * 0.30, h * 0.62), v = 0.45 + 0.55 * Math.exp(-Math.max(0, m - 0.9) * 1.6) * smooth(0, 0.25, m), n = 5, gy = h / (n + 0.6);
        for (let i = 0; i < n; i++) {
          const y = (i + 0.8) * gy, me = i === 2, q = me ? v : 0.45 + (i === 1 || i === 3 ? 0.16 * Math.exp(-Math.pow((m - 1.5) / 0.7, 2)) : 0), x = cx - L * 0.6;
          if (me) glow(c, x + L * q * 1.3, y, u * 13, C.kental, 0.6 * (v - 0.4)); arrow(c, x, y, x + L * 1.4 * q, y, me ? u * 1.9 : u * 1.2, me ? '#ffe9bd' : rgba(C.kental, 0.75), me ? u * 6 : u * 4.4);
          if (me) { c.strokeStyle = rgba(C.kental, 0.6); c.lineWidth = 1.5; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(x + L * 1.4 * 0.45, gy * 0.4); c.lineTo(x + L * 1.4 * 0.45, h - gy * 0.4); c.stroke(); c.setLineDash([]); }
        }
      },
      f(c, t) { for (let k = 0; k < 150; k++) { const p = pts[k], q = (p.y + t * (0.16 + 0.10 * p.s)) % 1, y = q * q * h * 1.15, x = p.x * w; c.strokeStyle = rgba(C.gaya, 0.3 + 0.6 * p.s); c.lineWidth = 1.5 + p.s * 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - (4 + q * 46)); c.stroke(); } for (let i = 0; i < 3; i++) arrow(c, w * (0.25 + i * 0.25), h * 0.26, w * (0.25 + i * 0.25), h * 0.74, u * 1.8, '#e6ffd6', u * 7); },
      eq(c, t) { // sebab di kanan, akibat di kiri
        const q = Math.sin(t * 0.8), L = Math.min(w * 0.34, h * 0.8), tot = [0.42 + 0.2 * q, 0.26 - 0.1 * q, 0.32 + 0.12 * Math.sin(t * 1.3)], cc = [C.tekanan, C.kental, C.gaya]; let x = w * 0.54; const S = w * 0.40; const sum = tot[0] + tot[1] + tot[2], y1 = cy + h * 0.10;
        tot.forEach((k, i) => { arrow(c, x, y1, x + k * S, y1, u * 1.8, cc[i], u * 5.5); x += k * S; });
        arrow(c, w * 0.04, y1, w * 0.04 + sum * S, y1, u * 1.8, C.teks, u * 5.5);
        text(c, 'akibat', w * 0.04, y1 - u * 9, big, C.teks, 700); text(c, 'penyebab', w * 0.54, y1 - u * 9, big, C.teks, 700); void L;
        text(c, '=', w * 0.49, y1 + u * 2.6, big * 2, C.teks, 400, 'center');
      },
      div(c, t) { // yang masuk sama dengan yang keluar
        const B = Math.min(w * 0.30, h * 0.50), x0 = cx - B / 2, y0 = cy - B / 2; c.lineCap = 'round';
        for (let k = 0; k < 170; k++) {
          const p = pts[k], q = ((p.x + t * 0.16) % 1) * 1.1 - 0.05, X = q * w, b = Math.sin((q - 0.5) * 3.2), y = cy + (p.y * 2 - 1) * h * 0.40 * (0.72 + 0.28 * Math.cos((q - 0.5) * 5)) + b * h * 0.05;
          const inn = X > x0 && X < x0 + B && y > y0 && y < y0 + B; c.strokeStyle = inn ? '#ffffff' : 'rgba(190,206,214,.42)'; c.lineWidth = inn ? 3 : 2; c.beginPath(); c.moveTo(X, y); c.lineTo(X - w * 0.022, y - Math.cos((q - 0.5) * 3.2) * 1.4); c.stroke();
        }
        c.strokeStyle = C.teks; c.lineWidth = 2.5; c.strokeRect(x0, y0, B, B);
        const a = B * 0.26; arrow(c, x0 - a * 1.25, cy, x0 - a * 0.15, cy, u * 1.4, C.teks, u * 5); arrow(c, x0 + B + a * 0.15, cy, x0 + B + a * 1.25, cy, u * 1.4, C.teks, u * 5);
        text(c, 'masuk', x0 - 10, cy - u * 5, big, C.teks, 700, 'right'); text(c, 'keluar', x0 + B + 10, cy - u * 5, big, C.teks, 700);
      }
    };
    let t0 = 0, cur = null;
    return {
      warm: 2, rewarm: 1.2,
      draw(c, dt, t) { const k = e.params.simbol || 'u'; if (k !== cur) { cur = k; t0 = t; } e.dt = dt; M[k](c, t - t0 + 0.4); }
    };
  });
})();
