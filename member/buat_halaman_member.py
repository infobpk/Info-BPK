#!/usr/bin/env python3
"""Buat ulang member/koordinator/index.html dari pewarta/index.html (versi umum).

Halaman koordinator memakai tampilan yang sama persis dengan halaman umum,
tetapi TIDAK membawa data apa pun: datanya diambil dari Supabase setelah login.
Jalankan setelah pewarta/index.html atau kalender/index.html diganti
(skrip ini juga memasang menu member/nav.js di halaman umum):

    python3 member/buat_halaman_member.py

(dijalankan dari folder utama repo)

Halaman Harian dibuat dari index.html Dashboard Harian:
    python3 member/buat_halaman_member.py --harian path/ke/index.html

Halaman Tim FKPP dibuat dari index.html artifact "Tim FKPP" (data tidak ikut):
    python3 member/buat_halaman_member.py --fkpp member/sumber/fkpp-artifact.html
"""
import os
import re
import sys

import time
VERSI = time.strftime('%Y%m%d%H%M')
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUMBER = os.path.join(AKAR, 'pewarta', 'index.html')
TUJUAN = os.path.join(AKAR, 'member', 'koordinator', 'index.html')

LOADER = r'''<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js" integrity="sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7" crossorigin="anonymous"></script>
<script src="../config.js?v=VERSI"></script>
<script src="../akses.js?v=VERSI"></script>
<script>
BPKMember.mulai({
  hal: 'koordinator',
  judul: 'Pewarta & Pengajar (Versi Koordinator)',
  akar: '../../',
  siap: async function () {
    var hasil = await Promise.all([
      BPKMember.ambilData('koordinator'),
      fetch('../../pewarta/index.html', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; })
    ]);
    var D = JSON.parse(hasil[0].isi);
    delete D.pub;
    if (!D.updated && hasil[0].label) D.updated = hasil[0].label;
    // Foto diambil dari halaman umum (folder pewarta/foto), dicocokkan lewat nama.
    var peta = {};
    try {
      var m = hasil[1].match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
      var P = JSON.parse(m[1]);
      (P.rows || []).concat(P.pewarta || []).forEach(function (r) { if (r.ph) { peta[r.n] = r.ph; if (r.p) peta[r.p] = r.ph; } });
    } catch (e) {}
    var foto = function (r) {
      var ph = r.ph || peta[r.n] || (r.p && peta[r.p]);
      if (ph) r.ph = /^(https?:|\.\.\/|\/)/.test(ph) ? ph : '../../pewarta/' + ph;
    };
    (D.rows || []).forEach(foto);
    (D.pewarta || []).forEach(foto);
    document.getElementById('data').textContent = JSON.stringify(D);
    var a = document.getElementById('bpk-app'), s = document.createElement('script');
    s.textContent = a.textContent;
    a.after(s);
  }
});
</script>
'''

# Banner hitam (menu situs) menempel di atas saat halaman digulir, di semua halaman.
STICKY = """<style id="bpk-sticky">
html body .sitenav{position:sticky;top:0;z-index:60;--snh:52px}
html body .sitenav a{min-height:52px;box-sizing:border-box}
html body{--snh:52px}
html body .side{top:var(--snh)}
@media(min-width:900px){html body .wrap>.side{top:calc(var(--snh) + 16px);max-height:calc(100vh - var(--snh) - 32px)}}
@media print{html body .sitenav{position:static}}
html body .sitenav a,html body .sitenav a.sn-home{color:#fff}
html body .sitenav a.sn-home{padding-left:14px}
html body .sitenav a.sn-home:hover{color:#fff;background:rgba(255,255,255,.08)}
html body .sitenav a[aria-current=page],html body .sitenav a[aria-current=page]:hover{background:var(--band,#c9a227);color:var(--sn-aktif-teks,#1d1012);border-bottom-color:transparent}
@media(max-width:480px){html body .sitenav a.sn-home{padding-left:12px}html body .sitenav .sn-in.sn-penuh a.sn-home{padding-left:7px}}
</style>"""


