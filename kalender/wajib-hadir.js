/* Wajib hadir: label kelompok peserta rapat + daftar nama (kalender umum & Versi Harian).
   Data kegiatan: field "hadir" = ['HARIAN','SEKSI','KORDEK','KOORDINATOR','FKPM','FKPP'] (sudah dijabarkan).
   Daftar nama: kelompok.json di folder yang sama (dibuat kalender/buat_kelompok.py dari data Struktur, tanpa WA). */
(function () {
  // KORBID masuk HARIAN; INTI = Harian+Seksi+Kordek; Pleno Kecil = Harian+Kordek; Pleno (Besar) = semua (22 Des 2026)
  // FKPM & FKPP (26 Des 2026): seluruh anggota forum, tidak termasuk PLENO, tanpa daftar nama (lihat KET)
  var BPK = ['HARIAN', 'SEKSI', 'KORDEK', 'KOORDINATOR'], URUT = BPK.concat('FKPM', 'FKPP');
  var NAMA = { HARIAN: 'Harian', SEKSI: 'Seksi', KORDEK: 'Kordek', KOORDINATOR: 'Koordinator', FKPM: 'FKPM', FKPP: 'FKPP' };
  var KET = { FKPM: ['Forum Komunikasi Pewarta Mimbar', 'Semua anggota FKPM wajib hadir.'], FKPP: ['Forum Komunikasi Pengajar Pembinaan', 'Semua anggota FKPP wajib hadir.'] };
  var GABUNG = { INTI: ['HARIAN', 'SEKSI', 'KORDEK'], 'PLENO KECIL': ['HARIAN', 'KORDEK'], PLENO: BPK, 'PLENO BESAR': BPK };
  var EJAAN = { KORBID: 'HARIAN', KOORDEK: 'KORDEK', 'KOORDINATOR DEKENAT': 'KORDEK', KOORD: 'KOORDINATOR', 'HARIAN BPK': 'HARIAN' };
  var src = (document.currentScript && document.currentScript.src) || '';
  var DASAR = src ? src.replace(/[^/]*(\?.*)?$/, '') : '';
  var DATA = null, MUAT = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Teks kolom Sheet -> daftar kode baku (sama dengan skrip kalender.py). */
  function urai(t) {
    var ada = {};
    String(t || '').toUpperCase().split(/[,.;/&+]|\bDAN\b/).forEach(function (k) {
      k = k.replace(/\s+/g, ' ').trim(); if (!k || k === '(BLANK)' || k === '-') return;
      k = EJAAN[k] || k;
      (GABUNG[k] || (NAMA[k] ? [k] : [])).forEach(function (x) { ada[x] = 1; });
    });
    return URUT.filter(function (k) { return ada[k]; });
  }

  /* Kelompok akun yang sedang login (kolom member.wajib_hadir, disimpan akses.js/nav.js di bpk-member-akses).
     Admin dan pengunjung tanpa login: kosong (tidak ada tanda "Anda wajib hadir"). */
  function saya() {
    try {
      if (!localStorage.getItem('bpk-member-auth')) return [];
      var a = JSON.parse(localStorage.getItem('bpk-member-akses') || 'null');
      if (!a || a.admin || !Array.isArray(a.wajib)) return [];
      var w = {}; a.wajib.forEach(function (k) { k = EJAAN[k] || k; if (NAMA[k]) w[k] = 1; });
      return URUT.filter(function (k) { return w[k]; });
    } catch (e) { return []; }
  }
  var SAYA = saya();
  function wajibSaya(h) { return !!(h && h.length && SAYA.some(function (k) { return h.indexOf(k) >= 0; })); }

  function html(h) {
    if (!h || !h.length) return '';
    var w = wajibSaya(h);
    return (w ? '<div class="whsaya">Anda wajib hadir</div>' : '') + '<div class="wh"><span class="whl">Wajib hadir:</span>' + h.map(function (k) {
      return '<button type="button" class="whk' + (w && SAYA.indexOf(k) >= 0 ? ' whku' : '') + '" data-wh="' + k + '" title="Lihat daftar nama ' + esc(NAMA[k] || k) + '">' + esc(NAMA[k] || k) + '</button>';
    }).join('') + '</div>';
  }
  /* atribut kelas untuk titik tanggal di kalender */
  function cls(h) { return wajibSaya(h) ? ' class="whd"' : ''; }
  /* tombol saring "Pertemuan wajib saya" (teks sama untuk semua akun): akun dengan kelompok -> hanya rapatnya; Admin -> semua rapat wajib hadir */
  function lolos(h) { return SAYA.length ? wajibSaya(h) : !!(h && h.length); }
  function pasangTombol(b) {
    if (!b) return;
    if (SAYA.length) {
      b.title = 'Tampilkan hanya pertemuan yang wajib Anda hadiri (' + teks(SAYA) + ')';
    }
    /* saat aktif teksnya "Lihat semua kegiatan"; nama saringan tetap di data-nama (dipakai PDF) */
    var nama = b.textContent, judul = b.title;
    b.setAttribute('data-nama', nama);
    /* tombol "Tambah ke kalender saya": tampil saat daftar rapat wajib dibuka */
    var k = document.createElement('button');
    k.type = 'button'; k.className = 'whkal'; k.textContent = '+ Tambah ke kalender saya'; k.hidden = true;
    k.addEventListener('click', bukaKalender);
    b.insertAdjacentElement('afterend', k);
    new MutationObserver(function () {
      var on = b.getAttribute('aria-pressed') === 'true';
      b.textContent = on ? 'Lihat semua kegiatan' : nama;
      b.title = on ? 'Tampilkan lagi semua kegiatan' : judul;
      k.hidden = !on;
    }).observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  }
  /* kalender umum: tombol hanya untuk akun Koordinator, Harian, Admin dan Kordek/Seksi (akses Kalender) yang sedang login (bukan pengunjung / Tim FKPP) */
  function bolehTombol() {
    try {
      if (!localStorage.getItem('bpk-member-auth')) return false;
      var a = JSON.parse(localStorage.getItem('bpk-member-akses') || 'null');
      return !!(a && (a.admin || a.harian || (a.koordinator && !a.fkpp) || (!a.koordinator && Array.isArray(a.wajib) && a.wajib.length)));
    } catch (e) { return false; }
  }
  /* Kalender langganan: kalender/ics/<kelompok>.ics (dibuat buat_ics.py). Admin: semua kelompok. */
  function bukaKalender() {
    var g = SAYA.length ? SAYA : URUT;
    var c = catat(), sudah = g.every(function (k) { return c.w.indexOf(k) >= 0; }), kembar = sudah || !API.hitungAda ? 0 : API.hitungAda(g);
    dialogKalender('https://infobpk.my.id/kalender/ics/' + g.join('-').toLowerCase() + '.ics',
      'Semua pertemuan wajib Anda (' + teks(g) + ') masuk sekaligus.' +
      (sudah ? ' Kalender ini sudah pernah Anda tambahkan dari browser ini. Tidak perlu ditambahkan lagi, kecuali belum muncul atau sudah Anda hapus.' : '') +
      (kembar ? ' ' + kembar + ' pertemuan sudah ada di kalender pilihan Anda dan akan muncul dua kali. Hapus dulu yang lama.' : ''), '',
      function () { ubahCatat(function (d) { g.forEach(function (k) { if (d.w.indexOf(k) < 0) d.w.push(k); }); d.x = []; }); });
  }
  /* Catatan di browser ini: apa yang sudah ditambahkan ke kalender, supaya tidak dobel. Situs tidak bisa membaca Google Kalender.
     k = kegiatan (sidik nama + tanggal), s = seksi penuh, w = kelompok rapat wajib, x = dipilih lagi oleh orangnya */
  var CATAT = 'bpk-kalender-ditambah';
  function catat() {
    var d = {}; try { d = JSON.parse(localStorage.getItem(CATAT) || '{}') || {}; } catch (e) { }
    ['k', 's', 'w', 'x'].forEach(function (n) { if (!Array.isArray(d[n])) d[n] = []; }); return d;
  }
  function ubahCatat(f) {
    var d = catat(); f(d); try { localStorage.setItem(CATAT, JSON.stringify(d)); } catch (e) { }
    window.dispatchEvent(new Event('bpk-kalender-ditambah'));
  }
  /* Jendela pilihan kalender untuk satu alamat langganan (rapat wajib, atau kegiatan yang dicentang) */
  function dialogKalender(url, isi, satu, saat, tutup) {
    var wc = url.replace('https:', 'webcal:');
    var d = document.getElementById('wh-kal');
    if (d) d.remove();
    {
      d = document.createElement('dialog'); d.id = 'wh-kal'; d.setAttribute('aria-labelledby', 'wh-kj');
      d.innerHTML = '<h2 id="wh-kj">Tambah ke kalender saya</h2>' +
        '<p>' + esc(isi) + (satu ? '' : ' Kalau jadwal berubah, kalender Anda ikut diperbarui, biasanya dalam 1 hari.') + '</p>' +
        /* satu kegiatan: simpan salinannya, bisa langsung dari HP Android */
        (satu ? '<a class="whg whs" target="_blank" rel="noopener" href="' + esc(satu) + '">Simpan kegiatan ini</a><small>Masuk ke Google Kalender, bisa langsung dari HP. Ini salinan, jadi tidak ikut berubah kalau jadwalnya pindah.</small>' : '') +
        '<a class="whg" target="_blank" rel="noopener" href="https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent('https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(wc)) + '">' + (satu ? 'Google Kalender, ikut diperbarui' : 'Google Kalender') + '</a>' +
        '<small>Buka dari laptop atau komputer, cukup satu kali. Pilih atau masuk ke akun Google Anda, lalu setujui. Sesudah itu pertemuannya muncul juga di HP dengan akun Google yang sama.</small>' +
        '<a class="whg" href="' + wc + '">iPhone, iPad, atau Mac</a><small>Memakai aplikasi Kalender Apple. Bisa langsung dari HP.</small>' +
        '<button type="button" class="whg" id="wh-salin">Salin link kalender</button><small>Untuk Google Kalender: Kalender lain, +, Dari URL. Bisa juga untuk Outlook.</small>' +
        '<button type="button" class="whtt" id="wh-kx">Tutup</button>';
      document.body.appendChild(d);
      if (saat) d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.whg')) { var el = e.target.closest('.whg'); setTimeout(function () { saat(el.classList.contains('whs')); }, 0); } });
      if (tutup) d.addEventListener('close', tutup);
      d.querySelector('#wh-kx').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      d.querySelector('#wh-salin').addEventListener('click', function () {
        var t = this, ok = function () { t.textContent = 'Link sudah disalin'; setTimeout(function () { t.textContent = 'Salin link kalender'; }, 2500); };
        var manual = function () { window.prompt('Salin link ini:', url); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, manual); else manual();
      });
    }
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function teks(h) { return (h || []).map(function (k) { return NAMA[k] || k; }).join(', '); }

  function muat() {
    if (DATA) return Promise.resolve(DATA);
    if (!MUAT) MUAT = fetch(DASAR + 'kelompok.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { DATA = d; return d; }, function (e) { MUAT = null; throw e; });
    return MUAT;
  }

  function dialog() {
    var d = document.getElementById('wh-dlg');
    if (d) return d;
    d = document.createElement('dialog'); d.id = 'wh-dlg'; d.setAttribute('aria-labelledby', 'wh-j');
    d.innerHTML = '<div class="whh"><h2 id="wh-j"></h2><p id="wh-k"></p><button type="button" class="whx" id="wh-x">Tutup</button></div><div class="whb" id="wh-b"></div>';
    document.body.appendChild(d);
    d.querySelector('#wh-x').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    return d;
  }

  function buka(k) {
    var d = dialog();
    d.querySelector('#wh-j').textContent = NAMA[k] || k;
    d.querySelector('#wh-k').textContent = 'Memuat daftar nama…';
    d.querySelector('#wh-b').innerHTML = '';
    if (KET[k]) {   // kelompok besar: keterangan singkat, bukan daftar nama
      d.querySelector('#wh-k').textContent = KET[k][0];
      d.querySelector('#wh-b').innerHTML = '<p class="whi">' + esc(KET[k][1]) + '</p><a class="whp" href="' + esc(DASAR + '../pewarta/') + '">Lihat daftar di Pewarta &amp; Pengajar</a>';
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      return;
    }
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    muat().then(function (D) {
      var g = D.kelompok && D.kelompok[k];
      if (!g) { d.querySelector('#wh-k').textContent = 'Daftar nama belum tersedia.'; return; }
      d.querySelector('#wh-k').textContent = g.ket + ' · ' + g.n + ' orang';
      d.querySelector('#wh-b').innerHTML = g.grup.map(function (gr) {
        return (gr.j ? '<h3>' + esc(gr.j) + '</h3>' : '') + '<ol>' + gr.p.map(function (p) {
          return '<li><span class="whn">' + esc(p[1]) + '</span><span class="whj">' + esc(p[0]) + '</span></li>';
        }).join('') + '</ol>';
      }).join('');
    }, function () { d.querySelector('#wh-k').textContent = 'Daftar nama gagal dimuat. Coba lagi nanti.'; });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.whk');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    buka(b.getAttribute('data-wh'));
  }, true);

  var css = document.createElement('style');
  css.textContent =
    '.wh{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:6px;font-size:13px}' +
    '.whl{font-weight:700;color:#7a1020}' +
    '.whk{font:inherit;font-weight:700;font-size:12.5px;line-height:1;padding:5px 9px;min-height:26px;border-radius:999px;border:1.5px solid #c9a227;background:#fff8e1;color:#5a3d00;cursor:pointer}' +
    '.whk:hover{background:#ffeeb3}.whk:focus-visible{outline:3px solid #c9a227;outline-offset:2px}' +
    '.whf{font:inherit;font-weight:700;font-size:14px;min-height:40px;padding:0 14px;border-radius:999px;border:1.5px solid #b3121f;background:#b3121f;color:#fff;cursor:pointer;white-space:nowrap}' +
    '.whf[aria-pressed="true"]{background:#1d1012;border-color:#1d1012;color:#fff}' +
    '.whsaya{display:inline-flex;align-items:center;gap:6px;margin-top:7px;padding:4px 10px;border-radius:6px;background:#b3121f;color:#fff;font-weight:800;font-size:12.5px;letter-spacing:.02em}' +
    '.whsaya{white-space:nowrap}.kg td b:has(+.whsaya){margin-right:12px}' +
    '.whsaya:before{content:"";width:7px;height:7px;border-radius:50%;background:#fff}' +
    '.whk.whku{background:#b3121f;border-color:#b3121f;color:#fff}' +
    'i.whd{box-shadow:0 0 0 2px #fff,0 0 0 4px #b3121f}' +
    '.ev:has(.whsaya){box-shadow:inset 4px 0 0 #b3121f}' +
    '#wh-dlg{width:min(560px,94vw);max-height:88vh;padding:0;border:1px solid #e5d9c3;border-radius:16px;background:#fff;color:#1d1416}' +
    '#wh-dlg::backdrop{background:rgba(0,0,0,.45)}' +
    '#wh-dlg .whh{position:sticky;top:0;background:#fff;padding:16px 18px 10px;border-bottom:1px solid #eee2cc}' +
    '#wh-dlg h2{margin:0;font-size:19px;padding-right:80px}#wh-dlg #wh-k{margin:4px 0 0;color:#6b5a5d;font-size:14px}' +
    '#wh-dlg .whx{position:absolute;top:12px;right:12px;font:inherit;font-weight:700;min-height:38px;padding:0 14px;border-radius:10px;border:1px solid #e5d9c3;background:#fbf6f6;cursor:pointer}' +
    '#wh-dlg .whi{margin:14px 0;font-size:15px}#wh-dlg .whp{display:flex;align-items:center;justify-content:center;min-height:46px;padding:0 14px;border-radius:10px;background:#1a56b0;color:#fff;font-weight:700;font-size:15px;text-decoration:none}#wh-dlg .whp:focus-visible{outline:3px solid #c9a227;outline-offset:2px}' +
    '#wh-dlg .whb{padding:4px 18px 18px}#wh-dlg h3{font-size:14px;margin:14px 0 4px;color:#7a1020;text-transform:uppercase;letter-spacing:.03em}' +
    '#wh-dlg ol{margin:0;padding-left:22px}#wh-dlg li{padding:4px 0;border-bottom:1px solid #f3ece0}' +
    '#wh-dlg .whn{display:block;font-weight:700}#wh-dlg .whj{display:block;font-size:13px;color:#6b5a5d}' +
    '.whkal{display:block;width:100%;min-height:44px;margin:0 0 10px;font:inherit;font-weight:700;font-size:14px;border-radius:999px;border:1.5px solid #1a56b0;background:#fff;color:#1a56b0;cursor:pointer}' +
    '.whkal[hidden]{display:none}.whkal:hover{background:#eaf1fd}.whkal:focus-visible,#wh-kal .whg:focus-visible{outline:3px solid #c9a227;outline-offset:2px}' +
    '#wh-kal{width:min(420px,92vw);box-sizing:border-box;max-height:90vh;overflow:auto;padding:20px;border:1px solid #e5d9c3;border-radius:16px;background:#fff;color:#1d1416}' +
    '#wh-kal::backdrop{background:rgba(0,0,0,.45)}#wh-kal h2{margin:0 0 6px;font-size:20px}#wh-kal p{margin:0 0 14px;font-size:15px;line-height:1.45}' +
    '#wh-kal .whg{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;min-height:46px;font:inherit;font-weight:700;font-size:15px;border:1.5px solid #1a56b0;border-radius:10px;background:#fff;color:#1a56b0;text-decoration:none;cursor:pointer}' +
    '#wh-kal a.whg:first-of-type{background:#1a56b0;color:#fff}#wh-kal small{display:block;margin:5px 2px 14px;font-size:13px;line-height:1.4;color:#6b5a5d}' +
    '#wh-kal .whtt{display:block;margin:0 auto;font:inherit;font-weight:700;min-height:40px;padding:0 20px;border:0;background:none;color:#1d1416;cursor:pointer}' +
    '@media print{.whkal{display:none}.wh .whk{border:0;background:none;padding:0 4px 0 0}}';
  document.head.appendChild(css);

  var API = window.BPKHadir = { catat: catat, ubahCatat: ubahCatat, urai: urai, html: html, teks: teks, buka: buka, NAMA: NAMA, saya: function () { return SAYA.slice(); }, wajibSaya: wajibSaya, cls: cls, lolos: lolos, pasangTombol: pasangTombol, bolehTombol: bolehTombol, dialogKalender: dialogKalender };
})();
