/* Kontrol khusus halaman 2: pilihan operasi, slider hitungan, dan bunyi kawat. */
(function () {
  'use strict';
  const YM = window.YM, geser = YM.geser, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const id = YM.id, tulis = (el, s) => { if (el.textContent !== s) el.textContent = s; };

  /* Angka yang berubah terus ditulis paling sering lima kali per detik supaya bisa dibaca. */
  const jeda = {}; const pelan = (k, fn) => { const t = performance.now(); if (!jeda[k] || t - jeda[k] > 200) { jeda[k] = t; fn(); } };

  /* ---------- Lab operasi ---------- */
  const opBtn = $$('[data-op]');
  opBtn.forEach(b => b.addEventListener('click', () => {
    opBtn.forEach(q => q.setAttribute('aria-pressed', q === b));
    $$('[data-untuk]').forEach(d => { d.hidden = d.dataset.untuk !== b.dataset.op; });
    delete jeda.op; YM.get('operator').set('op', b.dataset.op);
  }));

  /* ---------- Satu langkah hitungan ---------- */
  YM.lapor = (k, v) => {
    if (k === 'op') pelan('op', () => tulis($('#op-baca'), v));
    if (k === 'hitung') tulis($('#hitung-baca'), 'Ketidakseimbangan terbesar (∇·u): sebelum ' + id(v[3], 2) + ', sesudah ' + (v[4] < 0.0005 ? 'kurang dari 0,001' : id(v[4], 3)) + '.');
  };

  /* ---------- Pipa, sayap, lapisan batas ---------- */
  const pipa = v => tulis($('#jari-baca'), 'Debit: ' + id((v / 100) ** 4 * 100, 0) + '% dari semula');
  geser('#jari-atur', v => v + '%', v => { pipa(v); YM.get('pipa').set('jari', v); }); pipa(100);
  geser('#sudut-atur', v => v + '°', v => YM.get('tekanan-sayap').set('sudut', v));
  YM.padaBelok = b => pelan('belok', () => tulis($('#sudut-baca'), 'Udara di belakang sayap membelok ' + id(Math.abs(b), 0) + '° ke ' + (b >= 0 ? 'bawah' : 'atas')));
  const lapis = v => tulis($('#angin-baca'), 'Tebal lapisan di jarak 1 m: ' + id(5 * Math.sqrt(15.06e-6 / v) * 1000, 1) + ' mm. Di gambar, tebalnya diperbesar.');
  geser('#angin-atur', v => id(v, v % 1 ? 1 : 0) + ' m/s', v => { lapis(v); YM.get('lapis').set('angin', v); }); lapis(+$('#angin-atur').value);

  /* ---------- Kawat ---------- */
  const tiup = $('#tiup-atur'), tebal = $('#tebal-atur'), nada = $('#nada'); let ac = null, osc = null, gain = null;
  const frek = () => 0.2 * tiup.value / (tebal.value / 1000);
  const kawat = () => {
    const f = frek(), re = tiup.value * tebal.value / 1000 / 15.06e-6;
    tulis($('#nada-baca'), id(f, 0) + ' sentakan bolak-balik per detik (' + id(f, 0) + ' Hz), pada Re ' + id(Math.round(re / 100) * 100, 0));
    if (osc) osc.frequency.setTargetAtTime(f, ac.currentTime, 0.04);
    const s = YM.get('kawat'); if (s) { s.set('tiup', +tiup.value); s.set('tebal', +tebal.value); }
  };
  geser('#tiup-atur', v => id(v, v % 1 ? 1 : 0) + ' m/s', kawat); geser('#tebal-atur', v => id(v, v % 1 ? 1 : 0) + ' mm', kawat);
  const diam = () => { if (!osc) return; gain.gain.setTargetAtTime(0, ac.currentTime, 0.05); osc.stop(ac.currentTime + 0.4); osc = null; nada.setAttribute('aria-pressed', 'false'); nada.textContent = 'Bunyikan nadanya'; };
  nada.addEventListener('click', () => {
    if (osc) return diam();
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    osc = ac.createOscillator(); gain = ac.createGain(); osc.type = 'sine'; osc.frequency.value = frek(); gain.gain.value = 0; gain.gain.setTargetAtTime(0.07, ac.currentTime, 0.08);
    osc.connect(gain).connect(ac.destination); osc.start(); nada.setAttribute('aria-pressed', 'true'); nada.textContent = 'Hentikan bunyi';
  });
  new IntersectionObserver(es => { if (!es[0].isIntersecting) diam(); }).observe($('#kawat'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) diam(); });

  /* ---------- Turbulensi dan badai ---------- */
  const NAMA = [[1e24, 'septiliun'], [1e21, 'sekstiliun'], [1e18, 'kuintiliun'], [1e15, 'kuadriliun'], [1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']];
  const angka = q => id(q, q < 9.95 && Math.abs(q - Math.round(q)) > 0.05 ? 1 : 0);
  const besar = n => { for (const [k, w] of NAMA) if (n >= k * 0.9995) { const q = n / k; return angka(q) + ' ' + w; } return id(n, 0); };
  const BYTE = [[1e18, 'EB'], [1e15, 'PB'], [1e12, 'TB'], [1e9, 'GB'], [1e6, 'MB']], byte = n => { for (const [k, w] of BYTE) if (n >= k * 0.9995) return angka(n / k) + ' ' + w; return id(n / 1e3, 0) + ' kB'; };
  const kas = v => { const n = 10 ** (v * 9 / 4); tulis($('#kaskade-baca'), 'Sekitar ' + besar(n) + ' titik, atau ' + byte(n * 32) + ' memori untuk satu saat saja.'); };
  geser('#kaskade-atur', v => besar(10 ** v), v => { kas(v); YM.get('d-turbulensi').set('kaskade', v); }); kas(+$('#kaskade-atur').value);
  const lint = v => {
    const f = 2 * 7.2921e-5 * Math.sin(Math.abs(v) * Math.PI / 180);
    tulis($('#lintang-baca'), v === 0 ? 'Tidak ada belokan. Udara masuk lurus ke pusat.' : 'Kuat belokan: ' + id(f * 1e5, 1) + ' × 10⁻⁵ per detik. Putarannya ' + (v < 0 ? 'searah' : 'berlawanan dengan') + ' jarum jam' + (Math.abs(v) < 5 ? ', tetapi lemah.' : '.'));
  };
  geser('#lintang-atur', v => (v === 0 ? 'khatulistiwa' : Math.abs(v) + '° ' + (v < 0 ? 'LS' : 'LU') + (v === -6 ? ', kira-kira Jakarta' : '')), v => { lint(v); YM.get('coriolis').set('lintang', v); }); lint(+$('#lintang-atur').value);

  YM.mulai();
})();
