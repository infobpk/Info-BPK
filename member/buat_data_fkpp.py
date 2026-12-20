#!/usr/bin/env python3
"""Bangun data Tim FKPP (data-fkpp.json, RAHASIA) dari Google Sheet "Tim FKPP_Data 2026_061".

    python3 member/buat_data_fkpp.py --master master.json --pewarta pew.json --pd pd.json \
        --sem sem.json --waktu "18 Desember 2026, 17.38 WIB" --keluar data-fkpp.json

Masukan (hasil get_values, bentuk {"values": [...]}; sem.json = {"sp": [...], "dp": [...]}):
  master.json : '1. Master Data Pengajar'!C2:N  (satu baris per pengajar per seminar)
  pew.json    : '0. Copy of Pewarta 2026'!A1:Z  (dengan judul)
  pd.json     : '6. Data PD'!A2:J              (tanpa judul; boleh juga dengan judul)
  sem.json    : '8. SP'!A1:Z  dan  '7. Data Perutusan'!A1:Z
Daftar seminar & sesi (tetap) ada di member/fkpp-seminar.json.

Hasilnya berisi nomor HP, jadi RAHASIA: jangan dimasukkan ke repo. Dipasang ke Supabase
(data_halaman id 'fkpp') dengan tambalan md5, atau diunggah lewat Unggah Data.
"""
import argparse, json, os, re, sys, time

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BULAN = {'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'mei': 5, 'may': 5, 'jun': 6, 'jul': 7, 'agu': 8, 'ags': 8,
         'agt': 8, 'aug': 8, 'sep': 9, 'okt': 10, 'oct': 10, 'nov': 11, 'des': 12, 'dec': 12}
SEM_ALIAS = {'GDR': 'GDK'}


def nilai(path):
    d = json.load(open(path, encoding='utf-8'))
    return d['values'] if isinstance(d, dict) and 'values' in d else d


def bersih(x):
    return re.sub(r'\s+', ' ', str(x or '').replace('\u00a0', ' ')).strip()


def hp(x):
    return bersih(x).lstrip("'")


def area(a):
    """'DEKENAT BARAT II' -> 'Barat 2', 'BEKASI' -> 'Bekasi', 'KOMUNITAS' -> 'Komunitas'."""
    a = bersih(a)
    a = re.sub(r'(?i)^dekenat\s+', '', a)
    a = re.sub(r'(?i)\bII\b', '2', a)
    a = re.sub(r'(?i)\bI\b', '1', a)
    a = re.sub(r'-(\d)', r' \1', a)
    return a.title() if a else ''


def kolom(judul, *kata):
    for i, h in enumerate(judul):
        h = bersih(h).upper()
        if any(k in h for k in kata):
            return i
    return None


def baris_pewarta(P):
    J = P[0]
    c = dict(n=kolom(J, 'NAMA'), s=kolom(J, 'STATUS'), us=kolom(J, 'USIA'), m=kolom(J, 'FKPM'), p=kolom(J, 'FKPP'),
             hp=kolom(J, 'HANDPHONE', 'NO. HP'), k=kolom(J, 'PDPKK', 'KOMKAT'), d=kolom(J, 'DEKENAT'),
             pa=kolom(J, 'PAROKI'), pd=kolom(J, 'PERUTUSAN'), u=kolom(J, 'UPGRADING SHDR'), up=kolom(J, 'UPGRADING PHDR'),
             nt=kolom(J, 'CATATAN'))
    out = []
    for r in P[1:]:
        g = lambda k: bersih(r[c[k]]) if c[k] is not None and c[k] < len(r) else ''
        if g('n'):
            out.append({k: g(k) for k in c})
    return out


def status(s):
    s = s.strip().lower()
    if not s or s == 'aktif':
        return 'Aktif'
    if s.startswith('catatan') or 'special' in s:
        return 'Catatan khusus'
    if 'tidak' in s:
        return 'Tidak aktif'
    return s.capitalize()


def ya(x):
    return 'Ya' if bersih(x).upper().startswith('YA') else 'Belum'


def ada(x):
    x = bersih(x).upper()
    return 'Ada' if x.startswith('ADA') else 'Tidak' if x.startswith('TIDAK') else 'Kosong'


