#!/usr/bin/env python3
"""Terapkan jawaban Formulir Persetujuan-1 ke data Pewarta & Pengajar.

Masukan (RAHASIA, jangan masuk repo): JSON daftar jawaban terbaru per nama, dari Supabase:
  select json_agg(t order by t.dikirim) from public.persetujuan_pewarta1_terbaru t;

Aturan (keputusan pengguna 22 Des 2026):
  izin_publik = Ya       -> medsos & email tampil di kartu (juga versi umum).
  izin_publik = Tidak    -> medsos & email dihapus dari kartu (juga bila ada di Sheet).
  izin_koordinator = Tidak -> no HP & usia disembunyikan di Versi Koordinator, termasuk kontak PD-nya.
  izin_publik = Tidak tetapi izin_koordinator = Ya -> no HP tetap tampil untuk koordinator.
  Pengecualian (tabel Supabase izin_khusus, --khusus): izin_koordinator = Tidak, tetapi no HP dan/atau usia boleh tampil di Versi Koordinator.
      select coalesce(json_agg(k),'[]') from public.izin_khusus k;   -> simpan di luar repo (RAHASIA)
  Tim FKPP: semua no HP & usia SELALU tampil, apa pun jawabannya (keputusan pengguna 24 Des 2026), jadi datanya tidak diolah di sini.
  Belum menjawab         -> tidak diubah.
Medsos ditulis bebas di formulir. Yang platformnya tidak disebut TIDAK ditebak: dilaporkan, lalu hasil cek pengguna
ditulis di pewarta/medsos-manual.json ({"Nama": {"ig": "...", "fb": "...", "tt": "...", "yt": "..."}}; {} = tidak punya;
lebih dari satu akun per platform ditulis sebagai daftar: {"ig": ["a", "b"]}, semuanya tampil).

  python3 member/terapkan_persetujuan.py jawaban.json --publik pewarta/index.html \\
      --data ~/work/rahasia/data-koordinator.json --khusus ~/work/rahasia/izin-khusus.json --laporan ~/work/rahasia/medsos-cek.json
Jalankan SETELAH data pewarta dibangun (pewarta.py) dan sebelum dipasang.
"""
import argparse, json, os, re, sys

POLA = re.compile(r'(<script id="data" type="application/json">)(.*?)(</script>)', re.S)
MANUAL = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'pewarta', 'medsos-manual.json')
KATA = {'ig': r'instagram|\big\b', 'fb': r'facebook|face\s+book|\bfb\b', 'tt': r'tik\s*tok', 'yt': r'youtube|yutub|you\s+tube'}
DOMAIN = {'ig': r'instagram\.com', 'fb': r'(?:facebook|fb)\.com', 'tt': r'tiktok\.com', 'yt': r'youtube\.com'}
KOSONG = re.compile(r'^\W*(tidak (ada|punya).*|none|nihil|belum (ada|punya).*|-*)\W*$', re.I)
SEMUA = '|'.join(KATA.values())


def kunci(s): return re.sub(r'[^a-z0-9]', '', (s or '').lower())


def urai(teks):
    """Satu isian -> ({platform: nilai}, alasan bila perlu dicek)."""
    t = teks.strip()
    if KOSONG.match(t): return {}, None
    for k, d in DOMAIN.items():
        m = re.search(r'(?:^|[/.])' + d + r'/([^?#\s]+)', t, re.I)
        if m:
            h = m.group(1).strip('/')
            return {k: ('https://www.facebook.com/' + h) if k == 'fb' else '@' + h.lstrip('@') if k == 'yt' and '/' not in h else h.lstrip('@')}, None
    if re.search(r'https?://|\w\.\w+/', t): return {}, 'link di luar 4 platform'
    pl = [k for k, p in KATA.items() if re.search(p, t, re.I)]
    if not pl: return {}, 'platform tidak disebut'
    v = re.sub(r'\([^)]*#[^)]*\)?', ' ', t)
    v = re.sub(r'(?:' + SEMUA + r')', ' ', v, flags=re.I)
    v = re.sub(r'\b(dan|and)\b(?=\W*:)', ' ', v, flags=re.I)
    at = '@' in v
    v = re.sub(r'\s+', ' ', re.sub(r'^[\s:;,@()\-]+|[\s:;,()\-]+$', '', v)).strip()
    if not v: return {}, 'nama akun tidak diisi'
    if v.lower() in ('same', 'sama'): return {}, 'ditulis "%s", nama akun belum pasti' % v
    if len(pl) == 1 and pl[0] == 'yt' and not at and ' ' not in v: return {}, 'nama channel YouTube belum pasti'
    return {k: ('@' + v if k == 'yt' and at else v) for k in pl}, None