def sisip_sticky(s):
    # label menu kiri: "Beranda"
    for lama in ('<span class="sn-l">BPK PKK KAJ</span><span class="sn-s">BPK</span>',
                 '<span class="sn-l">Halaman Utama</span><span class="sn-s">Utama</span>'):
        s = s.replace(lama, '<span class="sn-l">Beranda</span><span class="sn-s">Beranda</span>')
    s = re.sub(r'<style id="bpk-sticky">.*?</style>\n?', '', s, flags=re.S)
    return s.replace('<body>', '<body>\n' + STICKY, 1)


KUNJUNGAN = {'index.html': 'beranda', 'kalender/index.html': 'kalender', 'pewarta/index.html': 'pewarta'}
HALAMAN_UMUM = {'index.html': 'member/nav.js', 'kalender/index.html': '../member/nav.js', 'pewarta/index.html': '../member/nav.js'}


def pasang_nav():
    """Pasang member/nav.js di halaman umum (aman dijalankan berulang)."""
    for f, src in HALAMAN_UMUM.items():
        path = os.path.join(AKAR, f)
        s = open(path, encoding='utf-8').read()
        tag = '<script src="%s?v=%s" defer></script>' % (src, VERSI)
        s2, n = re.subn(r'<script src="%s(\?v=\w+)?" defer></script>' % re.escape(src), tag, s)
        if n == 0:
            s2 = s.replace('</body>', tag + '\n</body>', 1)
        # Penghitung pengunjung (member/kunjungan.js, butuh config.js).
        dasar = src[:-len('nav.js')]
        hal = KUNJUNGAN[f]
        kj = ('<script src="%sconfig.js?v=%s" defer></script>\n<script src="%skunjungan.js?v=%s" data-hal="%s" defer></script>'
              % (dasar, VERSI, dasar, VERSI, hal))
        s2, n = re.subn(r'<script src="%sconfig\.js(\?v=\w+)?" defer></script>\n<script src="%skunjungan\.js(\?v=\w+)?" data-hal="\w+" defer></script>'
                        % (re.escape(dasar), re.escape(dasar)), kj, s2)
        if n == 0:
            s2 = s2.replace(tag, tag + '\n' + kj, 1)
        s2 = sisip_sticky(s2)
        if s2 == s:
            continue
        s = s2
        open(path, 'w', encoding='utf-8').write(s)
        print('menu member dipasang di', f)


def main():
    pasang_nav()
    adm = os.path.join(AKAR, 'member', 'admin', 'index.html')
    isi = sisip_sticky(open(adm, encoding='utf-8').read())
    open(adm, 'w', encoding='utf-8').write(isi)
    s = open(SUMBER, encoding='utf-8').read()

    # 1. Buang data umum; data koordinator diisi dari Supabase setelah login.
    s, n = re.subn(r'(<script id="data" type="application/json">).*?(</script>)', r'\1{}\2', s, count=1, flags=re.S)
    assert n == 1, 'blok data tidak ditemukan'
    # 2. Skrip utama halaman ditunda sampai data siap.
    i = s.index('<script id="data"')
    j = s.index('<script>', i)
    s = s[:j] + '<script type="text/x-bpk-app" id="bpk-app">' + s[j + len('<script>'):]
    # Penghitung pengunjung hanya untuk halaman umum.
    s = re.sub(r'<script src="\.\./member/(config|kunjungan)\.js[^"]*"[^>]*></script>\n?', '', s)
    # 3. Alamat relatif: halaman ini satu folder lebih dalam.
    for a, b in [('href="../"', 'href="../../"'), ('href="../kalender/"', 'href="../../kalender/"'),
                 ('href="../pewarta/"', 'href="../../pewarta/"'), ('href="../favicon', 'href="../../favicon'),
                 ('href="../apple-touch-icon', 'href="../../apple-touch-icon'), ('src="logo/', 'src="../../pewarta/logo/'), ('src="../member/nav.js', 'src="../nav.js')]:
        s = s.replace(a, b)
    # 4. Menu situs: tandai halaman ini.
    s = s.replace(' aria-current="page"><span class="sn-l">Pewarta', '><span class="sn-l">Pewarta')
    s = re.sub(r'(<nav class="sitenav"[^>]*><div class="sn-in">.*?)(</div></nav>)',
               lambda m: m.group(1) + '<a href="./" aria-current="page"><span class="sn-l">Versi Koordinator</span><span class="sn-s">Koordinator</span></a>' + m.group(2),
               s, count=1, flags=re.S)
    # Tab Pewarta umum tidak ditampilkan di Versi Koordinator (isinya sudah versi lengkap).
    assert s.count(TAB_PEWARTA) == 1, 'tab Pewarta tidak ditemukan'
    s = s.replace(TAB_PEWARTA, '')
    # 5. Judul.
    s = s.replace('<title>Pewarta &amp; Pengajar FKPM FKPP</title>',
                  '<title>Pewarta &amp; Pengajar FKPM FKPP (Versi Koordinator)</title>\n<meta name="robots" content="noindex,nofollow">')
    s = s.replace('<h1>Data Pewarta &amp; Pengajar</h1>', '<h1>Data Pewarta &amp; Pengajar <span class="lengkap">(Versi Koordinator)</span></h1>')
    # 6. Login & pemuat data.
    s = s.replace('</body>', LOADER.replace('VERSI', VERSI) + '</body>', 1)

    # Pengaman: halaman ini tidak boleh membawa data pribadi.
    data = re.search(r'<script id="data" type="application/json">(.*?)</script>', s, re.S).group(1)
    assert data == '{}', 'data masih terbawa'
    os.makedirs(os.path.dirname(TUJUAN), exist_ok=True)
    open(TUJUAN, 'w', encoding='utf-8').write(s)
    print('ditulis:', os.path.relpath(TUJUAN, AKAR), len(s), 'byte')


