/*
  Adegan halaman 2 yang dihitung dengan persamaan Navier-Stokes 2D (fluid.js):
  jejak silinder, asap dengan satu suku dihapus, dan tekanan di sekitar sayap.
*/
(function () {
  'use strict';
  const YM = window.YM, F = YM.factories, C = YM.rgb, { sim, benang, jarak } = YM;
  const DINGIN = [0.42, 0.66, 1.0], HANGAT = [1.0, 0.62, 0.30], PUTIH = [1.0, 0.92, 0.80];

  /* ---------- Silinder di tengah aliran ---------- */
  // Di layar lebar arusnya ke kanan, di HP ke atas supaya jejaknya punya ruang.
  function silinder(e, o) {
    const P = e.portrait, D = P ? e.a * o.dp : o.d, U = o.U || 0.5;
    const cx = P ? e.a * 0.5 : e.a * o.x, cy = P ? o.yp : o.y;
    const re = () => o.re(e.params);
    const R = D / 2, ring = o.ring || 9;
    return {
      warm: o.warm || 900, rewarm: 600,
      opts: {
        open: [1, 1, 1, 1], visc: U * D / re(), fade: 0.03, teliti: true,
        mask: (c, w, h) => { c.beginPath(); c.arc(cx * h, (1 - cy) * h, R * h, 0, 7); c.fill(); },
        grade: { bgA: [0.016, 0.022, 0.032], bgB: [0.022, 0.030, 0.044], expo: 1.5, bloom: 0.55, shade: 0.35 }
      },
      init(f) {
        P ? f.hold(e.a / 2, 0.5, 9, 9, 0, U, 1) : f.hold(e.a / 2, 0.5, 9, 9, U, 0, 1);
        // Dorongan kecil di awal, supaya jejaknya tidak menunggu galat pembulatan.
        P ? f.push(cx, cy + D, U * 0.5, 0, D) : f.push(cx + D, cy, 0, U * 0.5, D);
      },
      step(f) {
        const B = 0.05;
        if (P) { f.hold(e.a / 2, 0, 9, B, 0, U, 0.5); f.hold(0, 0.5, 0.03, 9, 0, U, 0.5); f.hold(e.a, 0.5, 0.03, 9, 0, U, 0.5); }
        else { f.hold(0, 0.5, B, 9, U, 0, 0.5); f.hold(e.a / 2, 0, 9, 0.03, U, 0, 0.5); f.hold(e.a / 2, 1, 9, 0.03, U, 0, 0.5); }
        // Pewarna: garis di depan silinder, biru di satu sisi dan jingga di sisi lain.
        for (let i = 0; i < ring; i += jarak(f, 2)) {
          const q = (i + 0.5) / ring * 2 - 1, c = Math.abs(q) < 0.62 ? (q > 0 ? DINGIN : HANGAT) : [0.34, 0.38, 0.44], s = q * D * (o.lebar || 1.5);
          const a = 0.0095;
          if (P) for (const y of [0.008, 0.013, 0.018]) f.ink(cx + s, y, a, c, 0, true);
          else benang(f, cy + s, a, c);
        }
        f.ink(cx + (P ? R * 1.05 : 0), cy + (P ? 0 : R * 1.05), 0.012, DINGIN, 0, true);
        f.ink(cx - (P ? R * 1.05 : 0), cy - (P ? 0 : R * 1.05), 0.012, HANGAT, 0, true);
      },
      over(c) {
        const g = c.createRadialGradient(cx * e.h - R * e.h * 0.35, (1 - cy) * e.h - R * e.h * 0.4, 0, cx * e.h, (1 - cy) * e.h, R * e.h);
        g.addColorStop(0, '#97a1a8'); g.addColorStop(0.55, '#3d464d'); g.addColorStop(1, '#14191d');
        c.fillStyle = g; c.beginPath(); c.arc(cx * e.h, (1 - cy) * e.h, R * e.h + 1, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.stroke();
      }
    };
  }

  F.karman = s => sim(s, e => silinder(e, { re: () => 160, d: 0.115, dp: 0.17, x: 0.53, y: 0.56, yp: 0.42, U: 0.5, ring: 11, warm: 1100 }));

  YM.silinder = silinder;

  /* ---------- Matikan satu suku ---------- */
  YM.resepSuku = e => {
    const sx = e.a * 0.48, sy = 0.10, by = 0.50, R = 0.085, bx = sx + R * 0.25;
    const mati = () => Object.assign({}, e.params.mati);
    return {
      warm: 460, rewarm: 300,
      opts: {
        open: [1, 1, 0, 1], visc: 1.1e-4, buoy: [0, 2.4], fade: 0.16, heatFade: 0.28, teliti: true, mati: mati(),
        mask: (c, w, h) => { c.beginPath(); c.arc(bx * h, (1 - by) * h, R * h, 0, 7); c.fill(); },
        grade: { bgA: [0.020, 0.024, 0.032], bgB: [0.022, 0.030, 0.042], expo: 1.5, bloom: 0.6, shade: 0.45 }
      },
      step(f) {
        const w = 0.042;
        for (let i = 0; i < 5; i++) {
          const q = (i - 2) / 2;
          for (const y of [0, 0.010, 0.020, 0.030, 0.040]) f.ink(sx + q * w, sy + y, 0.014, [0.62 + 0.3 * q, 0.62, 0.72 - 0.34 * q], 0.62 * (1 - y * 20), true);
        }
      },
      over(c) {
        const X = bx * e.h, Y = (1 - by) * e.h, r = R * e.h, g = c.createRadialGradient(X - r * 0.35, Y - r * 0.4, 0, X, Y, r);
        g.addColorStop(0, '#97a1a8'); g.addColorStop(0.55, '#3d464d'); g.addColorStop(1, '#14191d');
        c.fillStyle = g; c.beginPath(); c.arc(X, Y, r + 1, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.stroke();
        YM.gambar.glow(c, sx * e.h, (1 - sy) * e.h, e.h * 0.085, YM.col.bara, 0.55);
      }
    };
  };

  /* ---------- Tekanan di sekitar sayap ---------- */
  F['tekanan-sayap'] = s => sim(s, e => {
    const P = e.portrait, sempit = !P && e.a < 1.4, ch = P || sempit ? e.a * 0.50 : 0.60, px = P || sempit ? e.a * 0.42 : e.a * 0.66, py = P ? 0.70 : sempit ? 0.48 : 0.56, U = P ? 0.36 : 0.55, n = P ? 26 : 30;
    const sudut = () => (e.params.sudut == null ? 8 : e.params.sudut) * Math.PI / 180;
    const wing = (c, k) => {
      const a = sudut(), q = 26, up = [], lo = [], T = 0.13;
      for (let i = 0; i <= q; i++) {
        const x = 0.5 * (1 - Math.cos(i / q * Math.PI));
        const y = 5 * T * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x), cam = 0.12 * x * (1 - x);
        up.push([x - 0.35, cam + y]); lo.unshift([x - 0.35, cam - y]);
      }
      c.beginPath();
      up.concat(lo).forEach(([x, y], i) => {
        const X = (px + ch * (x * Math.cos(a) + y * Math.sin(a))) * k, Y = (1 - py - ch * (-x * Math.sin(a) + y * Math.cos(a))) * k;
        i ? c.lineTo(X, Y) : c.moveTo(X, Y);
      });
      c.closePath();
    };
    const opts = () => ({
      open: [1, 1, 1, 1], visc: 4e-5, fade: 0, teliti: true, mask: (c, w, h) => { wing(c, h); c.fill(); },
      grade: { bgA: [0.016, 0.022, 0.032], bgB: [0.022, 0.030, 0.044], expo: 0.75, bloom: 0.25, shade: 0.2, pres: 1.25 / (U * U) }
    });
    let belok = 0, m = 0;
    return {
      warm: 620, rewarm: 420, opts: opts(),
      init(f) { f.hold(e.a / 2, 0.5, 9, 9, U, 0, 1); },
      step(f) {
        f.hold(0, 0.5, 0.06, 9, U, 0, 0.5); f.hold(e.a / 2, 0, 9, 0.03, U, 0, 0.05); f.hold(e.a / 2, 1, 9, 0.03, U, 0, 0.05);
        for (let i = 0; i < n; i += jarak(f, 3)) benang(f, (i + 0.5) / n, 0.0088, [0.62, 0.70, 0.80]);
        if (++m % 6 === 0) {
          // Arah rata-rata udara tepat di belakang sayap.
          let a = 0, b = 0; for (let i = 0; i < 5; i++) { const q = f.peek(Math.min(e.a - 0.02, px + ch * 0.80), py + (i - 2.6) * ch * 0.14); a += q[0]; b += q[1]; }
          belok += (Math.atan2(-b, Math.max(a, 1e-3)) * 180 / Math.PI - belok) * 0.05;
        }
      },
      over(c) {
        c.save(); wing(c, e.h); c.fillStyle = '#2b333a'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; c.stroke(); c.restore();
        const x = (px + ch * 0.12) * e.h, q = sempit || P ? 14 : 18, { text } = YM.gambar;
        text(c, 'tekanan rendah', x, (1 - py - ch * 0.30) * e.h, q, '#b9d0ff', 700, 'center'); text(c, 'tekanan lebih tinggi', x, (1 - py + ch * 0.36) * e.h, q, '#ffb9a6', 700, 'center');
        YM.padaBelok && YM.padaBelok(belok);
      },
      param(k, v, f) { if (k === 'sudut') f.set(opts()); }
    };
  });
})();
