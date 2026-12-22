#!/usr/bin/env python3
"""Buat kalender/kelompok.json: daftar nama tiap kelompok "Wajib hadir" untuk kalender.

Sumber: data Struktur versi umum di struktur/index.html (window.BPK_STRUKTUR, TANPA nomor WA).
Jalankan dari folder repo setiap kali Struktur diperbarui:
    python3 kalender/buat_kelompok.py

Kelompok (keputusan pengguna, 22 Des 2026):
  HARIAN      Moderator, Penasehat, Koordinator Umum & Wakil, Sekretaris, Bendahara + semua Korbid
              (Korbid pasti Harian, Harian belum tentu Korbid; keputusan pengguna 22 Des 2026)
  KORBID      Ketua/Koordinator 6 bidang (termasuk Kepemudaan/YCCR)
  SEKSI       Semua pengurus unit di bawah 6 bidang (termasuk YCCR)
  KORDEK      Koordinator 9 dekenat + Koordinator Komunitas + Koordinator Perduki
  KOORDINATOR Koordinator PD, Komunitas, Kategorial, Chapter Perduki
  (INTI = HARIAN+KORBID+SEKSI+KORDEK dan PLENO = semuanya dijabarkan di skrip kalender, bukan di sini.)
"""
import json, os, re, sys

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUMBER = os.path.join(AKAR, 'struktur', 'index.html')
TUJUAN = os.path.join(AKAR, 'kalender', 'kelompok.json')


def judul(s):
    """'DEKENAT BARAT I' -> 'Dekenat Barat I', 'BEKASI' -> 'Bekasi'."""
    return ' '.join(w if w in ('I', 'II', 'III', 'IV') else w.capitalize() for w in s.split())


def main():
    h = open(SUMBER, encoding='utf-8').read()
    i = h.index('window.BPK_STRUKTUR=') + len('window.BPK_STRUKTUR=')
    d, _ = json.JSONDecoder().raw_decode(h[i:])
    st, areas = d['struct'], d['areas']
    orang = lambda L: [[x['jab'], x['nama']] for x in L if x.get('nama')]

    korbid = [{'j': '', 'p': [['Bidang ' + b['nama'], b['ketua']['nama']] for b in st['bidang'] if b.get('ketua', {}).get('nama')]}]

    harian = [{'j': 'Pengurus Harian', 'p': orang(st['pembina']) + orang(st['inti']) + orang(st['sekr']) + orang(st['bend'])},
              {'j': 'Ketua bidang (Korbid)', 'p': korbid[0]['p']}]

    seksi = []
    for b in st['bidang']:
        p = []
        for u in b['unit']:
            for x in u['p']:
                if not x.get('nama'): continue
                jab = x['jab']
                # tambahkan nama unit bila jabatannya umum (Ketua, Wakil, ...)
                if u['u'] and u['u'].lower() not in jab.lower() and u['u'] not in ('Pengurus', 'Seksi', 'Dekenat', 'Wakil koordinator', 'Pimpinan sekolah'):
                    jab = jab + ' ' + u['u']
                p.append([jab, x['nama']])
        if p: seksi.append({'j': 'Bidang ' + b['nama'], 'p': p})

    kordek, koord = [], []
    for a in areas:
        nm = a['area'].strip()
        up = nm.upper()
        if a.get('koord') and (up.startswith('DEKENAT') or up in ('BEKASI', 'KOMUNITAS', 'PERDUKI')):
            lab = {'BEKASI': 'Dekenat Bekasi', 'KOMUNITAS': 'Komunitas', 'PERDUKI': 'Perduki'}.get(up, judul(nm))
            kordek.append([lab, a['koord']])
        p = [[pd['nama'] + (' (' + pd['paroki'] + ')' if pd.get('paroki') else ''), pd['koord']] for pd in a['pd'] if pd.get('koord')]
        if p: koord.append({'j': {'BEKASI': 'Dekenat Bekasi'}.get(up, judul(nm)), 'p': p})
    kordek = [{'j': '', 'p': kordek}]

    def paket(nama, ket, grup):
        n = len({x[1].strip().lower() for g in grup for x in g['p']})
        return {'nama': nama, 'ket': ket, 'n': n, 'grup': grup}

    out = {
        'keterangan': 'Dibuat kalender/buat_kelompok.py dari data Struktur (tanpa nomor WA). INTI = Harian+Korbid+Seksi+Kordek; Pleno Besar = semua kelompok.',
        'urut': ['HARIAN', 'KORBID', 'SEKSI', 'KORDEK', 'KOORDINATOR'],
        'kelompok': {
            'HARIAN': paket('Harian', 'Moderator, Penasehat, Koordinator Umum & Wakil, Sekretaris, Bendahara, dan semua Korbid', harian),
            'KORBID': paket('Korbid', 'Ketua/Koordinator bidang', korbid),
            'SEKSI': paket('Seksi', 'Pengurus seksi/unit di bawah setiap bidang', seksi),
            'KORDEK': paket('Kordek', 'Koordinator dekenat, Komunitas & Perduki', kordek),
            'KOORDINATOR': paket('Koordinator', 'Koordinator PD, Komunitas, Kategorial & Chapter Perduki', koord),
        },
    }
    teks = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    if re.search(r'(\+?62|08)\d{7,}', teks): sys.exit('Berhenti: ada yang mirip nomor HP di kelompok.json')
    open(TUJUAN, 'w', encoding='utf-8').write(teks)
    for k in out['urut']:
        print('%-12s %3d orang' % (k, out['kelompok'][k]['n']))
    print('ditulis:', os.path.relpath(TUJUAN, AKAR))


if __name__ == '__main__':
    main()
