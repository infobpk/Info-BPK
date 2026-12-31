#!/usr/bin/env python3
"""Buat halaman Struktur Pengurus (umum dan member) dari member/sumber/struktur-artifact.html.

    python3 member/buat_struktur.py path/ke/data-struktur.json

data-struktur.json (RAHASIA, jangan dimasukkan ke repo) berisi data lengkap {"areas": [...], "struct": {...}}
termasuk nomor WA. Skrip ini menulis:
  - struktur/index.html          : versi umum, nomor WA DIHAPUS, data ikut di halaman.
  - member/struktur/index.html   : versi member (Harian, Koordinator, Tim FKPP, Admin), tanpa data;
                                   data lengkap dengan nomor WA diambil dari Supabase (data_halaman id 'struktur').
Foto ada di struktur/foto/ (dipakai kedua versi).
Data lengkap diunggah ke Supabase terpisah (lihat member/struktur.sql).
"""
import json
import os
import re
import sys
import time

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUMBER = os.path.join(AKAR, 'member', 'sumber', 'struktur-artifact.html')
UMUM = os.path.join(AKAR, 'struktur', 'index.html')
MEMBER = os.path.join(AKAR, 'member', 'struktur', 'index.html')
VERSI = time.strftime('%Y%m%d%H%M')
KUNCI_WA = {'wa', 'koord_wa', 'mod_wa'}

sys.path.insert(0, os.path.join(AKAR, 'member'))
from buat_halaman_member import STICKY  # noqa: E402

NAV_CSS = """<style>
.sitenav{flex:none;position:relative;z-index:50;background:#1d1012;color:#fff;font:600 15px/1.2 "Plus Jakarta Sans",system-ui,sans-serif;padding:0 max(5vw,16px)}
.sitenav .sn-in{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;max-width:1320px;margin:0 auto}
.sitenav .sn-in::-webkit-scrollbar{display:none}
.sitenav a{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 14px;color:#f3e6e7;text-decoration:none;border-bottom:3px solid transparent;white-space:nowrap}
.sitenav a:hover{color:#fff;background:rgba(255,255,255,.08)}
.sitenav a[aria-current=page]{color:#fff;border-bottom-color:#c9a227}
.sitenav a.sn-home{font-weight:800;letter-spacing:.01em;padding-left:0;margin-right:8px;color:#c9a227}
.sitenav a.sn-home:hover{background:none;color:#e3be4a}
.sitenav a:focus-visible{outline:3px solid #c9a227;outline-offset:-3px}
/* tombol aktif di menu atas = warna banner judul halaman Struktur */
.sitenav{--band:#8a1a2c;--sn-aktif-teks:#fff}
.sitenav .sn-s{display:none}
@media(max-width:480px){.sitenav .sn-l{display:none}.sitenav .sn-s{display:inline}.sitenav a{padding:0 12px}}
@media print{.sitenav{display:none}}
</style>"""


def nav(akar, member):
    sini = '<a href="./" aria-current="page"><span class="sn-l">Struktur</span><span class="sn-s">Struktur</span></a>'
    if member:
        return ('<nav class="sitenav" aria-label="Navigasi situs"><div class="sn-in"><a class="sn-home" href="%s"><span class="sn-l">Beranda</span><span class="sn-s">Beranda</span></a>%s</div></nav>' % (akar, sini))
    return ('<nav class="sitenav" aria-label="Navigasi situs"><div class="sn-in"><a class="sn-home" href="%s"><span class="sn-l">Beranda</span><span class="sn-s">Beranda</span></a>'
            '<a href="%skalender/"><span class="sn-l">Kalender Kegiatan</span><span class="sn-s">Kalender</span></a>'
            '<a href="%spewarta/"><span class="sn-l">Pewarta &amp; Pengajar</span><span class="sn-s">Pewarta</span></a>%s</div></nav>' % (akar, akar, akar, sini))


def tanpa_wa(x):
    if isinstance(x, dict):
        return {k: ('' if k in KUNCI_WA else tanpa_wa(v)) for k, v in x.items()}
    if isinstance(x, list):
        return [tanpa_wa(v) for v in x]
    return x


