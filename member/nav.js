/* Menu atas situs, sama di semua halaman.
   - Belum login (umum), sama di SEMUA halaman (juga halaman member yang meminta login): Beranda, Kalender Kegiatan,
     Pewarta & Pengajar, Struktur (struktur/, tanpa password), dan di ujung kanan tombol Masuk:
     panel berisi ID dan kata sandi (31 Des 2026). Setelah berhasil masuk, SEMUA akun ke Beranda (22 Des 2026).
     Akses Kalender (Kordek/Seksi): tanpa akses halaman khusus, hanya punya wajib_hadir.
   - Sudah login: tautan ke kalender/ dan pewarta/ di isi halaman (mis. Beranda, termasuk ?tgl=) dibuka di versi sesuai akses
     (versiAkses), sama dengan menu atas.
   - Sudah login, sesuai akses akun:
       Koordinator : Beranda, Kalender Kegiatan (umum), Pewarta & Pengajar
       Harian      : Beranda, Kalender Kegiatan, Pewarta & Pengajar
       Tim FKPP    : Beranda, Kalender Kegiatan (umum), Tim FKPP
       Kalender    : Beranda, Kalender Kegiatan (umum), Pewarta & Pengajar (umum)
       Admin       : Beranda, Kalender Kegiatan, Tim FKPP, Struktur, Layanan (berisi Laporan dll.; 31 Des 2026), ADM (halaman Unggah Data)
     Tab "Laporan" (pilih-laporan/, 27 Des 2026): hanya setelah login, untuk Koordinator PD, Seksi, ADM laporan, dan admin (hakLaporan).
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
  var LINKS = [
    { path: 'member/koordinator/', l: 'Versi Koordinator', s: 'Koordinator', hak: 'koordinator' },
    { path: 'member/harian/', l: 'Versi Harian', s: 'Harian', hak: 'harian' },
    { path: 'member/fkpp/', l: 'Tim FKPP', s: 'FKPP', hak: 'fkpp', khusus: true },
    { path: 'member/admin/', l: 'Admin', s: 'Admin', hak: 'unggah', khusus: true }
  ];
  function baca(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function jalur(u) { try { return new URL(u, location.href).pathname.replace(/index\.html$/, ''); } catch (e) { return u; } }

  // --- Tombol Masuk di ujung kanan menu (belum login) ---
  // Memakai pustaka Supabase yang sama dengan akses.js (dimuat hanya saat dibutuhkan) dan menyimpan login di
  // kunci yang sama ('bpk-member-auth'), jadi halaman member yang dibuka sesudahnya langsung mengenali login ini.
  var PUSTAKA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
  var PUSTAKA_SRI = 'sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7';
  var muatPustaka = null;
  function pustaka() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
    if (muatPustaka) return muatPustaka;
    muatPustaka = new Promise(function (ok, gagal) {
      var sc = document.createElement('script');
      sc.src = PUSTAKA; sc.integrity = PUSTAKA_SRI; sc.crossOrigin = 'anonymous'; sc.async = true;
      sc.onload = function () { window.supabase && window.supabase.createClient ? ok(window.supabase) : gagal(new Error('muat')); };
      sc.onerror = function () { muatPustaka = null; sc.remove(); gagal(new Error('muat')); };
      document.head.appendChild(sc);
    });
    return muatPustaka;
  }
  function keEmail(isi) {
    isi = String(isi || '').trim();
    var pola = (window.BPK_SUPABASE || {}).ID_EMAIL || '';
    if (isi.indexOf('@') >= 0 || !pola) return isi;
    return pola.replace('{id}', isi.toLowerCase());
  }
  function gayaLogin() {
    if (document.getElementById('sn-login-css')) return;
    var st = document.createElement('style');
    st.id = 'sn-login-css';
    st.textContent =
      'html body .sitenav .sn-login{flex:none;display:flex;align-items:center;margin-left:auto;padding-left:8px;position:sticky;right:0;background:#1d1012;min-height:44px}' +
      'html body .sitenav .sn-login button{height:38px;padding:0 18px;border:0;border-radius:9px;background:#c9a227;color:#1d1012;font:700 15px/1 "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}' +
      'html body .sitenav .sn-login button:hover{background:#e0b93a}html body .sitenav .sn-login button:focus-visible{outline:3px solid #fff;outline-offset:1px}' +
      '#sn-panel{position:fixed;z-index:1000;width:min(340px,calc(100vw - 16px));box-sizing:border-box;margin:0;padding:18px;background:#fff;color:#1d1012;color-scheme:light;border:1px solid #eadfe0;border-top:5px solid #c9a227;border-radius:14px;box-shadow:0 14px 36px rgba(0,0,0,.3);font:16px/1.45 "Plus Jakarta Sans",system-ui,sans-serif}' +
      '#sn-panel[hidden],#sn-panel [hidden]{display:none}' +
      '#sn-panel h2{margin:0 0 10px;font-size:19px;font-weight:800;line-height:1.2}' +
      '#sn-panel label{display:block;font-size:14px;font-weight:700;margin:0 0 12px}' +
      // 16px: di bawah itu Safari iPhone memperbesar halaman saat kotak disentuh.
      '#sn-panel input:not([type=checkbox]){display:block;width:100%;box-sizing:border-box;height:46px;margin-top:4px;padding:0 12px;border:2px solid #c9a227;border-radius:10px;background:#fff8e1;color:#1d1012;font:600 16px/1.2 "Plus Jakarta Sans",system-ui,sans-serif}' +
      '#sn-panel input:focus{outline:none;background:#fff;box-shadow:0 0 0 3px rgba(224,185,58,.55)}#sn-panel input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#b3121f}#sn-panel input[type=checkbox]:focus{outline:2px solid #c9a227;outline-offset:2px}' +
      '#sn-panel label.lp{display:flex;align-items:center;gap:8px;font-weight:500;color:#6d5a5c;margin:-4px 0 12px;min-height:28px}' +
      '#sn-panel .pj{color:#8a0f19;font-size:14px;font-weight:600;margin:0 0 10px}' +
      '#sn-panel .ps{color:#6d5a5c;font-size:14px;margin:12px 0 0}#sn-panel .ps a{display:inline-block;padding:4px 0;color:#b3121f;font-weight:700}' +
      '#sn-panel button{width:100%;height:46px;border:0;border-radius:10px;background:#b3121f;color:#fff;font:700 16px/1 "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}#sn-panel button:disabled{opacity:.65;cursor:default}#sn-panel button:focus-visible{outline:3px solid #c9a227;outline-offset:2px}' +
      '@media(max-width:640px){html body .sitenav .sn-in.sn-ada-login .sn-l{display:none}html body .sitenav .sn-in.sn-ada-login .sn-s{display:inline}}' +
      '@media(max-width:480px){html body .sitenav:has(.sn-ada-login){padding-left:8px;padding-right:8px}html body .sitenav .sn-in.sn-ada-login{gap:0}' +
      'html body .sitenav .sn-in.sn-ada-login a{padding:0 6px}html body .sitenav .sn-in.sn-ada-login a.sn-home{padding-left:4px;margin-right:0}' +
      'html body .sitenav .sn-login{padding-left:4px}html body .sitenav .sn-login button{padding:0 10px;font-size:14px}}' +
      '@media(max-width:370px){html body .sitenav .sn-in.sn-ada-login a{padding:0 4px;font-size:13px}html body .sitenav .sn-login button{padding:0 8px;font-size:13px}}' +
      '@media print{#sn-panel{display:none}}';
    document.head.appendChild(st);
  }
  // Tombol "Masuk" di ujung kanan menu (31 Des 2026, menggantikan kotak ID); diklik = panel ID & kata sandi.
  function pasangLogin(nav) {
    gayaLogin();
    var w = document.createElement('span');
    w.className = 'sn-login';
    w.innerHTML = '<button type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="sn-panel">Masuk</button>';
    nav.appendChild(w);
    var buka = w.firstChild;
    var f = document.createElement('form');
    f.id = 'sn-panel'; f.hidden = true; f.noValidate = true;
    f.setAttribute('role', 'dialog');
    f.setAttribute('aria-labelledby', 'sn-panel-j');
    f.innerHTML =
      '<h2 id="sn-panel-j">Masuk</h2>' +
      '<label>ID<input name="username" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next"></label>' +
      '<label>Kata sandi<input name="password" type="password" autocomplete="current-password" enterkeyhint="go"></label>' +
      '<label class="lp"><input type="checkbox"> Tampilkan kata sandi</label>' +
      '<p class="pj" role="alert" hidden></p>' +
      '<button type="submit">Masuk</button>' +
      '<p class="ps">Lupa kata sandi atau belum punya akun? <a href="' + akar + 'pewarta/#hubungi">Hubungi Kami</a></p>';
    document.body.appendChild(f);
    var id = f.elements[0], pw = f.elements[1], lihat = f.elements[2], tb = f.querySelector('button'), pesan = f.querySelector('.pj');
    var tunjuk = function (t) { pesan.textContent = t || ''; pesan.hidden = !t; };
    var letak = function () {
      var r = buka.getBoundingClientRect(), lebar = f.offsetWidth;
      f.style.top = (r.bottom + 8) + 'px';
      f.style.left = Math.max(8, Math.min(r.right, document.documentElement.clientWidth - 8) - lebar) + 'px';
    };
    var tampil = function (ya, fokus) {
      f.hidden = !ya; buka.setAttribute('aria-expanded', ya ? 'true' : 'false');
      if (ya) { letak(); pustaka().catch(function () {}); (id.value ? pw : id).focus(); }   // siapkan pustaka lebih awal
      else if (fokus) buka.focus();
    };
    buka.addEventListener('click', function () { tampil(f.hidden); });
    document.addEventListener('pointerdown', function (e) { if (!f.hidden && !f.contains(e.target) && !w.contains(e.target)) tampil(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !f.hidden) tampil(false, true); });
    f.querySelector('.ps a').addEventListener('click', function () { tampil(false); });
    lihat.addEventListener('change', function () { pw.type = lihat.checked ? 'text' : 'password'; });
    id.addEventListener('keydown', function (e) { if (e.key === 'Enter' && id.value.trim() && !pw.value) { e.preventDefault(); pw.focus(); } });
    f.addEventListener('input', function () { tunjuk(''); });
    window.addEventListener('resize', function () { if (!f.hidden) letak(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!id.value.trim()) { id.focus(); tunjuk('Isi ID.'); return; }
      if (!pw.value) { pw.focus(); tunjuk('Isi kata sandi.'); return; }
      var C = window.BPK_SUPABASE || {};
      if (!C.SUPABASE_URL || !C.SUPABASE_KEY) { tunjuk('Login belum diatur.'); return; }
      tb.disabled = true; tb.textContent = 'Memeriksa…'; f.classList.add('sn-sibuk'); tunjuk('');
      var sb, user;
      var gagal = function (t) {
        tb.disabled = false; tb.textContent = 'Masuk'; f.classList.remove('sn-sibuk');
        tunjuk(t); pw.select && pw.select(); pw.focus();
      };
      pustaka().then(function (lib) {
        sb = lib.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: false, storageKey: 'bpk-member-auth' } });
        return sb.auth.signInWithPassword({ email: keEmail(id.value), password: pw.value });
      }).then(function (r) {
        if (r.error) throw r.error;
        user = r.data.user;
        try { localStorage.setItem('bpk-email', id.value.trim()); } catch (x) {}
        return Promise.all([sb.from('member').select('*').eq('user_id', user.id).maybeSingle(), sb.from('hasil_akses').select('formulir,unduh').eq('user_id', user.id)]);
      }).then(function (d) {
        var r = d[0], H = {};
        if (r.error) throw r.error;
        (d[1].data || []).forEach(function (x) { H[x.formulir] = x.unduh ? 2 : 1; });   // izin membaca hasil (ADM > Atur akses)
        var m = r.data || {};
        var a = { nama: (m.nama ? String(m.nama).trim() : '') || id.value.trim(),
          koordinator: !!(m.koordinator || m.harian || m.unggah_harian || m.fkpp || m.fkpp_tulis), harian: !!(m.harian || m.unggah_harian),
          fkpp: !!(m.fkpp || m.fkpp_tulis), admin: !!m.admin, unggah: !!(m.admin || m.unggah_harian),
          laporan: !!(m.laporan || m.admin), wajib: Array.isArray(m.wajib_hadir) ? m.wajib_hadir : [], hasil: H };
        if (!a.koordinator && !a.admin && !a.laporan && !a.wajib.length && !Object.keys(H).length) {
          return sb.auth.signOut({ scope: 'local' }).then(function () { gagal('ID ini belum punya akses ke halaman khusus. Hubungi admin BPK.'); });
        }
        try { localStorage.setItem('bpk-member-akses', JSON.stringify(a)); } catch (x) {}
        tb.textContent = 'Membuka…';
        // Sesudah login semua akun ke Beranda (permintaan pengguna 22 Des 2026).
        var tuju = akar;
        if (jalur(location.href) === jalur(tuju)) location.reload(); else location.href = tuju;
      }).catch(function (err) {
        var m = String((err && (err.message || err.error_description)) || '');
        if (/invalid login credentials/i.test(m)) gagal('ID atau kata sandi salah.');
        else if (/muat|failed to fetch|network|load failed/i.test(m)) gagal('Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.');
        else gagal('Gagal masuk: ' + (m || 'coba lagi.'));
      });
    });
  }
  var KAL_UMUM = { path: 'kalender/', l: 'Kalender Kegiatan', s: 'Kalender' };
  var KAL_HARIAN = { path: 'member/harian/', l: 'Kalender Kegiatan', s: 'Kalender' };
  var PEW_KOOR = { path: 'member/koordinator/', l: 'Pewarta & Pengajar', s: 'Pewarta' };
  var PEW_TIM = { path: 'member/fkpp/', l: 'Tim FKPP', s: 'Tim FKPP' };
  var UNGGAH = { path: 'member/admin/', l: 'ADM', s: 'ADM' };
  // Struktur: semua akun memakai versi umum (struktur/). Isinya sama dengan member/struktur/ (nomor WA tidak ditampilkan
  // sejak 19 Des 2026), tapi data sudah ada di halaman dan bisa di-prerender, jadi pindah halaman tanpa jeda.
  var LAPORAN = { path: 'pilih-laporan/', l: 'Laporan', s: 'Laporan' };
  var STRUKTUR = { path: 'struktur/', l: 'Struktur', s: 'Struktur' };
  // Belum login: menu umum yang sama di semua halaman (termasuk halaman member yang sedang meminta login).
  var UMUM = [KAL_UMUM, { path: 'pewarta/', l: 'Pewarta & Pengajar', s: 'Pewarta' }, STRUKTUR];
  // Laporan apa saja yang boleh dibuka akun ini. Hanya untuk tampilan menu; penjaga sebenarnya aturan akses di Supabase.
  // LAPORAN_UJI = true: tab hanya untuk admin selama masih dikembangkan (27 Des 2026). Ubah ke false untuk membuka sesuai akses.
  var LAPORAN_UJI = true;
  function hakLaporan(akses) {
    var w = (akses && akses.wajib) || [], adm = !!(akses && akses.admin);
    if (LAPORAN_UJI && !adm) return { pdpkk: false, seksi: false, adm: false };
    return { pdpkk: adm || w.indexOf('KOORDINATOR') >= 0, seksi: adm || w.indexOf('SEKSI') >= 0, adm: adm || !!(akses && akses.laporan) };
  }
  window.BPKHakLaporan = function () { var a = baca('bpk-member-akses'); return a && baca('bpk-member-auth') ? hakLaporan(a) : null; };
  // Tab Layanan (layanan/): LAYANAN_UJI = true: hanya admin (31 Des 2026, permintaan pengguna). Untuk admin, tab ini menggantikan tab Laporan; ADM tetap tab sendiri.
  var LAYANAN_UJI = true;
  var LAYANAN = { path: 'layanan/', l: 'Layanan', s: 'Layanan' };
  function hakLayanan(akses) {
    if (!akses || (LAYANAN_UJI && !akses.admin)) return null;
    var h = hakLaporan(akses), w = akses.wajib || [], H = akses.hasil || {}, adm = !!akses.admin;
    return { admin: adm, koordinator: adm || w.indexOf('KOORDINATOR') >= 0, pdpkk: h.pdpkk, seksi: h.seksi, hasil: { evaluasi_shdr: adm || !!H.evaluasi_shdr, laporan_pd: h.adm || !!H.laporan_pd, laporan_seksi: adm || !!H.laporan_seksi }, presensi: adm };
  }
  window.BPKHakLayanan = function () { return baca('bpk-member-auth') ? hakLayanan(baca('bpk-member-akses')) : null; };
  function susunMenu(akses) {
    var m = menuDasar(akses), h = hakLaporan(akses);
    if (hakLayanan(akses)) { m = m.filter(function (L) { return L !== UNGGAH; }).concat(LAYANAN); return akses.admin ? m.concat(UNGGAH) : m; }
    if (!h.pdpkk && !h.seksi && !h.adm) return m;
    m = m.slice();
    m.push(LAPORAN);
    return m;
  }
  function menuDasar(akses) {
    if (akses.admin) return [KAL_HARIAN, PEW_TIM, STRUKTUR, UNGGAH];   // tab Pewarta & Pengajar disembunyikan, cukup Tim FKPP (31 Des 2026, permintaan pengguna)
    if (akses.harian && akses.fkpp) return [KAL_HARIAN, PEW_TIM, STRUKTUR];   // urutan sama untuk semua akun (31 Des 2026)
    if (akses.harian) return [KAL_HARIAN, PEW_KOOR, STRUKTUR];
    if (akses.fkpp) return [KAL_UMUM, PEW_TIM, STRUKTUR];
    if (!akses.koordinator) return UMUM;   // Kordek/Seksi: halaman umum saja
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
        if (sini === jalur(akar + L.path) || (L.s === 'Kalender' && sini === jalur(akar + 'kalender/pdpkk/')) || (L === LAYANAN && sini === jalur(akar + 'pilih-laporan/'))) a.setAttribute('aria-current', 'page');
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
    // Belum login: tombol Masuk di ujung kanan (dipakai ulang kalau sudah ada, supaya isian tidak hilang).
    var lama = nav.querySelector('.sn-login');
    if (masuk) { if (lama) lama.remove(); var pn = document.getElementById('sn-panel'); if (pn) pn.remove(); }
    else if (lama) nav.appendChild(lama); else pasangLogin(nav);
    nav.classList.toggle('sn-ada-login', !masuk);

    var banyak = Array.prototype.filter.call(nav.querySelectorAll('a'), function (a) { return a.style.display !== 'none'; }).length > 3;
    nav.classList.toggle('sn-penuh', banyak);
    if (banyak && !document.getElementById('sn-penuh-css')) {
      var st = document.createElement('style');
      st.id = 'sn-penuh-css';
      st.textContent = '@media(max-width:480px){.sitenav .sn-in.sn-penuh{gap:0}.sitenav .sn-in.sn-penuh a{padding:0 7px;font-size:14px}.sitenav .sn-in.sn-penuh a.sn-home{margin-right:2px}}';
      document.head.appendChild(st);
    }
    if (masuk) alihkanSemua();
    pasangAkun(masuk ? akses : null);
    var cur = nav.querySelector('[aria-current="page"]');
    if (cur && cur.style.display !== 'none' && nav.scrollWidth > nav.clientWidth) {
      var x = cur.offsetLeft - nav.offsetLeft;
      if (x + cur.offsetWidth > nav.clientWidth) nav.scrollLeft = x - 16;
    }
  }

  // --- Menu akun di kiri bawah Beranda dan Kalender Kegiatan umum (sudah login): Ganti kata sandi & Keluar ---
  // Halaman member/* punya menu yang sama dari akses.js. Akun Kordek/Seksi hanya memakai halaman umum, jadi butuh menu ini di sini.
  function pasangAkun(akses) {
    var lama = document.getElementById('bpk-akun');
    var sini = jalur(location.href);
    if (!akses || (sini !== jalur(akar + 'kalender/') && sini !== jalur(akar + 'kalender/pdpkk/') && sini !== jalur(akar))) { if (lama) lama.remove(); return; }
    if (lama) return;
    if (!document.getElementById('bpk-akun-css')) {
      var st = document.createElement('style');
      st.id = 'bpk-akun-css';
      st.textContent =
        '#bpk-akun{position:fixed;left:12px;bottom:12px;z-index:900;font:600 14px/1.2 "Plus Jakarta Sans",system-ui,sans-serif}' +
        '#bpk-akun>button{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid #c9a227;background:#1d1012;color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);font:inherit;max-width:min(290px,calc(100vw - 24px))}' +
        '#bpk-akun>button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
        '#bpk-akun>button i{width:9px;height:9px;border-radius:50%;background:#3ecf6e;flex:none}' +
        '#bpk-akun .bm{position:absolute;left:0;bottom:48px;width:240px;background:#fff;color:#1d1012;border:1px solid #eadfe0;border-radius:12px;padding:6px;box-shadow:0 10px 30px rgba(0,0,0,.2)}' +
        '#bpk-akun .bm[hidden]{display:none}#bpk-akun .bm small{display:block;padding:6px 12px 8px;color:#6d5a5c;font-weight:500;overflow-wrap:anywhere}' +
        '#bpk-akun .bm button{display:block;width:100%;text-align:left;padding:10px 12px;border:0;background:none;color:inherit;font:inherit;font-weight:500;border-radius:8px;cursor:pointer}' +
        '#bpk-akun .bm button:hover{background:#fbf3f3}#bpk-akun button:focus-visible{outline:3px solid #c9a227;outline-offset:2px}' +
        '#bpk-sandi{width:min(400px,calc(100vw - 32px));box-sizing:border-box;border:1px solid #eadfe0;border-top:6px solid #c9a227;border-radius:18px;padding:22px;background:#fff;color:#1d1012;color-scheme:light;font:16px/1.5 "Plus Jakarta Sans",system-ui,sans-serif}' +
        '#bpk-sandi::backdrop{background:rgba(29,16,18,.55)}#bpk-sandi h2{margin:0 0 4px;font-size:21px}#bpk-sandi p{margin:0 0 6px;color:#6d5a5c;font-size:15px}' +
        '#bpk-sandi label{display:block;font-size:14px;font-weight:600;margin:12px 0 4px}#bpk-sandi input[type=password],#bpk-sandi input[type=text]{width:100%;box-sizing:border-box;font:inherit;padding:11px 12px;border:1px solid #d9c9cb;border-radius:10px;background:#fff;color:inherit}' +
        '#bpk-sandi input:focus{outline:3px solid #c9a227;outline-offset:1px}#bpk-sandi label.gt{display:flex;gap:8px;align-items:center;font-weight:500;color:#6d5a5c}#bpk-sandi label.gt input{width:18px;height:18px;margin:0;accent-color:#b3121f}' +
        '#bpk-sandi button{font:inherit;font-weight:700;width:100%;min-height:46px;margin-top:12px;border-radius:10px;border:0;background:#b3121f;color:#fff;cursor:pointer}#bpk-sandi button:disabled{opacity:.6}' +
        '#bpk-sandi button.gs{background:none;color:inherit;border:1px solid #d9c9cb;font-weight:600}#bpk-sandi .ge{color:#b3121f;font-size:14px;min-height:20px;margin-top:8px}' +
        '@media(min-width:821px){html body .wrap>.side{padding-bottom:64px}}' +   // saringan paling bawah tidak tertutup menu akun
        '@media print{#bpk-akun{display:none}}';
      document.head.appendChild(st);
    }
    var nama = namaAkun(akses) || 'Akun saya';
    var bar = document.createElement('div');
    bar.id = 'bpk-akun';
    bar.innerHTML = '<button type="button" aria-expanded="false" aria-controls="bpk-akun-m"><i aria-hidden="true"></i><span>' + esc(nama) + '</span></button>' +
      '<div class="bm" id="bpk-akun-m" hidden><small>Masuk sebagai ' + esc(nama) + '</small>' +
      '<button type="button" data-a="sandi">Ganti kata sandi</button><button type="button" data-a="keluar">Keluar</button></div>';
    document.body.appendChild(bar);
    var tb = bar.querySelector('button'), m = bar.querySelector('.bm');
    var buka = function (v) { m.hidden = !v; tb.setAttribute('aria-expanded', String(v)); };
    tb.addEventListener('click', function () { buka(m.hidden); });
    document.addEventListener('click', function (e) { if (!bar.contains(e.target)) buka(false); });
    bar.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) { buka(false); tb.focus(); } });
    m.addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-a');
      if (!a) return;
      buka(false);
      if (a === 'sandi') gantiSandi(); else konfirmasiKeluar(nama, keluar);
    });
  }
  function gantiSandi() {
    var d = document.getElementById('bpk-sandi');
    if (d) d.remove();
    d = document.createElement('dialog');
    d.id = 'bpk-sandi';
    d.setAttribute('aria-labelledby', 'bpk-sandi-j');
    d.innerHTML = '<h2 id="bpk-sandi-j">Ganti kata sandi</h2><p>Buat kata sandi baru (minimal 6 karakter).</p><form novalidate>' +
      '<label for="bpk-sn1">Kata sandi baru</label><input id="bpk-sn1" type="password" autocomplete="new-password">' +
      '<label for="bpk-sn2">Ulangi kata sandi baru</label><input id="bpk-sn2" type="password" autocomplete="new-password">' +
      '<label class="gt"><input type="checkbox"> Tampilkan kata sandi</label>' +
      '<button type="submit">Simpan kata sandi</button><button type="button" class="gs">Batal</button><div class="ge" role="alert"></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form'), a = f.elements[0], b = f.elements[1], lihat = f.elements[2], s = f.elements[3], g = d.querySelector('.ge');
    lihat.addEventListener('change', function () { a.type = b.type = lihat.checked ? 'text' : 'password'; });
    f.elements[4].addEventListener('click', function () { d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (a.value.length < 6) { g.textContent = 'Kata sandi minimal 6 karakter.'; a.focus(); return; }
      if (a.value !== b.value) { g.textContent = 'Kedua kata sandi tidak sama.'; b.focus(); return; }
      var C = window.BPK_SUPABASE || {}, sb;
      s.disabled = true; s.textContent = 'Menyimpan…'; g.textContent = '';
      pustaka().then(function (lib) {
        sb = lib.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: false, storageKey: 'bpk-member-auth' } });
        return sb.auth.getSession();   // token yang kedaluwarsa diperbarui di sini
      }).then(function (r) {
        if (r.error || !r.data || !r.data.session) throw new Error('sesi habis');
        return sb.auth.updateUser({ password: a.value });
      }).then(function (r) {
        if (r.error) throw r.error;
        d.innerHTML = '<h2 id="bpk-sandi-j">Kata sandi berhasil diganti</h2><p>Pakai kata sandi baru ini saat login berikutnya.</p><button type="button">Lanjutkan</button>';
        d.querySelector('button').addEventListener('click', function () { d.close(); });
        d.querySelector('button').focus();
      }).catch(function (err) {
        var t = String((err && err.message) || '');
        s.disabled = false; s.textContent = 'Simpan kata sandi';
        g.textContent = /sesi habis|session|refresh token|jwt/i.test(t) ? 'Login Anda sudah berakhir. Tekan Keluar, lalu masuk lagi.' :
          /same.*password|different from the old/i.test(t) ? 'Kata sandi baru harus berbeda dari yang lama.' :
          /at least|weak/i.test(t) ? 'Kata sandi terlalu pendek atau terlalu mudah ditebak.' :
          /muat|failed to fetch|network|load failed/i.test(t) ? 'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.' : 'Gagal menyimpan: ' + (t || 'coba lagi.');
      });
    });
    d.showModal();
    a.focus();
  }

  var lebarLama = window.innerWidth <= 480;
  window.addEventListener('resize', function () {
    var k = window.innerWidth <= 480;
    if (k !== lebarLama) { lebarLama = k; pasang(); }
  });

  // Sudah login: tautan ke Kalender / Pewarta umum di isi halaman dibuka di versi sesuai akses akun (sama dengan menu atas).
  function versiAkses(href) {
    var akses = baca('bpk-member-akses');
    if (!akses || !baca('bpk-member-auth')) return null;
    var u; try { u = new URL(href, location.href); } catch (e) { return null; }
    if (u.origin !== location.origin) return null;
    var p = jalur(u.href), m = susunMenu(akses), cari = function (f) { for (var i = 0; i < m.length; i++) if (f(m[i])) return m[i].path; return null; };
    var tuju = null;
    if (p === jalur(akar + 'kalender/')) tuju = cari(function (L) { return L === KAL_HARIAN || L === KAL_UMUM; });
    else if (p === jalur(akar + 'pewarta/')) tuju = cari(function (L) { return L.path === 'member/koordinator/'; }) || cari(function (L) { return L === PEW_TIM; });
    if (u.hash === '#hubungi' && tuju === PEW_TIM.path) return null;   // Tim FKPP tidak punya halaman Hubungi Kami
    if (!tuju || jalur(akar + tuju) === p) return null;
    return akar + tuju + u.search + u.hash;
  }
  function alihkan(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || a.closest('.sitenav')) return;
    var baru = versiAkses(a.getAttribute('href'));
    if (baru) a.setAttribute('href', baru);
  }
  ['pointerdown', 'click', 'auxclick', 'contextmenu', 'keydown'].forEach(function (t) { document.addEventListener(t, alihkan, true); });
  function alihkanSemua() {
    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (a) {
      if (a.closest('.sitenav')) return;
      var baru = versiAkses(a.getAttribute('href'));
      if (baru) a.setAttribute('href', baru);
    });
  }

  // Semua kotak cari di situs (input type=search di luar menu atas) memakai gaya yang sama dengan kotak ID login:
  // latar krem terang + garis emas, supaya jelas terlihat. Ukuran, sudut dan ikon tiap halaman tidak diubah.
  (function gayaCari() {
    if (document.getElementById('sn-cari-css')) return;
    var st = document.createElement('style');
    st.id = 'sn-cari-css';
    st.textContent =
      'html body input[type=search]:not(.sitenav *){background-color:#fff8e1!important;border:2px solid #c9a227!important;color:#1d1012!important;' +
      'box-shadow:0 0 0 3px rgba(201,162,39,.18)!important;color-scheme:light}' +
      'html body input[type=search]:not(.sitenav *):hover{background-color:#fff!important}' +
      'html body input[type=search]:not(.sitenav *)::placeholder{color:#8a6d55!important;opacity:1}' +
      'html body input[type=search]:not(.sitenav *):focus{outline:none!important;background-color:#fff!important;border-color:#e0b93a!important;' +
      'box-shadow:0 0 0 3px rgba(224,185,58,.55)!important}';
    (document.head || document.documentElement).appendChild(st);
  })();

  // Kontak di bagian bawah semua halaman yang punya menu (31 Des 2026). Nomor WA hanya ada di Hubungi Kami (pewarta/#hubungi).
  function pasangKontak() {
    if (document.getElementById('bpk-kontak') || sini() === jalur(akar + 'member/admin/') || sini() === jalur(akar + 'member/harian/')) return;   // Versi Harian: tanpa kontak (permintaan pengguna)
    var st = document.createElement('style');
    st.textContent = '#bpk-kontak{flex:none;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:0 18px;padding:4px 16px 14px;font:500 15px/1.4 "Plus Jakarta Sans",system-ui,sans-serif;clear:both}' +
      '#bpk-kontak a{display:inline-flex;align-items:center;min-height:40px;color:light-dark(#b3121f,#ff8a91);font-weight:700;text-decoration:underline;text-underline-offset:3px}#bpk-kontak a:focus-visible{outline:3px solid #c9a227;outline-offset:2px}@media print{#bpk-kontak{display:none}}';
    document.head.appendChild(st);
    var d = document.createElement('div');
    d.id = 'bpk-kontak';
    d.innerHTML = '<a href="' + akar + 'pewarta/#hubungi">Hubungi Kami</a><a href="mailto:info.bpkpkk.kaj@gmail.com">info.bpkpkk.kaj@gmail.com</a>';
    document.body.appendChild(d);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasangKontak); else pasangKontak();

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
