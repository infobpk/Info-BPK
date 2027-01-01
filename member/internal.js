/* Kegiatan internal untuk Beranda (akun Harian & Admin), 1 Jan 2027. Dimuat index.html hanya untuk akun itu, setelah login.
   Datanya diambil dari Supabase (data_halaman 'harian', dijaga RLS punya_akses), tidak pernah dari file di repo.
   Internal = kegiatan yang sidiknya ada di kalender/sembunyikan.json (sama dengan kalender/saring_umum.py).
   Nama pengisi, no WA, dan biaya tidak diteruskan ke Beranda.
   Hasil: BPKInternal(admin) -> Promise daftar kegiatan; gagal dengan pesan 'login', 'dipakai', atau lainnya. */
(function () {
  'use strict';
  var DIR = document.currentScript.src.replace(/member\/internal\.js(\?.*)?$/, '');
  // Versi & SRI pustaka harus sama dengan member/nav.js.
  var PUSTAKA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
  var PUSTAKA_SRI = 'sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7';
  var SIMPAN = 'bpk-data-harian', UMUR = 30 * 60 * 1000;   // simpanan sementara per tab, bentuknya sama dengan akses.js
  var MO = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, mei: 4, jun: 5, jul: 6, aug: 7, agu: 7, agt: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, des: 11 };

  function pustaka() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
    return new Promise(function (ok, gagal) {
      var s = document.createElement('script');
      s.src = PUSTAKA; s.integrity = PUSTAKA_SRI; s.crossOrigin = 'anonymous';
      s.onload = function () { ok(window.supabase); };
      s.onerror = function () { gagal(new Error('muat')); };
      document.head.appendChild(s);
    });
  }
  // tglOf & tm: sama dengan member/sumber/harian-artifact.html
  function tglOf(x) {
    x = String(x || '').trim().replace(/^[A-Za-z]+\s*,\s*/, ''); var m, y, mo, d;
    if ((m = x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { d = +m[1]; mo = +m[2] - 1; y = +m[3]; }
    else if ((m = x.match(/^(\d{4})-(\d{2})-(\d{2})/))) { y = +m[1]; mo = +m[2] - 1; d = +m[3]; }
    else if ((m = x.match(/^(\d{1,2})[\s-]+([A-Za-z]+)\.?[\s-]+(\d{2}|\d{4})$/))) { mo = MO[m[2].toLowerCase().slice(0, 3)]; d = +m[1]; y = +m[3]; if (y < 100) y += 2000; }
    if (mo == null || !d || new Date(y, mo, d).getMonth() !== mo) return null;
    return y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function tm(j) {
    var m = String(j || '').match(/(\d{1,2})[.:](\d{2})\s*(?:-|–|s\/d|sd|sampai)\s*(\d{1,2})[.:](\d{2})/i);
    return m ? [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]] : [null, null];
  }
  function sidik(tgl, nama) {
    var t = tgl + '|' + nama.trim().replace(/\s+/g, ' ').toLowerCase();
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) {
      return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('').slice(0, 20);
    });
  }
  function pilih(v, daftar) {
    var H = (v[0] || []).map(function (h) { return String(h == null ? '' : h).toLowerCase().replace(/\s+/g, ' ').trim(); });
    var ix = function (re) { return H.findIndex(function (h) { return re.test(h); }); };
    var iT = ix(/tanggal/), iJ = ix(/^jam/), iN = ix(/nama kegiatan/), iP = ix(/tempat/), iR = ix(/ruang/), iB = H.indexOf('bidang'), iH = ix(/korbid|wajib hadir|peserta/);
    if (iN < 0 || iT < 0 || iB < 0) throw new Error('kolom');
    return Promise.all(v.slice(1).map(function (w, r) {
      var g = function (i) { var x = i < 0 || !w ? '' : String(w[i] == null ? '' : w[i]).trim(); return x === '(blank)' ? '' : x; };
      var tgl = tglOf(g(iT)), nama = g(iN), seksi = '', j = tm(g(iJ));
      if (!tgl || !nama) return null;
      for (var i = iB + 1; i < H.length; i++) if (i !== iH && g(i)) { seksi = g(i); break; }
      return sidik(tgl, nama).then(function (s) {
        return daftar.indexOf(s) < 0 ? null : { id: r + 1, tgl: tgl, jam: g(iJ), m: j[0], s: j[1], bidang: g(iB).toUpperCase(), seksi: seksi, nama: nama,
          tempat: g(iP).toUpperCase(), ruang: g(iR), hadir: window.BPKHadir ? window.BPKHadir.urai(g(iH)) : [], int: 1 };
      });
    })).then(function (L) { return L.filter(Boolean); });
  }
  function perangkat() {   // sama dengan idPerangkat() di akses.js
    try {
      var v = localStorage.getItem('bpk-perangkat');
      if (!v) { v = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2); localStorage.setItem('bpk-perangkat', v); }
      return v;
    } catch (e) { return 'tanpa-penyimpanan'; }
  }
  function isiHarian(sb, uid) {
    var lama = null;
    try { lama = JSON.parse(sessionStorage.getItem(SIMPAN) || 'null'); } catch (e) {}
    if (lama && (lama.uid !== uid || Date.now() - (lama.t || 0) >= UMUR)) lama = null;
    var minta = function (kolom) {
      return sb.from('data_halaman').select(kolom).eq('id', 'harian').maybeSingle().then(function (r) { if (r.error) throw r.error; if (!r.data) throw new Error('akses'); return r.data; });
    };
    var penuh = function () {
      return minta('isi,label,diperbarui').then(function (d) {
        try { sessionStorage.setItem(SIMPAN, JSON.stringify({ uid: uid, t: Date.now(), isi: d.isi, label: d.label, diperbarui: d.diperbarui })); } catch (e) {}
        return d.isi;
      });
    };
    return lama ? minta('label,diperbarui').then(function (d) { return d.diperbarui === lama.diperbarui ? lama.isi : penuh(); }) : penuh();
  }
  window.BPKInternal = function (admin) {
    var C = window.BPK_SUPABASE || {}, sb;
    var daftar = fetch(DIR + 'kalender/sembunyikan.json').then(function (r) { if (!r.ok) throw new Error('muat'); return r.json(); });
    daftar.catch(function () {});
    return pustaka().then(function (lib) {
      sb = lib.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: false, storageKey: 'bpk-member-auth' } });
      return sb.auth.getSession();
    }).then(function (r) {
      var s = r.data && r.data.session;
      if (!s) throw new Error('login');
      // Aturan satu ID satu perangkat: minta giliran dulu, ambil data, lalu langsung dilepas supaya Beranda yang dibiarkan terbuka tidak mengunci ID.
      var giliran = admin ? Promise.resolve({ data: { ok: true } }) : sb.rpc('klaim_sesi', { p_perangkat: perangkat() });
      return giliran.then(function (h) {
        if (h.error) throw h.error;
        if (h.data && h.data.ok === false) throw new Error(h.data.alasan === 'login' ? 'login' : 'dipakai');
        var lepas = function () { if (!admin) sb.rpc('lepas_sesi', { p_perangkat: perangkat() }).then(function () {}, function () {}); };
        return isiHarian(sb, s.user.id).then(function (isi) { lepas(); return isi; }, function (e) { lepas(); throw e; });
      });
    }).then(function (isi) {
      return daftar.then(function (d) { return pilih(JSON.parse(isi), d.sidik || []); });
    });
  };
})();