def tambah(ms, k, v):
    """Tambah akun; lebih dari satu akun per platform jadi daftar (semua tampil di kartu), akun kembar dilewati."""
    ada = ms.get(k) or []
    if isinstance(ada, str): ada = [ada]
    for x in v if isinstance(v, list) else [v]:
        if x and x.lstrip('@').lower() not in {y.lstrip('@').lower() for y in ada}: ada = ada + [x]
    if ada: ms[k] = ada[0] if len(ada) == 1 else ada


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('jawaban'); ap.add_argument('--publik'); ap.add_argument('--data'); ap.add_argument('--khusus'); ap.add_argument('--laporan')
    a = ap.parse_args()
    F = json.load(open(a.jawaban, encoding='utf-8'))
    manual = {kunci(k): v for k, v in json.load(open(MANUAL, encoding='utf-8')).items()} if os.path.exists(MANUAL) else {}
    khusus = {kunci(k['nama']): k for k in json.load(open(a.khusus, encoding='utf-8'))} if a.khusus else {}
    if a.data and not a.khusus: print('PERINGATAN: --khusus tidak diisi, pengecualian di tabel izin_khusus tidak diterapkan')
    semua, cek = {}, []
    for t in F:
        ms = {}
        if t['izin_publik']:
            if kunci(t['nama']) in manual:
                for k, v in manual[kunci(t['nama'])].items(): tambah(ms, k, v)
            else:
                for s in t['sosmed'] or []:
                    h, ragu = urai(s)
                    for k, v in h.items(): tambah(ms, k, v)
                    if ragu: cek.append({'nama': t['nama'], 'isian': s, 'alasan': ragu})
        semua[kunci(t['nama'])] = {'nama': t['nama'], 'publik': t['izin_publik'], 'hp': t['izin_koordinator'] or bool(khusus.get(kunci(t['nama']), {}).get('tampil_hp')),
                                  'usia': t['izin_koordinator'] or bool(khusus.get(kunci(t['nama']), {}).get('tampil_usia')),
                                  'ms': {k: ms[k] for k in ('ig', 'fb', 'tt', 'yt') if ms.get(k)}, 'em': re.sub(r'\.{2,}', '.', (t['email'] or '').strip())}  # titik dobel = salah ketik

    def cocokkan(ada):
        # nama formulir yang lebih lengkap dari nama kartu: cocok bila hanya ada SATU kartu yang semua katanya (min. 2) termuat
        izin = dict(semua)
        kata = lambda x: set(re.findall(r'[a-z0-9]+', x.lower()))
        for k, i in semua.items():
            if k in {kunci(x) for x in ada}: continue
            c = {kunci(x) for x in ada if len(kata(x)) >= 2 and kata(x) <= kata(i['nama'])}
            if len(c) == 1: izin.setdefault(c.pop(), i); print('dicocokkan otomatis: 1 nama formulir ke kartu dengan nama lebih pendek')
        return izin

    def terapkan(d, publik):
        izin = cocokkan({x['n'] for x in d['pewarta'] + d['rows']})
        kena, n = set(), {'medsos': 0, 'email': 0, 'hp_disembunyikan': 0}
        for r in d['pewarta'] + d['rows']:
            # kartu pewarta bisa tertaut ke nama pengajar (p): orang yang sama
            i = izin.get(kunci(r['n'])) or (izin.get(kunci(r['p'])) if isinstance(r.get('p'), str) else None)
            if not i: continue
            kena.add(kunci(i['nama']))
            if i['publik']:
                if i['ms']: r['ms'] = i['ms']; n['medsos'] += 1
                if i['em']: r['em'] = i['em']; n['email'] += 1
            else: r.pop('ms', None); r.pop('em', None)
            if not i['hp'] and r.pop('hp', None): n['hp_disembunyikan'] += 1
            if not i['usia']: r.pop('age', None)
        # kontak koordinator PD orang yang sama (daftar Koordinator PD)
        for g in d.get('pd', []):
            for q in g['pd']:
                i = izin.get(kunci(q.get('k')))
                if i and not i['hp'] and q.pop('hp', None): n['hp_disembunyikan'] += 1
        if publik and any('hp' in r or 'age' in r for r in d['pewarta'] + d['rows']): sys.exit('BERHENTI: versi publik memuat HP/usia')
        return n, 'tidak cocok: %s' % sorted(i['nama'] for i in semua.values() if kunci(i['nama']) not in kena)

    if a.publik:
        s = open(a.publik, encoding='utf-8', newline='').read(); m = POLA.search(s)
        d = json.loads(m.group(2).replace('<\\/', '</'))
        print('publik     :', *terapkan(d, True))
        s = s[:m.start(2)] + json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + s[m.end(2):]
        open(a.publik, 'w', encoding='utf-8', newline='').write(s)
    if a.data:
        d = json.load(open(a.data, encoding='utf-8'))
        print('koordinator:', *terapkan(d, False))
        json.dump(d, open(a.data, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('perlu dicek:', len({c['nama'] for c in cek}), 'orang')
    if a.laporan: json.dump(cek, open(a.laporan, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
