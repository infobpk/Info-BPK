/* Menu atas situs, sama di semua halaman.
   - Belum login (umum), sama di SEMUA halaman (juga halaman member yang meminta login): Beranda, Kalender Kegiatan,
     Pewarta & Pengajar, Struktur (struktur/, tanpa password), dan tarik-turun "Halaman Khusus"
     (Koordinator, Harian, Tim FKPP, Admin; membukanya akan meminta login).
   - Sudah login, sesuai akses akun:
       Koordinator : Beranda, Kalender Kegiatan (umum), Pewarta & Pengajar
       Harian      : Beranda, Pewarta & Pengajar, Kalender Kegiatan
       Tim FKPP    : Beranda, Kalender Kegiatan (umum), Tim FKPP
       Admin       : Beranda, Kalender Kegiatan, Tim FKPP, Struktur, Pewarta & Pengajar, Unggah Data
     Semua akun member juga mendapat "Struktur" (versi umum struktur/, tanpa jeda).
     Semua akun: nama akun yang sedang login dan tombol "Keluar" di ujung kanan.
     Menekan "Keluar" memunculkan konfirmasi dulu (Batal / Keluar).
     Pengunggah harian membuka Unggah Data lewat tombol nama akun di kiri bawah halaman member.
   Dipasang di semua halaman: <script src=".../member/nav.js" defer></script>
   Tidak menghubungi server: hanya membaca tanda login yang disimpan akses.js. */
