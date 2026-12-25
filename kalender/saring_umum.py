"""Sembunyikan kegiatan tertentu dari Kalender umum (tetap tampil di Versi Harian).

Daftar kegiatan yang disembunyikan disimpan di kalender/sembunyikan.json dalam bentuk
sidik (hash). Nama kegiatannya tidak tertulis, karena repo ini publik.

Pemakaian (dari folder repo):
  python3 kalender/saring_umum.py                      # saring kalender/kegiatan.json
  python3 kalender/saring_umum.py --tambah 2027-01-07 "Evaluasi SHDR"
  python3 kalender/saring_umum.py --hapus  2027-01-07 "Evaluasi SHDR"

Jalankan SETIAP KALI sesudah kalender/kegiatan.json dibuat ulang (kalender.py).
Kegiatan dikenali dari tanggal (YYYY-MM-DD) + nama kegiatan, tanpa membedakan huruf besar/kecil.
"""
import hashlib
import json
import os
import sys

DIR = os.path.dirname(os.path.abspath(__file__))
DAFTAR = os.path.join(DIR, 'sembunyikan.json')
DATA = os.path.join(DIR, 'kegiatan.json')


def sidik(tgl, nama):
    kunci = f"{(tgl or '').strip()}|{' '.join((nama or '').split()).casefold()}"
    return hashlib.sha256(kunci.encode('utf-8')).hexdigest()[:20]


def muat_daftar():
    if not os.path.exists(DAFTAR):
        return {"keterangan": "", "sidik": []}
    return json.load(open(DAFTAR, encoding='utf-8'))


def simpan_daftar(d):
    d['keterangan'] = ('Kegiatan yang tidak ditampilkan di Kalender umum (tetap ada di Versi Harian). '
                       'Isinya sidik tanggal+nama; kelola dengan kalender/saring_umum.py.')
    d['sidik'] = sorted(set(d['sidik']))
    with open(DAFTAR, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')


def main(argv):
    d = muat_daftar()
    if len(argv) == 3 and argv[0] in ('--tambah', '--hapus'):
        s = sidik(argv[1], argv[2])
        if argv[0] == '--tambah':
            d['sidik'].append(s)
        else:
            d['sidik'] = [x for x in d['sidik'] if x != s]
        simpan_daftar(d)
        print(f"{argv[0][2:]}: {argv[1]} {argv[2]}")
    elif argv:
        print(__doc__)
        return 1
    tutup = set(d['sidik'])
    keg = json.load(open(DATA, encoding='utf-8'))
    sisa = [e for e in keg if sidik(e.get('tgl'), e.get('nama')) not in tutup]
    dibuang = len(keg) - len(sisa)
    with open(DATA, 'w', encoding='utf-8') as f:
        json.dump(sisa, f, ensure_ascii=False)
    cocok = len(tutup) - len({sidik(e.get('tgl'), e.get('nama')) for e in keg} & tutup)
    print(f"Kalender umum: {len(sisa)} kegiatan ({dibuang} disembunyikan, daftar berisi {len(tutup)}).")
    if cocok:
        print(f"Catatan: {cocok} entri daftar tidak ditemukan di data (wajar kalau data ini sudah pernah disaring; kalau baru dibuat ulang, cek apakah tanggal/namanya berubah).")
    import buat_ics  # kalender langganan rapat wajib ikut diperbarui
    print('Kalender langganan rapat wajib:')
    buat_ics.main()
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