# ---------------------------------------------------------------------------
# Halaman Harian: dibuat dari artifact "Harian_Kalender BPK" (index.html).
#     python3 member/buat_halaman_member.py --harian path/ke/index.html
# File pendukung (logo.png, setujui-awal.json) diletakkan di member/harian/.
# ---------------------------------------------------------------------------
TUJUAN_HARIAN = os.path.join(AKAR, 'member', 'harian', 'index.html')

NAV_HARIAN = """<style>
.sitenav{flex:none;background:#1d1012;color:#fff;font:600 15px/1.2 "Plus Jakarta Sans",system-ui,sans-serif;padding:0 max(5vw,16px)}
.sitenav .sn-in{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;max-width:1320px;margin:0 auto}
.sitenav .sn-in::-webkit-scrollbar{display:none}
.sitenav a{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 14px;color:#f3e6e7;text-decoration:none;border-bottom:3px solid transparent;white-space:nowrap}
.sitenav a:hover{color:#fff;background:rgba(255,255,255,.08)}
.sitenav a[aria-current=page]{color:#fff;border-bottom-color:#c9a227}
.sitenav a.sn-home{font-weight:800;padding-left:0;margin-right:8px;color:#c9a227}
.sitenav a:focus-visible{outline:3px solid #c9a227;outline-offset:-3px}
.sitenav .sn-s{display:none}
@media(max-width:480px){.sitenav .sn-l{display:none}.sitenav .sn-s{display:inline}.sitenav a{padding:0 12px}}
.sitenav{--sn-aktif-teks:#fff}
</style>
<nav class="sitenav" aria-label="Navigasi situs"><div class="sn-in"><a class="sn-home" href="../../"><span class="sn-l">Beranda</span><span class="sn-s">Beranda</span></a><a href="./" aria-current="page"><span class="sn-l">Versi Harian</span><span class="sn-s">Harian</span></a></div></nav>
"""