def kepala(s, akar, judul_tambahan=''):
    ikon = ('<link rel="icon" type="image/png" sizes="64x64" href="%sfavicon.png">\n'
            '<link rel="icon" type="image/png" sizes="512x512" href="%sfavicon-512.png">\n'
            '<link rel="apple-touch-icon" href="%sapple-touch-icon.png">\n'
            '<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;800&display=swap" rel="stylesheet">\n' % (akar, akar, akar))
    s = s.replace('</head>', ikon + judul_tambahan + NAV_CSS + '\n</head>', 1)
    return s


def bangun(data_path):
    D = json.load(open(data_path, encoding='utf-8'))
    assert 'areas' in D and 'struct' in D, 'bukan data struktur'
    t = open(SUMBER, encoding='utf-8').read()
    assert t.count('const D=window.BPK_STRUKTUR;') == 1
    body = '<body>'
    assert t.count(body) == 1

    # --- versi umum ---
    pub = json.dumps(tanpa_wa(D), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    s = kepala(t, '../')
    s = s.replace(body, body + '\n' + STICKY + '\n' + nav('../', False) + '\n'
                  '<script>window.BPK_FOTO="";window.BPK_STRUKTUR=' + pub + ';</script>', 1)
    s = s.replace('</body>', '<script src="../member/nav.js?v=%s" defer></script>\n'
                  '<script src="../member/config.js?v=%s" defer></script>\n'
                  '<script src="../member/kunjungan.js?v=%s" data-hal="struktur" defer></script>\n</body>' % (VERSI, VERSI, VERSI), 1)
    # Pemeriksaan: tidak boleh ada nomor telepon di versi umum.
    sisa = [x for x in re.findall(r'\+6[12][\d ]{6,}|\(0\d{2}\)|\b\d{9,}\b', re.sub(r'\?v=\d{12}\b', '', s)) if x != VERSI]
    assert not sisa, 'masih ada nomor di versi umum: %r' % sisa[:5]
    os.makedirs(os.path.dirname(UMUM), exist_ok=True)
    open(UMUM, 'w', encoding='utf-8').write(s)
    print('ditulis:', os.path.relpath(UMUM, AKAR), len(s), 'byte')

    # --- versi member: data dari Supabase ---
    i = t.index('<script>', t.index('<div id="v-pd"'))
    m = t[:i] + '<script type="text/x-bpk-app" id="bpk-app">' + t[i + len('<script>'):]
    m = m.replace('"../kalender/', '"../../kalender/')   # logo kepala halaman
    m = kepala(m, '../../', '<meta name="robots" content="noindex,nofollow">\n')
    m = re.sub(r'<title>([^<]*)</title>', r'<title>\1 (Member)</title>', m, count=1)
    m = m.replace(body, body + '\n' + STICKY + '\n' + nav('../../', True), 1)
    loader = ('<script src="../nav.js?v=%(v)s" defer></script>\n'
              '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js" integrity="sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7" crossorigin="anonymous"></script>\n'
              '<script src="../config.js?v=%(v)s"></script>\n'
              '<script src="../akses.js?v=%(v)s"></script>\n'
              '<script>\n'
              'BPKMember.mulai({\n'
              '  hal: \'struktur\',\n'
              '  judul: \'Struktur Pengurus\',\n'
              '  akar: \'../../\',\n'
              '  siap: async function () {\n'
              '    var d = await BPKMember.ambilData(\'struktur\');\n'
              '    window.BPK_STRUKTUR = JSON.parse(d.isi);\n'
              '    window.BPK_FOTO = \'../../struktur/\';\n'
              '    var a = document.getElementById(\'bpk-app\'), s = document.createElement(\'script\');\n'
              '    s.textContent = a.textContent;\n'
              '    a.after(s);\n'
              '  }\n'
              '});\n'
              '</script>\n') % {'v': VERSI}
    m = m.replace('</body>', loader + '</body>', 1)
    assert not [x for x in re.findall(r'\+6[12][\d ]{6,}|\b\d{9,}\b', re.sub(r'\?v=\d{12}\b', '', m)) if x != VERSI]
    os.makedirs(os.path.dirname(MEMBER), exist_ok=True)
    open(MEMBER, 'w', encoding='utf-8').write(m)
    print('ditulis:', os.path.relpath(MEMBER, AKAR), len(m), 'byte')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    bangun(sys.argv[1])
