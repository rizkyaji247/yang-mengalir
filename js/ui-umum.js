/* Kontrol yang dipakai semua halaman: tombol animasi, daftar bagian, narasi, dan slider. */
(function () {
  'use strict';
  const YM = window.YM, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  /* ---------- Tombol animasi ---------- */
  const tb = $('#animasi');
  const label = () => { tb.textContent = YM.motion ? 'Matikan animasi' : 'Nyalakan animasi'; };
  tb.addEventListener('click', () => YM.setMotion(!YM.motion, true));
  addEventListener('ym-motion', label); label();

  /* ---------- Daftar bagian ---------- */
  const daftar = $('.daftar'), kini = $('.daftar-kini');
  daftar.addEventListener('click', e => { if (e.target.closest('a')) daftar.open = false; });
  document.addEventListener('click', e => { if (daftar.open && !daftar.contains(e.target)) daftar.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && daftar.open) { daftar.open = false; daftar.querySelector('summary').focus(); } });
  const bagian = $$('main > section[data-nama]'), tautan = $$('.daftar a');
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) {
      kini.textContent = e.target.dataset.nama;
      for (const a of tautan) a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-50% 0px -49% 0px' });
  bagian.forEach(b => io.observe(b));

  /* ---------- Narasi muncul saat digulir ---------- */
  const muncul = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('tampak'); muncul.unobserve(e.target); } }, { rootMargin: '0px 0px -12% 0px' });
  $$('.narasi, .layar-kata > *').forEach(n => muncul.observe(n));

  /* ---------- Slider ---------- */
  function geser(id, tampil, terap) {
    const el = $(id), out = $(id.replace('atur', 'nilai'));
    const segar = () => { const s = tampil(+el.value); out.textContent = s; el.setAttribute('aria-valuetext', s); el.style.setProperty('--capai', (el.value - el.min) / (el.max - el.min) * 100 + '%'); };
    el.addEventListener('input', () => { segar(); terap(+el.value); }); segar();
    return segar;
  }
  YM.geser = geser;

  /* ---------- Mulai ---------- */
  YM.mulai = () => {
    if (!Fluid.Engine.init()) document.documentElement.classList.add('tanpa-webgl');
    YM.start();
    document.fonts && document.fonts.ready.then(() => { for (const s of YM.scenes) s.dirty = true; YM.kick(); });
  };
})();