SHIM_HARIAN = r"""<script src="../nav.js?v=VERSI" defer></script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js" integrity="sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7" crossorigin="anonymous"></script>
<script src="../config.js?v=VERSI"></script>
<script src="../akses.js?v=VERSI"></script>
<script>
(function () {
  var sb = null, M = {}, UID = null, ISI = [];
  var T = 'harian_catatan';
  function ref(path) {
    var r = {
      get: async function () {
        var q = await sb.from(T).select('isi').eq('path', path).maybeSingle();
        if (q.error) throw q.error;
        return { exists: !!q.data, data: function () { return q.data ? q.data.isi : undefined; } };
      },
      set: async function (obj) {
        var q = await sb.from(T).upsert({ path: path, isi: obj, diubah: new Date().toISOString() });
        if (q.error) throw q.error;
      },
      onSnapshot: function (cb, err) {
        // Cek dulu kolom "diubah" (kecil); isi lengkap hanya diambil bila berubah.
        var tanda = async function () {
          var q = await sb.from(T).select('diubah').eq('path', path).maybeSingle();
          if (q.error) throw q.error;
          return q.data ? q.data.diubah : '-';
        };
        return pantau(r.get, cb, err, tanda);
      }
    };
    return r;
  }
  function koleksi(nama) {
    var awal = nama + '/';
    var ambil = async function () {
      var q = await sb.from(T).select('path,isi').like('path', awal + '%');
      if (q.error) throw q.error;
      var docs = q.data.map(function (x) { return { id: x.path.slice(awal.length), data: function () { return x.isi; } }; });
      return { docs: docs, size: docs.length };
    };
    var tanda = async function () {
      var q = await sb.from(T).select('path,diubah').like('path', awal + '%');
      if (q.error) throw q.error;
      return q.data.map(function (x) { return x.path + '@' + x.diubah; }).sort().join('|');
    };
    return { doc: function (id) { return ref(awal + id); }, onSnapshot: function (cb, err) { return pantau(ambil, cb, err, tanda); } };
  }
  // Pengganti "onSnapshot": baca sekarang, lalu tiap 30 detik (hanya saat halaman terlihat)
  // periksa tanda perubahan; data lengkap diambil ulang hanya bila ada yang berubah.
  function pantau(ambil, cb, err, tanda) {
    var mati = false, akhir = null, sibuk = false;
    var muat = function () { return ambil().then(function (s) { if (!mati) cb(s); }); };
    var jalan = async function (paksa) {
      if (mati || sibuk || (!paksa && document.visibilityState !== 'visible')) return;
      sibuk = true;
      try {
        var t = tanda ? await tanda() : null;
        if (paksa || !tanda || t !== akhir) { await muat(); akhir = t; }
      } catch (e) { if (!mati && err) err(e); }
      sibuk = false;
    };
    jalan(true);
    var t = setInterval(function () { jalan(false); }, 30000);
    var v = function () { if (document.visibilityState === 'visible') jalan(false); };
    document.addEventListener('visibilitychange', v);
    return function () { mati = true; clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }
  var DB = { doc: ref, collection: koleksi };
  var USER = {
    id: async function () { return UID; },
    isOwner: async function () { return !!M.admin; },
    canEdit: async function () { return !!M.penyetuju; }
  };
  window.claude = { use: async function (n) { return n === 'db' ? DB : n === 'user' ? USER : null; } };
  // Simpan hasil Import CSV ke data_halaman 'harian' (sama dengan halaman Unggah Data).
  window.BPKSimpanHarian = async function (all, at) {
    var B = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    var w = new Date(at + 7 * 3600000);
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var label = w.getUTCDate() + ' ' + B[w.getUTCMonth()] + ' ' + w.getUTCFullYear() + ', ' + p2(w.getUTCHours()) + '.' + p2(w.getUTCMinutes()) + ' WIB';
    var q = await sb.from('data_halaman').upsert({ id: 'harian', isi: JSON.stringify(all), label: label, diperbarui: new Date(at).toISOString() });
    if (q.error) throw q.error;
  };
  window.BPKHarianData = function () {
    return Promise.resolve({ ok: true, json: function () { return Promise.resolve(ISI); } });
  };
  BPKMember.mulai({
    hal: 'harian',
    judul: 'Kalender Kegiatan (Versi Harian)',
    akar: '../../',
    siap: async function (x) {
      sb = x.sb; M = x.member; UID = x.user.id;
      window.BPK_UNGGAH = !!(M.admin || M.unggah_harian);
      var d = await BPKMember.ambilData('harian');
      ISI = JSON.parse(d.isi);
      window.BPK_SNAP_AT = Date.parse(d.diperbarui) || 0;
      var a = document.getElementById('bpk-app'), s = document.createElement('script');
      s.textContent = a.textContent;
      a.after(s);
    }
  });
})();
</script>
"""


