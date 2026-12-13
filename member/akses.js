/* Area Member BPK PKK KAJ - login & cek akses (Supabase).
   Dipakai oleh member/koordinator, member/harian, dan member/admin.
   Halaman memanggil BPKMember.mulai({ hal, judul, akar, siap }). */
(function () {
  'use strict';
  var CFG = window.BPK_SUPABASE || {};
  var NAMA_HAL = {
    koordinator: 'Pewarta & Pengajar (Versi Koordinator)',
    harian: 'Kalender Kegiatan (Versi Harian)',
    admin: 'Unggah Data Member'
  };
  var sb = null, opsi = {}, gate = null;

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
    if (/invalid login credentials/i.test(m)) return 'Email atau kata sandi salah.';
    if (/email not confirmed/i.test(m)) return 'Akun ini belum dikonfirmasi. Minta admin mencentang "Auto Confirm" atau mengonfirmasi akun Anda.';
    if (/rate limit|too many/i.test(m)) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
    if (/password should be at least|at least \d+ char/i.test(m)) return 'Kata sandi terlalu pendek (minimal 8 karakter).';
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
      '<p>Masuk dengan email dan kata sandi yang diberikan admin.</p>' +
      '<form id="bpk-f" novalidate>' +
      '<label for="bpk-e">Email</label><input id="bpk-e" type="email" autocomplete="username" inputmode="email" required>' +
      '<label for="bpk-p">Kata sandi</label><input id="bpk-p" type="password" autocomplete="current-password" required>' +
      '<label class="gt"><input type="checkbox" id="bpk-l"> Tampilkan kata sandi</label>' +
      '<button class="gp" type="submit" id="bpk-s">Masuk</button>' +
      '<div class="ge" id="bpk-g" role="alert">' + esc(galat || '') + '</div></form>' +
      '<p class="gn">Lupa kata sandi atau belum punya akun? Hubungi admin BPK.</p>' + kembali());
    var f = document.getElementById('bpk-f'), e = document.getElementById('bpk-e'), p = document.getElementById('bpk-p');
    try { var last = localStorage.getItem('bpk-email'); if (last) e.value = last; } catch (x) {}
    (e.value ? p : e).focus();
    document.getElementById('bpk-l').addEventListener('change', function () { p.type = this.checked ? 'text' : 'password'; });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var g = document.getElementById('bpk-g'), s = document.getElementById('bpk-s');
      if (!e.value.trim() || !p.value) { g.textContent = 'Isi email dan kata sandi.'; return; }
      s.disabled = true; s.textContent = 'Memeriksa…'; g.textContent = '';
      sb.auth.signInWithPassword({ email: e.value.trim(), password: p.value }).then(function (r) {
        if (r.error) throw r.error;
        try { localStorage.setItem('bpk-email', e.value.trim()); } catch (x) {}
        return lanjut(r.data.session);
      }).catch(function (err) { s.disabled = false; s.textContent = 'Masuk'; g.textContent = pesanGalat(err); });
    });
  }

  function layarTanpaAkses(email) {
    tampil('<p>Akun <b>' + esc(email) + '</b> belum punya akses ke halaman ini. Hubungi admin BPK bila Anda seharusnya bisa membukanya.</p>' +
      '<button class="gp" type="button" id="bpk-o">Masuk dengan akun lain</button>' + kembali());
    document.getElementById('bpk-o').addEventListener('click', keluar);
  }

  function layarGalat(t) {
    tampil('<div class="ge">' + esc(t) + '</div><button class="gp" type="button" id="bpk-r">Coba lagi</button>' + kembali());
    document.getElementById('bpk-r').addEventListener('click', function () { location.reload(); });
  }

  function gantiSandi() {
    tampil('<p>Buat kata sandi baru (minimal 8 karakter).</p><form id="bpk-cf" novalidate>' +
      '<label for="bpk-n1">Kata sandi baru</label><input id="bpk-n1" type="password" autocomplete="new-password" minlength="8">' +
      '<label for="bpk-n2">Ulangi kata sandi baru</label><input id="bpk-n2" type="password" autocomplete="new-password" minlength="8">' +
      '<button class="gp" type="submit" id="bpk-cs">Simpan kata sandi</button>' +
      '<button class="gs" type="button" id="bpk-cb">Batal</button><div class="ge" id="bpk-cg" role="alert"></div></form>');
    document.getElementById('bpk-n1').focus();
    document.getElementById('bpk-cb').addEventListener('click', tutupGate);
    document.getElementById('bpk-cf').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var a = document.getElementById('bpk-n1').value, b = document.getElementById('bpk-n2').value,
        g = document.getElementById('bpk-cg'), s = document.getElementById('bpk-cs');
      if (a.length < 8) { g.textContent = 'Kata sandi minimal 8 karakter.'; return; }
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

  function simpanAkses(m) {
    try {
      if (m) localStorage.setItem('bpk-member-akses', JSON.stringify({ koordinator: !!m.koordinator, harian: !!m.harian, admin: !!m.admin }));
      else localStorage.removeItem('bpk-member-akses');
    } catch (x) {}
    if (window.BPKNav) window.BPKNav();
  }

  function keluar() {
    simpanAkses(null);
    var done = function () { location.reload(); };
    sb.auth.signOut().then(done, done);
  }

  function pasangBar(email, member) {
    var old = document.getElementById('bpk-bar'); if (old) old.remove();
    var akar = opsi.akar || '../../';
    var links = '';
    if (member.koordinator && opsi.hal !== 'koordinator') links += '<a href="' + akar + 'member/koordinator/">Pewarta &amp; Pengajar (Koordinator)</a>';
    if (member.harian && opsi.hal !== 'harian') links += '<a href="' + akar + 'member/harian/">Kalender Kegiatan (Harian)</a>';
    if (member.admin && opsi.hal !== 'admin') links += '<a href="' + akar + 'member/admin/">Unggah data (admin)</a>';
    var bar = el('div', { id: 'bpk-bar' },
      '<button type="button" aria-expanded="false" aria-controls="bpk-bm"><i aria-hidden="true"></i><span>' + esc(email) + '</span></button>' +
      '<div class="bm" id="bpk-bm" hidden><small>Masuk sebagai ' + esc(email) + '</small>' + links +
      '<button type="button" data-a="sandi">Ganti kata sandi</button><button type="button" data-a="keluar">Keluar</button></div>');
    document.body.appendChild(bar);
    var tb = bar.querySelector('button'), m = bar.querySelector('.bm');
    tb.addEventListener('click', function () { m.hidden = !m.hidden; tb.setAttribute('aria-expanded', String(!m.hidden)); });
    document.addEventListener('click', function (e) { if (!bar.contains(e.target)) { m.hidden = true; tb.setAttribute('aria-expanded', 'false'); } });
    m.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'keluar') keluar();
      if (a === 'sandi') { m.hidden = true; gantiSandi(); }
    });
  }

  var sudah = false;
  function lanjut(session) {
    if (!session) { simpanAkses(null); layarMasuk(); return Promise.resolve(); }
    if (sudah) return Promise.resolve();
    layarMuat('Memeriksa akses…');
    var user = session.user;
    return sb.from('member').select('koordinator,harian,penyetuju,admin,nama').eq('user_id', user.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      var m = r.data || {};
      simpanAkses(m);
      var boleh = opsi.hal === 'admin' ? m.admin : (m[opsi.hal] || m.admin);
      if (!boleh) { layarTanpaAkses(user.email); return; }
      sudah = true;
      layarMuat('Memuat data…');
      return Promise.resolve(opsi.siap({ sb: sb, user: user, member: m })).then(function () {
        tutupGate();
        pasangBar(user.email, m);
      });
    }).catch(function (err) {
      sudah = false;
      layarGalat(pesanGalat(err));
    });
  }

  function ambilData(id) {
    return sb.from('data_halaman').select('isi,label,diperbarui').eq('id', id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data) throw new Error('Data belum diunggah oleh admin.');
      return r.data;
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
      sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT') { simpanAkses(null); if (sudah) location.reload(); } });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', jalan); else jalan();
  }

  window.BPKMember = { mulai: mulai, ambilData: ambilData, esc: esc, pesanGalat: pesanGalat, client: function () { return sb; } };
})();