def bangun(a):
    M = nilai(a.master)
    P = baris_pewarta(nilai(a.pewarta))
    pw_by = {}
    for p in P:
        pw_by.setdefault(p['n'], p)
    sj = json.load(open(a.sem, encoding='utf-8'))
    SP, DP = sj['sp'], sj['dp']
    if isinstance(SP, dict): SP = SP['values']
    if isinstance(DP, dict): DP = DP['values']
    PD = nilai(a.pd)
    SEM = json.load(open(os.path.join(AKAR, 'member', 'fkpp-seminar.json'), encoding='utf-8'))

    # --- daftar SP (tab 8): dua blok kolom per baris, mulai baris ke-6
    spl, sp_by = [], {}
    for r in SP[5:]:
        for b in (r[0:5], r[7:12]):
            b = [bersih(x) for x in (list(b) + [''] * 5)[:5]]
            if b[0] and b[1]:
                e = dict(no=b[0][:3], sem=b[1].upper(), pd=b[2], pa=b[3], dk=b[4])
                spl.append(e)
                sp_by.setdefault((e['no'], e['sem']), e)

    # --- Data PD (tab 6)
    pdl, arl, cur = [], [], ''
    blok = 'pd'
    for r in PD:
        r = [bersih(x) for x in r] + [''] * 10   # G = Jadwal, H = Moderator, I = kontak moderator (tidak dibaca), J = Website
        if r[0].lower() == 'no' or r[2].upper() == 'NAMA PD':
            continue
        if r[2] == 'FKPPD' or r[4] == 'FKPMD':
            blok = 'fk'
            continue
        if blok == 'pd':
            if area(r[1]).upper() in ('OMPKK', 'PD KAMPUS'):
                continue
            if r[2]:
                e = dict(a=area(r[1]), pd=r[2])
                if r[3]: e['pa'] = r[3]
                if r[4]: e['ko'] = r[4]
                if r[5]: e['hp'] = hp(r[5])
                if r[9]: e['w'] = r[9]
                if r[6]: e['j'] = r[6]
                pdl.append(e)
            elif not r[2] and r[1] and r[4]:
                a_ = area(r[1])
                rol = 'Koordinator Komkat' if a_ == 'Komunitas' else 'Koordinator Perduki' if a_ == 'Perduki' else 'Koordinator Dekenat'
                arl.append(dict(a=a_, r=rol, n=r[4], hp=hp(r[5])))
        else:
            if r[1]: cur = area(r[1])
            if cur and r[2]:
                arl.append(dict(a=cur, r='FKPPD', n=r[2], hp=hp(r[3])))
            if cur and r[4]:
                arl.append(dict(a=cur, r='FKPMD', n=r[4], hp=hp(r[5])))
    pd_nama = {}
    for e in pdl:
        pd_nama.setdefault(re.sub(r'[^a-z0-9]', '', e['pd'].lower()), e)

    def cari_pd(tp):
        k = re.sub(r'[^a-z0-9]', '', tp.lower())
        for a_, b in (('mbk', 'mariabundakarmel'), ('mkk', 'mariakusumakarmel'), ('bhk', 'bundahatikudus'), ('st', '')):
            if k.startswith(a_) and a_ != 'st': k = b + k[len(a_):]
        for kk, e in pd_nama.items():
            if k and (k == kk or k in kk or kk in k):
                return e
        return None

    # --- riwayat mengajar (tab 7)
    KODE = {x['k'] for x in SEM} | {e['sem'] for e in spl} | set(SEM_ALIAS)
    head = re.compile(r'^\s*(\d{3})(?:-\d)?\s*[.,]?\s*([A-Za-z]+)(?:\s*(\d{1,2})\b|\s+([A-Za-z]{1,2})\b)?\s*,*\s*(.*?)\s+(\d{1,2})\s*([A-Za-z]+)\s+(\d{4})\s*$')
    riwayat, gagal = {}, []
    for r in DP[3:]:
        if not (r and len(r) > 1 and re.match(r'^\d+$', bersih(r[0]))):
            continue
        n = bersih(r[1])
        for c in r[3:]:
            c = bersih(c)
            if not c:
                continue
            m = head.match(c)
            mo = BULAN.get(m.group(7).lower()[:3]) if m else None
            if not m or not mo:
                gagal.append((n, c))
                continue
            no, se, ss, tp = m.group(1), m.group(2).upper(), (m.group(3) or m.group(4) or '').upper(), bersih(m.group(5)).strip(' ,')
            if se not in KODE and not ss:          # "048, P, St. Gabriel": kode seminar tidak ditulis
                ss, cand = se, [e['sem'] for e in spl if e['no'] == no]
                se = cand[0] if len(set(cand)) == 1 else ''
            se = SEM_ALIAS.get(se, se)
            t = dict(y=int(m.group(8)), m=mo, d=int(m.group(6)), sp=no, sem=se, ss=ss, tp=tp)
            s = sp_by.get((no, se))
            if s:
                t['pa'], t['dk'] = s['pa'], s['dk']
            else:
                p = cari_pd(tp)
                if p:
                    t['pa'], t['dk'] = p.get('pa', p['a']), p['a']
                else:
                    gagal.append((n, c))
                    t['pa'], t['dk'] = '', ''
            riwayat.setdefault(n, []).append(t)
    URUT_SESI = {k: i for i, k in enumerate(['PT', 'P'] + [str(i) for i in range(1, 20)])}
    for L in riwayat.values():
        L.sort(key=lambda t: (t['y'], t['m'], t['d'], URUT_SESI.get(t['ss'], 99)))

    # --- pengajar (tab 1), hanya yang ada di tab 0
    rows, idx = [], {}
    tersembunyi = []
    for r in M:
        r = [bersih(x) for x in r] + [''] * 12
        n = r[0]
        if not n:
            continue
        if n not in pw_by or not (pw_by[n]['m'] or pw_by[n]['p']):
            if n not in tersembunyi: tersembunyi.append(n)
            continue
        if n not in idx:
            p = pw_by[n]
            e = dict(n=n, s=status(p['s']), k=r[5], d=r[6] or 'Tidak diisi', pa=r[7], pd=r[8], sp=ada(r[9]),
                     u=ya(p['u']), c=[], hp=hp(r[1]) or hp(p['hp']), t=riwayat.get(n, []), up=ya(p['up']))
            if p['nt']: e['nt'] = [p['nt']]
            if p['us'].isdigit(): e['us'] = int(p['us'])
            idx[n] = e
            rows.append(e)
        if r[2]:
            idx[n]['c'].append([r[2].upper(), r[3].split()])

    # --- pewarta (tab 0): semua yang FKPM dan/atau FKPP
    pw = []
    for p in P:
        g = ('m' if p['m'] else '') + ('p' if p['p'] else '')
        if not g:
            continue
        e = dict(n=p['n'], g=g, hp=hp(p['hp']), k=p['k'] or 'Tidak diisi', d=p['d'] or 'Tidak diisi', pa=p['pa'], pd=p['pd'])
        pw.append({k: v for k, v in e.items() if v})

    th = sorted({t['y'] for L in riwayat.values() for t in L} | {int(time.strftime('%Y')), int(time.strftime('%Y')) + 1})
    D = dict(rows=rows, updated=a.waktu, years=th, koor=dict(pd=pdl, area=arl), spl=spl, pw=pw, sem=SEM)
    return D, gagal, tersembunyi


def main():
    ap = argparse.ArgumentParser()
    for k in ('master', 'pewarta', 'pd', 'sem', 'waktu', 'keluar'):
        ap.add_argument('--' + k, required=True)
    a = ap.parse_args()
    D, gagal, sembunyi = bangun(a)
    s = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
    open(a.keluar, 'w', encoding='utf-8').write(s)
    print('Pengajar          :', len(D['rows']), '(disembunyikan karena tidak ada di tab 0:', len(sembunyi), ')')
    print('Pewarta (FKPM/FKPP):', len(D['pw']))
    print('PD / koordinator  :', len(D['koor']['pd']), '/', len(D['koor']['area']))
    print('SP                :', len(D['spl']))
    print('Riwayat mengajar  :', sum(len(r['t']) for r in D['rows']))
    if gagal:
        print('Perutusan tidak terbaca / tanpa paroki:', len(gagal))
        for n, c in gagal[:20]: print('   ', n, '|', c)
    print('Ditulis (RAHASIA) :', a.keluar)


if __name__ == '__main__':
    main()
