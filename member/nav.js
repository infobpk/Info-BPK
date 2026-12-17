/* Menu atas situs untuk halaman member.
   - Belum login: menu tarik-turun "Halaman Khusus" berisi Versi Koordinator dan Versi Harian
     (membukanya akan meminta login).
   - Sudah login: halaman yang boleh dibuka akun itu tampil langsung sebagai menu sendiri
     (di layar HP, bila lebih dari satu, tetap dalam tarik-turun 'Khusus'),
     koordinator melihat "Versi Koordinator"; akses Harian dan admin melihat keduanya;
     Tim FKPP hanya untuk akun berakses FKPP (dan admin);
     Admin (Unggah Data) hanya untuk admin dan pengunggah harian.
   - Sudah login: tab Pewarta & Pengajar (umum) disembunyikan di semua halaman.
   - Sesudah masuk Tim FKPP: tab Versi Koordinator juga disembunyikan di semua halaman,
     sampai halaman member lain (Koordinator, Harian, Admin) dibuka atau keluar.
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

  function pasang() {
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
    // Halaman member yang boleh dibuka akun ini.
    // Akses Harian dan admin melihat Koordinator & Harian; koordinator hanya Versi Koordinator.
    // Tim FKPP hanya untuk akun berakses FKPP (dan admin); Admin untuk admin & pengunggah harian.
    var boleh = !masuk ? [] : LINKS.filter(function (L) {
      var ok = L.khusus ? (akses[L.hak] || akses.admin) : (akses[L.hak] || akses.admin || akses.harian);
      return ok || sini === jalur(akar + L.path);
    });
    // Ingat halaman member terakhir yang dibuka (hanya bila akun ini memang berhak).
    var modus = null;
    try {
      if (!masuk) localStorage.removeItem('bpk-member-hal');
      else {
        LINKS.forEach(function (L) {
          var ok = akses[L.hak] || akses.admin || (!L.khusus && akses.harian);
          if (ok && sini === jalur(akar + L.path) && localStorage.getItem('bpk-member-hal') !== L.hak) localStorage.setItem('bpk-member-hal', L.hak);
        });
        modus = localStorage.getItem('bpk-member-hal');
      }
    } catch (e) {}
    // Mode Tim FKPP: Versi Koordinator tidak ditampilkan.
    if (modus === 'fkpp') boleh = boleh.filter(function (L) { return L.hak !== 'koordinator' || sini === jalur(akar + L.path); });
    // Sudah login: tab Pewarta umum tidak ditampilkan di halaman mana pun.
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      if (jalur(a.getAttribute('href')) === jalur(akar + 'pewarta/')) a.style.display = masuk ? 'none' : '';
    });
    // Layar sempit dan lebih dari satu halaman member: tetap pakai tarik-turun supaya menu muat.
    var sempit = window.innerWidth <= 480;
    var langsung = masuk && !(sempit && boleh.length > 1);
    if (langsung) {
      // Sudah login: halaman yang boleh dibuka tampil langsung sebagai menu sendiri.
      boleh.forEach(function (L) {
        var tuju = jalur(akar + L.path);
        var a = document.createElement('a');
        a.href = akar + L.path;
        a.setAttribute('data-sn-mbr', '');
        if (sini === tuju) a.setAttribute('aria-current', 'page');
        a.innerHTML = '<span class="sn-l">' + L.l + '</span><span class="sn-s">' + L.s + '</span>';
        if (akhir) nav.insertBefore(a, akhir); else nav.appendChild(a);
      });
    }
    // Belum login: satu menu tarik-turun "Halaman Khusus" berisi semua halaman member (meminta login).
    // Sudah login di layar HP: tarik-turun berisi halaman yang boleh dibuka saja.
    var isi = langsung ? [] : masuk ? boleh : LINKS;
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