def harian(sumber):
    s = open(sumber, encoding='utf-8').read()
    i = s.index('<script>', s.index('<body'))
    s = s[:i] + '<script type="text/x-bpk-app" id="bpk-app">' + s[i + len('<script>'):]
    assert s.count("fetch('data.json')") == 1, 'pemuat data.json tidak ditemukan'
    s = s.replace("fetch('data.json')", 'BPKHarianData()')
    s, n = re.subn(r'const SNAP_AT=(\+new Date\([^)]*\));', r'const SNAP_AT=window.BPK_SNAP_AT||\1;', s, count=1)
    assert n == 1, 'SNAP_AT tidak ditemukan'
    # Data kegiatan hanya berubah lewat halaman Unggah Data (admin):
    # tombol "Perbarui data" / "Import CSV" dihilangkan, dan data hasil Import CSV lama di database tidak dipakai.
    # Tombol "Import CSV" dihilangkan untuk semua akun (24 Des 2026, permintaan pengguna; CSV tetap bisa lewat Unggah Data);
    # hasilnya disimpan ke tempat yang sama dengan halaman Unggah Data (data_halaman 'harian').
    s, n = re.subn(r'function tombol\(\)\{[^}]*\}', "function tombol(){$('liveB').hidden=true;$('csvB').hidden=true}", s, count=1)
    assert n == 1, 'fungsi tombol tidak ditemukan'
    s, n = re.subn(r'async function simpan\(all,at\)\{.*?\}\}(?=\s*function csv\()',
                   "async function simpan(all,at){try{await window.BPKSimpanHarian(all,at);lapor('Data berhasil diperbarui untuk semua orang.')}"
                   "catch(e){lapor('Data terbaru tampil di layar Anda, tetapi gagal disimpan untuk semua orang. Coba lagi.')}}", s, count=1, flags=re.S)
    assert n == 1, 'fungsi simpan tidak ditemukan'
    lama = "if(!DB)return;const m=await DB.doc('kalender/meta').get();"
    assert s.count(lama) == 1, 'pemuat kalender/meta tidak ditemukan'
    s = s.replace(lama, "return;const m=await DB.doc('kalender/meta').get();")
    s = s.replace('<body>', '<body>\n' + NAV_HARIAN, 1)
    if 'rel="icon"' not in s:
        s = s.replace('</head>', '<link rel="icon" type="image/png" sizes="64x64" href="../../favicon.png">\n'
                      '<link rel="icon" type="image/png" sizes="512x512" href="../../favicon-512.png">\n'
                      '<link rel="apple-touch-icon" href="../../apple-touch-icon.png">\n</head>', 1)
    s = sisip_sticky(s)
    s = re.sub(r'<title>([^<]*)</title>', r'<title>Kalender Kegiatan BPK (Versi Harian)</title><meta name="robots" content="noindex,nofollow">', s, count=1)
    s = s.replace('</body>', SHIM_HARIAN.replace('VERSI', VERSI) + '</body>', 1)
    assert 'data.json' not in s
    os.makedirs(os.path.dirname(TUJUAN_HARIAN), exist_ok=True)
    open(TUJUAN_HARIAN, 'w', encoding='utf-8').write(s)
    print('ditulis:', os.path.relpath(TUJUAN_HARIAN, AKAR), len(s), 'byte')


# ---------------------------------------------------------------------------
# Halaman Tim FKPP: dibuat dari artifact "Tim FKPP" (index.html).
#     python3 member/buat_halaman_member.py --fkpp path/ke/index.html
# Data (blok id="data") TIDAK ikut: diunggah terpisah sebagai data-fkpp.json di Unggah Data.
# Foto: dipakai dari pewarta/foto bila ada; foto tambahan di member/fkpp/foto/.
# Tambah perutusan: lewat Apps Script member/fkpp-tulis.gs (alamatnya di config.js FKPP_TULIS_URL).
# Sumber tanpa data disimpan di member/sumber/fkpp-artifact.html.
# ---------------------------------------------------------------------------
TUJUAN_FKPP = os.path.join(AKAR, 'member', 'fkpp', 'index.html')
SUMBER_FKPP = os.path.join(AKAR, 'member', 'sumber', 'fkpp-artifact.html')

