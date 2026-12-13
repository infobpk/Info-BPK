/* Menu atas situs: tambahkan link Versi Koordinator dan Versi Harian
   bila pengunjung sudah login sebagai member (dan punya aksesnya).
   Dipasang di semua halaman: <script src=".../member/nav.js" defer></script>
   Tidak menghubungi server: hanya membaca tanda login yang disimpan akses.js. */
(function () {
  'use strict';
  var me = document.currentScript;
  var akar = me ? me.src.replace(/member\/nav\.js(\?.*)?$/, '') : '/';
  var LINKS = [
    { path: 'member/koordinator/', l: 'Versi Koordinator', s: 'Koordinator', hak: 'koordinator' },
    { path: 'member/harian/', l: 'Versi Harian', s: 'Harian', hak: 'harian' }
  ];
  function baca(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function jalur(u) { try { return new URL(u, location.href).pathname.replace(/index\.html$/, ''); } catch (e) { return u; } }

  function pasang() {
    var nav = document.querySelector('.sitenav .sn-in');
    if (!nav) return;
    var akses = baca('bpk-member-akses');
    var login = !!baca('bpk-member-auth');
    var sini = jalur(location.href);
    var akhir = nav.querySelector('[data-sn-end]');
    LINKS.forEach(function (L) {
      var tuju = jalur(akar + L.path);
      // buang link lama ke halaman yang sama, lalu pasang ulang dengan urutan tetap
      Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
        if (jalur(a.getAttribute('href')) === tuju) a.remove();
      });
      var boleh = login && akses && (akses[L.hak] || akses.admin);
      if (!boleh && sini !== tuju) return;
      var a = document.createElement('a');
      a.href = akar + L.path;
      a.setAttribute('data-sn-mbr', '');
      if (sini === tuju) a.setAttribute('aria-current', 'page');
      a.innerHTML = '<span class="sn-l">' + L.l + '</span><span class="sn-s">' + L.s + '</span>';
      if (akhir) nav.insertBefore(a, akhir); else nav.appendChild(a);
    });
    var banyak = nav.querySelectorAll('a').length > 4;
    nav.classList.toggle('sn-penuh', banyak);
    if (banyak && !document.getElementById('sn-penuh-css')) {
      var st = document.createElement('style');
      st.id = 'sn-penuh-css';
      st.textContent = '@media(max-width:480px){.sitenav .sn-in.sn-penuh{gap:0}.sitenav .sn-in.sn-penuh a{padding:0 7px;font-size:14px}.sitenav .sn-in.sn-penuh a.sn-home{margin-right:2px}}';
      document.head.appendChild(st);
    }
    var cur = nav.querySelector('[aria-current="page"]');
    if (cur && nav.scrollWidth > nav.clientWidth) {
      var x = cur.offsetLeft - nav.offsetLeft;
      if (x + cur.offsetWidth > nav.clientWidth) nav.scrollLeft = x - 16;
    }
  }

  window.BPKNav = pasang;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasang); else pasang();
  window.addEventListener('storage', function (e) { if (/^bpk-member-/.test(e.key || '')) pasang(); });
})();
