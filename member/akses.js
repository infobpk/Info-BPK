/* Area Member BPK PKK KAJ - login & cek akses (Supabase).
   Dipakai oleh member/koordinator, member/harian, member/fkpp, dan member/admin.
   Halaman memanggil BPKMember.mulai({ hal, judul, akar, siap }).
   Halaman hasil formulir menambah hasil: '<formulir>' (tabel hasil_akses, member/hasil-akses.sql): orang yang diberi izin lewat
   ADM > Atur akses ikut boleh masuk, dan siap() menerima izin = { lihat, unduh }. */
(function () {
  'use strict';
  var DIR_AKSES = ((document.currentScript && document.currentScript.src) || '').replace(/[^\/]*$/, '');
  var CFG = window.BPK_SUPABASE || {};
  var NAMA_HAL = {
    koordinator: 'Pewarta & Pengajar (Versi Koordinator)',
    harian: 'Kalender Kegiatan (Versi Harian)',
    fkpp: 'Tim FKPP',
    admin: 'Unggah Data Member',
    struktur: 'Struktur Pengurus'
  };
  var sb = null, opsi = {}, gate = null;

  // --- Login dengan ID ---
  var POLA_ID = CFG.ID_EMAIL || '';
  function keEmail(isi) {
    isi = String(isi || '').trim();
    if (isi.indexOf('@') >= 0 || !POLA_ID) return isi;
    return POLA_ID.replace('{id}', isi.toLowerCase());
  }
  function namaTampil(email) {
    if (!POLA_ID || !email) return email || '';
    var a = POLA_ID.split('{id}');
    var e = String(email).toLowerCase();
    if (a.length === 2 && e.indexOf(a[0].toLowerCase()) === 0 && e.slice(-a[1].length) === a[1].toLowerCase() && e.length > a[0].length + a[1].length)
      return email.slice(a[0].length, email.length - a[1].length);
    return email;
  }

  var css = '' +
    '#bpk-gate{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;' +
    'background:light-dark(#fbf3f3,#170c0d);color:light-dark(#1d1012,#f6eded);font:16px/1.5 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;color-scheme:light dark;overflow:auto}' +
    '#bpk-gate *{box-sizing:border-box}' +
    '#bpk-gate .gb{width:min(420px,100%);background:light-dark(#fff,#221315);border:1px solid light-dark(#eadfe0,#3a2427);border-top:6px solid #c9a227;border-radius:18px;padding:28px 26px 24px;box-shadow:0 10px 40px rgba(29,16,18,.14)}' +
    '#bpk-gate .gl{display:flex;align-items:center;gap:14px;margin-bottom:18px}' +
    '#bpk-gate .gl img{height:56px;width:auto;flex:none}' +
    '#bpk-gate .gk{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#a07d10;margin:0}' +
    '#bpk-gate h1{font-size:21px;line-height:1.2;margin:2px 0 0;font-weight:800}' +
    '#bpk-gate p{margin:0 0 14px;color:light-dark(#6d5a5c,#b9a5a7);font-size:15px}' +
    '#bpk-gate label{display:block;font-size:14px;font-weight:600;margin:12px 0 4px}' +
    '#bpk-gate input{width:100%;font:inherit;padding:11px 12px;border:1px solid light-dark(#d9c9cb,#4a3033);border-radius:10px;background:light-dark(#fff,#170c0d);color:inherit}' +
    '#bpk-gate input:focus{outline:3px solid #c9a227;outline-offset:1px;border-color:#c9a227}' +
    '#bpk-gate label.gt{display:flex;flex-direction:row;gap:8px;align-items:center;justify-content:flex-start;margin:10px 0 0;font-weight:500;font-size:14px;color:light-dark(#6d5a5c,#b9a5a7);text-align:left}' +
    '#bpk-gate label.gt input{width:18px;height:18px;min-height:0;margin:0;padding:0;flex:none;accent-color:#b3121f}' +
    '#bpk-gate button{font:inherit;cursor:pointer}' +
    '#bpk-gate .gp{width:100%;margin-top:18px;min-height:46px;border:0;border-radius:10px;background:#b3121f;color:#fff;font-weight:700}' +
    '#bpk-gate .gp:disabled{opacity:.6;cursor:default}' +
    '#bpk-gate .gs{width:100%;margin-top:10px;min-height:44px;border:1px solid light-dark(#d9c9cb,#4a3033);border-radius:10px;background:none;color:inherit;font-weight:600}' +
    '#bpk-gate .ge{color:light-dark(#b3121f,#ff8a93);font-size:14px;min-height:20px;margin-top:10px}' +
    '#bpk-gate .gn{font-size:13px;margin-top:16px;color:light-dark(#6d5a5c,#b9a5a7)}' +
    '#bpk-gate a{color:inherit}' +
    '#bpk-gate .spin{width:34px;height:34px;border:4px solid light-dark(#eadfe0,#3a2427);border-top-color:#c9a227;border-radius:50%;animation:bpkspin .8s linear infinite;margin:10px auto}' +
    '@keyframes bpkspin{to{transform:rotate(360deg)}}' +
    '#bpk-bar{position:fixed;left:12px;bottom:12px;z-index:2147482000;font:600 14px/1.2 "Plus Jakarta Sans",system-ui,sans-serif;color-scheme:light dark}' +
    '#bpk-bar>button{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid #c9a227;background:#1d1012;color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);font:inherit;max-width:min(320px,calc(100vw - 24px))}' +
    '#bpk-bar>button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#bpk-bar>button i{width:9px;height:9px;border-radius:50%;background:#3ecf6e;flex:none}' +
    '#bpk-bar .bm{position:absolute;left:0;bottom:48px;min-width:220px;background:light-dark(#fff,#221315);color:light-dark(#1d1012,#f6eded);border:1px solid light-dark(#eadfe0,#3a2427);border-radius:12px;padding:6px;box-shadow:0 10px 30px rgba(0,0,0,.2)}' +
    '#bpk-bar .bm[hidden]{display:none}' +
    '#bpk-bar .bm a,#bpk-bar .bm button{display:block;width:100%;text-align:left;padding:10px 12px;border:0;background:none;color:inherit;font:inherit;font-weight:500;border-radius:8px;text-decoration:none;cursor:pointer}' +
    '#bpk-bar .bm a:hover,#bpk-bar .bm button:hover{background:light-dark(#fbf3f3,#2c1a1c)}' +
    '#bpk-bar .bm small{display:block;padding:6px 12px 8px;color:light-dark(#6d5a5c,#b9a5a7);font-weight:500;overflow-wrap:anywhere}' +
    '@media print{#bpk-bar{display:none}}';

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pesanGalat(e) {
    var m = (e && (e.message || e.error_description || e)) + '';
    if (/invalid login credentials/i.test(m)) return 'ID/email atau kata sandi salah.';
    if (/email not confirmed/i.test(m)) return 'Akun ini belum dikonfirmasi. Minta admin mencentang "Auto Confirm" atau mengonfirmasi akun Anda.';
    if (/rate limit|too many/i.test(m)) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
    if (/password should be at least|at least \d+ char/i.test(m)) return 'Kata sandi terlalu pendek (minimal 6 karakter).';
    if (/same.*password|different from the old/i.test(m)) return 'Kata sandi baru harus berbeda dari yang lama.';
    if (/failed to fetch|network/i.test(m)) return 'Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.';
    return 'Terjadi kesalahan: ' + m;
  }

  function pasangGate() {
    if (!document.getElementById('bpk-css')) document.head.appendChild(el('style', { id: 'bpk-css' }, css));
    gate = document.getElementById('bpk-gate');
    if (!gate) { gate = el('div', { id: 'bpk-gate', role: 'dialog', 'aria-modal': 'true' }); document.body.appendChild(gate); }
    document.documentElement.style.overflow = 'hidden';
  }
  function kepala() {
    return '<div class="gl"><img src="' + esc((opsi.akar || '../../') + 'emblem-bpk.png') + '" alt="" width="56" height="56">' +
      '<div><p class="gk">Area Member BPK PKK KAJ</p><h1>' + esc(opsi.judul || NAMA_HAL[opsi.hal] || 'Area Member') + '</h1></div></div>';
  }
  function tampil(html) { pasangGate(); gate.innerHTML = '<div class="gb">' + kepala() + html + '</div>'; }
  function kembali() { return '<p class="gn"><a href="' + esc(opsi.akar || '../../') + '">← Kembali ke halaman utama</a></p>'; }

  function layarMuat(t) { tampil('<div class="spin" aria-hidden="true"></div><p style="text-align:center">' + esc(t || 'Memuat…') + '</p>'); }

  function layarBelumDiatur() {
    tampil('<p>Area Member belum diatur. Admin perlu mengisi alamat proyek dan kunci Supabase di file <b>member/config.js</b>.</p>' + kembali());
  }

  function layarMasuk(galat) {
    tampil(
      '<p>Masuk dengan ID (atau email) dan kata sandi yang diberikan admin.</p>' +
      '<form id="bpk-f" novalidate>' +
      '<label for="bpk-e">ID atau email</label><input id="bpk-e" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>' +
      '<label for="bpk-p">Kata sandi</label><input id="bpk-p" type="password" autocomplete="current-password" required>' +
      '<label class="gt"><input type="checkbox" id="bpk-l"> Tampilkan kata sandi</label>' +
      '<button class="gp" type="submit" id="bpk-s">Masuk</button>' +
      '<div class="ge" id="bpk-g" role="alert">' + esc(galat || '') + '</div></form>' +
      '<p class="gn">Lupa kata sandi atau belum punya akun? <a href="' + esc(opsi.akar || '../../') + 'pewarta/#hubungi">Hubungi Kami</a></p>' + kembali());
    var f = document.getElementById('bpk-f'), e = document.getElementById('bpk-e'), p = document.getElementById('bpk-p');
    try { var last = localStorage.getItem('bpk-email'); if (last) e.value = last; } catch (x) {}
    (e.value ? p : e).focus();
    document.getElementById('bpk-l').addEventListener('change', function () { p.type = this.checked ? 'text' : 'password'; });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var g = document.getElementById('bpk-g'), s = document.getElementById('bpk-s');
      if (!e.value.trim() || !p.value) { g.textContent = 'Isi ID atau email, dan kata sandi.'; return; }
      s.disabled = true; s.textContent = 'Memeriksa…'; g.textContent = '';
      sb.auth.signInWithPassword({ email: keEmail(e.value), password: p.value }).then(function (r) {
        if (r.error) throw r.error;
        try { localStorage.setItem('bpk-email', e.value.trim()); } catch (x) {}
        return lanjut(r.data.session);
      }).catch(function (err) { s.disabled = false; s.textContent = 'Masuk'; g.textContent = pesanGalat(err); });
    });
  }

  function layarTanpaAkses(email) {
    tampil('<p>Akun <b>' + esc(namaTampil(email)) + '</b> belum punya akses ke halaman ini. Hubungi admin BPK bila Anda seharusnya bisa membukanya.</p>' +
      '<button class="gp" type="button" id="bpk-o">Masuk dengan akun lain</button>' + kembali());
    document.getElementById('bpk-o').addEventListener('click', keluar);
  }

  function layarGalat(t) {
    tampil('<div class="ge">' + esc(t) + '</div><button class="gp" type="button" id="bpk-r">Coba lagi</button>' + kembali());
    document.getElementById('bpk-r').addEventListener('click', function () { location.reload(); });
  }

  function gantiSandi() {
    tampil('<p>Buat kata sandi baru (minimal 6 karakter).</p><form id="bpk-cf" novalidate>' +
      '<label for="bpk-n1">Kata sandi baru</label><input id="bpk-n1" type="password" autocomplete="new-password" minlength="6">' +
      '<label for="bpk-n2">Ulangi kata sandi baru</label><input id="bpk-n2" type="password" autocomplete="new-password" minlength="6">' +
      '<button class="gp" type="submit" id="bpk-cs">Simpan kata sandi</button>' +
      '<button class="gs" type="button" id="bpk-cb">Batal</button><div class="ge" id="bpk-cg" role="alert"></div></form>');
    document.getElementById('bpk-n1').focus();
    document.getElementById('bpk-cb').addEventListener('click', tutupGate);
    document.getElementById('bpk-cf').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var a = document.getElementById('bpk-n1').value, b = document.getElementById('bpk-n2').value,
        g = document.getElementById('bpk-cg'), s = document.getElementById('bpk-cs');
      if (a.length < 6) { g.textContent = 'Kata sandi minimal 6 karakter.'; return; }
      if (a !== b) { g.textContent = 'Kedua kata sandi tidak sama.'; return; }
      s.disabled = true; s.textContent = 'Menyimpan…';
      sb.auth.updateUser({ password: a }).then(function (r) {
        if (r.error) throw r.error;
        tampil('<p>Kata sandi berhasil diganti.</p><button class="gp" type="button" id="bpk-ok">Lanjutkan</button>');
        document.getElementById('bpk-ok').addEventListener('click', tutupGate);
      }).catch(function (err) { s.disabled = false; s.textContent = 'Simpan kata sandi'; g.textContent = pesanGalat(err); });
    });
  }

  function tutupGate() {
    if (gate) { gate.remove(); gate = null; }
    document.documentElement.style.overflow = '';
  }

  // Nama yang ditampilkan: kolom "nama" di tabel member, kalau kosong pakai ID login.
  function namaAkun(m, email) { var n = m && m.nama ? String(m.nama).trim() : ''; return n || namaTampil(email); }

  function simpanAkses(m, email, hasil) {
    try {
      if (m) localStorage.setItem('bpk-member-akses', JSON.stringify({ nama: namaAkun(m, email), koordinator: !!(m.koordinator || m.harian || m.unggah_harian || m.fkpp || m.fkpp_tulis), harian: !!(m.harian || m.unggah_harian), fkpp: !!(m.fkpp || m.fkpp_tulis), admin: !!m.admin, unggah: !!(m.admin || m.unggah_harian), laporan: !!(m.laporan || m.admin), wajib: Array.isArray(m.wajib_hadir) ? m.wajib_hadir : [], hasil: hasil || {} }));
      else localStorage.removeItem('bpk-member-akses');
    } catch (x) {}
    if (window.BPKNav) window.BPKNav();
  }

  // Tombol "Keluar" di menu akun: tanya dulu (kotak konfirmasi dari nav.js; cadangan: confirm bawaan browser).
  function tanyaKeluar(nama) {
    if (window.BPKKonfirmasiKeluar) { window.BPKKonfirmasiKeluar(nama, keluar); return; }
    if (window.confirm('Keluar dari akun' + (nama ? ' ' + nama : '') + '?')) keluar();
  }

  // --- Simpanan data sementara di tab ini (sessionStorage) ---
  // Hilang saat tab ditutup atau saat Keluar. Sebelum dipakai, selalu dicek ke Supabase (kolom kecil "diperbarui"):
  // kalau akun tidak berhak lagi, Supabase tidak memberi baris itu dan simpanan dibuang.
  // Batas umur 30 menit: unggahan Harian memakai waktu dari label, jadi unggah ulang dengan label yang sama tidak
  // mengubah "diperbarui". Setelah 30 menit simpanan diambil ulang penuh.
  var AWALAN = 'bpk-data-', UMUR = 30 * 60 * 1000;
  function hapusSimpanan() {
    try {
      for (var i = sessionStorage.length - 1; i >= 0; i--) { var k = sessionStorage.key(i); if (k && k.indexOf(AWALAN) === 0) sessionStorage.removeItem(k); }
    } catch (x) {}
  }
  function bacaSimpanan(id, uid) {
    try { var v = JSON.parse(sessionStorage.getItem(AWALAN + id) || 'null'); return v && v.uid === uid && Date.now() - (v.t || 0) < UMUR ? v : null; } catch (x) { return null; }
  }
  function tulisSimpanan(id, uid, d) {
    try { sessionStorage.setItem(AWALAN + id, JSON.stringify({ uid: uid, t: Date.now(), isi: d.isi, label: d.label, diperbarui: d.diperbarui })); }
    catch (x) { try { sessionStorage.removeItem(AWALAN + id); } catch (y) {} }
  }

  function keluar() {
    simpanAkses(null);
    hapusSimpanan();
    jaga.tutup = true;
    var done = function () { location.reload(); };
    var lepas = sb.rpc('lepas_sesi', { p_perangkat: idPerangkat() }).then(function () {}, function () {});
    lepas.then(function () { return sb.auth.signOut({ scope: 'local' }); }).then(done, done);
  }

  function pasangBar(email, member) {
    var old = document.getElementById('bpk-bar'); if (old) old.remove();
    var akar = opsi.akar || '../../';
    var links = '';
    if ((member.koordinator || member.harian || member.unggah_harian || member.fkpp || member.fkpp_tulis) && opsi.hal !== 'koordinator') links += '<a href="' + akar + 'member/koordinator/">Pewarta &amp; Pengajar (Koordinator)</a>';
    if ((member.harian || member.unggah_harian) && opsi.hal !== 'harian') links += '<a href="' + akar + 'member/harian/">Kalender Kegiatan (Harian)</a>';
    if ((member.fkpp || member.fkpp_tulis || member.admin) && opsi.hal !== 'fkpp') links += '<a href="' + akar + 'member/fkpp/">Tim FKPP</a>';
    if ((member.admin || member.unggah_harian) && opsi.hal !== 'admin') links += '<a href="' + akar + 'member/admin/">Unggah data</a>';
    var nama = namaAkun(member, email), id = namaTampil(email);
    var bar = el('div', { id: 'bpk-bar' },
      '<button type="button" aria-expanded="false" aria-controls="bpk-bm"><i aria-hidden="true"></i><span>' + esc(nama) + '</span></button>' +
      '<div class="bm" id="bpk-bm" hidden><small>Masuk sebagai ' + esc(nama) + (nama !== id ? ' (' + esc(id) + ')' : '') + '</small>' + links +
      '<button type="button" data-a="sandi">Ganti kata sandi</button><button type="button" data-a="keluar">Keluar</button></div>');
    document.body.appendChild(bar);
    var tb = bar.querySelector('button'), m = bar.querySelector('.bm');
    tb.addEventListener('click', function () { m.hidden = !m.hidden; tb.setAttribute('aria-expanded', String(!m.hidden)); });
    document.addEventListener('click', function (e) { if (!bar.contains(e.target)) { m.hidden = true; tb.setAttribute('aria-expanded', 'false'); } });
    m.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'keluar') { m.hidden = true; tb.setAttribute('aria-expanded', 'false'); tanyaKeluar(nama); }
      if (a === 'sandi') { m.hidden = true; gantiSandi(); }
    });
  }


  // --- Giliran ID: satu akun dipakai di satu perangkat pada satu waktu (admin tidak dibatasi) ---
  function idPerangkat() {
    try {
      var v = localStorage.getItem('bpk-perangkat');
      if (!v) {
        v = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2));
        localStorage.setItem('bpk-perangkat', v);
      }
      return v;
    } catch (x) { return 'tanpa-penyimpanan'; }
  }
  function jamWIB(t) {
    try { return new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).replace(':', '.') + ' WIB'; }
    catch (x) { return ''; }
  }
  function klaim() {
    return sb.rpc('klaim_sesi', { p_perangkat: idPerangkat() }).then(function (r) {
      if (r.error) {
        // Fungsi belum dipasang (SQL giliran belum dijalankan): jangan mengunci member.
        if (/klaim_sesi|PGRST202|does not exist|schema cache/i.test((r.error.code || '') + ' ' + (r.error.message || ''))) return { ok: true };
        throw r.error;
      }
      return r.data || { ok: true };
    });
  }
  function layarDipakai(email, h, tadiMasuk) {
    var jam = h && h.bebas ? jamWIB(h.bebas) : '';
    var teks = tadiMasuk
      ? 'ID <b>' + esc(namaTampil(email)) + '</b> sekarang sedang dipakai di perangkat lain, jadi halaman ini ditutup.'
      : 'ID <b>' + esc(namaTampil(email)) + '</b> sedang dipakai di perangkat lain.';
    tampil('<p>' + teks + (jam ? ' Bisa dicoba lagi sekitar pukul <b>' + esc(jam) + '</b>.' : '') + '</p>' +
      '<p>Satu ID hanya bisa dipakai di satu perangkat pada satu waktu. ID bisa dipakai lagi setelah pemakainya menekan "Keluar" atau tidak aktif selama ' + esc((h && h.menit) || 15) + ' menit.</p>' +
      '<button class="gp" type="button" id="bpk-r">Coba lagi</button>' +
      '<button class="gs" type="button" id="bpk-o">Masuk dengan ID lain</button>' + kembali());
    document.getElementById('bpk-r').addEventListener('click', function () { location.reload(); });
    document.getElementById('bpk-o').addEventListener('click', function () { var done = function () { location.reload(); }; simpanAkses(null); sb.auth.signOut({ scope: 'local' }).then(done, done); });
  }
  var jaga = { aktif: false, gerak: 0, kirim: 0, tutup: false };
  var TOKEN = null;   // token login terakhir, untuk melepas giliran saat tab ditutup
  function mulaiJaga(email) {
    if (jaga.aktif) return;
    jaga.aktif = true;
    jaga.gerak = jaga.kirim = Date.now();
    var catat = function () { jaga.gerak = Date.now(); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (e) { window.addEventListener(e, catat, { passive: true, capture: true }); });
    var detak = function (paksa) {
      if (jaga.tutup || document.visibilityState !== 'visible') return;
      if (!paksa && jaga.gerak <= jaga.kirim) return;   // tidak ada gerakan sejak tanda terakhir
      jaga.kirim = Date.now();
      klaim().then(function (h) {
        if (h && h.ok === false && h.alasan !== 'login') { jaga.tutup = true; var b = document.getElementById('bpk-bar'); if (b) b.remove(); layarDipakai(email, h, true); }
      }, function () { /* gangguan jaringan: coba lagi pada detak berikutnya */ });
    };
    setInterval(function () { detak(false); }, 60000);
    // Tab/browser ditutup (atau pindah halaman): lepaskan giliran seperti menekan "Keluar".
    window.addEventListener('pagehide', function () {
      if (jaga.tutup || !TOKEN) return;
      try {
        fetch(CFG.SUPABASE_URL + '/rest/v1/rpc/lepas_sesi', {
          method: 'POST', keepalive: true,
          headers: { 'Content-Type': 'application/json', apikey: CFG.SUPABASE_KEY, Authorization: 'Bearer ' + TOKEN },
          body: JSON.stringify({ p_perangkat: idPerangkat() })
        }).catch(function () {});
      } catch (x) { /* abaikan: giliran tetap lepas sendiri setelah batas menit */ }
    });
    // Halaman dibuka kembali dari tombol Back/riwayat: minta giliran lagi.
    window.addEventListener('pageshow', function (e) { if (e.persisted) { jaga.gerak = Date.now(); detak(true); } });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { jaga.gerak = Date.now(); detak(true); } });
  }

  var sudah = false;
  // Penghitung pengunjung halaman khusus (tanpa data akun; satu browser sekali per hari), dimuat setelah halaman terbuka.
  function hitungKunjungan(hal) {
    if (['harian', 'koordinator', 'fkpp'].indexOf(hal) < 0 || document.querySelector('script[data-hal]')) return;
    var sc = document.createElement('script');
    sc.src = DIR_AKSES + 'kunjungan.js?v=202612211205';
    sc.setAttribute('data-hal', hal);
    document.body.appendChild(sc);
  }
  function lanjut(session) {
    if (!session) { simpanAkses(null); hapusSimpanan(); layarMasuk(); return Promise.resolve(); }
    TOKEN = session.access_token || TOKEN;
    if (sudah) return Promise.resolve();
    layarMuat('Memeriksa akses…');
    var user = session.user;
    UID = user.id;
    // Tiga permintaan dikirim bersamaan (dulu bergantian): data akun, giliran perangkat, dan data halaman.
    // Data halaman tetap dijaga Supabase (punya_akses); di sini hanya diambil lebih awal, ditampilkan setelah lolos cek.
    var giliran = klaim();
    giliran.catch(function () {});
    if (HAL_DATA[opsi.hal]) { DULUAN[opsi.hal] = ambilData(opsi.hal); DULUAN[opsi.hal].catch(function () {}); }
    var izinHasil = sb.from('hasil_akses').select('formulir,unduh').eq('user_id', user.id).then(function (r) {
      if (r.error && opsi.hasil) throw r.error;
      var h = {}; (r.data || []).forEach(function (x) { h[x.formulir] = x.unduh ? 2 : 1; }); return h;   // 1 = lihat, 2 = lihat + unduh
    });
    return Promise.all([sb.from('member').select('*').eq('user_id', user.id).maybeSingle(), izinHasil]).then(function (d) {
      var r = d[0], H = d[1];
      if (r.error) throw r.error;
      var m = r.data || {}, izin = { lihat: !!(m.admin || H[opsi.hasil]), unduh: !!(m.admin || H[opsi.hasil] === 2) };
      simpanAkses(m, user.email, H);
      var boleh = opsi.hal === 'admin' ? (m.admin || m.unggah_harian) : (m[opsi.hal] || m.admin || (opsi.hal === 'harian' && m.unggah_harian) || (opsi.hal === 'koordinator' && (m.harian || m.unggah_harian || m.fkpp || m.fkpp_tulis)) || (opsi.hal === 'fkpp' && m.fkpp_tulis) || (opsi.hal === 'struktur' && (m.koordinator || m.harian || m.unggah_harian || m.fkpp || m.fkpp_tulis)));
      if (!boleh && !(opsi.hasil && izin.lihat)) { layarTanpaAkses(user.email); return; }
      var cek = m.admin ? Promise.resolve({ ok: true }) : giliran;
      return cek.then(function (h) {
        if (h && h.ok === false) { layarDipakai(user.email, h, false); return; }
        sudah = true;
        layarMuat('Memuat data…');
        return Promise.resolve(opsi.siap({ sb: sb, user: user, member: m, izin: izin })).then(function () {
          tutupGate();
          hitungKunjungan(opsi.hal);
          pasangBar(user.email, m);
          if (!m.admin) mulaiJaga(user.email);
        });
      });
    }).catch(function (err) {
      sudah = false;
      layarGalat(pesanGalat(err));
    });
  }

  var HAL_DATA = { harian: 1, koordinator: 1, fkpp: 1, struktur: 1 }, DULUAN = {}, UID = null;
  function ambilPenuh(id) {
    return sb.from('data_halaman').select('isi,label,diperbarui').eq('id', id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data) { try { sessionStorage.removeItem(AWALAN + id); } catch (x) {} throw new Error('Data belum diunggah oleh admin.'); }
      if (UID) tulisSimpanan(id, UID, r.data);
      return r.data;
    });
  }
  function ambilData(id) {
    if (DULUAN[id]) { var p = DULUAN[id]; delete DULUAN[id]; return p; }
    var lama = UID ? bacaSimpanan(id, UID) : null;
    if (!lama) return ambilPenuh(id);
    // Ada simpanan: cukup tanya waktu pembaruan (kecil). Sama -> pakai simpanan; beda -> ambil ulang.
    return sb.from('data_halaman').select('label,diperbarui').eq('id', id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data) { try { sessionStorage.removeItem(AWALAN + id); } catch (x) {} throw new Error('Data belum diunggah oleh admin.'); }
      if (r.data.diperbarui === lama.diperbarui) return { isi: lama.isi, label: r.data.label, diperbarui: lama.diperbarui };
      return ambilPenuh(id);
    });
  }

  function mulai(o) {
    opsi = o || {};
    var jalan = function () {
      pasangGate();
      layarMuat();
      if (!CFG.SUPABASE_URL || /ISI-PROJECT-ID/.test(CFG.SUPABASE_URL) || !CFG.SUPABASE_KEY || /^ISI-/.test(CFG.SUPABASE_KEY)) { layarBelumDiatur(); return; }
      if (!window.supabase || !window.supabase.createClient) { layarGalat('Pustaka login tidak bisa dimuat. Periksa koneksi internet lalu muat ulang halaman.'); return; }
      sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'bpk-member-auth' } });
      sb.auth.getSession().then(function (r) { return lanjut(r.data && r.data.session); }).catch(function () { layarMasuk(); });
      sb.auth.onAuthStateChange(function (ev, ses) { TOKEN = ses ? ses.access_token : null; if (ev === 'SIGNED_OUT') { simpanAkses(null); hapusSimpanan(); if (sudah) location.reload(); } });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', jalan); else jalan();
  }

  window.BPKMember = { mulai: mulai, namaTampil: namaTampil, keEmail: keEmail, ambilData: ambilData, esc: esc, pesanGalat: pesanGalat, client: function () { return sb; } };
})();
