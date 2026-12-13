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
"""
import os
import re
import sys

import time
VERSI = time.strftime('%Y%m%d%H%M')
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUMBER = os.path.join(AKAR, 'pewarta', 'index.html')
TUJUAN = os.path.join(AKAR, 'member', 'koordinator', 'index.html')

LOADER = r'''<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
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
</style>"""


def sisip_sticky(s):
    s = re.sub(r'<style id="bpk-sticky">.*?</style>\n?', '', s, flags=re.S)
    return s.replace('<body>', '<body>\n' + STICKY, 1)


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
</style>
<nav class="sitenav" aria-label="Navigasi situs"><div class="sn-in"><a class="sn-home" href="../../"><span class="sn-l">Halaman Utama</span><span class="sn-s">Utama</span></a><a href="../../kalender/"><span class="sn-l">Kalender Kegiatan</span><span class="sn-s">Kalender</span></a><a href="../../pewarta/"><span class="sn-l">Pewarta &amp; Pengajar</span><span class="sn-s">Pewarta</span></a><a href="./" aria-current="page"><span class="sn-l">Versi Harian</span><span class="sn-s">Harian</span></a></div></nav>
"""

SHIM_HARIAN = r"""<script src="../nav.js?v=VERSI" defer></script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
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
      onSnapshot: function (cb, err) { return pantau(r.get, cb, err); }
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
    return { doc: function (id) { return ref(awal + id); }, onSnapshot: function (cb, err) { return pantau(ambil, cb, err); } };
  }
  // Pengganti "onSnapshot": baca sekarang, lalu baca ulang tiap 30 detik dan saat halaman dibuka lagi.
  function pantau(ambil, cb, err) {
    var mati = false;
    var jalan = function () { if (!mati) ambil().then(function (s) { if (!mati) cb(s); }, function (e) { if (!mati && err) err(e); }); };
    jalan();
    var t = setInterval(jalan, 30000);
    var v = function () { if (document.visibilityState === 'visible') jalan(); };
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
  window.BPKHarianData = function () {
    return Promise.resolve({ ok: true, json: function () { return Promise.resolve(ISI); } });
  };
  BPKMember.mulai({
    hal: 'harian',
    judul: 'Kalender Kegiatan (Versi Harian)',
    akar: '../../',
    siap: async function (x) {
      sb = x.sb; M = x.member; UID = x.user.id;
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
    s = s.replace('<body>', '<body>\n' + NAV_HARIAN, 1)
    s = sisip_sticky(s)
    s = re.sub(r'<title>([^<]*)</title>', r'<title>Kalender Kegiatan BPK (Versi Harian)</title><meta name="robots" content="noindex,nofollow">', s, count=1)
    s = s.replace('</body>', SHIM_HARIAN.replace('VERSI', VERSI) + '</body>', 1)
    assert 'data.json' not in s
    os.makedirs(os.path.dirname(TUJUAN_HARIAN), exist_ok=True)
    open(TUJUAN_HARIAN, 'w', encoding='utf-8').write(s)
    print('ditulis:', os.path.relpath(TUJUAN_HARIAN, AKAR), len(s), 'byte')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--harian':
        harian(sys.argv[2])
    else:
        main()
