/* Menu atas situs, sama di semua halaman.
   - Belum login (umum): Beranda, Kalender Kegiatan, Pewarta & Pengajar, dan tarik-turun "Halaman Khusus"
     (Koordinator, Harian, Tim FKPP, Admin; membukanya akan meminta login).
   - Sudah login, sesuai akses akun:
       Koordinator : Beranda, Kalender Kegiatan (umum), Pewarta (Koordinator)
       Harian      : Beranda, Pewarta (Koordinator), Kalender (Harian)
       Tim FKPP    : Beranda, Kalender Kegiatan (umum), Pewarta (Tim)
       Admin       : Beranda, Kalender (Harian), Pewarta (Tim), Koordinator, Unggah Data
     Semua akun: tombol "Keluar" di ujung kanan.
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
  var KAL_HARIAN = { path: 'member/harian/', l: 'Kalender (Harian)', s: 'Kalender' };
  var PEW_KOOR = { path: 'member/koordinator/', l: 'Pewarta (Koordinator)', s: 'Pewarta' };
  var PEW_TIM = { path: 'member/fkpp/', l: 'Pewarta (Tim)', s: 'Pewarta' };
  var KOORDINATOR = { path: 'member/koordinator/', l: 'Koordinator', s: 'Koordinator' };
  var UNGGAH = { path: 'member/admin/', l: 'Unggah Data', s: 'Unggah' };
  function susunMenu(akses) {
    if (akses.admin) return [KAL_HARIAN, PEW_TIM, KOORDINATOR, UNGGAH];
    if (akses.harian && akses.fkpp) return [PEW_TIM, KAL_HARIAN];
    if (akses.harian) return [PEW_KOOR, KAL_HARIAN];
    if (akses.fkpp) return [KAL_UMUM, PEW_TIM];
    return [KAL_UMUM, PEW_KOOR];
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
    Array.prototype.forEach.call(nav.querySelectorAll('a[data-sn-mbr]'), function (a) { a.remove(); });
    Array.prototype.forEach.call(nav.querySelectorAll('a:not(.sn-home)'), function (a) { a.style.display = masuk ? 'none' : ''; });
    if (masuk) {
      susunMenu(akses).forEach(function (L) {
        var a = document.createElement('a');
        a.href = akar + L.path;
        a.setAttribute('data-sn-mbr', '');
        if (sini === jalur(akar + L.path)) a.setAttribute('aria-current', 'page');
        a.innerHTML = '<span class="sn-l">' + L.l + '</span><span class="sn-s">' + L.s + '</span>';
        if (akhir) nav.insertBefore(a, akhir); else nav.appendChild(a);
      });
      if (!document.getElementById('sn-keluar-css')) {
        var gk = document.createElement('style');
        gk.id = 'sn-keluar-css';
        gk.textContent = 'html body .sitenav a.sn-keluar{margin-left:auto;position:sticky;right:0;background:#1d1012;color:#f1d27a;cursor:pointer}html body .sitenav a.sn-keluar:hover{background:#3a2427;color:#fff}';
        document.head.appendChild(gk);
      }
      var k = document.createElement('a');
      k.href = '#';
      k.className = 'sn-keluar';
      k.setAttribute('role', 'button');
      k.setAttribute('data-sn-mbr', '');
      k.textContent = 'Keluar';
      k.addEventListener('click', function (e) { e.preventDefault(); k.textContent = 'Keluar…'; keluar(); });
      k.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); k.click(); } });
      nav.appendChild(k);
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
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasang); else pasang();
  window.addEventListener('storage', function (e) { if (/^bpk-member-/.test(e.key || '')) pasang(); });
})();
