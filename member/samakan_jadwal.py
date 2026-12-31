#!/usr/bin/env python3
"""Sumber jadwal PD = Sheet Tim FKPP tab "6. Data PD" kolom G (keputusan pengguna 31 Des 2026).

  python3 member/samakan_jadwal.py sheet6.json ~/work/rahasia/data-struktur.json

sheet6.json = hasil get_values '6. Data PD'!A1:G200 ({"values": [...]}).
Menyamakan jadwal di data Struktur (RAHASIA, ditulis di tempat) dan DEK di laporan/laporan.js.
Jadwal KOSONG di sheet tidak menghapus jadwal lama; hanya dilaporkan. Nama PD yang tidak cocok juga dilaporkan.
Sesudahnya: buat_struktur.py, kalender/buat_pdpkk.py, lalu tulis data Struktur ke Supabase (baris 'struktur')."""
import json, os, re, sys
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
nm = lambda s: re.sub(r'[^a-z0-9]', '', (s or '').lower())
V = json.load(open(sys.argv[1], encoding='utf-8'))['values']
assert V[0][2] == 'Nama PD' and V[0][6] == 'Jadwal PD', 'susunan kolom sheet 6 berubah, periksa dulu'
S = {}
for r in V[1:]:
    r = (list(r) + [''] * 7)[:7]
    if r[2] == 'FKPPD':   # sesudah ini daftar FKPPD/FKPMD, bukan PD
        break
    if r[1] and r[2]:
        for k in {(nm(r[1]), nm(r[2])), ('', nm(r[2] + r[3])), ('', nm(r[2]))}:
            S.setdefault(k, r[6].strip())
lapor = []


def baru(nama, paroki, lama, tempat, area=''):
    j = next((S[k] for k in ((nm(area), nm(nama)), ('', nm(nama + (paroki or ''))), ('', nm(nama))) if k in S), None)
    if j is None:
        lapor.append('%s: tidak ada di sheet 6: %s' % (tempat, nama))
    elif not j and lama:
        lapor.append('%s: jadwal kosong di sheet 6, yang lama dipertahankan: %s = %s' % (tempat, nama, lama))
    elif j and j != lama:
        print('%s: %s | %s -> %s' % (tempat, nama, lama or '(kosong)', j))
        return j
    return lama


T = json.load(open(sys.argv[2], encoding='utf-8'))
for a in T['areas']:
    for p in a['pd']:
        p['jadwal'] = baru(p['nama'], p.get('paroki'), p.get('jadwal') or '', 'Struktur', a['area'])
json.dump(T, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
f = os.path.join(A, 'laporan', 'laporan.js')
s = open(f, encoding='utf-8').read()
i = s.index('const DEK=') + len('const DEK=')
D, n = json.JSONDecoder().raw_decode(s[i:])
for d, L in D:
    for x in L:
        if not x[0].startswith('Koordinator '):
            x[2] = baru(x[0], '', x[2], 'DEK')
c = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
open(f, 'w', encoding='utf-8').write(s[:i] + '[\n' + ',\n'.join(c(x) for x in D) + '\n]' + s[i + n:])
print('\n'.join(lapor) or 'Tidak ada yang perlu diperiksa.')
