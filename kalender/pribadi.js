/* Kalender pribadi: satu alamat kalender per browser, isinya bisa ditambah dan dihapus dari halaman kalender.
   Daftar kegiatan disimpan di Supabase (member/kalender-pribadi.sql) dengan kode acak, tanpa data pribadi.
   sidik(), kunci(), cari() harus sama dengan member/fungsi/kalender-pilihan.js. */
(function () {
  var SIMPAN = 'bpk-kalender-pribadi', DATA = [], PETA = new Map(), KECUALI = new Map(), S = new Set();
  function b36(n, p) { return n.toString(36).padStart(p, '0').slice(-p); }
  function sidik(t) {
    var h = 2166136261;
    for (var c of String(t || '').trim().replace(/\s+/g, ' ').toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    return b36(h, 4);
  }
  function hari(t) { return b36(Math.round((Date.parse(t + 'T00:00:00Z') - Date.UTC(2020, 0, 1)) / 864e5), 3); }
  function kunci(e) { return b36(e.id, 3) + sidik(e.nama) + hari(e.tgl); }
  /* kunci -> kegiatan; tetap ketemu walaupun tanggal, nama, atau nomor barisnya berubah */
  function cari(K, keg) {
    var L = keg.filter(function (e) { return e.tgl; }).map(function (e) { return { e: e, i: b36(e.id, 3), n: sidik(e.nama), t: hari(e.tgl) }; });
    var peta = new Map(), dapat = new Set();
    var A = Array.from(new Set(K)).map(function (k) { return { k: k, i: k.slice(0, 3), n: k.slice(3, 7), t: k.slice(7) }; });
    [function (a, b) { return a.i === b.i && a.n === b.n && a.t === b.t; }, function (a, b) { return a.n === b.n && a.t === b.t; },
     function (a, b) { return a.i === b.i && a.n === b.n; }, function (a, b) { return a.i === b.i && a.t === b.t; }].forEach(function (f) {
      A.forEach(function (a) {
        if (dapat.has(a.k)) return;
        var c = L.find(function (b) { return !peta.has(b.e) && f(a, b); });
        if (c) { peta.set(c.e, a.k); dapat.add(a.k); }
      });
    });
    return peta;
  }
  function baca() {
    var d = {}; try { d = JSON.parse(localStorage.getItem(SIMPAN) || '{}') || {}; } catch (e) { }
    ['k', 's', 'x'].forEach(function (n) { if (!Array.isArray(d[n])) d[n] = []; }); return d;
  }
  function segarkan() {
    var d = baca(); if (!d.l) { PETA = new Map(); KECUALI = new Map(); S = new Set(); return; }
    PETA = cari(d.k, DATA); KECUALI = cari(d.x, DATA); S = new Set(d.s);
  }
  function lewatSeksi(e) { return S.has(sidik(e.seksi)) && !KECUALI.has(e); }
  function ada(e) { return !!e.tgl && (PETA.has(e) || S.size > 0 && lewatSeksi(e)); }

  var antre = Promise.resolve();
  function ubah(f) {
    antre = antre.catch(function () { }).then(async function () {
      var d = baca(); f(d);
      if (!d.kunci) d.kunci = Array.from(crypto.getRandomValues(new Uint8Array(32)), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      localStorage.setItem(SIMPAN + '-uji', '1'); localStorage.removeItem(SIMPAN + '-uji');   // browser menolak penyimpanan -> gagal sebelum ke server
      var C = window.BPK_SUPABASE;
      var r = await fetch(C.SUPABASE_URL + '/rest/v1/rpc/kalender_simpan', { method: 'POST', headers: { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_kunci: d.kunci, p_isi: { k: d.k, s: d.s, x: d.x } }) });
      if (!r.ok) throw new Error('simpan ' + r.status);
      d.kode = await r.json();
      localStorage.setItem(SIMPAN, JSON.stringify(d)); segarkan(); return d;
    });
    return antre;
  }
  /* L = kegiatan, seksi = sidik seksi yang dicentang penuh (atau null) */
  function tambah(L, seksi) {
    return ubah(function (d) {
      if (!d.l) { d.k = []; d.s = []; d.x = []; }
      if (seksi) d.s = Array.from(new Set(d.s.concat(seksi)));
      var kec = cari(d.x, DATA), buang = new Set(), s = new Set(d.s), punya = cari(d.k, DATA);
      L.forEach(function (e) { if (kec.has(e)) buang.add(kec.get(e)); });
      d.x = d.x.filter(function (k) { return !buang.has(k); });
      L.forEach(function (e) { if (!s.has(sidik(e.seksi)) && !punya.has(e)) d.k.push(kunci(e)); });
    });
  }
  function hapus(e) {
    return ubah(function (d) {
      var k = cari(d.k, DATA).get(e);
      if (k) d.k = d.k.filter(function (v) { return v !== k; });
      if (d.s.indexOf(sidik(e.seksi)) >= 0 && !cari(d.x, DATA).has(e)) d.x.push(kunci(e));
    });
  }
  window.BPKPribadi = {
    sidik: sidik, kunci: kunci, cari: cari, ada: ada, tambah: tambah, hapus: hapus,
    muat: function (D) { DATA = D; segarkan(); }, segarkan: segarkan, NAMA: SIMPAN,
    tersambung: function () { return !!baca().l; },
    sambung: function () { var d = baca(); d.l = 1; localStorage.setItem(SIMPAN, JSON.stringify(d)); segarkan(); },
    kosongkan: function () { return ubah(function (d) { d.k = []; d.s = []; d.x = []; d.l = 0; }); },
    url: function () { return window.BPK_SUPABASE.SUPABASE_URL + '/functions/v1/kalender-pilihan?p=' + baca().kode; }
  };
})();
