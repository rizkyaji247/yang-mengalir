/*
  Diagram halaman 3: blow-up, klaim tahun 2026, dan batas ramalan.
  Satu gambar untuk satu gagasan, dengan gerak seperlunya. Alat gambarnya dari teori-diagram.js.
*/
(function () {
  'use strict';
  const YM = window.YM, F = YM.factories, col = YM.col, rgba = YM.rgba, { clamp, smooth, lerp, flat, font, diagram, potret } = YM, { arrow, dot, glow, text } = YM.gambar, { garis, kurva, lingkar, kotak, putar, isi } = YM.alat;
  const TAU = Math.PI * 2, PUTIH = '#fff', REDUP = 'rgba(255,255,255,.40)', LOGAM = '#59636c';

  // Teks yang dilipat sesuai lebar; mengembalikan y baris berikutnya.
  function lipat(c, s, x, y, lebar, px, k, tebal, rata) {
    c.save(); c.font = font(px, tebal || 400); const L = ['']; for (const w of s.split(' ')) { const q = L[L.length - 1], z = q ? q + ' ' + w : w; c.measureText(z).width > lebar && q ? L.push(w) : (L[L.length - 1] = z); } c.restore();
    L.forEach((q, i) => text(c, q, x, y + i * px * 1.3, px, k, tebal, rata)); return y + L.length * px * 1.3;
  }
  const centang = (c, x, y, r, k) => garis(c, [[x - r * 0.5, y], [x - r * 0.1, y + r * 0.42], [x + r * 0.6, y - r * 0.48]], k, Math.max(2, r * 0.24));
  // Benang asap: lurus, berkelok, lalu pecah. q dari 0 (bara) sampai 1 (atas).
  const acak = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };

  /* ---------- Pembuka: aliran berpilin ke satu titik ---------- */
  F['m-pusat'] = s => flat(s, e => {
    const P = e.portrait, W = e.w, H = e.h, cx = P ? W * 0.52 : W * 0.70, cy = P ? H * 0.34 : H * 0.48, R = P ? W * 0.72 : Math.min(W * 0.46, H * 0.86), N = 22, PUTARAN = 3.4;
    const jalur = (i, q) => { const r = Math.pow(1 - q, 1.35), a = i / N * TAU + PUTARAN * Math.log(1 / (r + 0.03)) * 0.72; return [cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r * 0.82]; };
    return {
      warm: 4,
      draw(c, dt, t) {
        glow(c, cx, cy, R * 0.55, col.bara, 0.28); c.lineCap = 'round';
        for (let i = 0; i < N; i++) {
          const w = i % 2 ? col.dingin : col.bara; let a = jalur(i, 0);
          for (let j = 1; j <= 46; j++) { const q = j / 46, b = jalur(i, q); c.strokeStyle = rgba(w, 0.05 + 0.55 * q * q); c.lineWidth = lerp(2.6, 0.8, q); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); a = b; }
          // Titik yang makin cepat: waktu ke pusat terbatas, seperti pada blow-up.
          for (let k = 0; k < 2; k++) { const u = (t * 0.075 + acak(i + k * 50)) % 1, q = 1 - Math.pow(1 - u, 0.6), p = jalur(i, q); dot(c, p[0], p[1], lerp(P ? 2.4 : 3.6, 1.2, q), rgba(col.teks, 0.25 + 0.7 * q)); }
        }
        glow(c, cx, cy, R * 0.13, '#fff1dc', 0.95); dot(c, cx, cy, P ? 3 : 4.5, PUTIH);
      }
    };
  });

  diagram('m-peta', [(c, b) => {
    const D = [['Bisakah rumusnya meledak?', 'apa itu blow-up', col.tekanan], ['Apakah AI sudah menjawabnya?', 'dua klaim pada 2026', col.arus], ['Bisakah kita melihat masa depan?', 'cuaca, kekacauan, dan peluang', col.kental]], x = b.x + (b.P ? 22 : b.w * 0.10), dy = b.h / 2.6;
    garis(c, [[x, b.y + dy * 0.3], [x, b.y + dy * 2.3]], 'rgba(255,255,255,.35)', 3);
    D.forEach(([a, k, w], i) => { const y = b.y + dy * (i + 0.3), r = b.P ? 14 : 24; lingkar(c, x, y, r, '#0b0e13', w, b.P ? 3 : 4); text(c, String(i + 1), x, y + b.f * 0.36, b.f, PUTIH, 700, 'center'); text(c, a, x + r * 1.9, y - 1, b.f * 1.22, w, 700); text(c, k, x + r * 1.9, y + b.f * 1.25, b.f * 0.96, col.teks, 400); });
  }]);

  /* ---------- Mulus atau meledak ---------- */
  const halus = q => 0.5 + 0.22 * Math.sin(q * 6.4 + 0.4) + 0.08 * Math.sin(q * 13 + 1);
  const sumbu = (c, b, x, y, w, h, a, k) => { garis(c, [[x, y], [x, y + h], [x + w, y + h]], REDUP, 1.5); text(c, a, x, y - b.f * 0.6, b.f * 0.88, col.redup, 400); text(c, k, x + w, y + h + b.f * 1.25, b.f * 0.88, col.redup, 400, 'right'); };
  diagram('m-mulus', [
    (c, b) => {
      const w = b.w * 0.45, h = b.h * 0.66, y = b.y + b.h * 0.13;
      [[b.x, 'mulus', col.arus, 0], [b.x + b.w - w, 'meledak', col.tekanan, 1]].forEach(([x, a, k, m]) => {
        sumbu(c, b, x, y, w, h, 'kecepatan', 'tempat'); c.save(); c.beginPath(); c.rect(x, y - 4, w, h + 4); c.clip();
        const f = q => (m ? 0.24 + 0.05 * Math.sin(q * 9) + 0.010 / (Math.abs(q - 0.55) + 0.004) : halus(q)), p = kurva(400, q => [x + q * w, y + h - f(q) * h]); garis(c, p, k, b.P ? 3 : 5); c.restore();
        if (m) text(c, '∞', x + w * 0.55 + b.f * 0.7, y + b.f * 1.3, b.f * 1.6, k, 700); text(c, a, x + w / 2, y + h + b.f * 2.5, b.f * 1.15, k, 700, 'center');
      });
    },
    (c, b) => {
      const x = b.x, w = b.w * (b.P ? 0.62 : 0.70), y = b.cy, m = 0.42, A = q => y - (halus(q * 0.8) - 0.5) * b.h * 0.5, x1 = x + w * m; garis(c, kurva(60, q => [x + q * m * w, A(q * m)]), PUTIH, b.P ? 3.5 : 6); dot(c, x, A(0), b.P ? 6 : 10, PUTIH); text(c, 'awal yang mulus', x, A(0) + b.f * 2.4, b.f, PUTIH, 700);
      const y1 = A(m), d = (A(m) - A(m - 0.01)) / 0.01, naik = q => y1 + d * q * 0.58 * Math.pow(1 - q, 2) - b.h * 0.055 * (1 / (1 - q * 0.885) - 1), turun = q => y1 + d * q * 0.58 * Math.pow(1 - q, 2) + b.h * (0.24 * smooth(0, 1, q) + 0.05 * Math.sin(q * 9) * q);
      garis(c, kurva(60, q => [x1 + q * w * 0.52, turun(q)]), col.arus, b.P ? 3 : 5, [2, 9]); garis(c, kurva(60, q => [x1 + q * w * 0.52, naik(q)]), col.tekanan, b.P ? 3 : 5, [2, 9]);
      const X = x1 + w * 0.52 + 12; text(c, 'mulus selamanya?', X, turun(1) + 5, b.f, col.arus, 700); text(c, 'meledak?', X, naik(1) + 5, b.f, col.tekanan, 700);
    }
  ]);

  /* ---------- Lipatan yang makin cepat ---------- */
  const ganda = (c, b, t, p, dt, st) => {
    const n = st ? (p.lipat || 4) : 4, x = b.x + (b.P ? 6 : 10), w = b.w * (b.P ? 0.86 : 0.84), y0 = b.y + b.h * 0.86, h = b.h * 0.80, X = u => x + u / 2.25 * w, Y = v => y0 - (v / 20) * h, atas = b.y - 2;
    garis(c, [[x, atas], [x, y0], [x + w, y0]], REDUP, 1.5); for (const u of [0, 1, 2]) { garis(c, [[X(u), y0], [X(u), y0 + 6]], REDUP, 1.5); text(c, u ? u + ' jam' : 'mulai', X(u), y0 + b.f * 1.6, b.f * 0.9, col.teks, 400, u ? 'center' : 'left'); }
    garis(c, [[X(2), atas], [X(2), y0]], col.tekanan, 2, [6, 6]); text(c, 'ukuran', x + 10, b.y + b.f * 0.5, b.f * 0.9, col.redup, 400);
    garis(c, kurva(40, q => [X(q * 2.2), Y(Math.pow(2, q * 2.2))]), rgba(col.arus, 0.9), b.P ? 2 : 3, [3, 7]); text(c, 'biasa', X(2.2) + 4, Y(4.6), b.f * 0.9, col.arus, 700);
    c.save(); c.beginPath(); c.rect(x, atas, w + 60, y0 - atas + 10); c.clip(); const P = [[X(0), Y(1)]]; let u = 0; for (let k = 1; k <= n; k++) { u += Math.pow(0.5, k - 1); P.push([X(u), Math.max(atas - 40, Y(Math.pow(2, k)))]); }
    garis(c, P, col.bara, b.P ? 2.5 : 4); P.forEach(q => dot(c, q[0], q[1], b.P ? 4 : 7, PUTIH)); c.restore();
    P.slice(0, 4).forEach((q, k) => k && text(c, Math.pow(2, k) + '×', q[0] - (b.P ? 9 : 14), q[1] - (b.P ? 5 : 8), b.f, col.bara, 700, 'right')); if (n > 4) { arrow(c, X(2) - (b.P ? 7 : 10), b.y + b.h * 0.16, X(2) - (b.P ? 7 : 10), b.y - 2, b.P ? 3 : 5, col.bara); }
  };
  diagram('m-ganda', [(c, b, t, p, dt) => ganda(c, b, t, p, dt, 0), (c, b, t, p, dt) => ganda(c, b, t, p, dt, 1)]);

  /* ---------- Energi boleh berkumpul ---------- */
  diagram('m-skala', [
    (c, b) => {
      const w = b.w * 0.44, h = b.h * 0.50, y = b.y + b.h * 0.04, luas = w * h * 0.30; // luas warna kedua gambar dibuat sama
      [[b.x, 'menyebar', 0.42], [b.x + b.w - w, 'berkumpul', 0.075]].forEach(([x, a, l], i) => { const t = luas / (l * w * 1.7725), tt = Math.min(t, h * 1.0); garis(c, [[x, y + h], [x + w, y + h]], REDUP, 1.5); isi(c, kurva(80, q => [x + q * w, y + h - tt * Math.exp(-(((q - 0.5) / (l * (t / tt))) ** 2))]), i ? col.bara : col.arus); text(c, a, x + w / 2, y + h + b.f * 1.6, b.f, i ? col.bara : col.arus, 700, 'center'); });
      const Y = b.y + b.h * 0.86; text(c, 'energi totalnya sama', b.cx, Y - b.f * 0.2, b.f, PUTIH, 700, 'center'); kotak(c, b.x, Y + b.f * 0.6, w, b.P ? 9 : 14, col.arus); kotak(c, b.x + b.w - w, Y + b.f * 0.6, w, b.P ? 9 : 14, col.bara);
    },
    (c, b, t) => {
      const R = Math.min(b.w * 0.15, b.h * 0.25), y = b.y + b.h * 0.29, yb = b.y + b.h * 0.86, B = b.w * 0.26;
      [[0.17, 1, '1', '1×', '1'], [0.53, 0.5, '1/2', '2×', '1/2'], [0.85, 0.25, '1/4', '4×', '1/4']].forEach(([q, s, u, l, e], i) => {
        const x = b.x + b.w * q, k = [col.arus, col.kental, col.tekanan][i]; for (const g of [1, 0.55]) putar(c, x, y, R * s * g, t * 0.45 / s, TAU * 0.76, k, Math.max(1.6, (b.P ? 3.5 : 5.5) * Math.sqrt(s)));
        text(c, 'ukuran ' + u, x, y + R + b.f * 1.6, b.f, col.teks, 600, 'center'); text(c, 'laju ' + l, x, y + R + b.f * 2.9, b.f, k, 700, 'center'); kotak(c, x - B * s / 2, yb, B * s, b.P ? 10 : 16, k); text(c, 'energi ' + e, x, yb + (b.P ? 10 : 16) + b.f * 1.3, b.f * 0.94, col.teks, 600, 'center');
      });
    }
  ]);

  /* ---------- Air sungguhan ---------- */
  const daftar = (c, b0, x, w, judul, k, D) => { const b = b0.P ? b0 : Object.assign({}, b0, { y: b0.y + b0.h * 0.20, f: b0.f * 1.2 }); text(c, judul, x, b.y + b.f, b.f * 1.1, k, 700); garis(c, [[x, b.y + b.f * 1.7], [x + w, b.y + b.f * 1.7]], k, 3); let y = b.y + b.f * (b.P ? 3.3 : 3.8); D.forEach(s => { dot(c, x + 5, y - b.f * 0.33, b.P ? 3 : 4.5, k); y = lipat(c, s, x + (b.P ? 17 : 24), y, w - (b.P ? 17 : 24), b.f, col.teks, 600) + b.f * (b.P ? 0.45 : 0.9); }); };
  diagram('m-nyata', [
    (c, b, t) => {
      const R = Math.min(b.w * 0.145, b.h * 0.31), y = b.cy - b.f * 1.2, X = [0.15, 0.5, 0.85].map(q => b.x + b.w * q);
      X.forEach((x, i) => {
        if (i < 2) { dot(c, x + R * 0.2, y - R * 0.1, b.P ? 2.5 : 4, PUTIH); garis(c, [[x + R * 0.2, y - R * 0.1], [X[i + 1] - R * 0.6, y - R * 0.8]], 'rgba(255,255,255,.35)', 1.4, [4, 5]); garis(c, [[x + R * 0.2, y - R * 0.1], [X[i + 1] - R * 0.6, y + R * 0.8]], 'rgba(255,255,255,.35)', 1.4, [4, 5]); }
        lingkar(c, x, y, R, '#0b141b', PUTIH, 2.5); c.save(); c.beginPath(); c.arc(x, y, R - 1.5, 0, TAU); c.clip();
        if (i < 2) { kotak(c, x - R, y - R, 2 * R, 2 * R, rgba(col.arus, 0.22)); for (let j = -3; j <= 3; j++) garis(c, kurva(24, q => [x - R + q * 2 * R, y + j * R * 0.3 + Math.sin(q * (i ? 3 : 7) + j * 0.6 + t * 0.5) * R * (i ? 0.13 : 0.08)]), rgba(col.arus, 0.75), b.P ? 1.6 : 2.4); }
        else for (let j = 0; j < 14; j++) { const a = j * 2.4, r = R * 0.25 * Math.sqrt(j + 0.3), mx = x + Math.cos(a) * r + Math.sin(t * 1.1 + j) * R * 0.03, my = y + Math.sin(a) * r + Math.cos(t * 1.3 + j * 2) * R * 0.03, u = j * 1.7; dot(c, mx + Math.cos(u) * R * 0.085, my + Math.sin(u) * R * 0.085, R * 0.048, '#e9eef2'); dot(c, mx + Math.cos(u + 1.82) * R * 0.085, my + Math.sin(u + 1.82) * R * 0.085, R * 0.048, '#e9eef2'); dot(c, mx, my, R * 0.075, col.tekanan); }
        c.restore(); if (i < 2) { dot(c, x + R * 0.2, y - R * 0.1, b.P ? 3 : 5, PUTIH); }
        text(c, ['air di gelas', 'diperbesar', 'molekul'][i], x, y + R + b.f * 1.7, b.f, col.teks, 700, 'center');
      });
      text(c, 'rumusnya cocok', (X[0] + X[1]) / 2, y + R + b.f * 3.5, b.f, col.arus, 700, 'center'); text(c, 'tidak lagi', X[2], y + R + b.f * 3.5, b.f, col.tekanan, 700, 'center');
    },
    (c, b) => { const w = b.w * 0.46; daftar(c, b, b.x, w, 'Tetap sama', col.arus, ['pesawat terbang', 'ramalan cuaca jalan', 'simulasi berguna']); daftar(c, b, b.x + b.w - w, w, 'Jadi lebih jelas', col.bara, ['batas rumusnya', 'cara pusaran menguat', 'cara baru membuktikan']); }
  ]);

  /* ---------- Soal Clay ---------- */
  const pilin = (c, x, y, R, k, t, lw) => garis(c, kurva(90, q => { const a = q * TAU * 2.6 + t * 0.5, r = R * Math.pow(1 - q, 1.1); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), k, lw);
  diagram('m-soal', [
    (c, b) => {
      const w = b.w * 0.46, n = b.P ? 6 : 8, m = 4, s = Math.min(w / n, b.h * 0.60 / m), atas = b.P ? b.y : b.cy - m * s / 2 - b.f * 2.4, y = atas + b.f * 2.4;
      [[b.x, 'Selalu mulus', 'semuanya harus dicek', col.arus], [b.x + b.w - w, 'Bisa meledak', 'cukup satu contoh', col.tekanan]].forEach(([x, a, k, wr], z) => {
        text(c, a, x, atas + b.f * 0.9, b.f * 1.1, wr, 700); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const X = x + (i + 0.5) * s, Y = y + (j + 0.5) * s, kena = z && i === (b.P ? 3 : 5) && j === 1; if (kena) { glow(c, X, Y, s * 1.1, col.tekanan, 0.8); dot(c, X, Y, s * 0.27, PUTIH); } else { lingkar(c, X, Y, s * 0.30, null, z ? 'rgba(255,255,255,.28)' : wr, b.P ? 1.6 : 2.4); if (!z) centang(c, X, Y, s * 0.22, wr); } }
        text(c, k, x, y + m * s + b.f * 1.7, b.f, col.teks, 600);
      });
    },
    (c, b, t) => {
      const R = Math.min(b.w * 0.15, b.h * 0.29), y = b.cy - b.f * 0.8; [[b.x + b.w * 0.25, 'dengan dorongan', col.gaya], [b.x + b.w * 0.75, 'tanpa dorongan', PUTIH]].forEach(([x, a, k], i) => {
        pilin(c, x, y, R, i ? col.dingin : col.arus, t, b.P ? 2.4 : 4); glow(c, x, y, R * 0.45, col.bara, 0.8); dot(c, x, y, b.P ? 3 : 5, PUTIH);
        if (!i) for (let j = 0; j < 6; j++) { const q = j / 6 * TAU + 0.3, z = 1 + 0.05 * Math.sin(t * 2); arrow(c, x + Math.cos(q) * R * 1.62 * z, y + Math.sin(q) * R * 1.36 * z, x + Math.cos(q + 0.25) * R * 1.16, y + Math.sin(q + 0.25) * R * 1.12, b.P ? 3 : 5, col.gaya); }
        text(c, a, x, b.y + b.h - b.f * 0.3, b.f * 1.1, k, 700, 'center'); text(c, i ? 'klaim kedua' : 'klaim pertama', x, b.y + b.h + b.f, b.f * 0.9, col.redup, 400, 'center');
      });
    }
  ]);

  /* ---------- Daftar periksa klaim: 1 sudah, 0.5 sebagian, 0 belum ---------- */
  const periksa = (judul, k, D) => (c, b) => {
    text(c, judul, b.x, b.y + b.f * 0.8, b.f * 1.15, k, 700); const g = (b.h - b.f * 1.6) / D.length, r = Math.min(g * 0.34, b.P ? 12 : 22);
    D.forEach(([a, n], i) => { const y = b.y + b.f * 1.9 + g * (i + 0.45), x = b.x + r; c.strokeStyle = n ? k : REDUP; c.lineWidth = b.P ? 2 : 3; c.strokeRect(x - r, y - r, 2 * r, 2 * r); if (n === 1) centang(c, x, y, r, k); else if (n) garis(c, [[x - r * 0.5, y], [x + r * 0.5, y]], k, Math.max(2, r * 0.24)); text(c, a, x + r * 2, y + b.f * 0.36, b.f * 1.05, n ? col.teks : col.redup, 600); });
  };
  diagram('m-klaim', [
    periksa('Klaim pertama, 8 September', col.gaya, [['bukti dan kodenya dibuka', 1], ['lolos Lean, menurut OpenAI', 1], ['dikonfirmasi pakar independen', 0], ['diterima luas', 0]]),
    periksa('Klaim kedua, 20 November', col.dingin, [['makalah dan kodenya dibuka', 1], ['lolos Lean: baru sebagian', 0.5], ['dikonfirmasi pakar independen', 0], ['diterima luas', 0]])
  ]);

  diagram('m-bukti', [
    (c, b, t) => {
      const n = b.P ? 5 : 6, s = b.w / n, y = b.y + b.h * 0.36, r = s * 0.30, k = YM.motion ? Math.min(n, Math.floor((t * 0.9) % (n + 2.5))) : n;
      for (let i = 0; i < n; i++) { const x = b.x + s * (i + 0.5), ok = i < k; if (i < n - 1) garis(c, [[x + r, y], [x + s - r, y]], ok ? col.gaya : REDUP, b.P ? 4 : 7); lingkar(c, x, y, r, ok ? rgba(col.gaya, 0.16) : '#0b0e13', ok ? col.gaya : REDUP, b.P ? 2.5 : 4); ok ? centang(c, x, y, r * 0.62, col.gaya) : text(c, String(i + 1), x, y + b.f * 0.36, b.f, col.redup, 700, 'center'); }
      text(c, 'mulai', b.x + s * 0.5, y + r + b.f * 1.7, b.f, col.teks, 600, 'center'); text(c, 'terbukti', b.x + s * (n - 0.5), y + r + b.f * 1.7, b.f, col.teks, 600, 'center'); lipat(c, 'Setiap langkah dicentang hanya kalau mengikuti langkah sebelumnya.', b.cx, b.y + b.h * 0.86, b.w * 0.9, b.f, col.gaya, 600, 'center');
    },
    (c, b) => {
      const w = b.w * 0.36, h = b.h * 0.34, y = b.y + b.h * 0.06, y2 = b.y + b.h * 0.64, x2 = b.x + b.w - w; const K = (x, y, a, s, k) => { kotak(c, x, y, w, h, '#0c1016', k, b.P ? 2 : 3); text(c, a, x + w / 2, y + h * 0.44, b.f * 1.05, k, 700, 'center'); text(c, s, x + w / 2, y + h * 0.44 + b.f * 1.35, b.f * 0.88, col.teks, 400, 'center'); };
      K(b.x, y, 'Soal', 'bahasa manusia', PUTIH); K(x2, y, 'Soal', 'bahasa kode', col.arus); K(x2, y2, 'Bukti', 'bahasa kode', col.arus);
      garis(c, [[b.x + w + 8, y + h / 2], [x2 - 8, y + h / 2]], col.bara, b.P ? 2.5 : 4, [5, 7]); text(c, 'sama?', b.cx, y + h / 2 - b.f * 0.8, b.f * 1.15, col.bara, 700, 'center'); arrow(c, x2 + w / 2, y + h + 5, x2 + w / 2, y2 - 5, b.P ? 3 : 5, col.gaya); text(c, 'dicek Lean', x2 + w / 2 - (b.P ? 10 : 16), (y + h + y2) / 2 + 5, b.f, col.gaya, 700, 'right'); text(c, 'dicek manusia', b.x, y2 + h * 0.55, b.f * 1.05, col.bara, 700); garis(c, [[b.x + w * 0.5, y2 + h * 0.55 - b.f * 1.3], [b.cx - 4, y + h / 2 + b.f * 0.6]], rgba(col.bara, 0.6), 1.5, [3, 5]);
    }
  ]);

  diagram('m-sabar', [(c, b) => {
    const D = [['Empat warna', 1976, 2005, '29 tahun', col.arus], ['Kepler', 1998, 2017, '19 tahun', col.kental], ['Poincaré', 2002, 2010, '8 tahun', col.gaya], ['Navier-Stokes', 2026, 0, '?', col.tekanan]], X = v => b.x + (v - 1974) / 68 * b.w, g = b.h * 0.88 / 4;
    for (const v of [1980, 1990, 2000, 2010, 2020, 2030]) { garis(c, [[X(v), b.y], [X(v), b.y + b.h * 0.90]], 'rgba(255,255,255,.12)', 1); if (!b.P || v % 20 === 0) text(c, String(v), X(v), b.y + b.h * 0.90 + b.f * 1.3, b.f * 0.88, col.redup, 400, 'center'); }
    D.forEach(([a, p, q, l, k], i) => { const y = b.y + g * (i + 0.68), T = b.P ? 9 : 15; if (q) { kotak(c, X(p), y, X(q) - X(p), T, k); text(c, l, X(q) + 9, y + T * 0.5 + b.f * 0.36, b.f, k, 700); } else { kotak(c, X(p), y, 4, T, k); garis(c, [[X(p) + 6, y + T / 2], [X(2036), y + T / 2]], k, b.P ? 2.5 : 4, [2, 8]); text(c, l, X(2037), y + T * 0.5 + b.f * 0.5, b.f * 1.4, k, 700); } i < 3 ? text(c, a, X(p), y - b.f * 0.5, b.f, PUTIH, 700) : text(c, a, X(p) + 4, y - b.f * 0.6, b.f, PUTIH, 700, b.P ? 'center' : 'left'); });
  }]);

  diagram('m-tangga', [(c, b, t) => {
    const D = ['diumumkan', 'diperiksa pakar', 'terbit resmi', 'lewat dua tahun', 'diterima luas'], n = 5, w = b.w / n, h = b.h * 0.72 / n, y0 = b.y + b.h;
    D.forEach((a, i) => { const x = b.x + i * w, H = h * (i + 1), k = i < 1 ? col.gaya : i === 1 ? col.bara : LOGAM; kotak(c, x + 1, y0 - H, w - 2, H, rgba(i < 2 ? k : '#59636c', i < 2 ? 0.30 : 0.16)); garis(c, [[x + 2, y0 - H], [x + w - 2, y0 - H]], k, b.P ? 3 : 5); lipat(c, a, x + w / 2, y0 - H + b.f * 1.35, w - 8, b.f * (b.P ? 0.82 : 0.9), i < 2 ? PUTIH : col.redup, 600, 'center'); });
    const x = b.x + w * 1.5, y = y0 - h * 2 - b.f * 1.0 - Math.abs(Math.sin(t * 1.6)) * 4; isi(c, [[x, y + b.f * 0.6], [x - b.f * 0.5, y - b.f * 0.2], [x + b.f * 0.5, y - b.f * 0.2]], col.bara); text(c, 'sekarang di sini', x + w * 0.42, y - b.f * 0.8, b.f * 1.1, col.bara, 700, 'right');
  }]);

  /* ---------- Masa depan ---------- */
  diagram('m-iblis', [(c, b, t) => {
    const n = b.P ? 7 : 9, w = b.w, x0 = b.cx - w * 0.17, W = w * 0.34, y0 = b.y + b.h * 0.10, H = b.h * 0.70; kotak(c, x0, y0, W, H, 'rgba(255,255,255,.05)', PUTIH, 2.5);
    for (let i = 0; i < n; i++) { const y = y0 + H * (0.12 + 0.76 * i / (n - 1)), x = x0 + W * (0.22 + 0.5 * acak(i + 3)), m = (acak(i + 20) - 0.5) * 0.45, L = w * 0.30; garis(c, [[b.x + 4, y - (b.x - x) * -m * 0.6], [x, y]], rgba(col.dingin, 0.55), b.P ? 1.6 : 2.4, [3, 6]); garis(c, [[x, y], [b.x + w - 4, y + (b.x + w - x) * m * 0.6]], rgba(col.bara, 0.7), b.P ? 1.6 : 2.4, [3, 6]); arrow(c, x, y, x + L * 0.26, y + L * 0.26 * m * 0.6, b.P ? 2.5 : 4, PUTIH); dot(c, x, y, b.P ? 4 : 7, PUTIH); }
    const Y = y0 + H + b.f * 1.9; text(c, 'masa lalu', b.x, Y, b.f, col.dingin, 700); text(c, 'sekarang', b.cx, Y, b.f, PUTIH, 700, 'center'); text(c, 'masa depan', b.x + w, Y, b.f, col.bara, 700, 'right');
  }]);

  // Dua simulasi yang sama, dengan sumber asap yang digeser 0,0005 tinggi gambar.
  const kembar = e => { const sx = e.a * 0.5 + (e.params.geser || 0); return {
    opts: { open: [1, 1, 0, 1], visc: 2.0e-5, buoy: [0, 2.6], fade: 0.10, heatFade: 0.22, teliti: true, grade: { bgA: [0.020, 0.024, 0.032], bgB: [0.022, 0.030, 0.042], expo: 1.5, bloom: 0.6, shade: 0.45 } },
    step(f) { const g = Math.sin(f.time * 2.3) * 0.014; for (let i = 0; i < 5; i++) { const q = (i - 2) / 2; for (const y of [0, 0.010, 0.020, 0.030]) f.ink(sx + g + q * 0.034, 0.07 + y, 0.013, [0.62 + 0.3 * q, 0.62, 0.72 - 0.34 * q], 0.62 * (1 - y * 20), true); } }
  }; };
  F['m-kembar'] = s => potret(s, e => {
    const P = e.portrait, r = !P && e.h < 480, h = e.h * (P ? 0.265 : r ? 0.62 : 0.66), y = e.h * (P ? 0.135 : r ? 0.24 : 0.17), g = P ? 10 : 22, W = e.w * (P ? 0.90 : r ? 0.45 : 0.51), pw = Math.min((W - g) / 2, h * 0.78), x = e.w * (P ? 0.05 : r ? 0.51 : 0.44) + (W - pw * 2 - g) / 2;
    const buat = (st, i) => ({ k: 'kembar-' + st + i, judul: i ? 'digeser sedikit' : 'asli', warna: i ? col.bara : col.dingin, params: { geser: i ? 0.0005 : 0 }, langkah: st ? YM.KEMBAR[1] : YM.KEMBAR[0], resep: kembar, x: x + i * (pw + g), y, w: pw, h });
    return (st, semua) => (semua ? [0, 1].flatMap(a => [buat(a, 0), buat(a, 1)]) : [buat(Math.min(st, 1), 0), buat(Math.min(st, 1), 1)]);
  });
  YM.KEMBAR = [75, 420];

  /* ---------- Lorenz 1963, dihitung dengan Runge-Kutta ---------- */
  const DT = 0.01, N = 3000, dasar = eps => {
    let x = -5.2 + eps, y = -7.1, z = 20.5; const A = new Float64Array(N), f = (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z];
    for (let i = 0; i < N; i++) { A[i] = x; const a = f(x, y, z), b = f(x + a[0] * DT / 2, y + a[1] * DT / 2, z + a[2] * DT / 2), q = f(x + b[0] * DT / 2, y + b[1] * DT / 2, z + b[2] * DT / 2), r = f(x + q[0] * DT, y + q[1] * DT, z + q[2] * DT); x += DT / 6 * (a[0] + 2 * b[0] + 2 * q[0] + r[0]); y += DT / 6 * (a[1] + 2 * b[1] + 2 * q[1] + r[1]); z += DT / 6 * (a[2] + 2 * b[2] + 2 * q[2] + r[2]); }
    return A;
  };
  const hasil = {}; YM.lorenz = k => { if (!hasil[k]) { const a = hasil.a || (hasil.a = dasar(0)), B = dasar(Math.pow(10, -k)); let p = N - 1; for (let i = 0; i < N; i++) if (Math.abs(a[i] - B[i]) > 3) { p = i; break; } hasil[k] = { a, b: B, pisah: p * DT }; } return hasil[k]; };
  const duaGaris = (c, b, k) => {
    const L = YM.lorenz(k), y = b.y + b.h * 0.47, s = b.h * 0.36 / 20, X = i => b.x + i / N * b.w, p = L.pisah / DT, ambil = (A, i0, i1) => { const q = []; for (let i = i0; i < i1; i += 5) q.push([X(i), y - A[i] * s]); return q; };
    kotak(c, b.x, b.y + b.h * 0.03, X(p) - b.x, b.h * 0.87, rgba(col.gaya, 0.09)); garis(c, ambil(L.b, 0, N), col.bara, b.P ? 1.8 : 2.8); garis(c, ambil(L.a, 0, N), rgba(col.dingin, 0.95), b.P ? 1.8 : 2.8); garis(c, [[X(p), b.y + b.h * 0.03], [X(p), b.y + b.h * 0.90]], PUTIH, 2, [5, 5]);
    text(c, 'masih sama', b.x + 6, b.y + b.h * 0.90 + b.f * 1.3, b.f, col.gaya, 700); if (p < N * 0.72) text(c, 'sudah berpisah', b.x + b.w, b.y + b.h * 0.90 + b.f * 1.3, b.f, PUTIH, 700, 'right');
  };
  diagram('m-lorenz', [
    (c, b) => { const g = b.f * (b.P ? 2.1 : 2.6), d = Object.assign({}, b, { y: b.y + g, h: b.h - g }); text(c, '0,506127', b.x, b.y + b.f * 0.8, b.f * 1.3, col.dingin, 700); text(c, '0,506', b.x + b.f * (b.P ? 8 : 9), b.y + b.f * 0.8, b.f * 1.3, col.bara, 700); duaGaris(c, d, -Math.log10(0.000127)); },
    (c, b, t, p) => duaGaris(c, b, p.teliti || 3)
  ]);

  /* ---------- Cara meramal ---------- */
  const awan = (c, x, y, r, hujan) => { c.fillStyle = hujan ? '#9fb4c9' : 'rgba(243,236,223,.30)'; for (const [a, d, s] of [[-0.55, 0.1, 0.5], [0, -0.18, 0.66], [0.58, 0.12, 0.46]]) { c.beginPath(); c.arc(x + a * r, y + d * r, s * r, 0, TAU); c.fill(); } if (hujan) for (const a of [-0.5, 0, 0.5]) garis(c, [[x + a * r, y + r * 0.72], [x + a * r - r * 0.16, y + r * 1.15]], col.arus, Math.max(1.6, r * 0.13)); };
  diagram('m-ramal', [
    (c, b) => {
      const w = b.w * 0.80, y = b.cy - b.f * 0.6; for (let i = 0; i < 10; i++) { const m = (i - 4.5) / 4.5, hj = i < 7, f = q => y + m * b.h * (0.015 + 0.44 * Math.pow(q, 1.7)) + Math.sin(q * 8 + 0.5) * b.h * 0.06 * (1 - q * 0.5) + Math.sin(q * 11 + i * 1.9) * b.h * 0.035 * q * q; garis(c, kurva(60, q => [b.x + q * w, f(q)]), rgba(hj ? col.arus : col.kental, 0.85), b.P ? 1.7 : 2.6); awan(c, b.x + w + (b.P ? 15 : 28) + (i % 2) * (b.P ? 22 : 40), f(1), b.P ? 8 : 15, hj); }
      dot(c, b.x, y + Math.sin(0.5) * b.h * 0.06, b.P ? 6 : 10, PUTIH); text(c, 'hari ini', b.x, y - b.h * 0.12, b.f, PUTIH, 700); text(c, '7 dari 10 hujan', b.x, b.y + b.h + b.f * 0.7, b.f * 1.15, col.arus, 700);
    },
    (c, b) => {
      const X = d => b.x + d / 17 * b.w, T = b.P ? 14 : 24, y1 = b.y + b.h * 0.20, y2 = b.y + b.h * 0.48, y3 = b.y + b.h * 0.82; text(c, '30 tahun lalu', b.x, y1 - b.f * 0.6, b.f, col.teks, 600); kotak(c, b.x, y1, X(1) - b.x, T, col.dingin); text(c, '1 hari', X(1) + 8, y1 + T / 2 + b.f * 0.36, b.f, col.dingin, 700);
      text(c, 'sekarang, sama telitinya', b.x, y2 - b.f * 0.6, b.f, col.teks, 600); kotak(c, b.x, y2, X(4) - b.x, T, col.arus); text(c, '4 hari', X(4) + 8, y2 + T / 2 + b.f * 0.36, b.f, col.arus, 700);
      garis(c, [[b.x, y3], [b.x + b.w, y3]], REDUP, 2); for (let d = 0; d <= 16; d++) garis(c, [[X(d), y3 - (d % 7 ? 4 : 9)], [X(d), y3]], REDUP, 1.5); for (const d of [7, 14]) text(c, 'hari ' + d, X(d), y3 + b.f * 1.5, b.f * 0.92, col.teks, 600, 'center'); garis(c, [[X(14), b.y], [X(14), y3]], col.tekanan, 2.5, [6, 6]); text(c, 'perkiraan batas', X(14) - 9, b.y + b.f * 0.9, b.f, col.tekanan, 700, 'right');
    },
    (c, b) => {
      const w = b.w * 0.30, h = b.h * 0.27, y = b.cy - h / 2 - b.f * 0.3, xm = b.cx - w / 2, K = (x, y, a, s, k) => { kotak(c, x, y, w, h, '#0c1016', k, b.P ? 2 : 3); const Y = lipat(c, a, x + w / 2, y + h * (b.P ? 0.36 : 0.40), w - 10, b.f * (b.P ? 0.94 : 1.05), k, 700, 'center'); lipat(c, s, x + w / 2, Y + 1, w - 8, b.f * 0.84, col.teks, 400, 'center'); }, yt = b.y, yb = b.y + b.h - h;
      K(b.x, y, 'Pengukuran', 'hari ini', PUTIH); K(xm, yt, 'Rumus', 'kotak demi kotak', col.arus); K(xm, yb, 'AI', 'cuaca masa lalu', col.kental); K(b.x + b.w - w, y, 'Ramalan', 'tetap ada batasnya', col.bara);
      for (const [q, k] of [[yt + h / 2, col.arus], [yb + h / 2, col.kental]]) { const s = q < y ? 0.3 : 0.7; arrow(c, b.x + w + 3, y + h * s, xm - 4, q, b.P ? 2.4 : 4, k); arrow(c, xm + w + 3, q, b.x + b.w - w - 4, y + h * s, b.P ? 2.4 : 4, k); }
    }
  ]);

  diagram('m-penggaris', [(c, b) => {
    const D = [[0.301, '2 detik', 'fluida bergolak', col.tekanan], [6.493, '36 hari', 'putaran Hyperion, bulan Saturnus', col.kental], [11.1, '4.000 tahun', 'orbit asteroid Atalante', col.arus], [14.198, '5 juta tahun', 'tata surya', col.dingin]], x = b.x + (b.P ? 12 : b.w * 0.10), Y = v => b.y + b.h * (0.97 - v / 15.2 * 0.94);
    const g = c.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, col.dingin); g.addColorStop(1, col.tekanan); c.fillStyle = g; c.fillRect(x - (b.P ? 4 : 6), b.y, b.P ? 8 : 12, b.h); D.forEach(([v, a, k, w]) => { dot(c, x, Y(v), b.P ? 6 : 10, PUTIH); text(c, a, x + 24, Y(v) + 1, b.f * 1.2, w, 700); text(c, k, x + 24, Y(v) + b.f * 1.3, b.f * 0.92, col.teks, 400); });
  }]);

  const hitungDadu = (() => { let s = 20261224; const n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 6000; i++) { s = (s * 48271) % 2147483647; n[Math.floor(s / 2147483647 * 6)]++; } return n; })();
  const TITIK = [[[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];
  const dadu = (c, x, y, s, n) => { c.fillStyle = '#efe7d8'; c.beginPath(); c.roundRect ? c.roundRect(x - s / 2, y - s / 2, s, s, s * 0.17) : c.rect(x - s / 2, y - s / 2, s, s); c.fill(); if (n) for (const [a, b] of TITIK[n - 1]) dot(c, x + a * s * 0.26, y + b * s * 0.26, s * 0.09, '#14191d'); };
  diagram('m-dadu', [(c, b) => {
    const s = Math.min(b.w * 0.19, b.h * 0.42), x = b.x + s * 0.62, y = b.cy - b.f; dadu(c, x, y, s, 0); text(c, '?', x, y + s * 0.24, s * 0.66, '#14191d', 700, 'center'); text(c, '1 lemparan', x, y + s / 2 + b.f * 1.8, b.f, col.teks, 700, 'center');
    const X = b.x + s * 1.75, W = b.x + b.w - X, g = W / 6, yb = b.y + b.h * 0.74, h = b.h * 0.56; garis(c, [[X, yb - h * 1000 / 1150], [X + W, yb - h * 1000 / 1150]], REDUP, 1.5, [5, 5]); hitungDadu.forEach((n, i) => { const H = h * n / 1150; kotak(c, X + g * i + g * 0.14, yb - H, g * 0.72, H, col.gaya); text(c, YM.id(n), X + g * (i + 0.5), yb - H - 6, b.f * (b.P ? 0.74 : 0.86), PUTIH, 600, 'center'); dadu(c, X + g * (i + 0.5), yb + g * 0.42, g * 0.52, i + 1); });
    text(c, '6.000 lemparan', X + W / 2, b.y + b.h + b.f * 0.6, b.f, col.gaya, 700, 'center');
  }]);

  /* ---------- Penutup ---------- */
  diagram('m-tutup', [
    (c, b) => { const D = [['Meledak?', '2D tidak. 3D masih diperiksa.', col.tekanan], ['Sudah dijawab AI?', 'Diklaim, belum diterima.', col.arus], ['Masa depan?', 'Sebagian, dan makin jauh makin kabur.', col.kental]], g = b.h / 3; D.forEach(([a, s, k], i) => { const y = b.y + g * i; garis(c, [[b.x, y + 4], [b.x, y + g * 0.74]], k, b.P ? 4 : 6); text(c, a, b.x + (b.P ? 16 : 26), y + b.f * 1.25, b.f * (b.P ? 1.15 : 1.35), k, 700); text(c, s, b.x + (b.P ? 16 : 26), y + b.f * (b.P ? 2.7 : 3.0), b.f * (b.P ? 1 : 1.1), PUTIH, 600); }); },
    (c, b, t) => {
      const x = b.x + b.w * (b.P ? 0.30 : 0.32), y0 = b.y + b.h, h = b.h * 1.04, M = 7;
      for (let m = 0; m < M; m++) { const z = m - (M - 1) / 2, p = kurva(150, q => { const a = smooth(0.30, 0.62, q), k = smooth(0.62, 1, q); return [x + z * (b.P ? 1.2 : 2) * (1 + a) + Math.sin(q * 24 - t * 1.1) * a * b.w * 0.028 * (1 + k) + Math.sin(q * 41 + m * 2.3 - t * 1.4) * k * b.w * 0.055 + z * k * b.w * 0.026, y0 - q * h + Math.cos(q * 33 + m * 1.7 - t) * k * b.h * 0.035]; }); garis(c, p, rgba(m % 2 ? '#dfe6ee' : col.dingin, 0.42), b.P ? 1.5 : 2.3); }
      glow(c, x, y0, b.P ? 22 : 44, col.bara, 0.9); dot(c, x, y0, b.P ? 4 : 7, '#ffd9b0'); const X = b.x + b.w * (b.P ? 0.54 : 0.56); [[0.16, 'bisa dihitung', col.gaya], [0.48, 'masih bisa ditebak', col.kental], [0.84, 'tinggal peluang', col.tekanan]].forEach(([q, a, k]) => { const y = y0 - q * h; garis(c, [[X - (b.P ? 26 : 50), y], [X - 8, y]], k, 2.5); text(c, a, X, y + b.f * 0.36, b.f * 1.15, k, 700); });
    }
  ]);
})();
