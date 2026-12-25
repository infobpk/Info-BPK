/* Edge Function Supabase "kalender-pilihan" (proyek InfoBPKPKKKAJ, verify_jwt = false).
   Kalender langganan (.ics) berisi kegiatan yang dicentang di infobpk.my.id/kalender/.
   Alamat: /functions/v1/kalender-pilihan?k=<kunci 10 huruf per kegiatan>
   atau ?s=<sidik seksi 4 huruf per isian kolom seksi>: semua kegiatan seksi itu, termasuk yang ditambahkan nanti.
   atau ?p=<kode kalender pribadi>: daftar kegiatan di tabel kalender_pribadi, dibaca lewat fungsi kalender_baca() dengan kunci publik.
   ?k= dan ?s= bentuk lama (25 Des 2026), tetap dilayani untuk yang sudah berlangganan.
   Kunci = nomor (3) + sidik nama (4) + tanggal (3), basis 36; dibuat kunciK() di kalender/index.html. Keduanya HARUS sama. */
const DATA = 'https://infobpk.my.id/kalender/kegiatan.json';
const MAKS = 100;
const DB = 'https://tzkwrtjqnqgaowxfomvb.supabase.co/rest/v1/rpc/kalender_baca';
const KUNCI = 'sb_publishable_YQb-C1Ezb-kvWicfa_Nj-w_JJix6NOX'; // kunci publik, sama dengan member/config.js
const NAMA = { HARIAN: 'Harian', SEKSI: 'Seksi', KORDEK: 'Kordek', KOORDINATOR: 'Koordinator' };

const b36 = (n, p) => n.toString(36).padStart(p, '0').slice(-p);
export function sidik(nama) {
  let h = 2166136261;
  for (const c of String(nama || '').trim().replace(/\s+/g, ' ').toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return b36(h, 4);
}
const hari = (t) => b36(Math.round((Date.parse(t + 'T00:00:00Z') - Date.UTC(2020, 0, 1)) / 864e5), 3);

/* Jadwal bisa pindah tanggal, ganti nama, atau barisnya bergeser: cukup dua dari tiga bagian kunci yang cocok. */
export function cari(kunci, keg) {
  const L = keg.filter((e) => e.tgl).map((e) => ({ e, i: b36(e.id, 3), n: sidik(e.nama), t: hari(e.tgl) }));
  const ambil = new Map();
  const K = [...new Set(kunci)].map((k) => ({ k, i: k.slice(0, 3), n: k.slice(3, 7), t: k.slice(7) }));
  const aturan = [
    (a, b) => a.i === b.i && a.n === b.n && a.t === b.t,
    (a, b) => a.n === b.n && a.t === b.t,
    (a, b) => a.i === b.i && a.n === b.n,
    (a, b) => a.i === b.i && a.t === b.t,
  ];
  const pakai = new Set();
  for (const f of aturan) for (const a of K) {
    if (ambil.has(a.k)) continue;
    const c = L.find((b) => !pakai.has(b.e) && f(a, b));
    if (c) { ambil.set(a.k, c.e); pakai.add(c.e); }
  }
  return [...ambil].sort((a, b) => (a[1].tgl + String(a[1].m ?? 0).padStart(4, '0')).localeCompare(b[1].tgl + String(b[1].m ?? 0).padStart(4, '0')));
}

/* Semua kegiatan seksi; kunci UID dari isi kegiatan itu sendiri */
export function cariSeksi(S, keg) {
  const pakai = new Set(S), sudah = {};
  return keg.filter((e) => e.tgl && pakai.has(sidik(e.seksi))).map((e) => {
    let k = 's' + sidik(e.nama) + hari(e.tgl) + '-' + (e.m ?? 'x');
    sudah[k] = (sudah[k] || 0) + 1; if (sudah[k] > 1) k += '-' + sudah[k];
    return [k, e];
  });
}

/* Kalender pribadi: kegiatan pilihan + seksi penuh - yang dihapus orangnya; satu kegiatan hanya sekali */
export function cariPribadi(d, keg) {
  const A = cari(d.k, keg), sudah = new Set(A.map((x) => x[1])), buang = new Set(cari(d.x, keg).map((x) => x[1]));
  return [...A, ...cariSeksi(d.s, keg).filter(([, e]) => !sudah.has(e) && !buang.has(e))];
}

const esc = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r/g, '').replace(/\n/g, '\\n');
const byte = new TextEncoder();
function lipat(b) {
  const out = []; let kini = '';
  for (const c of b) { if (byte.encode(kini + c).length > 74) { out.push(kini); kini = ' '; } kini += c; }
  return [...out, kini].join('\r\n');
}
const cap = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
export function buatIcs(pilihan, judul = 'Kegiatan BPK pilihan saya', kini = new Date()) {
  const b = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BPK PKK KAJ//Kegiatan pilihan//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(judul)}`, 'X-WR-TIMEZONE:Asia/Jakarta', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
  for (const [k, e] of pilihan) {
    const t0 = Date.parse(e.tgl + 'T00:00:00Z');
    b.push('BEGIN:VEVENT', `UID:pilihan-${k}@infobpk.my.id`, `DTSTAMP:${cap(kini)}`);
    if (e.m == null) b.push(`DTSTART;VALUE=DATE:${cap(new Date(t0)).slice(0, 8)}`, `DTEND;VALUE=DATE:${cap(new Date(t0 + 864e5)).slice(0, 8)}`);
    else {
      const s = e.s != null && e.s > e.m ? e.s : e.m + 60, w = (m) => cap(new Date(t0 + (m - 420) * 6e4)); // WIB = UTC+7
      b.push(`DTSTART:${w(e.m)}`, `DTEND:${w(s)}`);
    }
    const tempat = /^to be/i.test(e.tempat || '') ? '' : e.tempat;
    const ket = [e.seksi && `Seksi: ${e.seksi}`, e.hadir && e.hadir.length && `Wajib hadir: ${e.hadir.map((h) => NAMA[h] || h).join(', ')}`,
      e.m == null && `Jam: ${e.jam || 'belum diisi'}`, 'Jadwal terbaru: https://infobpk.my.id/kalender/'].filter(Boolean).join('\n');
    b.push(`SUMMARY:${esc(e.nama || 'Kegiatan BPK PKK KAJ')}`, `LOCATION:${esc([tempat, e.ruang].filter(Boolean).join(', '))}`, `DESCRIPTION:${esc(ket)}`, 'END:VEVENT');
  }
  b.push('END:VCALENDAR');
  return b.map(lipat).join('\r\n') + '\r\n';
}

