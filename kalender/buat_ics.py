"""Buat kalender langganan "Rapat wajib" (.ics) per kelompok dari kalender/kegiatan.json.

Pemakaian (dari folder repo):  python3 kalender/buat_ics.py
Dijalankan otomatis oleh kalender/saring_umum.py, jadi ikut diperbarui setiap data kalender diperbarui.

Hasil: kalender/ics/<kelompok>.ics, satu file untuk tiap gabungan kelompok (mis. kordek-koordinator.ics),
supaya orang dengan jabatan rangkap tidak melihat rapat yang sama dua kali. Nama file dipakai tombol
"Tambah ke kalender saya" di kalender/wajib-hadir.js; JANGAN diganti karena sudah dilanggan orang.
Isinya hanya data umum: nama rapat, waktu, tempat, seksi, kelompok wajib hadir.
"""
import datetime as D
import itertools
import json
import os

DIR = os.path.dirname(os.path.abspath(__file__))
URUT = ['HARIAN', 'SEKSI', 'KORDEK', 'KOORDINATOR']
NAMA = {'HARIAN': 'Harian', 'SEKSI': 'Seksi', 'KORDEK': 'Kordek', 'KOORDINATOR': 'Koordinator', 'FKPM': 'FKPM', 'FKPP': 'FKPP'}
# FKPM/FKPP belum punya akun: hanya ikut di kalender Admin (semua kelompok). URUT tetap 4, nama file lama jangan berubah.
SEMUA = tuple(URUT) + ('FKPM', 'FKPP')
WIB = D.timedelta(hours=7)


def esc(t):
    return str(t or '').replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\r', '').replace('\n', '\\n')


def lipat(b):
    """Baris iCalendar maksimal 75 byte; sambungannya diawali spasi."""
    out, kini = [], ''
    for c in b:
        if len((kini + c).encode()) > 74:
            out.append(kini)
            kini = ' '
        kini += c
    return '\r\n'.join(out + [kini])


def acara(e, cap):
    t0 = D.datetime.fromisoformat(e['tgl'])
    b = ['BEGIN:VEVENT', f"UID:rapat-{e['id']}@infobpk.my.id", f'DTSTAMP:{cap}']
    if e.get('m') is None:
        b += [f'DTSTART;VALUE=DATE:{t0:%Y%m%d}', f'DTEND;VALUE=DATE:{t0 + D.timedelta(days=1):%Y%m%d}']
    else:
        s = e['s'] if e.get('s') and e['s'] > e['m'] else e['m'] + 60
        for k, m in (('DTSTART', e['m']), ('DTEND', s)):
            b.append(f'{k}:{t0 + D.timedelta(minutes=m) - WIB:%Y%m%dT%H%M%SZ}')
    tempat = '' if (e.get('tempat') or '').lower().startswith('to be') else e.get('tempat')
    ket = [f"Wajib hadir: {', '.join(NAMA[k] for k in e['hadir'])}"]
    if e.get('seksi'):
        ket.append(f"Seksi: {e['seksi']}")
    if e.get('m') is None:
        ket.append(f"Jam: {e.get('jam') or 'belum diisi'}")
    ket.append('Jadwal terbaru: https://infobpk.my.id/kalender/')
    b += [f"SUMMARY:{esc(e['nama'])}", f"LOCATION:{esc(', '.join(x for x in (tempat, e.get('ruang')) if x))}",
          f"DESCRIPTION:{esc(chr(10).join(ket))}", 'END:VEVENT']
    return b


def main():
    keg = [e for e in json.load(open(os.path.join(DIR, 'kegiatan.json'), encoding='utf-8')) if e.get('hadir') and e.get('tgl')]
    keg.sort(key=lambda e: (e['tgl'], e.get('m') or 0, e['id']))
    cap = D.datetime.now(D.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    os.makedirs(os.path.join(DIR, 'ics'), exist_ok=True)
    for n in range(1, len(URUT) + 2):
        for g in (itertools.combinations(URUT, n) if n <= len(URUT) else [SEMUA]):
            L = [e for e in keg if set(g) & set(e['hadir'])]
            b = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BPK PKK KAJ//Rapat wajib//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
                 'X-WR-CALNAME:Pertemuan Wajib BPK (' + esc(', '.join(NAMA[k] for k in g)) + ')', 'X-WR-TIMEZONE:Asia/Jakarta',
                 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H']
            for e in L:
                b += acara(e, cap)
            b.append('END:VCALENDAR')
            nama = '-'.join(k.lower() for k in g) + '.ics'
            with open(os.path.join(DIR, 'ics', nama), 'w', encoding='utf-8', newline='') as f:
                f.write('\r\n'.join(map(lipat, b)) + '\r\n')
            if n == 1:
                print(f'  {nama}: {len(L)} rapat')


if __name__ == '__main__':
    main()
