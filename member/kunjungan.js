/* Penghitung pengunjung halaman umum (tanpa data pribadi).
   Satu browser dihitung sekali per hari: sekali untuk "situs" dan sekali per halaman.
   Halaman ditandai lewat data-hal di tag <script>. Di Beranda, angka ringkasan
   ditampilkan di elemen #kunjungan (bila ada). Butuh member/config.js. */
(function () {
  'use strict';
  var me = document.currentScript;
  /* Halaman yang disiapkan lebih dulu (prerender) baru dihitung saat benar-benar dibuka. */
  if (document.prerendering) document.addEventListener('prerenderingchange', function () { bpkKunjunganMulai(me); }, { once: true });
  else bpkKunjunganMulai(me);
})();
function bpkKunjunganMulai(me) {
  'use strict';
  var hal = (me && me.getAttribute('data-hal')) || '';
  var C = window.BPK_SUPABASE || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_KEY) return;
  var H = { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' };
  function rpc(nama, isi) {
    return fetch(C.SUPABASE_URL + '/rest/v1/rpc/' + nama, { method: 'POST', headers: H, body: JSON.stringify(isi || {}) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.status === 204 ? null : r.json(); });
  }
  function hariIni() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }); } catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  var tgl = hariIni(), catat = [];
  [hal ? 'situs' : '', hal].forEach(function (h) {
    if (!h) return;
    try {
      var k = 'bpk-kunjungan-' + h;
      if (localStorage.getItem(k) !== tgl) { catat.push(h); localStorage.setItem(k, tgl); }
    } catch (e) {}
  });
  var tunggu = catat.length ? rpc('catat_kunjungan', { p_hal: catat }).catch(function () {}) : Promise.resolve();

  var el = document.getElementById('kunjungan');
  if (!el) return;
  var f = function (n) { return Number(n || 0).toLocaleString('id-ID'); };
  tunggu.then(function () { return rpc('ringkas_kunjungan'); }).then(function (d) {
    if (!d) return;
    el.innerHTML = '<span class="kj-i" aria-hidden="true"></span><span>Pengunjung: <b>' + f(d.hari_ini) + '</b> hari ini · <b>' +
      f(d.bulan_ini) + '</b> bulan ini · <b>' + f(d.total) + '</b> total</span>';
    el.title = 'Dibuka: Beranda ' + f(d.halaman.beranda) + ' · Kalender ' + f(d.halaman.kalender) + ' · Pewarta ' + f(d.halaman.pewarta) +
      ' (satu browser dihitung sekali per hari)';
    el.hidden = false;
  }).catch(function () {});
}
