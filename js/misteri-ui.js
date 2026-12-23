/* Kontrol khusus halaman 3: dua slider. */
(function () {
  'use strict';
  const YM = window.YM, { geser, id } = YM, $ = s => document.querySelector(s);

  /* Lipatan ke-n butuh (1/2)^(n-1) jam, jadi sisa waktu menuju 2 jam adalah 2^(1-n) jam. */
  const lip = n => {
    const s = Math.pow(2, 1 - n) * 3600, sisa = s >= 3600 ? '1 jam' : s >= 60 ? id(s / 60, s / 60 < 10 && s % 60 ? 1 : 0) + ' menit' : id(s, s < 0.1 ? 3 : s < 10 ? 1 : 0) + ' detik';
    $('#lipat-baca').textContent = 'Ukurannya sudah ' + id(Math.pow(2, n), 0) + ' kali. Sisa waktu sebelum 2 jam: ' + sisa + '.';
  };
  geser('#lipat-atur', v => id(v, 0), v => { lip(v); YM.get('m-ganda').set('lipat', v); }); lip(+$('#lipat-atur').value);

  const tel = k => { const p = YM.lorenz(k).pisah; $('#teliti-baca').textContent = 'Kedua garis berpisah pada waktu ke-' + id(p, 0) + ' dari 30.'; };
  geser('#teliti-atur', v => '1 per ' + id(Math.pow(10, v), 0), v => { tel(v); YM.get('m-lorenz').set('teliti', v); }); tel(+$('#teliti-atur').value);

  YM.mulai();
})();
