/* Penghitung pengunjung halaman umum (tanpa data pribadi).
   Satu browser dihitung sekali per hari: sekali untuk "situs" dan sekali per halaman.
   Halaman ditandai lewat data-hal di tag <script>. Halaman khusus (harian, koordinator, fkpp) memuat skrip ini
   lewat akses.js setelah login berhasil; hitungannya terpisah dari angka "situs". Di Beranda, angka ringkasan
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
  // Halaman khusus (dipanggil akses.js setelah login berhasil) dihitung terpisah, tidak menambah angka "situs".
  var khusus = hal === 'harian' || hal === 'koordinator' || hal === 'fkpp';
  [hal && !khusus ? 'situs' : '', hal].forEach(function (h) {
    if (!h) return;
    try {
      var k = 'bpk-kunjungan-' + h;
      if (localStorage.getItem(k) !== tgl) { catat.push(h); localStorage.setItem(k, tgl); }
    } catch (e) {}
  });
  var tunggu = catat.length ? rpc('catat_kunjungan', { p_hal: catat }).catch(function () {}) : Promise.resolve();

  var el = document.getElementById('kunjungan');
  var f = function (n) { return Number(n || 0).toLocaleString('id-ID'); };
  if (!el) {
    // Halaman umum selain Beranda: baris kecil "Dilihat N kali · M hari ini" di bawah halaman.
    if (!hal || hal === 'beranda') return;
    tunggu.then(function () { return rpc('ringkas_kunjungan'); }).then(function (d) {
      if (!d || !d.halaman || d.halaman[hal] == null) return;
      bpkKunjunganBaris(hal, d.halaman[hal], (d.hari || {})[hal] || 0, f);
    }).catch(function () {});
    return;
  }
  tunggu.then(function () { return rpc('ringkas_kunjungan'); }).then(function (d) {
    if (!d) return;
    el.innerHTML = '<span class="kj-i" aria-hidden="true"></span><span>Pengunjung: <b>' + f(d.hari_ini) + '</b> hari ini · <b>' +
      f(d.bulan_ini) + '</b> bulan ini · <b>' + f(d.total) + '</b> total</span>';
    el.title = 'Dibuka: Beranda ' + f(d.halaman.beranda) + ' · Kalender ' + f(d.halaman.kalender) + ' · Pewarta ' + f(d.halaman.pewarta) +
      (d.halaman.struktur != null ? ' · Struktur ' + f(d.halaman.struktur) : '') +
      ' (satu browser dihitung sekali per hari)';
    el.hidden = false;
  }).catch(function () {});
}

/* Baris penghitung di bawah halaman (Kalender, Pewarta, Struktur). */
function bpkKunjunganBaris(hal, total, hari, f) {
  'use strict';
  if (document.getElementById('bpk-dilihat')) return;
  if (!document.getElementById('bpk-dilihat-css')) {
    var st = document.createElement('style');
    st.id = 'bpk-dilihat-css';
    var mata = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z'/%3E%3Ccircle cx='12' cy='12' r='3'/%3E%3C/svg%3E\") center/contain no-repeat";
    st.textContent =
      '#bpk-dilihat{display:flex;justify-content:center;align-items:center;gap:7px;flex-wrap:wrap;margin:8px auto 0;padding:18px 16px 28px;' +
      'font:500 14px/1.4 "Plus Jakarta Sans",system-ui,sans-serif;color:#6b5a5c;text-align:center;clear:both}' +
      '#bpk-dilihat b{color:#1d1012;font-weight:700}' +
      '#bpk-dilihat .kj-i{width:17px;height:17px;flex:none;background:currentColor;-webkit-mask:' + mata + ';mask:' + mata + '}' +
      '#bpk-dilihat.gelap{color:#b9a5a7}#bpk-dilihat.gelap b{color:#f6eded}' +
      '@media print{#bpk-dilihat{display:none}}';
    document.head.appendChild(st);
  }
  var d = document.createElement('div');
  d.id = 'bpk-dilihat';
  d.setAttribute('role', 'note');
  d.title = 'Jumlah pengunjung halaman ini' + (hari ? ' (' + f(hari) + ' hari ini)' : '') + '. Satu browser dihitung sekali per hari.';
  d.innerHTML = '<span class="kj-i" aria-hidden="true"></span><span><b>' + f(total) + '</b> pengunjung</span>';
  // Latar gelap (mis. halaman yang mengikuti mode gelap): warna teks ikut terang.
  try {
    var bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
    if (bg && (+bg[0] + +bg[1] + +bg[2]) / 3 < 90) d.className = 'gelap';
  } catch (e) {}
  var main = document.querySelector('main');
  var foot = document.querySelector('body > footer');
  if (foot) foot.parentNode.insertBefore(d, foot);
  else if (main && main.parentNode === document.body) main.parentNode.insertBefore(d, main.nextSibling);
  else document.body.appendChild(d);
}
