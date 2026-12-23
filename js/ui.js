/* Kontrol khusus halaman 1: tebakan, slider, dan simbol rumus. */
(function () {
  'use strict';
  const YM = window.YM, geser = YM.geser, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  /* ---------- Tebakan ---------- */
  const KATA = {
    dupa2: { ya: 'Tepat.', tidak: 'Belum tepat.', isi: 'Asap tetap berantakan walau kamarnya nyaris tanpa angin. Penyebabnya ada di dalam alirannya sendiri. Gulir ke bawah untuk melihat alasannya.' },
    sempit: { ya: 'Tepat.', tidak: 'Belum tepat.', isi: 'Airnya lebih cepat, persis di tempat yang paling sempit. Perhatikan panjang garisnya.' },
    madu: { ya: 'Tepat.', tidak: 'Belum tepat.', isi: 'Madu tenang lebih dulu. Lihat garis "sisa gerak" setelah pengaduknya diangkat.' },
    cuaca: { ya: 'Tepat.', tidak: 'Belum tepat.', isi: 'Data lama dan satelit memang membantu, tapi inti ramalannya adalah hitungan kotak demi kotak.' }
  };
  const buka = {
    dupa2: s => s.set('re', +$('#re-atur').value),
    sempit: s => { s.params.lebar = +$('#lebar-atur').value; s.set('buka', 1); },
    madu: s => s.set('buka', 1),
    cuaca: s => { s.params.kotak = +$('#kotak-atur').value; s.set('buka', 1); }
  };
  $$('.kuis').forEach(k => {
    const nama = k.dataset.kuis, btn = [...k.querySelectorAll('.tebak button')], hasil = k.querySelector('.hasil');
    btn.forEach(b => b.setAttribute('aria-pressed', 'false'));
    btn.forEach(b => b.addEventListener('click', () => {
      const w = KATA[nama], benar = b.dataset.nilai === '1', pertama = !k.classList.contains('terbuka');
      btn.forEach(x => { x.setAttribute('aria-pressed', String(x === b)); x.classList.toggle('benar', x.dataset.nilai === '1'); x.classList.toggle('meleset', x === b && !benar); });
      hasil.innerHTML = '<strong></strong> '; hasil.firstChild.textContent = benar ? w.ya : w.tidak; hasil.append(w.isi);
      k.classList.add('terbuka');
      if (pertama) buka[nama](YM.get(nama));
    }));
  });

  /* ---------- Slider ---------- */
  geser('#kental-atur', v => v < 12 ? 'encer' : v < 40 ? 'agak kental' : v < 72 ? 'kental' : 'sangat kental', v => YM.get('aduk').set('kental', v, 4000));
  geser('#re-atur', v => v < 34 ? 'rendah' : v < 67 ? 'sedang' : 'tinggi', v => YM.get('dupa2').set('re', v));
  geser('#lebar-atur', v => v + '%, air ' + YM.id(100 / v, 1) + '× lebih cepat', v => YM.get('sempit').set('lebar', v));
  const jumlah = v => { const c = $('[data-scene="cuaca"]'), w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; return YM.id(Math.ceil(w / v) * Math.ceil(h / v)) + ' kotak di layar'; };
  const segarKotak = geser('#kotak-atur', jumlah, v => YM.get('cuaca').set('kotak', v));
  addEventListener('resize', segarKotak);

  /* ---------- Rumus ---------- */
  const SIMBOL = {
    rho: ['ρ, dibaca "rho"', 'Kerapatan: seberapa banyak isi dalam ruang yang sama. Makin rapat isinya, makin berat ia digerakkan.', 'Air sekitar 800 kali lebih rapat daripada udara. Karena itu berjalan di kolam lebih berat daripada berjalan di taman.'],
    dudt: ['∂u/∂t: perubahan dari waktu ke waktu', 'Berdirilah di satu titik dan perhatikan alirannya. Seberapa cepat arah dan lajunya berubah di titik itu?', 'Seperti memegang bendera di lapangan: kamu diam, tapi anginnya berganti-ganti.'],
    u: ['u: kecepatan', 'Ke mana fluida bergerak dan seberapa cepat. Setiap titik punya panahnya sendiri. Huruf u muncul berkali-kali, karena inilah yang dicari oleh rumusnya.', 'Peta angin di berita cuaca adalah gambar dari u.'],
    adv: ['u·∇u: terbawa arus', 'Tetes ini makin cepat hanya karena ia hanyut ke tempat yang arusnya lebih cepat. Huruf u muncul dua kali: kecepatan membawa kecepatan.', 'Bagian inilah yang membuat rumusnya sulit, dan membuat asap bisa berantakan.'],
    eq: ['Tanda sama dengan', 'Kiri adalah akibat, kanan adalah penyebab. Kalau semua dorongan di kanan dijumlahkan, kamu mendapat perubahan gerak di kiri.', 'Ini hukum gerak Newton. Yang baru hanya bendanya: sesuatu yang mengalir.'],
    grad: ['−∇: arah turun paling curam', 'Tanda ∇ (dibaca "nabla") menunjuk ke arah yang nilainya paling cepat naik. Tanda minus membaliknya. Jadi −∇p berarti: terdorong dari tekanan tinggi ke rendah.', 'Seperti bola di puncak bukit, yang menggelinding ke sisi paling curam.'],
    p: ['p: tekanan', 'Seberapa kuat fluida mendesak ke segala arah.', 'Telingamu terasa penuh saat menyelam karena tekanan air bertambah.'],
    mu: ['μ, dibaca "mu"', 'Angka kekentalan. Kecil untuk air, besar untuk madu. Angka seperti inilah yang kamu ubah dengan slider tadi.', 'Minyak goreng yang dipanaskan jadi lebih encer: μ-nya mengecil.'],
    lap: ['∇²u: beda dengan tetangga', 'Membandingkan kecepatan satu titik dengan rata-rata tetangganya. Kalau lebih cepat, ia ditahan. Kalau lebih lambat, ia ditarik.', 'Seperti orang yang berjalan di tengah kerumunan: lama-lama langkahnya menyamai sekitarnya.'],
    f: ['f: gaya luar', 'Tarikan atau dorongan dari luar aliran, misalnya gravitasi.', 'Tanpa gravitasi, air terjun tidak akan jatuh.'],
    div: ['∇·u = 0: tidak ada yang hilang', 'Tidak ada air yang hilang atau muncul begitu saja. Yang masuk ke sebuah kotak harus sama banyaknya dengan yang keluar.', 'Karena aturan inilah air sungai melaju di tempat sempit. Aturan ini cocok untuk air, dan untuk udara yang bergerak jauh lebih pelan daripada suara.']
  };
  const tok = $$('.persamaan button'), lab = YM;
  const pilih = b => {
    const k = b.dataset.s, [a, c, d] = SIMBOL[k];
    tok.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('#lab-judul').textContent = a; $('#lab-judul').className = b.className;
    $('#lab-arti').textContent = c; $('#lab-contoh').textContent = d;
    const s = lab.get('rumus'); s && s.set('simbol', k);
  };
  tok.forEach(b => { b.setAttribute('aria-label', SIMBOL[b.dataset.s][0]); b.addEventListener('click', () => pilih(b)); });

  /* ---------- Tombol kecil ---------- */
  $('#aduk-ulang').addEventListener('click', () => YM.get('aduk').set('ulang', Date.now()));
  $('#madu-ulang').addEventListener('click', () => YM.get('madu').set('aduk', Date.now()));

  /* ---------- Mulai ---------- */
  YM.mulai();
  pilih(tok.find(b => b.dataset.s === 'u'));
})();