(function () {
  'use strict';
  var me = document.currentScript;
  var akar = me ? me.src.replace(/member\/nav\.js(\?.*)?$/, '') : '/';
  var JUDUL = { l: 'Halaman Khusus', s: 'Khusus' };
  var LINKS = [
    { path: 'member/koordinator/', l: 'Versi Koordinator', s: 'Koordinator', hak: 'koordinator' },
    { path: 'member/harian/', l: 'Versi Harian', s: 'Harian', hak: 'harian' },
    { path: 'member/fkpp/', l: 'Tim FKPP', s: 'FKPP', hak: 'fkpp', khusus: true },
    { path: 'member/admin/', l: 'Admin', s: 'Admin', hak: 'unggah', khusus: true }
  ];
  function baca(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function jalur(u) { try { return new URL(u, location.href).pathname.replace(/index\.html$/, ''); } catch (e) { return u; } }

  function gaya() {
    if (document.getElementById('sn-dd-css')) return;
    var st = document.createElement('style');
    st.id = 'sn-dd-css';
    st.textContent =
      '.sitenav a.sn-dd{cursor:pointer;gap:6px}' +
      '.sitenav a.sn-dd .sn-panah{display:inline-block;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid currentColor;margin-left:2px;transition:transform .15s}' +
      '.sitenav a.sn-dd[aria-expanded="true"] .sn-panah{transform:rotate(180deg)}' +
      '.sn-menu{position:fixed;z-index:1000;min-width:220px;background:#fff;color:#1d1012;border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.28);padding:6px;font:600 15px/1.3 "Plus Jakarta Sans","Inter",system-ui,sans-serif}' +
      '.sn-menu[hidden]{display:none}' +
      '.sn-menu a{display:flex;align-items:center;min-height:44px;padding:0 14px;border-radius:8px;color:#1d1012;text-decoration:none;white-space:nowrap}' +
      '.sn-menu a:hover,.sn-menu a:focus-visible{background:#fbf3e0;outline:none}' +
      '.sn-menu a[aria-current="page"]{background:#c9a227;color:#1d1012}' +
      '.sn-menu a[aria-current="page"]::after{content:"\\2713";margin-left:auto;padding-left:16px}' +
      '@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .sn-menu{background:#231417;color:#f6eded}:root:not([data-theme=light]) .sn-menu a{color:#f6eded}:root:not([data-theme=light]) .sn-menu a:hover{background:#3a2427}}' +
      ':root[data-theme=dark] .sn-menu{background:#231417;color:#f6eded}:root[data-theme=dark] .sn-menu a{color:#f6eded}:root[data-theme=dark] .sn-menu a:hover{background:#3a2427}' +
      ':root .sn-menu a[aria-current="page"]{background:#c9a227;color:#1d1012}';
    document.head.appendChild(st);
  }

  var menu = null, tombol = null;
  function tutup(fokus) {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (tombol) { tombol.setAttribute('aria-expanded', 'false'); if (fokus) tombol.focus(); }
  }
  function letak() {
    if (!menu || !tombol) return;
    var r = tombol.getBoundingClientRect();
    var lebar = Math.max(menu.offsetWidth, 220);
    var kiri = Math.min(r.left, window.innerWidth - lebar - 8);
    menu.style.left = Math.max(8, kiri) + 'px';
    menu.style.top = (r.bottom + 6) + 'px';
  }
  function buka() {
    if (!menu || !tombol) return;
    menu.hidden = false;
    tombol.setAttribute('aria-expanded', 'true');
    letak();
  }

  var KAL_UMUM = { path: 'kalender/', l: 'Kalender Kegiatan', s: 'Kalender' };
  var KAL_HARIAN = { path: 'member/harian/', l: 'Kalender Kegiatan', s: 'Kalender' };
  var PEW_KOOR = { path: 'member/koordinator/', l: 'Pewarta & Pengajar', s: 'Pewarta' };
  var PEW_TIM = { path: 'member/fkpp/', l: 'Tim FKPP', s: 'Tim FKPP' };
  var KOORDINATOR = { path: 'member/koordinator/', l: 'Pewarta & Pengajar', s: 'Pewarta' };
  var UNGGAH = { path: 'member/admin/', l: 'Unggah Data', s: 'Unggah' };
  // Struktur: semua akun memakai versi umum (struktur/). Isinya sama dengan member/struktur/ (nomor WA tidak ditampilkan
  // sejak 19 Des 2026), tapi data sudah ada di halaman dan bisa di-prerender, jadi pindah halaman tanpa jeda.
  var STRUKTUR = { path: 'struktur/', l: 'Struktur', s: 'Struktur' };
  // Belum login: menu umum yang sama di semua halaman (termasuk halaman member yang sedang meminta login).
  var UMUM = [KAL_UMUM, { path: 'pewarta/', l: 'Pewarta & Pengajar', s: 'Pewarta' }, STRUKTUR];
  function susunMenu(akses) {
    if (akses.admin) return [KAL_HARIAN, PEW_TIM, STRUKTUR, KOORDINATOR, UNGGAH];
    if (akses.harian && akses.fkpp) return [PEW_TIM, KAL_HARIAN, STRUKTUR];
    if (akses.harian) return [PEW_KOOR, KAL_HARIAN, STRUKTUR];
    if (akses.fkpp) return [KAL_UMUM, PEW_TIM, STRUKTUR];
    return [KAL_UMUM, PEW_KOOR, STRUKTUR];
  }

  // Tombol "Keluar": lepaskan giliran ID, akhiri login di server, hapus tanda login, lalu ke Beranda versi umum.
  var sedangKeluar = false;
  function keluar() {
    if (sedangKeluar) return;
    sedangKeluar = true;
    var C = window.BPK_SUPABASE || {}, t = baca('bpk-member-auth'), token = t && t.access_token, alat = '';
    try {
      alat = localStorage.getItem('bpk-perangkat') || '';
      localStorage.removeItem('bpk-member-auth');
      localStorage.removeItem('bpk-member-akses');
      for (var i = sessionStorage.length - 1; i >= 0; i--) { var k = sessionStorage.key(i); if (k && k.indexOf('bpk-data-') === 0) sessionStorage.removeItem(k); }
    } catch (e) {}
    var pergi = function () { if (pergi.sudah) return; pergi.sudah = true; location.href = akar; if (sini() === jalur(akar)) location.reload(); };
    if (!token || !C.SUPABASE_URL || !window.fetch) { pergi(); return; }
    var kirim = function (p, isi) {
      return fetch(C.SUPABASE_URL + p, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_KEY, Authorization: 'Bearer ' + token }, body: JSON.stringify(isi) }).catch(function () {});
    };
    setTimeout(pergi, 2500);   // jaringan lambat: tetap keluar
    kirim('/rest/v1/rpc/lepas_sesi', { p_perangkat: alat })
      .then(function () { return kirim('/auth/v1/logout?scope=local', {}); }).then(pergi, pergi);
  }
  function sini() { return jalur(location.href); }

  // Nama akun yang ditampilkan di menu: nama member dari Supabase (disimpan akses.js),
  // kalau belum ada pakai ID login (bagian {id} dari email), kalau tidak cocok pakai email.
  function namaAkun(akses) {
    var n = akses && akses.nama ? String(akses.nama).trim() : '';
    if (n) return n;
    var t = baca('bpk-member-auth'), email = t && t.user && t.user.email ? String(t.user.email) : '';
    if (!email) return '';
    var pola = (window.BPK_SUPABASE || {}).ID_EMAIL || 'info.bpkpkk.kaj+{id}@gmail.com';
    var a = pola.split('{id}'), e = email.toLowerCase();
    if (a.length === 2 && e.indexOf(a[0].toLowerCase()) === 0 && e.slice(-a[1].length) === a[1].toLowerCase() && e.length > a[0].length + a[1].length)
      return email.slice(a[0].length, email.length - a[1].length);
    return email;
  }
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  // Kotak konfirmasi sebelum keluar. Dipakai juga oleh akses.js (tombol akun di kiri bawah).
  function konfirmasiKeluar(nama, ya) {
    if (document.getElementById('sn-konf')) return;
    if (!document.getElementById('sn-konf-css')) {
      var st = document.createElement('style');
      st.id = 'sn-konf-css';
      st.textContent =
        '#sn-konf{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(20,8,10,.55);color-scheme:light dark;font:16px/1.5 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif}' +
        '#sn-konf .kk{width:min(380px,100%);background:light-dark(#fff,#221315);color:light-dark(#1d1012,#f6eded);border-top:6px solid #c9a227;border-radius:16px;padding:22px 22px 18px;box-shadow:0 16px 40px rgba(0,0,0,.35)}' +
        '#sn-konf h2{margin:0 0 8px;font-size:19px;line-height:1.25;font-weight:800}' +
        '#sn-konf p{margin:0;font-size:15px;color:light-dark(#6d5a5c,#b9a5a7);overflow-wrap:anywhere}' +
        '#sn-konf p b{color:light-dark(#1d1012,#f6eded)}' +
        '#sn-konf .kt{display:flex;gap:10px;justify-content:flex-end;margin-top:20px}' +
        '#sn-konf button{font:inherit;font-weight:700;min-height:44px;padding:0 18px;border-radius:10px;cursor:pointer}' +
        '#sn-konf .kb{background:none;color:inherit;border:1px solid light-dark(#d9c9cb,#4a3033)}' +
        '#sn-konf .ky{background:#b3121f;color:#fff;border:0}' +
        '#sn-konf button:focus-visible{outline:3px solid #c9a227;outline-offset:2px}' +
        '@media (max-width:400px){#sn-konf .kt{flex-direction:column-reverse}#sn-konf button{width:100%}}';
      document.head.appendChild(st);
    }
    var asal = document.activeElement;
    var d = document.createElement('div');
    d.id = 'sn-konf';
    d.setAttribute('role', 'alertdialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-labelledby', 'sn-konf-j');
    d.setAttribute('aria-describedby', 'sn-konf-t');
    d.innerHTML = '<div class="kk"><h2 id="sn-konf-j">Keluar dari akun?</h2>' +
      '<p id="sn-konf-t">' + (nama ? 'Anda sedang masuk sebagai <b>' + esc(nama) + '</b>. ' : '') +
      'Setelah keluar, halaman khusus perlu login lagi.</p>' +
      '<div class="kt"><button type="button" class="kb">Batal</button><button type="button" class="ky">Keluar</button></div></div>';
    document.body.appendChild(d);
    var batal = d.querySelector('.kb'), oke = d.querySelector('.ky');
    var tutupK = function (lanjut) {
      document.removeEventListener('keydown', kunci, true);
      d.remove();
      if (lanjut) ya(); else if (asal && asal.focus) asal.focus();
    };
    var kunci = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tutupK(false); }
      else if (e.key === 'Tab') {   // fokus tetap di dalam kotak
        e.preventDefault();
        (document.activeElement === batal ? oke : batal).focus();
      }
    };
    document.addEventListener('keydown', kunci, true);
    batal.addEventListener('click', function () { tutupK(false); });
    oke.addEventListener('click', function () { tutupK(true); });
    d.addEventListener('click', function (e) { if (e.target === d) tutupK(false); });
    batal.focus();
  }
  window.BPKKonfirmasiKeluar = konfirmasiKeluar;

  function pasang() {
    if (sedangKeluar) return;
    var nav = document.querySelector('.sitenav .sn-in');
    if (!nav) return;
    var akses = baca('bpk-member-akses');
    var login = !!baca('bpk-member-auth');
    var sini = jalur(location.href);

    // buang link member lama dan menu lama, lalu pasang ulang
    LINKS.forEach(function (L) {
      var tuju = jalur(akar + L.path);
      Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
        if (!a.classList.contains('sn-dd') && jalur(a.getAttribute('href')) === tuju) a.remove();
      });
    });
    var lama = nav.querySelector('.sn-dd'); if (lama) lama.remove();
    if (menu) { menu.remove(); menu = null; tombol = null; }
    var akhir = nav.querySelector('[data-sn-end]');

    var masuk = login && akses;
    // Sudah login: menu tetap per akun, sama di semua halaman (lihat susunMenu).
    try { localStorage.removeItem('bpk-member-hal'); } catch (e) {}
    Array.prototype.forEach.call(nav.querySelectorAll('[data-sn-mbr]'), function (a) { a.remove(); });
    Array.prototype.forEach.call(nav.querySelectorAll('a:not(.sn-home)'), function (a) { a.style.display = 'none'; });
    (masuk ? susunMenu(akses) : UMUM).forEach(function (L) {
        var a = document.createElement('a');
        a.href = akar + L.path;
        a.setAttribute('data-sn-mbr', '');
        if (sini === jalur(akar + L.path)) a.setAttribute('aria-current', 'page');
        a.innerHTML = '<span class="sn-l">' + L.l + '</span><span class="sn-s">' + L.s + '</span>';
        if (akhir) nav.insertBefore(a, akhir); else nav.appendChild(a);
      });
    if (masuk) {
      if (!document.getElementById('sn-keluar-css')) {
        var gk = document.createElement('style');
        gk.id = 'sn-keluar-css';
        gk.textContent =
          'html body .sitenav .sn-akun{flex:none;display:flex;align-items:center;margin-left:auto;position:sticky;right:0;background:#1d1012;padding-left:6px}' +
          'html body .sitenav .sn-nama{display:inline-flex;align-items:center;gap:7px;max-width:220px;padding:0 4px 0 8px;color:#e9dcdd;font-weight:600;font-size:14px;white-space:nowrap}' +
          'html body .sitenav .sn-nama span{overflow:hidden;text-overflow:ellipsis}' +
          'html body .sitenav .sn-nama i{flex:none;width:8px;height:8px;border-radius:50%;background:#3ecf6e}' +
          'html body .sitenav a.sn-keluar{background:#1d1012;color:#f1d27a;cursor:pointer}html body .sitenav a.sn-keluar:hover{background:#3a2427;color:#fff}' +
          '@media(max-width:600px){html body .sitenav .sn-nama{display:none}html body .sitenav .sn-akun{padding-left:2px}}';
        document.head.appendChild(gk);
      }
      var nama = namaAkun(akses);
      var grup = document.createElement('span');
      grup.className = 'sn-akun';
      grup.setAttribute('data-sn-mbr', '');
      if (nama) {
        var nm = document.createElement('span');
        nm.className = 'sn-nama';
        nm.title = 'Masuk sebagai ' + nama;
        nm.innerHTML = '<i aria-hidden="true"></i><span>' + esc(nama) + '</span>';
        grup.appendChild(nm);
      }
      var k = document.createElement('a');
      k.href = '#';
      k.className = 'sn-keluar';
      k.setAttribute('role', 'button');
      k.textContent = 'Keluar';
      if (nama) k.setAttribute('aria-label', 'Keluar (masuk sebagai ' + nama + ')');
      k.addEventListener('click', function (e) {
        e.preventDefault();
        konfirmasiKeluar(nama, function () { k.textContent = 'Keluar…'; keluar(); });
      });
      k.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); k.click(); } });
      grup.appendChild(k);
      nav.appendChild(grup);
    }
    // Belum login: satu menu tarik-turun "Halaman Khusus" berisi semua halaman member (meminta login).
    var isi = masuk ? [] : LINKS;
    if (isi.length) {
      gaya();
      var diSini = isi.some(function (L) { return sini === jalur(akar + L.path); });
      tombol = document.createElement('a');
      tombol.href = '#';
      tombol.className = 'sn-dd';
      tombol.setAttribute('role', 'button');
      tombol.setAttribute('aria-haspopup', 'menu');
      tombol.setAttribute('aria-expanded', 'false');
      tombol.setAttribute('aria-controls', 'sn-menu');
      tombol.setAttribute('data-sn-mbr', '');
      if (diSini) tombol.setAttribute('aria-current', 'page');
      tombol.innerHTML = '<span class="sn-l">' + JUDUL.l + '</span><span class="sn-s">' + JUDUL.s + '</span><span class="sn-panah" aria-hidden="true"></span>';
      if (akhir) nav.insertBefore(tombol, akhir); else nav.appendChild(tombol);

      menu = document.createElement('div');
      menu.className = 'sn-menu';
      menu.id = 'sn-menu';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', JUDUL.l);
      menu.hidden = true;
      menu.innerHTML = isi.map(function (L) {
        var cur = sini === jalur(akar + L.path) ? ' aria-current="page"' : '';
        return '<a role="menuitem" href="' + akar + L.path + '"' + cur + '>' + L.l.replace(/^Versi /, '') + '</a>';
      }).join('');
      document.body.appendChild(menu);

      tombol.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (menu.hidden) buka(); else tutup(false);
      });
      tombol.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
          e.preventDefault(); buka();
          var a = menu.querySelector('a'); if (a) a.focus();
        }
      });
      menu.addEventListener('keydown', function (e) {
        var item = Array.prototype.slice.call(menu.querySelectorAll('a'));
        var i = item.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); item[(i + 1) % item.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); item[(i - 1 + item.length) % item.length].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); tutup(true); }
        else if (e.key === 'Tab') { tutup(false); }
      });
    }

    var banyak = Array.prototype.filter.call(nav.querySelectorAll('a'), function (a) { return a.style.display !== 'none'; }).length > 3;
    nav.classList.toggle('sn-penuh', banyak);
    if (banyak && !document.getElementById('sn-penuh-css')) {
      var st = document.createElement('style');
      st.id = 'sn-penuh-css';
      st.textContent = '@media(max-width:480px){.sitenav .sn-in.sn-penuh{gap:0}.sitenav .sn-in.sn-penuh a{padding:0 7px;font-size:14px}.sitenav .sn-in.sn-penuh a.sn-home{margin-right:2px}}';
      document.head.appendChild(st);
    }
    var cur = nav.querySelector('[aria-current="page"]');
    if (cur && cur.style.display !== 'none' && nav.scrollWidth > nav.clientWidth) {
      var x = cur.offsetLeft - nav.offsetLeft;
      if (x + cur.offsetWidth > nav.clientWidth) nav.scrollLeft = x - 16;
    }
  }

  document.addEventListener('click', function (e) { if (menu && !menu.hidden && !menu.contains(e.target)) tutup(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutup(true); });
  var lebarLama = window.innerWidth <= 480;
  window.addEventListener('resize', function () {
    tutup(false);
    var k = window.innerWidth <= 480;
    if (k !== lebarLama) { lebarLama = k; pasang(); }
  });
  window.addEventListener('scroll', function () { if (menu && !menu.hidden) letak(); }, true);

  window.BPKNav = pasang;

  /* Pindah halaman lebih cepat lewat menu atas.
     - Chrome/Edge: Speculation Rules. Halaman umum disiapkan penuh (prerender) saat kursor diam di atas link
       atau saat link mulai ditekan; halaman member hanya diambil HTML-nya (prefetch), supaya pemeriksaan
       login & giliran perangkat (akses.js) tidak berjalan sebelum benar-benar dibuka.
     - Browser lain (Safari): HTML halaman tujuan diambil lebih dulu saat kursor/jari menyentuh link. */
  function percepat() {
    try {
      var dasar = new URL(akar, location.href).pathname;
      if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
        if (document.getElementById('sn-spek')) return;
        var s = document.createElement('script');
        s.type = 'speculationrules'; s.id = 'sn-spek';
        s.textContent = JSON.stringify({
          prerender: [{ where: { and: [{ href_matches: dasar + '*' }, { not: { href_matches: dasar + 'member/*' } }] }, eagerness: 'moderate' }],
          prefetch: [{ where: { href_matches: dasar + 'member/*' }, eagerness: 'moderate' }]
        });
        document.head.appendChild(s);
        return;
      }
      var sudah = {};
      var ambil = function (e) {
        var a = e.target && e.target.closest && e.target.closest('a[href]');
        if (!a || a.origin !== location.origin || a.pathname.indexOf(dasar) !== 0 || a.pathname === location.pathname) return;
        if (sudah[a.pathname]) return; sudah[a.pathname] = 1;
        var l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; document.head.appendChild(l);
      };
      document.addEventListener('pointerover', ambil, { passive: true });
      document.addEventListener('touchstart', ambil, { passive: true });
    } catch (e) {}
  }
  percepat();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasang); else pasang();
  window.addEventListener('storage', function (e) { if (/^bpk-member-/.test(e.key || '')) pasang(); });
})();
