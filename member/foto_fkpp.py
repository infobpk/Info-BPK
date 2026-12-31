#!/usr/bin/env python3
"""Menyalin peta foto halaman Struktur (const F) ke peta foto Tim FKPP (<script id="foto">), untuk Data PD.
Nama yang sudah ada di Tim FKPP tidak diubah. Jalankan setiap menambah foto di Struktur, dan sesudah buat_halaman_member.py --fkpp:  python3 member/foto_fkpp.py"""
import json, os, re
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(A, 'struktur', 'index.html'), encoding='utf-8').read()
F = json.JSONDecoder().raw_decode(s[s.index('const F={') + 8:])[0]
for f in ('member/fkpp/index.html',):
    p = os.path.join(A, f)
    t = open(p, encoding='utf-8').read()
    m = re.search(r'(<script id="foto" type="application/json">)(.*?)(</script>)', t, re.S)
    G = json.loads(m.group(2))
    n = 0
    for k, v in F.items():
        v = '../../' + (v[3:] if v.startswith('../') else 'struktur/' + v)
        if k not in G and os.path.exists(os.path.join(A, v[6:])):
            G[k] = v
            n += 1
    open(p, 'w', encoding='utf-8').write(t[:m.start(2)] + json.dumps(G, ensure_ascii=False).replace('</', '<\\/') + t[m.end(2):])
    print(f, '+%d foto, jumlah %d' % (n, len(G)))
