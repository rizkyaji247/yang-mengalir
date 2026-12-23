/*
  Ilustrasi dan hitungan sederhana untuk halaman 2, digambar di canvas 2D.
  Tidak satu pun di sini menyelesaikan persamaan Navier-Stokes secara penuh.
*/
(function () {
  'use strict';
  const YM = window.YM, F = YM.factories, col = YM.col, rgba = YM.rgba, { clamp, lerp, smooth, flat } = YM, { arrow, dot, glow, text } = YM.gambar;
  const TAU = Math.PI * 2;
  let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const kirim = (k, v) => { if (YM.lapor) YM.lapor(k, v); };

  /* ---------- Lab operator: gradien, divergensi, Laplacian ---------- */
  F.operator = s => flat(s, e => {
    const cv = s.canvas, W = e.w, H = e.h, A = W / H;
    // Medan skalar: dua bukit dan satu lembah. Koordinat: tinggi gambar = 2, y ke atas.
    const G = [[-0.55 * A, 0.30, 0.42, 1], [0.50 * A, -0.35, 0.50, 0.8], [0.35 * A, 0.62, 0.34, -0.8], [-0.35 * A, -0.62, 0.34, -0.55]];
    const phi = (x, y) => G.reduce((a, [p, q, r, k]) => a + k * Math.exp(-((x - p) ** 2 + (y - q) ** 2) / (2 * r * r)), 0);
    // Medan vektor: sumber, lubang, dan arus rata.
    const V = [[-0.50 * A, 0.10, 0.36, 1.1], [0.52 * A, -0.10, 0.36, -1.1]];
    const vec = (x, y) => { let u = 0.16, w = 0; for (const [p, q, r, k] of V) { const g = k * Math.exp(-((x - p) ** 2 + (y - q) ** 2) / (2 * r * r)); u += g * (x - p); w += g * (y - q); } return [u, w]; };
    const h = 0.02, sx = x => (x / A + 1) * W / 2, sy = y => (1 - y) * H / 2, k = H / 2;
    const peta = document.createElement('canvas'); peta.width = 150; peta.height = Math.max(20, Math.round(150 / A));
    { const c = peta.getContext('2d'), im = c.createImageData(peta.width, peta.height);
      for (let j = 0; j < peta.height; j++) for (let i = 0; i < peta.width; i++) {
        const v = clamp(phi(((i + 0.5) / peta.width * 2 - 1) * A, 1 - (j + 0.5) / peta.height * 2), -1, 1), o = (i + j * peta.width) * 4, q = Math.abs(v);
        const t = v > 0 ? [255, 110, 76] : [70, 120, 255]; for (let z = 0; z < 3; z++) im.data[o + z] = 12 + t[z] * q * 0.72; im.data[o + 3] = 255;
      } c.putImageData(im, 0, 0); }
    const pt = { x: 0, y: 0, auto: true };
    const pindah = ev => { const r = cv.getBoundingClientRect(); pt.x = clamp(((ev.clientX - r.left) / r.width * 2 - 1) * A, -A * 0.93, A * 0.93); pt.y = clamp(1 - (ev.clientY - r.top) / r.height * 2, -0.9, 0.9); pt.auto = false; s.touch(200); };
    const tombol = ev => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key]; if (!d) return;
      ev.preventDefault(); pt.auto = false; pt.x = clamp(pt.x + d[0] * 0.05, -A * 0.93, A * 0.93); pt.y = clamp(pt.y + d[1] * 0.05, -0.9, 0.9); s.touch(200);
    };
    if (cv._op) { cv.removeEventListener('pointermove', cv._op[0]); cv.removeEventListener('pointerdown', cv._op[0]); cv.removeEventListener('keydown', cv._op[1]); }
    cv._op = [pindah, tombol]; cv.addEventListener('pointermove', pindah); cv.addEventListener('pointerdown', pindah); cv.addEventListener('keydown', tombol);
    const f2 = x => (x < 0 ? '−' : '') + YM.id(Math.abs(x), 2);
    return {
      warm: 0.2, rewarm: 0.04,
      draw(c, dt, t) {
        const op = e.params.op || 'grad';
        if (pt.auto) { pt.x = Math.cos(t * 0.23 + 2.4) * A * 0.55; pt.y = Math.sin(t * 0.37 + 0.5) * 0.5; }
        const { x, y } = pt, X = sx(x), Y = sy(y);
        if (op !== 'div') {
          c.imageSmoothingEnabled = true; c.drawImage(peta, 0, 0, W, H);
          // Panah kecil di seluruh medan untuk gradien.
          if (op === 'grad') for (let j = 0; j < 9; j++) for (let i = 0; i < Math.round(9 * A); i++) {
            const a = ((i + 0.5) / Math.round(9 * A) * 2 - 1) * A, b = (j + 0.5) / 9 * 2 - 1, gx = (phi(a + h, b) - phi(a - h, b)) / (2 * h), gy = (phi(a, b + h) - phi(a, b - h)) / (2 * h);
            arrow(c, sx(a), sy(b), sx(a) + gx * k * 0.09, sy(b) - gy * k * 0.09, 1.3, 'rgba(255,255,255,.42)', 5);
          }
        }
        if (op === 'grad') {
          const gx = (phi(x + h, y) - phi(x - h, y)) / (2 * h), gy = (phi(x, y + h) - phi(x, y - h)) / (2 * h);
          arrow(c, X, Y, X + gx * k * 0.34, Y - gy * k * 0.34, 5, '#fff', 17); arrow(c, X, Y, X - gx * k * 0.34, Y + gy * k * 0.34, 4, col.tekanan, 15);
          text(c, '∇p', X + gx * k * 0.34 + 8, Y - gy * k * 0.34 - 6, 17, '#fff', 700); text(c, '−∇p', X - gx * k * 0.34 + 8, Y + gy * k * 0.34 + 18, 17, col.tekanan, 700);
          dot(c, X, Y, 6, '#fff');
          kirim('op', 'Di titik ini: ∇p = (' + f2(gx) + '; ' + f2(gy) + ')');
        } else if (op === 'div') {
          const m = Math.round(8 * A);
          for (let j = 0; j < 8; j++) for (let i = 0; i < m; i++) { const a = ((i + 0.5) / m * 2 - 1) * A, b = (j + 0.5) / 8 * 2 - 1, [u, w] = vec(a, b); arrow(c, sx(a) - u * k * 0.14, sy(b) + w * k * 0.14, sx(a) + u * k * 0.14, sy(b) - w * k * 0.14, 1.8, rgba(col.arus, 0.62), 7); }
          const d = (vec(x + h, y)[0] - vec(x - h, y)[0] + vec(x, y + h)[1] - vec(x, y - h)[1]) / (2 * h), B = 0.17, z = B * k;
          c.fillStyle = d > 0.05 ? rgba(col.tekanan, 0.34) : d < -0.05 ? 'rgba(80,130,255,.36)' : 'rgba(255,255,255,.10)'; c.fillRect(X - z, Y - z, 2 * z, 2 * z);
          c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(X - z, Y - z, 2 * z, 2 * z);
          for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const [u, w] = vec(x + nx * B, y + ny * B), q = u * nx + w * ny, L = q * k * 0.55, ex = X + nx * z, ey = Y - ny * z;
            if (q > 0) arrow(c, ex, ey, ex + nx * L, ey - ny * L, 3.4, col.tekanan, 12); else arrow(c, ex - nx * L, ey + ny * L, ex, ey, 3.4, col.dingin, 12);
          }
          kirim('op', 'Di titik ini: ∇·u = ' + f2(d) + (d > 0.05 ? ' (lebih banyak keluar)' : d < -0.05 ? ' (lebih banyak masuk)' : ' (seimbang)'));
        } else {
          const B = 0.17, me = phi(x, y), nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, q]) => [p, q, phi(x + p * B, y + q * B)]), avg = nb.reduce((a, q) => a + q[2], 0) / 4;
          const L = (phi(x + h, y) + phi(x - h, y) + phi(x, y + h) + phi(x, y - h) - 4 * me) / (h * h);
          c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); for (const [p, q] of nb) { c.moveTo(X, Y); c.lineTo(X + p * B * k, Y - q * B * k); } c.stroke();
          for (const [p, q, v] of nb) { dot(c, X + p * B * k, Y - q * B * k, 7, '#fff'); text(c, f2(v), X + p * (B * k + (p ? 14 : 0)), Y - q * (B * k + 16) + 5, 15, '#fff', 600, p > 0 ? 'left' : p < 0 ? 'right' : 'center'); }
          dot(c, X, Y, 9, col.kental); text(c, f2(me), X + 11, Y - 11, 16, col.kental, 700);
          kirim('op', 'Titik: ' + f2(me) + '. Rata-rata tetangga: ' + f2(avg) + '. ∇²p = ' + f2(L));
        }
      }
    };
  });

  /* ---------- Kotak fluida dan gaya-gayanya ---------- */
  F.kotak = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, cx = P ? W * 0.5 : W * 0.68, cy = P ? H * 0.255 : H * 0.50, S = P ? Math.min(W * 0.16, H * 0.072) : H * 0.135;
    const L = P ? W * 0.02 : W * 0.42, Rr = P ? W * 0.98 : W * 0.97, T = P ? H * 0.11 : H * 0.14, B = P ? H * 0.40 : H * 0.86;
    const pts = Array.from({ length: 150 }, () => ({ x: rnd(), y: rnd() * 2 - 1, s: 0.7 + rnd() * 0.6 }));
    const w = [0, 0, 0, 0, 0, 0, 0]; let kx = 0;
    // Setengah tinggi saluran; menyempit hanya di langkah "turunan material".
    const half = (x, q) => (B - T) / 2 * (1 - 0.52 * q * Math.exp(-(((x - cx) / ((Rr - L) * 0.20)) ** 2)));
    const lab = (c, a, st, x, y, k, al) => { if (a > 0.02) { c.save(); c.globalAlpha = a; text(c, st, x, y, P ? 14.5 : 17, k, 700, al); c.restore(); } };
    return {
      warm: 4, rewarm: 1.6,
      draw(c, dt, t) {
        const st = e.step; for (let i = 0; i < 7; i++) w[i] += ((st === i ? 1 : 0) - w[i]) * Math.min(1, dt * 4);
        const q = w[1], all = w[6], a = [w[0], w[1], Math.max(w[2], all), Math.max(w[3], all), Math.max(w[4], all), w[5], all];
        // Saluran dan butiran yang hanyut
        c.strokeStyle = rgba(col.teks, 0.10 + 0.5 * q); c.lineWidth = 2;
        for (const d of [-1, 1]) { c.beginPath(); for (let x = L; x <= Rr; x += 8) { const y = (T + B) / 2 + d * half(x, q); x === L ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
        const shear = a[3];
        for (const p of pts) {
          const x = L + p.x * (Rr - L), hh = half(x, q), v = 0.085 * ((B - T) / 2 / hh) * (1 - 0.55 * shear * p.y * 1) * p.s * (1 - 0.3 * w[5]);
          p.x += v * dt; if (p.x > 1) { p.x -= 1; p.y = rnd() * 2 - 1; }
          const y = (T + B) / 2 + p.y * hh * 0.94, ed = smooth(0, 0.08, p.x) * (1 - smooth(0.92, 1, p.x));
          c.strokeStyle = rgba(col.arus, (0.16 + 0.24 * q) * ed); c.lineWidth = 2; c.beginPath(); c.moveTo(x - v * 230, y); c.lineTo(x, y); c.stroke();
        }
        // Di langkah turunan material, kotaknya hanyut melewati penyempitan sambil memanjang.
        kx += dt / 5 * (kx > 0.5 ? 1 : 1); if (kx > 1) kx = 0;
        const X = lerp(cx, L + (Rr - L) * lerp(0.12, 0.88, kx), q), sq = lerp(1, (B - T) / 2 / half(X, q), q), bw = S * sq ** 0.9, bh = S / sq ** 0.9, Y = cy + (P ? 0 : 0);
        const fade = 1 - q * (1 - smooth(0, 0.08, kx) * (1 - smooth(0.92, 1, kx)));
        c.save(); c.globalAlpha = fade; const k = shear * 0.20 * S * (1 - all * 0.5);
        c.beginPath(); c.moveTo(X - bw + k, Y - bh); c.lineTo(X + bw + k, Y - bh); c.lineTo(X + bw - k, Y + bh); c.lineTo(X - bw - k, Y + bh); c.closePath();
        c.fillStyle = 'rgba(243,236,223,.13)'; c.fill(); c.strokeStyle = col.teks; c.lineWidth = 2.4; c.stroke(); c.restore();
        const F1 = S * 1.35, pul = 1 + 0.05 * Math.sin(t * 3);
        const A = (al, x0, y0, x1, y1, wd, color) => { if (al > 0.02) { c.save(); c.globalAlpha = al; arrow(c, x0, y0, x1, y1, wd, color, wd * 3.2); c.restore(); } };
        // 0: gaya total dan percepatan
        A(a[0], X, Y, X + F1 * 1.9 * pul, Y, 7, col.teks); lab(c, a[0], 'gaya total', X + F1 * 1.9 + (P ? 0 : 12), Y + (P ? 28 : 6), col.teks, P ? 'right' : 'left');
        // 1: laju mengikuti kotak
        A(q * fade, X, Y, X + S * 0.75 * sq * sq, Y, 5, col.arus); lab(c, q * fade, 'u', X + S * 0.75 * sq * sq + 8, Y + 6, col.arus);
        // 2: tekanan kiri lebih besar daripada kanan
        for (const y of [-0.5, 0, 0.5]) { A(a[2], X - bw - F1 * 1.05 * pul, Y + y * bh * 1.2, X - bw - 4, Y + y * bh * 1.2, 5, col.tekanan); A(a[2], X + bw + F1 * 0.5, Y + y * bh * 1.2, X + bw + 4, Y + y * bh * 1.2, 5, col.tekanan); }
        lab(c, a[2] * (1 - all), 'tekanan tinggi', X - bw - 6, Y - bh - (P ? 12 : 16), col.tekanan, 'right'); lab(c, a[2] * (1 - all), 'tekanan rendah', X + bw + 6, Y - bh - (P ? 12 : 16), col.tekanan);
        // 3: seretan lapisan atas dan bawah
        A(a[3], X - bw * 0.7, Y - bh - 13, X - bw * 0.7 + F1 * 1.25 * pul, Y - bh - 13, 5, col.kental); A(a[3], X + bw * 0.55, Y + bh + 13, X + bw * 0.55 - F1 * 0.75, Y + bh + 13, 5, col.kental);
        lab(c, a[3] * (1 - all), 'ditarik lapisan yang lebih cepat', X, Y - bh - 32, col.kental, 'center'); lab(c, a[3] * (1 - all), 'ditahan lapisan yang lebih lambat', X, Y + bh + 42, col.kental, 'center');
        // 4: gravitasi menarik seluruh isi
        for (const x of [-0.5, 0, 0.5]) A(a[4], X + x * bw * 1.1, Y - bh * 0.35, X + x * bw * 1.1, Y + bh * 0.35 + F1 * 0.62 * pul, 4.5, col.gaya);
        lab(c, a[4] * (1 - all), 'ρg', X + bw + 14, Y + bh + 8, col.gaya);
        // 5: yang masuk sama dengan yang keluar
        for (const [dx, dy, n] of [[-1, 0, 1], [0, 1, 0.55], [1, 0, 1.1], [0, -1, 0.45]]) {
          const g = F1 * n * 1.1, ex = X + dx * bw, ey = Y + dy * bh, masuk = dx < 0 || dy > 0;
          masuk ? A(a[5], ex + dx * g, ey + dy * g, ex + dx * 5, ey + dy * 5, 6, col.arus) : A(a[5], ex + dx * 5, ey + dy * 5, ex + dx * (g + 5), ey + dy * (g + 5), 6, col.teks);
        }
        lab(c, a[5], 'masuk 1,00 + 0,55', P ? 12 : X - bw - 8, Y + bh + (P ? 26 : 34), col.arus, P ? 'left' : 'right'); lab(c, a[5], 'keluar 1,10 + 0,45', P ? W - 12 : X + bw + 8, Y - bh - (P ? 14 : 20), col.teks, P ? 'right' : 'left');
        if (all > 0.02) { lab(c, all, '−∇p', X - bw - F1 * 0.6, Y - bh * 0.95, col.tekanan, 'center'); lab(c, all, 'μ∇²u', X + bw * 0.1 + F1 * 0.9, Y - bh - 26, col.kental, 'center'); lab(c, all, 'f', X + 12, Y + bh + F1 * 0.55, col.gaya); }
      }
    };
  });

  /* ---------- Pipa: profil parabola dan pangkat empat ---------- */
  F.pipa = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, L = P ? 0 : W * 0.40, R = W, cy = P ? H * 0.27 : H * 0.40, R0 = P ? H * 0.095 : H * 0.20;
    const pts = Array.from({ length: 260 }, () => ({ x: rnd(), r: rnd() * 2 - 1 })); let jari = 1, on = 0, pf = 0.5;
    return {
      warm: 5, rewarm: 2.5,
      draw(c, dt, t) {
        const st = e.step, tuju = st >= 2 ? (e.params.jari == null ? 100 : e.params.jari) / 100 : 1;
        jari += (tuju - jari) * Math.min(1, dt * 5); on += ((st >= 1 ? 1 : 0) - on) * Math.min(1, dt * 3);
        const r = R0 * jari, um = jari * jari * (P ? 0.42 : 0.34);
        const g = c.createLinearGradient(L, 0, R, 0); g.addColorStop(0, rgba(col.tekanan, 0.26)); g.addColorStop(1, rgba(col.tekanan, 0.03)); c.fillStyle = g; c.fillRect(L, cy - r, R - L, 2 * r);
        for (const p of pts) {
          p.x += um * (1 - p.r * p.r) * dt; if (p.x > 1.02) { p.x = -0.02; p.r = rnd() * 2 - 1; }
          const v = 1 - p.r * p.r; dot(c, L + p.x * (R - L), cy + p.r * r * 0.97, P ? 1.7 : 2.3, rgba(col.arus, 0.35 + 0.6 * v));
        }
        c.fillStyle = '#49525b'; c.fillRect(L, cy - r - 9, R - L, 9); c.fillRect(L, cy + r, R - L, 9);
        if (jari < 0.985) { c.setLineDash([7, 7]); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.beginPath(); for (const d of [-1, 1]) { c.moveTo(L, cy + d * R0); c.lineTo(R, cy + d * R0); } c.stroke(); c.setLineDash([]); }
        // Profil laju, dari nol di dinding sampai tercepat di tengah.
        if (on > 0.02) {
          const x0 = L + (R - L) * 0.30, A = (R - L) * 0.34 * jari * jari; c.save(); c.globalAlpha = on;
          c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, cy - r); c.lineTo(x0, cy + r); c.stroke();
          c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); for (let i = -20; i <= 20; i++) { const q = i / 20; c[i === -20 ? 'moveTo' : 'lineTo'](x0 + A * (1 - q * q), cy + q * r); } c.stroke();
          for (const q of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) arrow(c, x0, cy + q * r, x0 + A * (1 - q * q) - 2, cy + q * r, 2, 'rgba(255,255,255,.9)', 9);
          c.restore();
        }
        text(c, 'tekanan tinggi', L + 14 + (P ? 6 : 0), cy - r - 20, P ? 14 : 16, col.tekanan, 600); text(c, 'tekanan rendah', R - 18, cy - r - 20, P ? 14 : 16, col.tekanan, 600, 'right');
        // Grafik debit terhadap jari-jari: Q sebanding dengan R pangkat empat.
        pf += ((st >= 2 ? 1 : 0) - pf) * Math.min(1, dt * 3);
        if (pf > 0.02 && !P) {
          const gx = L + (R - L) * 0.30, gw = (R - L) * 0.42, gy = H * 0.90, gh = H * 0.19; c.save(); c.globalAlpha = pf;
          c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(gx, gy - gh); c.lineTo(gx, gy); c.lineTo(gx + gw, gy); c.stroke();
          c.strokeStyle = col.arus; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 50; i++) { const q = i / 50; c[i ? 'lineTo' : 'moveTo'](gx + gw * q, gy - gh * q ** 4); } c.stroke();
          const X = gx + gw * jari, Y = gy - gh * jari ** 4; c.setLineDash([4, 5]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx, Y); c.lineTo(X, Y); c.lineTo(X, gy); c.stroke(); c.setLineDash([]); dot(c, X, Y, 7, '#fff');
          text(c, 'debit', gx - 10, gy - gh + 6, 15, col.teks, 600, 'right'); text(c, 'jari-jari', gx + gw + 10, gy + 5, 15, col.teks, 600); text(c, YM.id(jari ** 4 * 100, 0) + '%', gx - 10, clamp(Y + 5, gy - gh + 26, gy), 15, '#fff', 700, 'right'); c.restore();
        }
      }
    };
  });

  /* ---------- Lapisan batas: penyelesaian Blasius ---------- */
  // f''' + f f''/2 = 0, diselesaikan sekali dengan langkah kecil (RK4).
  const blasius = (() => {
    const N = 800, d = 0.01, out = new Float32Array(N + 1); let y = [0, 0, 0.332057];
    const g = a => [a[1], a[2], -0.5 * a[0] * a[2]], ad = (a, b, k) => a.map((v, i) => v + b[i] * k);
    for (let i = 0; i <= N; i++) { out[i] = y[1]; const a = g(y), b = g(ad(y, a, d / 2)), p = g(ad(y, b, d / 2)), q = g(ad(y, p, d)); y = y.map((v, j) => v + d / 6 * (a[j] + 2 * b[j] + 2 * p[j] + q[j])); }
    return eta => (eta >= 8 ? 1 : out[Math.max(0, Math.round(eta * 100))]);
  })();
  YM.blasius = blasius;
  F.lapis = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, L = P ? W * 0.06 : W * 0.44, R = P ? W * 1.0 : W * 0.98, y0 = P ? H * 0.385 : H * 0.76, tinggi = P ? H * 0.26 : H * 0.56;
    const NU = 15.06e-6, pts = Array.from({ length: P ? 200 : 380 }, () => ({ x: rnd() * 1.15 - 0.15, y: rnd() })); let U = 5;
    // x: 0..1 meter; y: 0..25 mm, jadi arah tegaknya diperbesar.
    const YMAX = 0.025, eta = (x, y) => (x <= 0 ? 99 : y * Math.sqrt(U / (NU * x)));
    const X = x => L + x * (R - L) / 1.06, Y = y => y0 - y / YMAX * tinggi;
    return {
      warm: 4, rewarm: 2,
      draw(c, dt) {
        U += ((e.params.angin == null ? 5 : e.params.angin) - U) * Math.min(1, dt * 5);
        for (const p of pts) {
          const v = blasius(eta(p.x, p.y * YMAX)); p.x += v * U * 0.045 * dt; if (p.x > 1.06) { p.x = -0.15; p.y = rnd(); }
          const l = v * U * (P ? 3.4 : 5.4), sx = X(p.x), sy = Y(p.y * YMAX), al = smooth(-0.15, -0.05, p.x) * (1 - smooth(0.98, 1.06, p.x));
          c.strokeStyle = v < 0.99 ? rgba(col.kental, (0.45 + 0.4 * v) * al) : rgba(col.arus, 0.5 * al); c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx - l, sy); c.lineTo(sx, sy); c.stroke();
        }
        c.fillStyle = '#49525b'; c.fillRect(X(0), y0, R - X(0) + (P ? 40 : W * 0.03), P ? 9 : 13);
        c.setLineDash([8, 7]); c.strokeStyle = col.kental; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = i / 60 * 1.06; c[i ? 'lineTo' : 'moveTo'](X(x), Y(5 * Math.sqrt(NU * x / U))); } c.stroke(); c.setLineDash([]);
        for (const x of [0.25, 0.62]) {
          const A = (R - L) * 0.15; c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath();
          for (let i = 0; i <= 40; i++) { const y = i / 40 * 0.0155; c[i ? 'lineTo' : 'moveTo'](X(x) + A * blasius(eta(x, y)), Y(y)); } c.stroke();
          for (let i = 1; i <= 7; i++) { const y = i / 7 * 0.0150; arrow(c, X(x), Y(y), X(x) + A * blasius(eta(x, y)) - 2, Y(y), 1.8, 'rgba(255,255,255,.85)', 7); }
          c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X(x), y0); c.lineTo(X(x), Y(0.0155)); c.stroke();
        }
        const px = P ? 14 : 16; text(c, 'udara di sini diam', X(0.02), y0 + (P ? 30 : 38), px, col.teks, 600);
        if (!P) text(c, '1 m', X(1), y0 + (P ? 30 : 38), px, col.redup, 600, 'center'); text(c, 'tepi lapisan batas', X(0.99), Y(5 * Math.sqrt(NU / U)) - 12, px, col.kental, 700, 'right');
      }
    };
  });

  /* ---------- Kawat yang bernyanyi ---------- */
  F.kawat = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, cx = P ? W * 0.18 : W * 0.48, cy = P ? H * 0.19 : H * 0.40, seg = []; let ph = 0;
    return {
      warm: 6, rewarm: 5,
      draw(c, dt, t) {
        const U = e.params.tiup == null ? 10 : e.params.tiup, d = e.params.tebal == null ? 5 : e.params.tebal, f = 0.2 * U / (d / 1000);
        const r = (P ? 11 : 20) + d * (P ? 0.9 : 1.6), v = (P ? 18 : 34) * U ** 0.8, lam = r * 2 * 4.6, fs = v / lam;
        const lama = Math.floor(ph * 2); ph += fs * dt; if (Math.floor(ph * 2) !== lama) seg.push({ x: r * 1.5, s: Math.floor(ph * 2) % 2 ? 1 : -1, a: 0, r });
        for (let i = 0; i < 9; i++) { const a0 = P ? 0 : W * 0.36, y = cy + (i - 4) * r * 0.8, x = a0 + ((t * v * 1.1 + i * 97) % (cx - a0)); c.strokeStyle = rgba(col.arus, 0.32); c.lineWidth = 2; c.beginPath(); c.moveTo(Math.max(P ? 0 : W * 0.36, x - 60), y); c.lineTo(Math.max(P ? 0 : W * 0.36, x), y); if (x < cx - r * 1.6 && x > (P ? 0 : W * 0.36)) c.stroke(); }
        for (let i = seg.length - 1; i >= 0; i--) {
          const g = seg[i]; g.x += v * 0.9 * dt; g.a += dt; if (cx + g.x > W + 60) { seg.splice(i, 1); continue; }
          const R = g.r * (0.9 + 0.35 * Math.min(1, g.x / (g.r * 8))), X = cx + g.x, Y = cy + g.s * g.r * 1.05, al = smooth(0, 0.25, g.a), k = g.s > 0 ? col.bara : col.dingin;
          glow(c, X, Y, R * 1.5, k, 0.30 * al); c.strokeStyle = rgba(k, 0.95 * al); c.lineWidth = P ? 2 : 2.6; c.beginPath();
          for (let q = 0; q <= 44; q++) { const th = q / 44 * TAU * 1.7 - g.s * g.a * 5, rr = R * (0.12 + 0.88 * q / 44); c[q ? 'lineTo' : 'moveTo'](X + Math.cos(g.s * th) * rr, Y + Math.sin(g.s * th) * rr); } c.stroke();
        }
        const go = Math.sin(ph * TAU) * r * 0.16, g = c.createRadialGradient(cx - r * 0.35, cy + go - r * 0.4, 0, cx, cy + go, r); g.addColorStop(0, '#d9b48c'); g.addColorStop(0.6, '#8a5a34'); g.addColorStop(1, '#3a2414');
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy + go, r, 0, TAU); c.fill(); text(c, 'kawat', cx, cy - r * 2.6, P ? 14 : 16, col.teks, 600, 'center');
        // Gelombang nadanya: makin tinggi frekuensinya, makin rapat.
        const y = P ? H * 0.385 : H * 0.74, x0 = P ? W * 0.05 : W * 0.44, x1 = P ? W * 0.95 : W * 0.96, n = f / 1000 * 60 / 2.4;
        c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); for (let x = x0; x <= x1; x += 0.75) c[x === x0 ? 'moveTo' : 'lineTo'](x, y + Math.sin((x - x0) / (x1 - x0) * n * TAU - t * 5) * (P ? 13 : 24)); c.stroke();
        text(c, YM.id(f, 0) + ' Hz', x0, y - (P ? 22 : 40), P ? 20 : 30, '#fff', 700); text(c, YM.id(n, 0) + ' ayunan dalam 25 milidetik', x1, y - (P ? 22 : 40), P ? 13 : 15, col.redup, 400, 'right');
      }
    };
  });

  /* ---------- Badai: tekanan, Coriolis, dan gesekan dalam keadaan seimbang ---------- */
  F.coriolis = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, cx = P ? W * 0.5 : W * 0.69, cy = P ? H * 0.275 : H < 480 ? H * 0.54 : H * 0.51, R = P ? Math.min(W * 0.44, H * 0.145) : H < 480 ? H * 0.28 : H * 0.34, OM = 7.2921e-5, GES = 3e-5, N = P ? 10 : 12; let lin = -6;
    return {
      warm: 2, rewarm: 1.5,
      draw(c, dt, t) {
        lin += ((e.params.lintang == null ? -6 : e.params.lintang) - lin) * Math.min(1, dt * 6);
        // Arah angin yang seimbang membentuk sudut tetap terhadap arah ke pusat: tan(sudut) = f / gesekan.
        const k = 2 * OM * Math.sin(lin * Math.PI / 180) / GES, jalur = (a, q) => { const r = Math.exp(-q * 1.75), w = a + k * q * 1.75; return [cx + Math.cos(w) * R * r, cy - Math.sin(w) * R * r]; };
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 1.1); g.addColorStop(0, 'rgba(70,110,255,.50)'); g.addColorStop(1, 'rgba(70,110,255,0)'); c.fillStyle = g; c.fillRect(cx - R * 1.2, cy - R * 1.2, 2.4 * R, 2.4 * R);
        c.lineWidth = 1; for (const r of [1, 0.66, 0.36]) { c.strokeStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(cx, cy, R * r, 0, TAU); c.stroke(); }
        for (let i = 0; i < N; i++) {
          const a = i / N * TAU + 0.2; c.strokeStyle = rgba(col.teks, 0.85); c.lineWidth = P ? 2 : 3; c.lineCap = 'round'; c.beginPath(); for (let j = 0; j <= 40; j++) { const p = jalur(a, j / 40 * 0.94); c[j ? 'lineTo' : 'moveTo'](p[0], p[1]); } c.stroke();
          const p = jalur(a, 0.90), q = jalur(a, 1.0); arrow(c, p[0], p[1], q[0], q[1], P ? 2 : 3, col.teks, P ? 8 : 13);
          const m = jalur(a, (t * 0.16 + i * 0.37) % 0.95); dot(c, m[0], m[1], P ? 3 : 5, col.arus);
        }
        const LI = Math.round(lin); text(c, LI === 0 ? 'khatulistiwa' : 'lintang ' + Math.abs(LI) + '° ' + (LI < 0 ? 'selatan' : 'utara'), P ? W * 0.05 : cx, P ? 88 : cy - R - 26, P ? 15 : 20, '#fff', 700, P ? 'left' : 'center');
        text(c, 'tekanan rendah', cx, P ? cy + 5 : cy + R + 34, P ? 13 : 17, col.dingin, 700, 'center');
      }
    };
  });

  /* ---------- Satu langkah hitungan komputer, di kisi kecil ---------- */
  function langkahHitung(nx, ny) {
    const id = (i, j) => clamp(i, 0, nx - 1) + clamp(j, 0, ny - 1) * nx, Z = () => new Float32Array(nx * ny);
    // Kisi berjenjang (MAC): u di sisi kiri kotak, v di sisi bawah; dinding di tepinya.
    const mk = () => ({ u: new Float32Array((nx + 1) * ny), v: new Float32Array(nx * (ny + 1)) }), iu = (i, j) => i + j * (nx + 1), iv = (i, j) => i + j * nx;
    const psi = (x, y) => { const a = x / nx, b = y / ny, w = Math.sin(Math.PI * a) * Math.sin(Math.PI * b); return w * (1.5 * Math.sin(TAU * a) + 0.8 * Math.sin(Math.PI * a) * Math.cos(Math.PI * b)) * 2.6; };
    const s0 = mk(); for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) s0.u[iu(i, j)] = psi(i, j + 1) - psi(i, j); for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) s0.v[iv(i, j)] = -(psi(i + 1, j) - psi(i, j));
    const div = q => { const d = Z(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[id(i, j)] = q.u[iu(i + 1, j)] - q.u[iu(i, j)] + q.v[iv(i, j + 1)] - q.v[iv(i, j)]; return d; };
    const salin = q => ({ u: q.u.slice(), v: q.v.slice() });
    const bi = (a, w, h, x, y) => { x = clamp(x, 0, w - 1.001); y = clamp(y, 0, h - 1.001); const i = x | 0, j = y | 0, p = x - i, q = y - j; return (1 - q) * ((1 - p) * a[i + j * w] + p * a[i + 1 + j * w]) + q * ((1 - p) * a[i + (j + 1) * w] + p * a[i + 1 + (j + 1) * w]); };
    const U = (q, x, y) => bi(q.u, nx + 1, ny, x, y - 0.5), V = (q, x, y) => bi(q.v, nx, ny + 1, x - 0.5, y);
    const s1 = salin(s0), dt = 1.6;
    for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { const x = i, y = j + 0.5; s1.u[iu(i, j)] = U(s0, x - dt * U(s0, x, y), y - dt * V(s0, x, y)); }
    for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i + 0.5, y = j; s1.v[iv(i, j)] = V(s0, x - dt * U(s0, x, y), y - dt * V(s0, x, y)); }
    const s2 = salin(s1); for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const a = (i + 0.5 - nx / 2) / 2.2, b = (j - ny * 0.42) / 1.8; s2.v[iv(i, j)] += 1.5 * Math.exp(-a * a - b * b); }
    let s3 = salin(s2); const al = 0.35;
    for (let it = 0; it < 40; it++) { const q = salin(s3); for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { const g = (a, b) => (b < 0 || b >= ny ? -q.u[iu(i, j)] : q.u[iu(a, b)]); s3.u[iu(i, j)] = (s2.u[iu(i, j)] + al * (g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1))) / (1 + 4 * al); }
      for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const g = (a, b) => (a < 0 || a >= nx ? -q.v[iv(i, j)] : q.v[iv(a, b)]); s3.v[iv(i, j)] = (s2.v[iv(i, j)] + al * (g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1))) / (1 + 4 * al); } }
    const d = div(s3), p = Z();
    for (let it = 0; it < 900; it++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let n = 0, a = 0; if (i) { a += p[id(i - 1, j)]; n++; } if (i < nx - 1) { a += p[id(i + 1, j)]; n++; } if (j) { a += p[id(i, j - 1)]; n++; } if (j < ny - 1) { a += p[id(i, j + 1)]; n++; } const k = id(i, j); p[k] += 1.7 * ((a - d[k]) / n - p[k]); }
    const s4 = salin(s3); for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) s4.u[iu(i, j)] -= p[id(i, j)] - p[id(i - 1, j)]; for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) s4.v[iv(i, j)] -= p[id(i, j)] - p[id(i, j - 1)];
    const S = [s0, s1, s2, s3, s4], D = S.map(div), maks = D.map(a => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0));
    return { nx, ny, D, maks, panah: S.map(q => { const o = new Float32Array(nx * ny * 2); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { o[id(i, j) * 2] = (q.u[iu(i, j)] + q.u[iu(i + 1, j)]) / 2; o[id(i, j) * 2 + 1] = (q.v[iv(i, j)] + q.v[iv(i, j + 1)]) / 2; } return o; }) };
  }
  YM.langkahHitung = langkahHitung;
  F['langkah-hitung'] = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, nx = P ? 13 : 17, ny = 11, sz = P ? Math.min(W * 0.92 / nx, H * 0.25 / ny) : Math.min(W * (H < 480 ? 0.47 : 0.54) / nx, H * (H < 480 ? 0.62 : 0.74) / ny);
    const x0 = P ? (W - nx * sz) / 2 : W * 0.97 - nx * sz, y1 = P ? H * 0.11 + ny * sz : H * 0.5 + ny * sz / 2, M = langkahHitung(nx, ny);
    const a = M.panah[0].slice(), d = M.D[0].slice(); kirim('hitung', M.maks);
    return {
      warm: 2, rewarm: 1.5,
      draw(c, dt) {
        const k = Math.min(4, e.step), q = Math.min(1, dt * 3.2), A = M.panah[k], D = M.D[k];
        for (let i = 0; i < a.length; i++) a[i] += (A[i] - a[i]) * q; for (let i = 0; i < d.length; i++) d[i] += (D[i] - d[i]) * q;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const n = i + j * nx, x = x0 + i * sz, y = y1 - (j + 1) * sz, v = clamp(d[n] / 0.55, -1, 1), m = Math.hypot(a[n * 2], a[n * 2 + 1]);
          c.fillStyle = v > 0 ? rgba(col.tekanan, v * 0.62) : 'rgba(70,120,255,' + -v * 0.68 + ')'; c.fillRect(x, y, sz, sz); c.strokeStyle = 'rgba(170,190,210,.26)'; c.lineWidth = 1; c.strokeRect(x, y, sz, sz);
          const L = sz * 0.82 * Math.min(1, m / 1.3) / (m || 1), X = x + sz / 2, Y = y + sz / 2, u = a[n * 2] * L, w = a[n * 2 + 1] * L; arrow(c, X - u / 2, Y + w / 2, X + u / 2, Y - w / 2, P ? 1.7 : 2.4, rgba(col.teks, 0.45 + 0.5 * Math.min(1, m)), P ? 6 : 9);
        }
        const px = P ? 13 : 15, y = y1 + (P ? 20 : 28); text(c, P ? 'merah: keluar' : 'merah: lebih banyak keluar', x0, y, px, col.tekanan, 600); text(c, P ? 'biru: masuk' : 'biru: lebih banyak masuk', x0 + nx * sz, y, px, col.dingin, 600, 'right');
      }
    };
  });

  /* ---------- Tabung pusaran yang ditarik ---------- */
  F.regang = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, cx = P ? W * 0.5 : W * 0.69, cy = P ? H * 0.24 : H * 0.49, R0 = P ? W * 0.17 : H * 0.17, H0 = P ? H * 0.052 : H * 0.12; let sp = 0;
    return {
      warm: 5, rewarm: 3,
      draw(c, dt, t) {
        const q = e.still ? 0.8 : (1 - Math.cos(t * 0.55)) / 2, g = q, l = 1 + 1.45 * g, r = R0 / Math.sqrt(l), h = H0 * l; // isi tabung tetap: r² × panjang
        sp += dt * 1.5 * l; // laju putar sebanding dengan panjangnya
        const bentuk = v => r * (1 + 0.32 * v * v);
        c.fillStyle = rgba(col.arus, 0.07); c.beginPath(); for (let i = -20; i <= 20; i++) c[i === -20 ? 'moveTo' : 'lineTo'](cx - bentuk(i / 20), cy + i / 20 * h); for (let i = 20; i >= -20; i--) c.lineTo(cx + bentuk(i / 20), cy + i / 20 * h); c.closePath(); c.fill();
        for (let m = 0; m < 9; m++) for (let i = 0; i < 70; i++) {
          const v0 = i / 70 * 2 - 1, v1 = (i + 1) / 70 * 2 - 1, th0 = sp + m / 9 * TAU + v0 * 2.6, th1 = sp + m / 9 * TAU + v1 * 2.6, z = Math.sin(th0);
          c.strokeStyle = rgba(z > 0 ? '#bdf2fb' : col.arus, z > 0 ? 0.55 + 0.45 * z : 0.16); c.lineWidth = z > 0 ? 2.4 : 1.4; c.beginPath(); c.moveTo(cx + Math.cos(th0) * bentuk(v0), cy + v0 * h + z * r * 0.16); c.lineTo(cx + Math.cos(th1) * bentuk(v1), cy + v1 * h + Math.sin(th1) * r * 0.16); c.stroke();
        }
        { const k = P ? 26 : 44, px = P ? 14 : 17; for (const d of [-1, 1]) arrow(c, cx, cy + d * (h + 12), cx, cy + d * (h + 12 + k * (0.7 + 0.5 * g)), 5, col.teks, 15); text(c, 'putaran ×' + YM.id(l, 1), cx + bentuk(1) + 16, cy + 6, px, '#fff', 700); }
      }
    };
  });
})();
