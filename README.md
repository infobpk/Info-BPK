# BPK PKK KAJ

## 🔗 Link halaman

| Halaman | Link |
|---|---|
| Beranda (Halaman Utama) | https://infobpk.github.io/Info-BPK/ |
| Kalender Kegiatan | https://infobpk.github.io/Info-BPK/kalender/ |
| Pewarta & Pengajar | https://infobpk.github.io/Info-BPK/pewarta/ |
| **Formulir Persetujuan Data Pewarta & Pengajar** | **https://infobpk.github.io/Info-BPK/persetujuan/** |

**Area Member** (perlu login):

| Halaman | Link |
|---|---|
| Versi Koordinator | https://infobpk.github.io/Info-BPK/member/koordinator/ |
| Versi Harian | https://infobpk.github.io/Info-BPK/member/harian/ |
| Tim FKPP | https://infobpk.github.io/Info-BPK/member/fkpp/ |
| Admin (unggah data) | https://infobpk.github.io/Info-BPK/member/admin/ |

Jawaban Formulir Persetujuan tersimpan di Supabase (proyek InfoBPKPKKKAJ): Table Editor → `persetujuan_pewarta_terbaru`.

---

> Panduan lengkap (susunan situs, memperbarui data, Area Member, Supabase): lihat **[PANDUAN.md](PANDUAN.md)**.


Situs statis BPK PKK KAJ, berisi halaman umum dan Area Member:

- `kalender/` : Kalender Kegiatan BPK. Data kegiatan ada di `kalender/kegiatan.json`.
- `pewarta/` : Data Pewarta & Pengajar FKPM FKPP (versi umum, tanpa nomor HP dan usia). Foto ada di `pewarta/foto/`.
- `persetujuan/` : Formulir Persetujuan Data Pewarta & Pengajar. Jawaban masuk ke tabel `persetujuan_pewarta` di Supabase (lihat `member/persetujuan.sql`).
- `member/` : Area Member (perlu login), datanya disimpan di Supabase, bukan di repositori ini.
  - `member/koordinator/` : Pewarta & Pengajar Versi Koordinator (dengan usia dan WhatsApp).
  - `member/harian/` : Kalender Kegiatan Versi Harian (dengan nama pengisi, biaya, nomor WA).
  - `member/admin/` : halaman admin untuk mengunggah data baru dan melihat daftar member.

Halaman `index.html` di folder utama berisi tautan ke semua halaman.

## Memperbarui data halaman umum

- Kalender: ganti file `kalender/kegiatan.json`, lalu commit dan push.
- Pewarta & Pengajar: ganti `pewarta/index.html` (data ada di dalam file ini). Foto baru diletakkan di `pewarta/foto/`.
  Setelah `pewarta/index.html` atau `kalender/index.html` diganti, jalankan `python3 member/buat_halaman_member.py`.
  Skrip ini memasang lagi menu member (`member/nav.js`) di halaman umum dan membuat ulang halaman Versi Koordinator.
  Tanpa langkah ini, link Versi Koordinator/Harian di menu atas akan hilang dari halaman yang diganti.

Jangan unggah data versi koordinator atau versi harian (yang memuat nomor HP, usia, biaya) ke repositori ini,
karena repositori GitHub Pages gratis harus publik. Data itu hanya diunggah lewat `member/admin/`.

## Area Member (Supabase)

### Pengaturan awal (sekali saja)

1. Buat proyek di supabase.com (paket Free cukup).
2. SQL Editor > New query > tempel isi `member/setup-supabase.sql` > Run.
3. Authentication > Sign In / Providers: matikan **Allow new users to sign up**, pastikan **Email** aktif.
4. Project Settings > API: salin **Project URL** dan **Publishable key** (atau anon key) ke `member/config.js`.
   Jangan pernah memakai service_role / secret key.
5. Commit dan push.

### Menambah member

1. Authentication > Users > Add user > Create new user: isi email dan kata sandi awal, centang **Auto Confirm User**.
2. Table Editor > `member`: centang akses orang itu:
   - `koordinator` : boleh membuka Versi Koordinator
   - `harian` : boleh membuka Versi Harian
   - `penyetuju` : boleh menyetujui di tab "Perlu Dicek" (Versi Harian)
   - `admin` : boleh mengunggah data lewat `member/admin/`
3. Kirim email dan kata sandi awal ke orang itu. Ia bisa mengganti kata sandi sendiri lewat tombol email di kiri bawah halaman.

Lupa kata sandi: Authentication > Users > pilih orangnya > ubah kata sandi, lalu kirimkan yang baru.
Menghapus akses: hapus centang di tabel `member`, atau hapus akunnya di Authentication > Users.

### Memperbarui data member

Buka `member/admin/` dengan akun admin, lalu unggah:
- data koordinator: file `data-koordinator.json` (atau file HTML versi koordinator)
- data harian: file `data-harian.csv`

### Catatan paket gratis Supabase

Proyek Free di-pause otomatis bila tidak ada aktivitas database selama 7 hari. Bila halaman member
menampilkan galat koneksi, buka dashboard Supabase dan klik **Resume project**.
