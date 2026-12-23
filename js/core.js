/*
  Pengatur adegan: satu putaran animasi untuk seluruh halaman, hanya adegan yang
  terlihat yang dijalankan, dan semuanya bisa dibekukan lewat tombol animasi.
*/
(function () {
  'use strict';

  const YM = window.YM = { scenes: [], factories: {}, motion: true, now: 0 };

  YM.col = {
    arus: '#5cd6ea', tekanan: '#ff7d61', kental: '#f4bf4f', gaya: '#a4e07c',
    teks: '#f3ecdf', redup: '#a9adb0', latar: '#06080b', dingin: '#8fb8ff', bara: '#ff9a4a'
  };
  YM.rgb = {
    arus: [0.30, 0.86, 1.0], tekanan: [1.0, 0.36, 0.22], kental: [1.0, 0.66, 0.16], gaya: [0.50, 0.95, 0.32],
    asap: [0.80, 0.86, 0.95], hangat: [1.0, 0.86, 0.66]
  };
  YM.rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  };
  YM.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  YM.lerp = (a, b, t) => a + (b - a) * t;
  YM.smooth = (a, b, x) => { const t = YM.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  YM.id = (n, digits) => n.toLocaleString('id-ID', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 });

  YM.font = (px, weight) => (weight || 400) + ' ' + px + 'px "Atkinson Hyperlegible Next","Atkinson Hyperlegible",Verdana,sans-serif';

  /* ---------- Setelan animasi ---------- */

  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let saved = null;
  try { saved = localStorage.getItem('ym-animasi'); } catch (e) { /* penyimpanan bisa diblokir */ }
  YM.motion = saved ? saved === 'hidup' : !mq.matches;

  YM.setMotion = (on, remember) => {
    YM.motion = on;
    if (remember) try { localStorage.setItem('ym-animasi', on ? 'hidup' : 'mati'); } catch (e) { /* abaikan */ }
    document.documentElement.classList.toggle('diam', !on);
    window.dispatchEvent(new Event('ym-motion'));
    for (const s of YM.scenes) s.dirty = true;
    kick();
  };
  mq.addEventListener && mq.addEventListener('change', e => { if (!saved) YM.setMotion(!e.matches, false); });

  /* ---------- Adegan ---------- */

  class Scene {
    constructor(el) {
      this.el = el;
      this.canvas = el.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d', { alpha: true });
      this.name = this.canvas.dataset.scene;
      this.stepEls = [...el.querySelectorAll('.langkah')];
      this.step = 0; this.progress = 0; this.visible = false; this.near = false;
      this.dirty = true; this.wakeUntil = 0; this.inst = null; this.params = {};
      this.w = this.h = 0;
    }
    size() {
      const r = this.canvas.getBoundingClientRect();
      const w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h) return false;
      const dpr = Math.min(devicePixelRatio || 1, 1.5, 2100 / w);
      if (w === this.w && Math.abs(h - this.h) < (w < 800 ? 130 : 2) && dpr === this.dpr && this.inst) return true;
      this.w = w; this.h = h; this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      if (this.inst) { this.inst.dispose && this.inst.dispose(); this.inst = null; }
      return true;
    }
    build() {
      if (!this.size()) return false;
      if (!this.inst) { this.inst = YM.factories[this.name](this); this.dirty = true; }
      return true;
    }
    drop() {
      if (this.inst) { this.inst.dispose && this.inst.dispose(); this.inst = null; }
      // Mengecilkan canvas mengembalikan memorinya ke HP.
      this.canvas.width = this.canvas.height = 1; this.w = this.h = 0;
    }
    locate() {
      const vh = innerHeight, r = this.el.getBoundingClientRect();
      this.progress = YM.clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      let s = 0; const panel = YM.panel(this);
      for (let i = 0; i < this.stepEls.length; i++) {
        const e = this.stepEls[i];
        if (e.offsetParent !== null && e.getBoundingClientRect().top < vh * (panel ? 0.72 : 0.62)) s = i;
      }
      if (s !== this.step) {
        this.step = s; this.dirty = true;
        this.inst && this.inst.onStep && this.inst.onStep(s);
      }
    }
    // Dipanggil saat pengunjung mengubah sesuatu, supaya tampilan diam ikut diperbarui.
    touch(ms) {
      this.dirty = true;
      if (ms) this.wakeUntil = performance.now() + ms;
      kick();
    }
    set(k, v, ms) {
      this.params[k] = v;
      this.inst && this.inst.onParam && this.inst.onParam(k, v);
      this.touch(ms);
    }
    frame(dt, now) {
      if (!this.build()) return;
      this.locate();
      const live = YM.motion || now < this.wakeUntil;
      const c = this.ctx;
      if (live) {
        this.inst.frame(dt, now / 1000);
        this.wasLive = true;
      } else if (this.dirty || this.settling) {
        this.dirty = false;
        if (this.wasLive && this.inst.keepOnFreeze) { this.wasLive = false; return; }
        this.wasLive = false;
        c.setTransform(1, 0, 0, 1, 0, 0);
        this.settling = this.inst.settle() === 'lagi';
      }
    }
  }

  // Halaman 2 di layar tegak: gambar menempati panel sendiri di atas teks (lihat teori.css).
  YM.panel = s => s.el.classList.contains('berpanel') && s.h < innerHeight * 0.6;

  YM.get = name => YM.scenes.find(s => s.name === name);

  /* ---------- Putaran animasi ---------- */

  let raf = 0, last = 0, slow = 0, seen = 0;

  function loop(now) {
    raf = 0;
    const gap = now - last; last = now;
    const dt = Math.min(0.05, Math.max(0.001, gap / 1000));
    YM.now = now / 1000;
    let busy = false;
    for (const s of YM.scenes) if (s.visible) {
      s.frame(dt, now);
      busy = busy || YM.motion || s.settling || s.dirty || now < s.wakeUntil;
    }
    if (YM.motion && gap > 0 && gap < 400) adapt(gap);
    if (busy && !document.hidden) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  YM.kick = kick;

  // Kalau perangkat kewalahan, turunkan kehalusan simulasi, bukan kelancarannya.
  function adapt(gap) {
    const E = window.Fluid && Fluid.Engine;
    if (!E || !E.ok || E.level >= 2) return;
    if (!YM.scenes.some(s => s.visible && s.inst && s.inst.isSim)) return;
    seen++; if (gap > 27) slow++;
    if (seen >= 120) {
      if (slow > 70) {
        E.level++;
        for (const s of YM.scenes) if (s.inst && s.inst.isSim) { s.inst.dispose(); s.inst = null; }
      }
      seen = slow = 0;
    }
  }

  window.addEventListener('fluid-lost', () => {
    for (const s of YM.scenes) if (s.inst && s.inst.isSim) s.inst = null;
    document.documentElement.classList.add('tanpa-webgl'); kick();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { for (const s of YM.scenes) s.dirty = true; kick(); }, 120); });
  addEventListener('scroll', () => {
    // Saat animasi dimatikan, adegan tetap mengikuti langkah cerita.
    if (!YM.motion) { for (const s of YM.scenes) if (s.visible) { s.locate(); if (s.dirty || (s.inst && s.inst.followScroll)) { s.dirty = true; kick(); } } }
  }, { passive: true });

  YM.start = () => {
    document.documentElement.classList.toggle('diam', !YM.motion);
    for (const el of document.querySelectorAll('.adegan')) if (el.querySelector('canvas[data-scene]')) YM.scenes.push(new Scene(el));
    const seenIO = new IntersectionObserver(es => {
      for (const e of es) {
        const s = YM.scenes.find(q => q.canvas === e.target);
        s.visible = e.isIntersecting; if (s.visible) { s.dirty = true; kick(); }
      }
    });
    const nearIO = new IntersectionObserver(es => {
      for (const e of es) {
        const s = YM.scenes.find(q => q.el === e.target);
        if (!e.isIntersecting) s.drop();
      }
    }, { rootMargin: '120% 0px' });
    for (const s of YM.scenes) { seenIO.observe(s.canvas); nearIO.observe(s.el); }
    kick();
  };
})();