# Tab Pewarta umum tidak ditampilkan di halaman member; Versi Harian juga tidak menampilkan tab Kalender umum.
# (Di halaman umum, member/nav.js yang menyembunyikannya setelah login.)
TAB_KALENDER = '<a href="../../kalender/"><span class="sn-l">Kalender Kegiatan</span><span class="sn-s">Kalender</span></a>'
TAB_PEWARTA = '<a href="../../pewarta/"><span class="sn-l">Pewarta &amp; Pengajar</span><span class="sn-s">Pewarta</span></a>'
TAB_HARIAN = '<a href="./" aria-current="page"><span class="sn-l">Versi Harian</span>'
assert NAV_HARIAN.count(TAB_HARIAN) == 1
NAV_FKPP = NAV_HARIAN.replace(TAB_HARIAN, TAB_KALENDER + TAB_HARIAN).replace(
    '<a href="./" aria-current="page"><span class="sn-l">Versi Harian</span><span class="sn-s">Harian</span></a>',
    '<a href="./" aria-current="page"><span class="sn-l">Tim FKPP</span><span class="sn-s">FKPP</span></a>')

LOADER_FKPP = r"""<script src="../nav.js?v=VERSI" defer></script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js" integrity="sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7" crossorigin="anonymous"></script>
<script src="../config.js?v=VERSI"></script>
<script src="../akses.js?v=VERSI"></script>
<script>
// "Tambah perutusan": ditulis ke Google Sheet lewat Apps Script (member/fkpp-tulis.gs).
// Hanya akun dengan hak fkpp_tulis (atau admin); hak itu diperiksa lagi oleh skripnya.
(function () {
  var M = {};
  var URL = (window.BPK_SUPABASE || {}).FKPP_TULIS_URL || '';
  var boleh = function () { return !!(M.fkpp_tulis || M.admin); };
  var USER = {
    id: async function () { return null; },
    isOwner: async function () { return !!M.admin; },
    canEdit: async function () { return boleh(); },
    profiles: async function () { return {}; }
  };
  var MCP = {
    callTool: async function (srv, tool, input) {
      var ses = await BPKMember.client().auth.getSession();
      var token = ses && ses.data && ses.data.session ? ses.data.session.access_token : '';
      var r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: token, tool: tool, input: input }) });
      var j = await r.json();
      if (!j.ok) throw new Error(j.pesan || 'Gagal');
      return j.hasil;
    }
  };
  window.claude = { use: async function (n) { return n === 'user' ? USER : (n === 'mcp' && URL && boleh()) ? MCP : null; } };
  window.BPKFkppMember = function (m) { M = m || {}; };
})();
BPKMember.mulai({
  hal: 'fkpp',
  judul: 'Tim FKPP',
  akar: '../../',
  siap: async function (x) {
    window.BPKFkppMember(x.member);
    var d = await BPKMember.ambilData('fkpp');
    var D = JSON.parse(d.isi);
    if (!D.updated && d.label) D.updated = d.label;
    document.getElementById('data').textContent = JSON.stringify(D);
    var a = document.getElementById('bpk-app'), s = document.createElement('script');
    s.textContent = a.textContent;
    a.after(s);
  }
});
</script>
"""


