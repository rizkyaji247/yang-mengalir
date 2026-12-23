/*
  Diagram 2D untuk halaman 2: satu gambar untuk satu gagasan, dengan gerak seperlunya.
  Setiap adegan berisi satu fungsi gambar per langkah cerita.
*/
(function () {
  'use strict';
  const YM = window.YM, F = YM.factories, col = YM.col, rgba = YM.rgba, { clamp, smooth, flat, id } = YM, { arrow, dot, text } = YM.gambar;
  const TAU = Math.PI * 2, PUTIH = '#fff', GARIS = 'rgba(255,255,255,.55)', LOGAM = '#59636c';

  /* b = bidang gambar: x, y, w, h, tengah (cx, cy), P (HP), f = ukuran huruf. */
  const huruf = (P, W) => (P ? clamp(W / 27, 12, 14) : clamp(W / 80, 13, 25));
  function diagram(name, daftar) {
    F[name] = s => flat(s, e => {
      const P = e.portrait, W = e.w, H = e.h, rebah = !P && H < 480, b = P ? { x: W * 0.05, y: H * 0.115, w: W * 0.90, h: H * 0.268 } : rebah ? { x: W * 0.535, y: H * 0.21, w: W * 0.43, h: H * 0.62 } : { x: W * 0.43, y: H * 0.16, w: W * 0.52, h: H * 0.68 };
      b.cx = b.x + b.w / 2; b.cy = b.y + b.h / 2; b.P = P; b.f = huruf(P, W); b.k = Math.min(b.w, b.h);
      const on = daftar.map(() => 0);
      return {
        warm: 1.5, rewarm: 0.8,
        draw(c, dt, t) {
          daftar.forEach((d, i) => {
            on[i] += ((Math.min(e.step, daftar.length - 1) === i ? 1 : 0) - on[i]) * Math.min(1, dt * 7); if (on[i] < 0.02) return;
            c.save(); c.globalAlpha = on[i]; d(c, b, t, e.params, dt); c.restore();
          });
        }
      };
    });
  }
  const garis = (c, p, k, lw, putus) => { c.strokeStyle = k; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(putus || []); c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); };
  const kurva = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const lingkar = (c, x, y, r, isi, tepi, lw) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (isi) { c.fillStyle = isi; c.fill(); } if (tepi) { c.strokeStyle = tepi; c.lineWidth = lw || 2; c.stroke(); } };
  const kotak = (c, x, y, w, h, isi, tepi, lw) => { if (isi) { c.fillStyle = isi; c.fillRect(x, y, w, h); } if (tepi) { c.strokeStyle = tepi; c.lineWidth = lw || 2; c.strokeRect(x, y, w, h); } };
  // Panah melingkar: tanda "berputar".
  const putar = (c, x, y, r, a0, sapuan, k, lw) => {
    c.strokeStyle = k; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a0, a0 + sapuan, sapuan < 0); c.stroke();
    const a = a0 + sapuan, d = Math.sign(sapuan), q = lw * 2.1 + 2, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, tx = -Math.sin(a) * d, ty = Math.cos(a) * d;
    c.fillStyle = k; c.beginPath(); c.moveTo(X + tx * q * 1.3, Y + ty * q * 1.3); c.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); c.lineTo(X - Math.cos(a) * q, Y - Math.sin(a) * q); c.closePath(); c.fill();
  };
  // Tarik-menarik dua pihak; geser -1..1 ke arah pihak kanan.
  function tarik(c, b, y, kiri, kanan, kk, kn, geser, w) {
    const x0 = b.cx - w / 2, x1 = b.cx + w / 2, m = b.cx + geser * w * 0.27, q = b.P ? 6 : 9;
    garis(c, [[x0, y], [x1, y]], '#c9b38f', b.P ? 4 : 6); garis(c, [[b.cx, y - q * 2.6], [b.cx, y + q * 2.6]], GARIS, 1.5, [4, 4]);
    arrow(c, m - q * 2, y, m - q * 2 - w * 0.17, y, b.P ? 5 : 8, kk); arrow(c, m + q * 2, y, m + q * 2 + w * 0.17, y, b.P ? 5 : 8, kn); lingkar(c, m, y, q * 1.3, PUTIH);
    text(c, kiri, x0, y - q * 2.4, b.f, kk, 700); text(c, kanan, x1, y - q * 2.4, b.f, kn, 700, 'right');
  }
  const profil = (px, py, ch, a) => {
    const up = [], lo = []; for (let i = 0; i <= 26; i++) { const x = 0.5 * (1 - Math.cos(i / 26 * Math.PI)), y = 0.65 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), m = 0.14 * x * (1 - x); up.push([x - 0.5, m + y]); lo.unshift([x - 0.5, m - y]); }
    return up.concat(lo).map(([x, y]) => [px + ch * (x * Math.cos(a) + y * Math.sin(a)), py - ch * (-x * Math.sin(a) + y * Math.cos(a))]);
  };
  const isi = (c, p, k, tepi) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = k; c.fill(); if (tepi) { c.strokeStyle = tepi; c.lineWidth = 1.8; c.stroke(); } };

  /* ---------- Peta ---------- */
  const peta = (c, b, sorot) => {
    const D = [['Menyusun', 'satu kotak kecil, hukum Newton', col.arus], ['Mengenal', 'tenang atau kacau?', col.kental], ['Memakai', 'pipa, sayap, kabel, badai', col.gaya], ['Batasnya', 'komputer dan yang belum terbukti', col.tekanan]];
    const x = b.x + (b.P ? 22 : b.w * 0.16), dy = b.h / 3.5; garis(c, [[x, b.y + dy * 0.25], [x, b.y + dy * 3.25]], 'rgba(255,255,255,.35)', 3);
    D.forEach(([a, k, w], i) => { const y = b.y + dy * (i + 0.25), r = b.P ? 13 : 23; lingkar(c, x, y, r, '#0b0e13', w, b.P ? 3 : 4); text(c, String(i + 1), x, y + b.f * 0.36, b.f, PUTIH, 700, 'center'); text(c, a, x + r * 1.9, y - (b.P ? 1 : 2), b.f * 1.3, w, 700); text(c, k, x + r * 1.9, y + b.f * 1.15, b.f * 0.94, col.teks, 400); });
  };
  diagram('d-peta', [peta, (c, b) => {
    const y = b.y + b.h * 0.10, L = b.w * (b.P ? 1 : 0.86), g = Math.min(b.P ? 74 : 170, b.h * 0.31); let Y = y;
    const kartu = (h, k, a, s) => { garis(c, [[b.x, Y], [b.x, Y + h]], k, 5); text(c, a, b.x + 18, Y + b.f * 1.1, b.f, k, 700); text(c, s, b.x + 18, Y + b.f * 1.1 + b.f * 1.7, b.f * (b.P ? 1 : 1.25), PUTIH, 600); Y += g; };
    const h = g * (b.P ? 0.68 : 0.55); kartu(h, col.redup, 'Rumus', '−∇p'); kartu(h, col.arus, 'Dibaca', b.P ? 'dorongan dari tekanan tinggi ke rendah' : 'dorongan dari tekanan tinggi ke rendah'); kartu(h, col.bara, 'Intinya', 'fluida lari dari desakan');
  }]);

  /* ---------- Bilangan Reynolds ---------- */
  diagram('d-re', [
    (c, b, t) => {
      const R = Math.min(b.w * 0.20, b.h * 0.31), y = b.cy - b.f, q = (t % 6) / 6;
      [[b.x + b.w * 0.26, 'Air', 'terus berputar', col.arus, 1], [b.x + b.w * 0.74, 'Madu', 'langsung berhenti', col.kental, 0]].forEach(([x, a, k, w, air]) => {
        lingkar(c, x, y, R * 1.12, rgba(w, 0.13), 'rgba(255,255,255,.7)', 3);
        const la = air ? 1 - 0.35 * q : 1 - smooth(0.05, 0.22, q), th = air ? t * 1.5 : 4 * smooth(0, 0.22, q);
        [0.88, 0.60, 0.32].forEach((r, i) => putar(c, x, y, R * r, th + i * 1.3, TAU * (air ? 0.72 : 0.60 * la + 0.12), rgba(w, 0.55 + 0.45 * la), b.P ? 3 : 5));
        text(c, a, x, y + R * 1.12 + b.f * 1.8, b.f * 1.2, w, 700, 'center'); text(c, k, x, y + R * 1.12 + b.f * 3.1, b.f, col.teks, 400, 'center');
      });
    },
    (c, b) => {
      const w = b.w * 0.92, g = b.h * 0.42; const y0 = b.y + b.h * 0.24;
      tarik(c, b, y0, 'arus', 'kekentalan', col.arus, col.kental, 0.75, w); text(c, 'Re kecil: aliran tenang', b.cx, y0 + b.f * 2.6, b.f, PUTIH, 600, 'center');
      tarik(c, b, y0 + g, 'arus', 'kekentalan', col.arus, col.kental, -0.75, w); text(c, 'Re besar: mudah kacau', b.cx, y0 + g + b.f * 2.6, b.f, PUTIH, 600, 'center');
    },
    (c, b) => {
      // Dua gambar yang persis sama bentuknya; yang kedua empat kali lebih besar.
      const pola = (x, y, s, lw) => {
        for (const o of [-2.2, -1.35, -0.55, 0.55, 1.35, 2.2]) garis(c, kurva(70, q => {
          const X = -4 + q * 15, g = Math.sign(o), a = Math.abs(o), d = Math.exp(-(X * X) / 2.6) * Math.max(0, 1.25 - a * 0.42), w = X > 0.8 ? Math.sin((X - 0.8) * 1.25) * 0.55 * smooth(0.8, 4, X) * Math.exp(-Math.abs(o) * 0.25) : 0;
          return [x + X * s, y - (g * (a + d) + w) * s];
        }), rgba(o > 0 ? col.dingin : col.bara, 0.9), lw);
        [[3.0, 1], [5.5, -1], [8.0, 1]].forEach(([X, g]) => putar(c, x + X * s, y - g * 0.15 * s, s * 0.42, 0.6, g * TAU * 0.72, PUTIH, lw)); lingkar(c, x, y, s, LOGAM, PUTIH, lw);
      };
      const S = Math.min(b.w / 16, b.h * 0.105), s = S / 4, yb = b.y + b.h * 0.66, yk = b.y + b.h * 0.15;
      pola(b.x + S * 4.4, yb, S, b.P ? 1.7 : 2.6); pola(b.x + S * 4.4, yk, s, b.P ? 0.9 : 1.2);
      const tx = b.x + S * 8.2; text(c, b.P ? 'kecil, angin kencang' : 'batang kecil, angin kencang', tx, yk - b.f * 0.1, b.f, col.teks, 600); text(c, b.P ? '1 cm, 4 m/s: Re 2.700' : 'tebal 1 cm, angin 4 m/s: Re 2.700', tx, yk + b.f * 1.25, b.f * 0.88, col.redup, 400);
      text(c, 'batang besar, angin pelan', b.x, yb - S * 3.4, b.f, col.teks, 600); text(c, 'tebal 4 cm, angin 1 m/s: Re 2.700', b.x, yb + S * 3.4 + b.f * 0.6, b.f * 0.88, col.redup, 400);
    }
  ]);

  diagram('d-re2', [(c, b) => {
    const D = [[0.002, 'debu melayang', '0,002'], [3300, 'kabel tertiup angin', '3.300'], [15000, 'air di pipa keran', '15.000'], [1.7e6, 'perenang', '1,7 juta'], [7.4e6, 'mobil di jalan tol', '7,4 juta']], x = b.x + b.w * (b.P ? 0.30 : 0.34), Y = v => b.y + b.h - (Math.log10(v) + 3.4) / 10.8 * b.h;
    const g = c.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, col.arus); g.addColorStop(1, col.kental); c.fillStyle = g; c.fillRect(x - (b.P ? 4 : 6), b.y, b.P ? 8 : 12, b.h);
    const q = b.f * 0.92; text(c, 'arus', x - 18, b.y + q, q, col.arus, 700, 'right'); text(c, 'menang', x - 18, b.y + q * 2.2, q, col.arus, 700, 'right'); text(c, 'kekentalan', x - 18, b.y + b.h - q * 1.3, q, col.kental, 700, 'right'); text(c, 'menang', x - 18, b.y + b.h - 2, q, col.kental, 700, 'right');
    garis(c, [[x - 14, Y(1)], [x + 14, Y(1)]], PUTIH, 2); text(c, 'Re 1: seimbang', x + 22, Y(1) + 5, q, col.redup, 400);
    D.forEach(([v, a, n]) => { dot(c, x, Y(v), b.P ? 5 : 8, PUTIH); text(c, n, x + 22, Y(v) + 5, b.f, PUTIH, 700); text(c, a, x + 22 + b.f * 5.3, Y(v) + 5, b.f, col.teks, 400); });
  }]);

  /* ---------- Dua pembuluh ---------- */
  diagram('d-pembuluh', [(c, b, t) => {
    const r0 = b.h * 0.13, w = b.w * (b.P ? 0.66 : 0.68);
    [[1, 'jari-jari 100%', '100%'], [0.9, 'jari-jari 90%', '66%']].forEach(([q, a, n], i) => {
      const y = b.y + b.h * (i ? 0.76 : 0.27), r = r0 * q; kotak(c, b.x, y - r0 - 12, w, 2 * r0 + 24, '#7a3038'); kotak(c, b.x, y - r, w, 2 * r, '#1d0c10');
      const m = i ? 20 : 30; for (let j = 0; j < m; j++) { const v = ((j * 0.75488) % 1) * 1.7 - 0.85, X = ((j * 0.56984 + t * 0.085 * q * q * (1 - v * v * 0.9)) % 1) * w; c.save(); c.beginPath(); c.rect(b.x, y - r, w, 2 * r); c.clip(); c.fillStyle = '#ff8a7a'; c.beginPath(); c.ellipse(b.x + X, y + v * r, b.P ? 5 : 8, b.P ? 3 : 5, 0, 0, TAU); c.fill(); c.restore(); }
      text(c, a, b.x, y - r0 - 22, b.f, col.teks, 600); text(c, n, b.x + w + 16, y + b.f * 0.6, b.f * 1.9, i ? col.bara : PUTIH, 700); text(c, 'yang mengalir', b.x + w + 16, y + b.f * 2, b.f * 0.82, col.redup, 400);
    });
  }]);

  /* ---------- Sayap ---------- */
  diagram('d-sayap', [
    (c, b) => {
      const ch = b.w * 0.62, px = b.cx, py = b.cy, a = 0.12, wing = profil(px, py, ch, a);
      for (const o of [-1.5, -1.05, -0.62, 0.62, 1.05, 1.5]) garis(c, kurva(50, q => { const X = q * 2 - 1, d = Math.exp(-X * X * 3) * (o > 0 ? 0.30 : 0.10) * Math.exp(-(Math.abs(o) - 0.6)); return [b.cx + X * b.w * 0.5, py - (o * 0.19 * b.h * 1.25 / 1.5 * 1.35 + d * b.h * 0.22) + smooth(0.1, 1, X) * b.h * 0.05]; }), rgba(col.arus, 0.55), b.P ? 1.6 : 2.2);
      isi(c, wing, LOGAM, PUTIH); const n = b.P ? 4 : 5, up = b.h * 0.085, dn = b.h * 0.19;
      for (let i = 0; i < n; i++) { const x = px + ((i + 0.5) / n - 0.5) * ch * 0.72, s = (x - px) * Math.tan(a); arrow(c, x, py + s - b.h * 0.10 - up, x, py + s - b.h * 0.085, b.P ? 3 : 4.5, col.dingin); arrow(c, x, py + s + b.h * 0.055 + dn, x, py + s + b.h * 0.055, b.P ? 4 : 7, col.tekanan); }
      text(c, 'desakan dari atas: lemah', b.cx, b.y + b.f * 0.4, b.f, col.dingin, 700, 'center'); text(c, 'desakan dari bawah: kuat', b.cx, b.y + b.h + b.f * 0.2, b.f, col.tekanan, 700, 'center');
    },
    (c, b, t) => {
      const cy = b.y + b.h * (b.P ? 0.68 : 0.72), R = b.h * 0.20, x0 = b.x, w = b.w, half = q => R * (1 - 0.52 * Math.exp(-(((q - 0.5) / 0.15) ** 2)));
      const at = kurva(60, q => [x0 + q * w, cy - half(q)]), bw = kurva(60, q => [x0 + q * w, cy + half(q)]);
      isi(c, at.concat(bw.slice().reverse()), rgba(col.arus, 0.12)); garis(c, at, LOGAM, b.P ? 5 : 8); garis(c, bw, LOGAM, b.P ? 5 : 8);
      for (const [q, L] of [[0.10, 1], [0.44, 2.08], [0.80, 1]]) for (const o of [-0.45, 0, 0.45]) arrow(c, x0 + q * w, cy + o * half(q + 0.05), x0 + q * w + L * w * 0.062, cy + o * half(q + 0.05), b.P ? 2.6 : 4, col.arus);
      // Tabung pengukur: makin tinggi airnya, makin tinggi tekanannya.
      for (const [q, h, a] of [[0.14, 0.34, 'tinggi'], [0.5, 0.13, 'rendah'], [0.86, 0.34, 'tinggi']]) { const X = x0 + q * w, r = b.P ? 7 : 12, y1 = cy - half(q), y2 = b.y + b.h * 0.05, L = y1 - (y1 - y2) * (h / 0.42) * 0.9 - Math.sin(t * 1.4 + q * 9) * 1.2; kotak(c, X - r, L, 2 * r, y1 - L, rgba(col.tekanan, 0.75)); garis(c, [[X - r, y2], [X - r, y1]], GARIS, 2); garis(c, [[X + r, y2], [X + r, y1]], GARIS, 2); text(c, a, X + r + 7, L + b.f * 0.9, b.f * 0.92, col.tekanan, 700); }
      text(c, 'pelan', x0 + w * 0.13, cy + R + b.f * 1.7, b.f, col.arus, 600, 'center'); text(c, 'cepat', x0 + w * 0.5, cy + R + b.f * 1.7, b.f, col.arus, 700, 'center'); text(c, 'pelan', x0 + w * 0.87, cy + R + b.f * 1.7, b.f, col.arus, 600, 'center');
    }
  ]);
  diagram('d-sayap2', [
    (c, b, t) => {
      const ch = b.w * 0.58, px = b.cx, py = b.cy, q = Math.min(1, (t % 6) / 4.2), jalan = (g, s) => { const X = s * 1.36 - 0.68; return [px + X * ch, py - g * b.h * (0.05 + 0.13 * Math.exp(-X * X * 5) * (g > 0 ? 1.15 : 0.75)) + X * ch * 0.10]; };
      for (const g of [1, -1]) garis(c, kurva(50, s => jalan(g, s)), 'rgba(255,255,255,.35)', 2, [5, 6]); isi(c, profil(px, py, ch, 0.10), LOGAM, PUTIH);
      const A = jalan(1, Math.min(1, q * 1.32)), B = jalan(-1, q * 0.88 + 0.0), r = b.P ? 7 : 11; lingkar(c, A[0], A[1], r, col.dingin, PUTIH, 2); lingkar(c, B[0], B[1], r, col.bara, PUTIH, 2);
      const xe = px + ch * 0.68; garis(c, [[px - ch * 0.68, b.y + b.h * 0.14], [px - ch * 0.68, b.y + b.h * 0.86]], GARIS, 1.5, [3, 5]); garis(c, [[xe, b.y + b.h * 0.14], [xe, b.y + b.h * 0.86]], GARIS, 1.5, [3, 5]);
      text(c, 'berangkat bersama', px - ch * 0.68, b.y + b.h * 0.86 + b.f * 1.5, b.f * 0.9, col.teks, 400, b.P ? 'left' : 'center'); text(c, 'lewat atas: tiba dulu', xe, b.y + b.h * 0.10, b.f, col.dingin, 700, 'right'); text(c, 'lewat bawah: menyusul', xe, b.y + b.h * 0.86 + b.f * 1.5, b.f, col.bara, 700, 'right');
    },
    (c, b) => {
      const g = b.h * 0.80, y0 = b.y + b.h * 0.86; [[0.25, 1, 'laju 1×'], [0.72, 4, 'laju 2×']].forEach(([q, n, a]) => {
        const x = b.x + b.w * q, ch = b.w * 0.30; isi(c, profil(x, y0, ch, 0.08), LOGAM, PUTIH); arrow(c, x, y0 - b.h * 0.06, x, y0 - b.h * 0.06 - g * 0.21 * n, b.P ? 9 : 15, col.gaya); arrow(c, x - ch * 0.62 - b.w * 0.045 * (n > 1 ? 2 : 1), y0, x - ch * 0.62, y0, b.P ? 3.5 : 5, col.arus);
        text(c, a, x, y0 + b.f * 2.2, b.f, col.arus, 700, 'center'); text(c, 'angkat ' + n + '×', x + (b.P ? 12 : 20), y0 - b.h * 0.06 - g * 0.12 * n, b.f * 1.1, col.gaya, 700);
      });
    }
  ]);

  /* ---------- Debu di kipas ---------- */
  diagram('d-kipas', [(c, b, t) => {
    const y = b.y + b.h * 0.80, d = b.h * 0.34, x0 = b.x, w = b.w; kotak(c, x0, y - d, w, d, rgba(col.kental, 0.13)); garis(c, [[x0, y - d], [x0 + w, y - d]], col.kental, 2, [8, 7]); kotak(c, x0, y, w, b.h * 0.09, LOGAM);
    [[0.12, 0.05], [0.26, 0.16], [0.42, 0.32], [0.62, 0.56], [0.86, 0.82], [1.25, 1], [1.7, 1]].forEach(([h, v]) => { const Y = y - d * h, X = ((t * 0.10 * v) % 1) * w * 0.25; for (let i = 0; i < 4; i++) { const s = x0 + X + i * w * 0.25, L = w * 0.15 * v; if (s + L < x0 + w) arrow(c, s, Y, s + Math.max(L, 5), Y, b.P ? 2 : 3, rgba(h > 1 ? col.arus : col.kental, 0.75)); } });
    [0.12, 0.31, 0.38, 0.57, 0.74, 0.90].forEach((q, i) => lingkar(c, x0 + w * q, y - (b.P ? 4 : 6), b.P ? 4 : 6.5, '#cdbfae', '#2a2520', 1));
    text(c, 'angin kencang', x0 + w, y - d - b.h * 0.29, b.f, col.arus, 700, 'right'); text(c, 'lapisan yang lambat', x0 + w, y - d - 9, b.f, col.kental, 700, 'right'); text(c, 'debu aman di sini', x0 + w * 0.02, y + b.h * 0.09 + b.f * 1.5, b.f, col.teks, 600); text(c, 'baling-baling', x0 + w, y + b.h * 0.09 + b.f * 1.5, b.f, col.redup, 400, 'right');
  }]);

  /* ---------- Cerobong ---------- */
  diagram('d-cerobong', [(c, b, t) => {
    const y1 = b.y + b.h * 0.88, h = b.h * 0.78, w = b.P ? 18 : 34; garis(c, [[b.x, y1], [b.x + b.w, y1]], GARIS, 2);
    [[0.28, 'polos: bergoyang', 1], [0.76, 'bersirip: tenang', 0]].forEach(([q, a, g]) => {
      const x = b.x + b.w * q, s = g * Math.sin(t * 2.6) * w * 0.42, P = v => x + s * v * v;
      isi(c, kurva(12, v => [P(v) - w / 2 * (1 - 0.25 * v), y1 - v * h]).concat(kurva(12, v => [P(1 - v) + w / 2 * (1 - 0.25 * (1 - v)), y1 - (1 - v) * h])), '#8b5a48', PUTIH);
      if (!g) for (let i = 0; i < 6; i++) { const Y = y1 - h * (0.42 + i * 0.10); garis(c, [[x - w * 0.62, Y + h * 0.045], [x + w * 0.62, Y - h * 0.045]], '#e9d8c4', b.P ? 3 : 5); }
      for (let i = 0; i < 3; i++) arrow(c, x - w * (b.P ? 3.2 : 3.4), y1 - h * (0.45 + i * 0.2), x - w * 1.5, y1 - h * (0.45 + i * 0.2), b.P ? 2.4 : 3.5, col.arus);
      if (g) [[1.6, 0.85, 1], [2.8, 0.68, -1], [1.6, 0.50, 1]].forEach(([X, Y, d]) => putar(c, x + w * X, y1 - h * Y, w * 0.42, 0.5, d * 4.6, d > 0 ? col.bara : col.dingin, b.P ? 2.4 : 3.5)); else [[1.4, 0.88], [2.1, 0.76], [1.5, 0.64], [2.3, 0.55], [1.6, 0.46]].forEach(([X, Y], i) => putar(c, x + w * X, y1 - h * Y, w * 0.17, i, (i % 2 ? 1 : -1) * 4.4, col.redup, b.P ? 1.6 : 2.2));
      text(c, a, x, y1 + b.f * 1.6, b.f, g ? col.bara : PUTIH, 700, 'center');
    });
  }]);

  /* ---------- Turbulensi ---------- */
  // Laju di satu titik: jumlah beberapa gelombang, dari yang besar sampai yang kecil.
  const gejolak = (x, n) => { const G = [[1.1, 1, 0.3], [2.3, 0.62, 2.1], [4.7, 0.42, 4.0], [9.6, 0.30, 1.2], [19, 0.20, 5.1], [37, 0.13, 2.7]]; let v = 0; for (let i = 0; i < n; i++) v += G[i][1] * Math.sin(G[i][0] * x * TAU + G[i][2]); return v; };
  diagram('d-turbulensi', [
    (c, b, t) => {
      const R = Math.min(b.w * 0.15, b.h * 0.30), y = b.cy - b.f, X = [0.15, 0.45, 0.70, 0.92].map(q => b.x + b.w * q), lw = b.P ? 3 : 5; putar(c, X[0], y, R, t * 0.6, TAU * 0.8, col.arus, lw);
      for (const g of [-1, 1]) putar(c, X[1], y + g * R * 0.62, R * 0.46, t * 1.1 * g, g * TAU * 0.78, col.dingin, lw * 0.8);
      for (let i = 0; i < 6; i++) putar(c, X[2] + (i % 2 ? 1 : -1) * R * 0.32, y + (Math.floor(i / 2) - 1) * R * 0.66, R * 0.19, t * 1.8 * (i % 2 ? 1 : -1) + i, (i % 2 ? 1 : -1) * TAU * 0.72, col.kental, lw * 0.55);
      YM.gambar.glow(c, X[3], y, R * 0.9, col.tekanan, 0.55); for (let i = 0; i < 9; i++) dot(c, X[3] + Math.cos(i * 2.4) * R * 0.1 * Math.sqrt(i) * 1.7, y + Math.sin(i * 2.4) * R * 0.17 * Math.sqrt(i), b.P ? 2 : 3, '#ffd3c4');
      [[X[0] + R * 1.18, X[1] - R * 0.62], [X[1] + R * 0.62, X[2] - R * 0.66], [X[2] + R * 0.68, X[3] - R * 0.55]].forEach(([p, q]) => arrow(c, p, y, q, y, b.P ? 2.4 : 4, PUTIH));
      ['besar', 'sedang', 'kecil', 'panas'].forEach((a, i) => text(c, a, X[i], y + R * 1.2 + b.f * 1.6, b.f, [col.arus, col.dingin, col.kental, col.tekanan][i], 700, 'center'));
    },
    (c, b) => {
      const R = Math.min(b.w * 0.24, b.h * 0.36), x = b.x + b.w * 0.27, y = b.cy - b.f * 0.5, X = b.x + b.w * 0.78, r = R * 0.62; putar(c, x, y, R, 0.4, TAU * 0.86, col.arus, b.P ? 4 : 7); garis(c, [[x - R, y], [x + R, y]], PUTIH, 2); text(c, '10 cm', x, y - 9, b.f * 1.2, PUTIH, 700, 'center'); text(c, 'pusaran terbesar', x, y + R + b.f * 1.8, b.f, col.arus, 700, 'center');
      const px = x + R * 0.70, py = y - R * 0.70; dot(c, px, py, 2.5, col.kental); garis(c, [[px, py - 2], [X, y - r]], 'rgba(255,255,255,.4)', 1.3, [4, 4]); garis(c, [[px, py + 2], [X, y + r]], 'rgba(255,255,255,.4)', 1.3, [4, 4]); lingkar(c, X, y, r, '#0c1016', PUTIH, 2.5); putar(c, X, y, r * 0.52, 0.4, TAU * 0.84, col.kental, b.P ? 3 : 5); text(c, '0,1 mm', X, y + r * 0.88, b.f * 0.95, PUTIH, 700, 'center'); text(c, 'diperbesar', X, y - r - 10, b.f * 0.9, col.redup, 400, 'center'); text(c, 'pusaran terkecil', X, y + R + b.f * 1.8, b.f, col.kental, 700, 'center');
    },
    (c, b, t, p) => {
      const re = p.kaskade == null ? 4 : p.kaskade, n = Math.round(3 * Math.pow(1.52, re - 3) * 1.6), s = Math.min(b.w, b.h * 0.90), x = b.cx - s / 2, y = b.y;
      putar(c, x + s * 0.5, y + s * 0.5, s * 0.40, 0.4, TAU * 0.84, rgba(col.arus, 0.75), b.P ? 3 : 5); const m = Math.min(5, Math.round(re - 2)); for (let L = 1; L < m; L++) { const q = 3 * L, r = s * 0.17 / 1.75 ** L; for (let i = 0; i < q; i++) { const a = i / q * TAU + L, R = s * (0.40 - 0.085 * L); putar(c, x + s / 2 + Math.cos(a) * R, y + s / 2 + Math.sin(a) * R, r, a, TAU * 0.74 * (L % 2 ? 1 : -1), rgba([col.dingin, col.kental, col.bara, col.tekanan][L - 1], 0.9), b.P ? 1.5 : 2.4); } }
      c.strokeStyle = 'rgba(255,255,255,' + (n > 16 ? 0.34 : 0.5) + ')'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= n; i++) { c.moveTo(x + s * i / n, y); c.lineTo(x + s * i / n, y + s); c.moveTo(x, y + s * i / n); c.lineTo(x + s, y + s * i / n); } c.stroke();
      text(c, 'pusaran lebih kecil butuh kotak lebih kecil', b.cx, y + s + b.f * 1.6, b.f, col.teks, 600, 'center');
    },
    (c, b) => {
      const g = b.h / 3; [['semuanya (DNS)', 6, col.arus], ['yang besar saja (LES)', 3, col.kental], ['rata-ratanya (RANS)', 0, col.gaya]].forEach(([a, n, k], i) => {
        const y = b.y + g * (i + 0.60), A = g * 0.17; garis(c, [[b.x, y + g * 0.32], [b.x + b.w, y + g * 0.32]], 'rgba(255,255,255,.18)', 1);
        if (n < 6) garis(c, kurva(360, q => [b.x + q * b.w, y - gejolak(q, 6) * A]), 'rgba(255,255,255,.20)', 1.2); garis(c, kurva(360, q => [b.x + q * b.w, y - gejolak(q, n) * A]), k, b.P ? 2.2 : 3.2); text(c, a, b.x, y - g * 0.40, b.f, k, 700);
      });
    }
  ]);

  /* ---------- Putaran Bumi ---------- */
  diagram('d-putar', [(c, b, t) => {
    const R = Math.min(b.w * 0.215, b.h * 0.36), y = b.cy - b.f * 0.6, q = Math.min(1, (t % 5) / 3.4), sudut = 1.5; // piringan berputar berlawanan jarum jam
    [[b.x + b.w * 0.25, 'dilihat dari luar', 'jalannya lurus', 0], [b.x + b.w * 0.75, 'dilihat dari piringan', 'membelok ke kanan', 1]].forEach(([x, a, k, ikut]) => {
      const th = ikut ? 0 : -q * sudut; lingkar(c, x, y, R, 'rgba(120,150,190,.14)', 'rgba(255,255,255,.75)', 2.5); for (let i = 0; i < 6; i++) { const w = th + i / 6 * TAU; garis(c, [[x, y], [x + Math.cos(w) * R, y + Math.sin(w) * R]], 'rgba(255,255,255,.20)', 1.5); } dot(c, x + Math.cos(th - 2.6) * R * 0.86, y + Math.sin(th - 2.6) * R * 0.86, b.P ? 4 : 7, col.gaya);
      // Bola melaju lurus ke atas; dari piringan, lintasannya diputar balik.
      const at = s => { const r = s * R * 0.94, w = ikut ? s * sudut : 0; return [x + Math.sin(w) * r, y - Math.cos(w) * r]; }; garis(c, kurva(30, s => at(s * q)), col.bara, b.P ? 3 : 5); if (ikut) garis(c, [[x, y], [x, y - R * 0.94]], GARIS, 1.5, [4, 5]); const p = at(q); lingkar(c, p[0], p[1], b.P ? 7 : 11, col.bara, PUTIH, 2);
      if (!ikut) putar(c, x, y, R * 1.13, -0.25, -0.9, col.redup, b.P ? 2 : 3); text(c, a, x, y + R + b.f * 1.9, b.f, col.teks, 600, 'center'); text(c, k, x, y + R + b.f * 3.2, b.f, col.bara, 700, 'center');
    });
  }]);

  diagram('d-lintang', [
    (c, b) => {
      const Y = l => b.y + b.h * 0.47 - l / 11.5 * b.h * 0.47, X = l => b.x + (l - 95) / 47 * b.w * 0.97, q = b.f * 0.86; kotak(c, b.x, Y(4.5), b.w, Y(-4.5) - Y(4.5), rgba(col.kental, 0.16)); garis(c, [[b.x, Y(0)], [b.x + b.w, Y(0)]], PUTIH, 2.5); for (const l of [4.5, -4.5]) garis(c, [[b.x, Y(l)], [b.x + b.w, Y(l)]], col.kental, 1.8, [7, 6]);
      text(c, 'khatulistiwa', b.x + b.w, Y(0) - 7, q, PUTIH, 700, 'right'); text(c, '500 km ke utara', b.x + b.w, Y(4.5) - 8, q, col.kental, 600, 'right'); text(c, '500 km ke selatan', b.x + 6, Y(-4.5) - 7, q, col.kental, 600);
      [[98.7, 3.6, 'Medan'], [109.3, 0, 'Pontianak', 1], [106.8, -6.2, 'Jakarta'], [119.4, -5.1, 'Makassar', 1], [123.6, -10.2, 'Kupang'], [140.7, -2.5, 'Jayapura', -1]].forEach(([o, l, a, s]) => { dot(c, X(o), Y(l), b.P ? 4 : 6, col.arus); s === -1 ? text(c, a, X(o) - 10, Y(l) + 5, q, col.teks, 600, 'right') : text(c, a, X(o) + 10, Y(l) + (s ? q * 1.15 : 5), q, col.teks, 600); });
      putar(c, X(105.9), Y(1.4) - 1, b.P ? 6 : 10, 0.4, -4.8, col.tekanan, b.P ? 2.4 : 3.5); text(c, 'badai Vamei, 2001', X(105.9) + (b.P ? 12 : 20), Y(2.0), q, col.tekanan, 700); text(c, 'skema, bukan peta', b.x, b.y + b.h + q * 0.9, q, col.redup, 400);
    },
    (c, b, t) => {
      const y = b.cy - b.f * 1.2, xa = b.x + b.w * 0.22, xb = b.x + b.w * 0.68, r = b.k * 0.10, R = Math.min(b.w * 0.24, b.h * 0.36); lingkar(c, xa, y, r * 1.5, rgba(col.arus, 0.14), PUTIH, 2.5); putar(c, xa, y, r * 0.85, t * 1.4, TAU * 0.72, col.arus, b.P ? 2.4 : 4); dot(c, xa, y, b.P ? 2.5 : 4, PUTIH);
      for (const s of [1, 0.68, 0.36]) putar(c, xb, y, R * s, -t * 0.25 + s * 5, -TAU * 0.76, col.gaya, b.P ? 3 : 5); const q = b.y + b.h - b.f * 1.4; text(c, 'wastafel, 30 cm', xa, q, b.f, col.teks, 600, 'center'); text(c, 'Ro sekitar 4.600', xa, q + b.f * 1.3, b.f, col.arus, 700, 'center'); text(c, 'badai, 500 km', xb, q, b.f, col.teks, 600, 'center'); text(c, 'Ro sekitar 0,4', xb, q + b.f * 1.3, b.f, col.gaya, 700, 'center'); text(c, 'ukuran di gambar tidak sebanding', b.cx, b.y + 2, b.f * 0.82, col.redup, 400, 'center');
    }
  ]);

  /* ---------- Lompatan waktu ---------- */
  diagram('d-cfl', [(c, b, t) => {
    const n = 8, s = Math.min(b.w / n, b.h * 0.20), x0 = b.cx - n * s / 2; [[0.22, 1, 'aman: satu kotak setiap lompatan', col.gaya], [0.72, 3, 'terlalu jauh: dua kotak terlewat', col.tekanan]].forEach(([q, L, a, k]) => {
      const y = b.y + b.h * q; for (let i = 0; i < n; i++) { const lewat = L > 1 && i % L; kotak(c, x0 + i * s, y, s, s, lewat ? rgba(col.tekanan, 0.28) : 'rgba(255,255,255,.05)', 'rgba(255,255,255,.5)', 1.5); }
      const m = Math.floor((n - 1) / L), u = (t * 0.8) % (m + 1), i = Math.min(m - 1, Math.floor(u)), f = u >= m ? 1 : smooth(0, 0.6, u - i), X = j => x0 + (j * L + 0.5) * s;
      for (let j = 0; j < m; j++) { c.strokeStyle = rgba(k, 0.8); c.lineWidth = b.P ? 2 : 3; c.beginPath(); c.ellipse((X(j) + X(j + 1)) / 2, y, L * s / 2, s * 0.42, 0, Math.PI, TAU); c.stroke(); }
      lingkar(c, X(i) + f * L * s, y + s / 2 - Math.sin(f * Math.PI) * s * 0.85, s * 0.20, k, PUTIH, 2); text(c, a, x0, y + s + b.f * 1.5, b.f, k, 700);
    });
  }]);

  /* ---------- Yang belum terbukti dan penutup ---------- */
  diagram('d-batas', [
    (c, b, t) => {
      const w = b.w * 0.92, y = b.y + b.h * 0.26; tarik(c, b, y, 'tarikan', 'kekentalan', 'rgba(150,155,160,.45)', col.kental, 0.95, w); text(c, '2D: tidak ada tarikan, selalu mulus', b.cx, y + b.f * 2.6, b.f, PUTIH, 600, 'center');
      const y2 = y + b.h * 0.44; tarik(c, b, y2, 'tarikan', 'kekentalan', col.arus, col.kental, Math.sin(t * 0.8) * 0.5, w); text(c, '3D: siapa yang menang? Belum pasti', b.cx, y2 + b.f * 2.6, b.f, PUTIH, 600, 'center');
    },
    (c, b) => {
      const D = [['ρ', 'massa jenis', PUTIH], ['∂u/∂t', 'berubah di tempat', PUTIH], ['u·∇u', 'berubah karena terbawa arus', col.arus], ['−∇p', 'didorong tekanan', col.tekanan], ['μ∇²u', 'diseret tetangganya', col.kental], ['f', 'ditarik dari jauh', col.gaya], ['∇·u = 0', 'tidak ada yang hilang', PUTIH]], g = b.h / 7, x = b.x + b.w * (b.P ? 0.26 : 0.30);
      D.forEach(([a, k, w], i) => { const y = b.y + g * (i + 0.62); c.save(); c.font = 'italic ' + b.f * 1.45 + 'px "STIX Two Text", Cambria, serif'; c.textAlign = 'right'; c.fillStyle = w; c.fillText(a, x, y); c.restore(); garis(c, [[x + 12, y - b.f * 0.35], [x + (b.P ? 26 : 46), y - b.f * 0.35]], w, 2); text(c, k, x + (b.P ? 34 : 60), y, b.f * (b.P ? 1 : 1.05), col.teks, 600); });
    }
  ]);

  /* ---------- Potret simulasi: dihitung sungguhan, lalu dihentikan ---------- */
  const simpan = {};
  function potret(s, panel) {
    const e = flat(s, q => { potret.e = q; return { draw() {} }; }), q = potret.e, c = s.ctx, L = panel(q), px = z => Math.round(z * s.dpr); let kerja = null;
    const kunci = p => p.k + '|' + Math.round(p.w) + 'x' + Math.round(p.h) + '|' + s.dpr;
    const maju = () => {
      const p = kerja ? kerja.p : (L(s.step).find(z => !simpan[kunci(z)]) || L(0, true).find(z => !simpan[kunci(z)])); if (!p) return false;
      if (!kerja) { const pe = { a: p.w / p.h, w: p.w, h: p.h, portrait: false, step: 0, params: p.params, scene: s, s: {} }, pre = p.resep(pe), f = Fluid.create(pe.a, pre.opts); f.clear(); pre.init && pre.init(f); kerja = { p, pre, f, n: 0, akhir: f.kind === 'cpu' ? p.langkah / 2 : p.langkah, dt: f.kind === 'cpu' ? 1 / 30 : 1 / 60 }; } // tanpa WebGL langkahnya dua kali lebih panjang supaya cepat selesai
      const t0 = performance.now(); for (let i = 0; i < 12 && kerja.n < kerja.akhir && performance.now() - t0 < 24; i++, kerja.n++) { kerja.pre.step(kerja.f, kerja.dt); kerja.f.step(kerja.dt); }
      if (kerja.n >= kerja.akhir) { const cv = document.createElement('canvas'); cv.width = px(p.w); cv.height = px(p.h); const d = cv.getContext('2d'); kerja.f.draw(d, cv.width, cv.height, 0); d.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); kerja.pre.over && kerja.pre.over(d); cv.kasar = kerja.f.kind === 'cpu'; simpan[kunci(p)] = cv; kerja.f.dispose(); kerja = null; }
      return true;
    };
    const gambar = () => {
      c.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); c.clearRect(0, 0, s.w, s.h); const f = huruf(q.portrait, q.w);
      for (const p of L(s.step)) { const g = simpan[kunci(p)]; g ? c.drawImage(g, p.x, p.y, p.w, p.h) : text(c, kerja && kunci(kerja.p) === kunci(p) ? 'menghitung ' + Math.round(kerja.n / kerja.akhir * 100) + '%' : 'menunggu giliran', p.x + p.w / 2, p.y + p.h / 2, f, col.redup, 400, 'center'); if (g && g.kasar && (p.k === 'suku-kental' || p.k === 'kembar-11')) { text(c, 'hitungan kasar di perangkat ini:', p.x + p.w / 2, p.y + f * 1.5, f * 0.8, PUTIH, 600, 'center'); text(c, 'bedanya hampir tidak terlihat', p.x + p.w / 2, p.y + f * 2.7, f * 0.8, PUTIH, 600, 'center'); }
        c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.strokeRect(p.x, p.y, p.w, p.h); text(c, p.judul, p.x + (p.dalam ? 12 : 0), p.y + (p.dalam ? f * 1.4 : -10), f, p.warna || PUTIH, 700); }
    };
    return { frame() { try { maju(); } catch (x) { kerja = null; } gambar(); }, settle() { const lagi = maju(); gambar(); if (lagi) return 'lagi'; }, dispose() { if (kerja) { try { kerja.f.dispose(); } catch (x) { /* konteks sudah hilang */ } kerja = null; } } };
  }

  F['potret-suku'] = s => potret(s, e => {
    const P = e.portrait, r = !P && e.h < 480, h = e.h * (P ? 0.265 : r ? 0.62 : 0.66), y = e.h * (P ? 0.135 : r ? 0.24 : 0.17), g = P ? 10 : 22, W = e.w * (P ? 0.90 : r ? 0.45 : 0.51);
    // Bidangnya tidak boleh terlalu lebar, supaya asapnya berkembang sama di semua layar.
    const pw = Math.min((W - g) / 2, h * 0.78), w = pw * 2 + g, x = e.w * (P ? 0.05 : r ? 0.51 : 0.44) + (W - w) / 2;
    const S = [['lengkap', 'rumus lengkap'], ['arus', 'tanpa terbawa arus', col.arus], ['tekanan', 'tanpa tekanan', col.tekanan], ['kental', 'tanpa kekentalan', col.kental], ['gaya', 'tanpa gaya luar', col.gaya]];
    const buat = i => ({ k: 'suku-' + S[i][0], judul: P && i ? S[i][1].replace('terbawa ', '') : S[i][1], warna: S[i][2], params: { mati: i ? { [S[i][0]]: true } : {} }, langkah: 330, resep: YM.resepSuku, x: x + (i ? pw + g : 0), y, w: pw, h });
    return (st, semua) => (semua ? S.map((_, i) => buat(i)) : st ? [buat(0), buat(st)] : [Object.assign(buat(0), { x: x + (w - pw) / 2 })]);
  });
  F['potret-re'] = s => potret(s, e => {
    const P = e.portrait, r = !P && e.h < 480, x = e.w * (P ? 0.05 : r ? 0.51 : 0.44), w = e.w * (P ? 0.90 : r ? 0.45 : 0.51), y = e.h * (P ? 0.105 : r ? 0.17 : 0.13), h = e.h * (P ? 0.29 : r ? 0.70 : 0.76), g = P ? 6 : 14, ph = (h - 2 * g) / 3;
    return () => [[20, 'Re 20: tenang'], [80, 'Re 80: berkelok'], [200, 'Re 200: penuh pusaran']].map(([re, a], i) => ({ k: 're-' + re, judul: a, dalam: true, params: {}, langkah: 1500, resep: q => YM.silinder(q, { re: () => re, d: 0.17, x: 0.20, y: 0.5, U: 0.5, ring: 11, lebar: 1.35 }), x, y: y + i * (ph + g), w, h: ph }));
  });

  // Dipakai juga oleh halaman 3.
  Object.assign(YM, { diagram, potret, alat: { garis, kurva, lingkar, kotak, putar, isi } });
})();
