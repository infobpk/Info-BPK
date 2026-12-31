#!/usr/bin/env python3
"""Membuat kalender/pdpkk.json: pertemuan rutin & seminar PDPKK/Komkat/Perduki (tanpa data pribadi).

  python3 kalender/buat_pdpkk.py [--sp sp.json --perutusan perutusan.json] [--jam jam.json] [--hari-ini YYYY-MM-DD]

- Rutin   : dari DEK di laporan/laporan.js (jadwal PD, sama dengan Struktur). Nama koordinator TIDAK ikut.
- Seminar : tab "8. SP" (jenis & PD) digabung dengan tab "7. Data Perutusan" (tanggal tiap sesi), hasil get_values {"values": [...]}.
            Nama pengajar TIDAK ikut. Tanpa kedua file ini, seminar yang lama dipertahankan.
- Jam     : sama dengan jam pertemuan rutin PD. Seminar weekend: tulis jam dari surat perutusan di --jam, {"066-SHDR": "09.00"}.
"""
import argparse, datetime, json, os, re, sys
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
ROMAWI = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5}
BLN = {'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'mei': 5, 'jun': 6, 'jul': 7, 'agu': 8, 'agt': 8, 'ags': 8, 'sep': 9, 'okt': 10, 'nov': 11, 'des': 12}
NAMA = {'SHDR': 'Seminar Hidup Dalam Roh', 'PHDR': 'Pertumbuhan Hidup Dalam Roh', 'DKK': 'Dasar Kedewasaan Kristiani', 'MYS': 'Murid Yang Sejati',
        'GDK': 'Gambar Diri Kristiani', 'DKR': 'Dasar-dasar Kepemimpinan Rohani', 'KKRK': 'Mengenal Karunia & Karisma Roh Kudus', 'PLB': 'Penyembuhan Luka Batin'}


def rutin():
    s = open(os.path.join(A, 'laporan', 'laporan.js'), encoding='utf-8').read()
    i = s.index('const DEK=') + len('const DEK=')
    dek = json.JSONDecoder().raw_decode(s[i:])[0]
    out = []
    for d, daftar in dek:
        for nama, _koordinator, jadwal in daftar:
            if nama.startswith('Koordinator '):
                continue
            t = (jadwal or '').strip()
            x = {'n': nama, 'dek': d, 'h': next((k for k, h in enumerate(HARI) if t.startswith(h)), -1), 'j': '', 'ke': None, 't': t}
            if x['h'] >= 0:
                m = re.search(r'pk\s*(\d{1,2}\.\d\d)', t)
                x['j'] = m.group(1).zfill(5) if m else ''
                sisa = re.sub(r'pk\s*[\d.\-]+', '', t.replace(HARI[x['h']], ''))
                ke = [ROMAWI.get(k) or int(k) for k in re.findall(r'\b(IV|III|II|V|I|[1-5])\b', sisa)]
                if re.search(r'sebulan|tiap \d+ bln', sisa, re.I):
                    x['ke'] = []            # minggunya tidak diketahui: tidak ditaruh di tanggal tertentu
                elif re.search(r'kecuali', sisa):
                    ke = ke or ([1] if 'pertama' in sisa else [])
                    x['ke'] = [k for k in range(1, 6) if k not in ke]
                elif ke:
                    x['ke'] = sorted(set(ke))
            out.append(x)
    return out


def seminar(fsp, fdp, jam, R, kini):
    sp = json.load(open(fsp, encoding='utf-8'))['values']
    dp = json.load(open(fdp, encoding='utf-8'))['values']
    awal = next(i for i, r in enumerate(sp) if r and r[0] == 'No SP') + 1
    sesi, gagal = {}, []
    for r in dp:
        if not r or not str(r[0]).strip().isdigit():
            continue
        for c in r[3:]:
            if not re.match(r'\s*\d{3}\b', c):
                continue
            m = re.match(r'\s*(\d{3})\S*?\s*,?\s*([A-Z]+)\s*([^,]*),*\s*(.*?)[, ]*(\d{1,2})\s*([A-Za-z]+)\s*(20\d\d)', c)
            b = m and BLN.get(m.group(6)[:3].lower())
            try:
                t = datetime.date(int(m.group(7)), b, int(m.group(5))).isoformat()
            except (TypeError, ValueError):
                gagal.append(c)
                continue
            sesi.setdefault((m.group(1), m.group(2)), set()).add((t, m.group(3).strip()))
    nm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
    out = []
    for i, r in enumerate(sp[awal:], awal + 1):
        r = (list(r) + [''] * 5)[:5]
        if not (r[0] and r[1] and r[2]):
            if any(r):
                print('8. SP baris %d belum lengkap, dilewati:' % i, [x for x in r if x])
            continue
        s = sorted(sesi.get((r[0], r[1]), ()))
        if not s or s[-1][0] < kini:
            continue
        p = next((x for x in R if nm(x['n']) == nm(r[2] + r[3])), None) or next((x for x in R if nm(x['n']) == nm(r[2])), None)
        if not p:
            print('PERIKSA: PD tidak ada di daftar jadwal:', r[2], r[3])
        T = []
        for t, k in s:
            h = datetime.date.fromisoformat(t).isoweekday() % 7
            j = jam.get(r[0] + '-' + r[1]) or (p['j'] if p and (h not in (0, 6) or p['h'] == h) else '')
            if not j:
                print('PERIKSA: jam belum ada (lihat surat perutusan):', r[0], r[1], r[2], t)
            T.append({'tgl': t, 's': {'P': 'Pendahuluan', 'PT': 'Pembekalan tim'}.get(k, 'Sesi ' + k if k else ''), 'j': j})
        out.append({'k': r[1], 'n': NAMA.get(r[1], r[1]), 'pd': p['n'] if p else ', '.join(x for x in r[2:4] if x), 'dek': p['dek'] if p else r[4], 't': T})
    if gagal:
        print('Tanggal tidak terbaca di 7. Data Perutusan:', gagal)
    return sorted(out, key=lambda x: x['t'][0]['tgl'])


a = argparse.ArgumentParser()
a.add_argument('--sp'); a.add_argument('--perutusan'); a.add_argument('--jam'); a.add_argument('--hari-ini', default=datetime.date.today().isoformat())
o = a.parse_args()
keluar = os.path.join(A, 'kalender', 'pdpkk.json')
R = rutin()
if o.sp and o.perutusan:
    SM = seminar(o.sp, o.perutusan, json.load(open(o.jam)) if o.jam else {}, R, o.hari_ini)
else:
    SM = json.load(open(keluar, encoding='utf-8'))['seminar'] if os.path.exists(keluar) else []
teks = json.dumps({'rutin': R, 'seminar': SM}, ensure_ascii=False, separators=(',', ':'))
if re.search(r'(\+?62|0)8\d{7,}', teks):
    sys.exit('BERHENTI: ada nomor HP di hasil.')
open(keluar, 'w', encoding='utf-8').write(teks.replace('},{"n"', '},\n{"n"') + '\n')
print(len(R), 'PD;', sum(1 for x in R if x['h'] < 0 or x['ke'] == []), 'tanpa tanggal pasti;', len(SM), 'seminar mendatang')