export async function layani(req, ambil = fetch) {
  const teks = (s, t) => new Response(t, { status: s, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (req.method !== 'GET' && req.method !== 'HEAD') return teks(405, 'Hanya GET.');
  const q = new URL(req.url).searchParams, k = q.get('k') || '', s = q.get('s') || '', p = q.get('p') || '', seksi = /^([0-9a-z]{4}){1,60}$/.test(s);
  const pribadi = /^[0-9a-f]{32}$/.test(p);
  if (!pribadi && !seksi && (!/^([0-9a-z]{10})+$/.test(k) || k.length > MAKS * 10)) return teks(400, 'Alamat kalender tidak lengkap. Pilih ulang kegiatan di https://infobpk.my.id/kalender/');
  let keg, d;
  if (pribadi) {
    try {
      const r = await ambil(DB, { method: 'POST', headers: { apikey: KUNCI, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_kode: p }), signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw 0; d = await r.json();
    } catch { return teks(503, 'Kalender sedang tidak bisa dibaca. Coba lagi nanti.'); }
    if (!d) return teks(404, 'Kalender tidak ditemukan.');
  }
  try { const r = await ambil(DATA, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw 0; keg = await r.json(); }
  catch { return teks(503, 'Data kalender sedang tidak bisa dibaca. Coba lagi nanti.'); } // 503: kalender orang tidak dikosongkan
  let isi;
  if (pribadi) isi = buatIcs(cariPribadi(d, keg));
  else if (seksi) {
    const P = cariSeksi(s.match(/.{4}/g), keg), N = [...new Set(P.map((x) => x[1].seksi))];
    isi = buatIcs(P, 'Kegiatan BPK: ' + (N.length && N.length < 4 ? N.join(', ') : 'seksi pilihan saya'));
  } else isi = buatIcs(cari(k.match(/.{10}/g), keg));
  return new Response(req.method === 'HEAD' ? null : isi,
    { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="kegiatan-bpk.ics"', 'Cache-Control': pribadi ? 'no-cache' : 'public, max-age=1800' } });
}
if (typeof Deno !== 'undefined') Deno.serve((req) => layani(req));