def fkpp(sumber):
    import json
    s = open(sumber, encoding='utf-8').read()
    # 1. Buang data pribadi; simpan sumber tanpa data di repo.
    s, n = re.subn(r'(<script id="data" type="application/json">).*?(</script>)', r'\1{}\2', s, count=1, flags=re.S)
    assert n == 1, 'blok data tidak ditemukan'
    os.makedirs(os.path.dirname(SUMBER_FKPP), exist_ok=True)
    if os.path.abspath(sumber) != os.path.abspath(SUMBER_FKPP):
        open(SUMBER_FKPP, 'w', encoding='utf-8').write(s)
    # 2. Foto: pakai pewarta/foto bila ada, selain itu member/fkpp/foto.
    m = re.search(r'(<script id="foto" type="application/json">)(.*?)(</script>)', s, re.S)
    F = json.loads(m.group(2))
    ada = set(os.listdir(os.path.join(AKAR, 'pewarta', 'foto')))
    sendiri = set(os.listdir(os.path.join(AKAR, 'member', 'fkpp', 'foto'))) if os.path.isdir(os.path.join(AKAR, 'member', 'fkpp', 'foto')) else set()
    for k, v in list(F.items()):
        b = os.path.basename(v)
        if b in ada: F[k] = '../../pewarta/foto/' + b
        elif b in sendiri: F[k] = 'foto/' + b
        else: del F[k]
    # foto halaman umum untuk nama yang belum ada di peta (mis. foto baru)
    P = re.search(r'<script id="data" type="application/json">(.*?)</script>',
                  open(os.path.join(AKAR, 'pewarta', 'index.html'), encoding='utf-8').read(), re.S).group(1)
    P = json.loads(P)
    for r in (P.get('rows') or []) + (P.get('pewarta') or []):
        if r.get('ph') and r['n'] not in F and os.path.basename(r['ph']) in ada:
            F[r['n']] = '../../pewarta/foto/' + os.path.basename(r['ph'])
    s = s[:m.start()] + m.group(1) + json.dumps(F, ensure_ascii=False) + m.group(3) + s[m.end():]
    lama = r"!/^fotob?\/[a-z0-9-]+\.jpg$/.test(o[k])"
    assert s.count(lama) == 1, 'penyaring foto tidak ditemukan'
    s = s.replace(lama, r"!/^(\.\.\/\.\.\/(pewarta|struktur)\/)?foto[b]?\/(pd\/)?[a-z0-9-]+\.(jpg|webp)$/.test(o[k])")
    # 3. Skrip utama ditunda sampai data siap.
    i = s.index('<script id="data"')
    j = s.index('<script>', i)
    s = s[:j] + '<script type="text/x-bpk-app" id="bpk-app">' + s[j + len('<script>'):]
    # 4. Menu situs, ikon, judul, login.
    s = s.replace('<body>', '<body>\n' + NAV_FKPP, 1)
    if 'rel="icon"' not in s:
        s = s.replace('</head>', '<link rel="icon" type="image/png" sizes="64x64" href="../../favicon.png">\n'
                      '<link rel="icon" type="image/png" sizes="512x512" href="../../favicon-512.png">\n'
                      '<link rel="apple-touch-icon" href="../../apple-touch-icon.png">\n</head>', 1)
    s = sisip_sticky(s)
    s = re.sub(r'<title>([^<]*)</title>', r'<title>Tim FKPP</title><meta name="robots" content="noindex,nofollow">', s, count=1)
    s = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', s, count=1)
    # Teks form Tambah perutusan disesuaikan untuk situs.
    for a, b in [("'Terhubung. Data ditulis memakai akun Google Anda. Isian dari anggota tim yang masuk antrean bisa Anda kirim ke Sheet di bagian bawah.'",
                  "'Terhubung. Data langsung ditulis ke Google Sheet (tab 7. Data Perutusan).'"),
                 ('Supaya terlihat permanen untuk semua yang membuka, minta Claude "perbarui data".',
                  'Tabel di halaman ini untuk semua orang ikut berubah setelah data Tim FKPP diperbarui.'),
                 ("'Form ini belum bisa dipakai di tampilan ini. Buka artifact di claude.ai dengan akun yang diundang sebagai Editor.'",
                  "'Form ini belum aktif: alamat skrip Google Sheet belum diisi di member/config.js.'"),
                 ("'Tab ini hanya untuk pemilik artifact dan orang yang diberi akses edit.'",
                  "'Tab ini hanya untuk akun yang diberi hak menambah data perutusan.'"),
                 ("'Akun Google Anda belum punya akses EDIT ke sheet ini. Minta pemilik sheet (fkppbpk@gmail.com) memberi akses Editor.'",
                  "'Akun ini belum diberi hak menambah data perutusan. Minta admin mencentang kolom fkpp_tulis.'")]:
        assert s.count(a) == 1, a
        s = s.replace(a, b)
    s = s.replace('</body>', LOADER_FKPP.replace('VERSI', VERSI) + '</body>', 1)
    data = re.search(r'<script id="data" type="application/json">(.*?)</script>', s, re.S).group(1)
    assert data == '{}', 'data masih terbawa'
    assert not re.search(r'\+62[ \d-]{8,}', s), 'nomor HP terbawa'
    os.makedirs(os.path.dirname(TUJUAN_FKPP), exist_ok=True)
    open(TUJUAN_FKPP, 'w', encoding='utf-8').write(s)
    print('ditulis:', os.path.relpath(TUJUAN_FKPP, AKAR), len(s), 'byte;', len(F), 'foto')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--harian':
        harian(sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] == '--fkpp':
        fkpp(sys.argv[2])
    else:
        main()
