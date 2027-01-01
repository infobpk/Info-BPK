# Panduan Situs Info BPK PKK KAJ

Alamat situs: https://infobpk.my.id/
Repo: https://github.com/infobpk/Info-BPK (publik, jadi siapa pun bisa membaca isinya)

> **Aturan utama:** repo ini publik. **Data pribadi tidak boleh masuk ke repo.** Data pribadi
> mencakup nomor HP/WA, umur, nama pengisi formulir, dan biaya. Data pribadi hanya disimpan di
> Supabase lewat halaman **Unggah Data**.

---

## 1. Susunan situs

| Halaman | Alamat | Sumber data | Siapa yang bisa membuka |
|---|---|---|---|
| Beranda (Halaman Utama) | `/` | `kalender/kegiatan.json` | semua orang |
| Kalender Kegiatan | `/kalender/` | `kalender/kegiatan.json` | semua orang |
| Pewarta & Pengajar | `/pewarta/` | data di dalam `pewarta/index.html` (tanpa umur & HP) | semua orang |
| Versi Koordinator | `/member/koordinator/` | Supabase `data_halaman` id `koordinator` | member dengan akses **koordinator** |
| Versi Harian | `/member/harian/` | Supabase `data_halaman` id `harian` | member dengan akses **harian** |
| Tim FKPP | `/member/fkpp/` | Supabase `data_halaman` id `fkpp` (file RAHASIA `data-fkpp.json`) | member dengan akses **fkpp** (dan admin) |
| Unggah Data | `/member/admin/` | Supabase | **admin** (dan member yang diberi hak **unggah_harian**, bila fiturnya diaktifkan) |

Semua sumber data berasal dari **Google Sheet**:
- **Tim FKPP_Data 2026_061** (id `19GEszf5R7Sh7UygCusHJHq6zex44Cf_UrpMkVmHd_F0`) dipakai untuk Pewarta & Pengajar. Tab **User ID** berisi daftar akun member.
- **Sheet isian Google Form "Tambah kegiatan"** dipakai untuk Kalender dan Versi Harian.

Tidak ada data yang berubah otomatis. Data di situs hanya berubah lewat **push ke GitHub** atau **Unggah Data**.

## 2. Isi folder

```
index.html                 Halaman Utama
kalender/index.html        Kalender umum (teks "Data diperbarui ..." ada di file ini)
kalender/kegiatan.json     Data kegiatan umum (tanpa data pribadi)
kalender/sembunyikan.json  Daftar (sidik) kegiatan yang tidak tampil di Kalender umum
kalender/saring_umum.py    Skrip penyaring daftar di atas (jalankan sesudah kegiatan.json dibuat ulang)
pewarta/index.html         Pewarta & Pengajar umum (data tertanam di <script id="data">)
pewarta/foto/, logo/       Foto pengajar dan logo
member/config.js           Alamat Supabase + kunci publik + pola email ID
member/akses.js            Layar login, login dengan ID, giliran satu perangkat, menu member
member/nav.js              Menu atas. Umum: Beranda, Kalender, Pewarta, Struktur, dan tombol Masuk (ID dan kata sandi) di ujung kanan. Setelah login, menu tetap sesuai akun: Koordinator = Kalender umum + Pewarta (Koordinator); Harian = Pewarta (Koordinator) + Kalender (Harian); Tim = Kalender umum + Pewarta (Tim); Admin = Kalender (Harian) + Pewarta (Tim) + Koordinator + Unggah Data. Semua akun: tombol Keluar di ujung kanan. Pengunggah harian: Unggah Data lewat tombol nama akun di kiri bawah halaman member
member/koordinator/        DIBUAT OTOMATIS dari pewarta/index.html (jangan disunting langsung)
member/harian/             DIBUAT OTOMATIS dari member/sumber/harian-artifact.html
member/admin/index.html    Halaman Unggah Data
member/buat_halaman_member.py   Skrip pembuat halaman member (lihat bagian 5)
member/sumber/             Sumber halaman Versi Harian dan Tim FKPP (tanpa data)
member/fkpp/               Halaman Tim FKPP (foto tambahan di member/fkpp/foto/)
member/tambah-fkpp.sql     SQL akses Tim FKPP (kolom member.fkpp)
member/tambah-fkpp-tulis.sql  SQL hak Tambah perutusan (kolom member.fkpp_tulis)
member/fkpp-tulis.gs       Apps Script untuk Google Sheet (Tambah perutusan)
member/*.sql               SQL Supabase (lihat bagian 6)
```

## 3. Memperbarui data (lewat Claude)

Gunakan skill **perbarui-situs-bpk** dengan perintah *"perbarui data kalender"* atau *"perbarui data pewarta"*.
Claude menyiapkan dua jenis file:

| Jenis | Contoh | Tujuan |
|---|---|---|
| File untuk GitHub | `kalender/kegiatan.json` + `kalender/index.html`, atau `pewarta/index.html` | timpa di folder repo, lalu Commit dan Push |
| File RAHASIA | `data-harian.json`, `data-koordinator.json` | unggah di `/member/admin/`, **jangan disimpan di repo** |

Formulir unggah ada di kartu **Data halaman member**, klik **Unggah manual (cadangan)** untuk membukanya. Biasanya tidak diperlukan: Claude menulis langsung ke Supabase.

Saat mengunggah di Unggah Data, isi kotak **"Data per"** dengan waktu data diambil dari Sheet,
misalnya `14 Des 2026, 13.05 WIB`.

**Kegiatan yang tidak boleh tampil di Kalender umum** (tetap tampil di Versi Harian) dicatat di
`kalender/sembunyikan.json`. Setiap kali `kalender/kegiatan.json` dibuat ulang, jalankan
`python3 kalender/saring_umum.py`. Untuk menambah atau menghapus dari daftar:
`python3 kalender/saring_umum.py --tambah 2027-01-07 "Evaluasi SHDR"` (atau `--hapus`).
Daftar ini hanya berisi sidik tanggal+nama, jadi nama kegiatannya tidak terbaca di repo publik.

**Versi Harian tanpa Claude:** buka Sheet kegiatan, pilih File, Download, lalu CSV. Unggah file CSV itu di bagian Data Harian di halaman Unggah Data.

## 4. Mengubah tampilan atau menambah halaman

- Ubah file di repo secara langsung. Jangan mengubahnya lewat artifact lama, karena artifact lama tidak punya menu, login, dan banner versi situs.
- Halaman baru boleh dicoba dulu sebagai artifact. Setelah desainnya selesai, minta Claude memasukkannya ke repo. Claude akan menambahkan menu, banner yang menempel, dan tautan dari Halaman Utama. Kalau halaman itu memuat data pribadi, Claude menaruhnya di Area Member.
- Perubahan kecil seperti salah ketik bisa disunting langsung di github.com. Buka file-nya, klik ikon pensil, ubah teksnya, lalu klik Commit changes.
- Saat menimpa file di Finder, **ganti per file**. Jangan pilih Replace pada seluruh folder, karena foto dan data di dalamnya bisa ikut terhapus.

## 5. Skrip `member/buat_halaman_member.py`

Jalankan skrip ini setelah tampilan halaman umum diubah:
```
python3 member/buat_halaman_member.py                      # Versi Koordinator + menu/banner di halaman umum
python3 member/buat_halaman_member.py --harian member/sumber/harian-artifact.html   # Versi Harian
python3 member/buat_halaman_member.py --fkpp member/sumber/fkpp-artifact.html       # Tim FKPP
```
Skrip ini:
- membuat ulang `member/koordinator/index.html` dari `pewarta/index.html`;
- memasang `member/nav.js?v=...`, label "Beranda", dan banner yang menempel di semua halaman;
- membuat `member/harian/index.html` dari sumbernya. Datanya kemudian dibaca dari Supabase, tombol Import CSV tidak ditampilkan (CSV diunggah di halaman Unggah Data), dan persetujuan diperiksa tiap 30 detik saat tab terlihat.

Untuk pembaruan **data saja**, skrip ini tidak perlu dijalankan.

## 6. Supabase (login dan data rahasia)

Proyek **InfoBPKPKKAJ** di supabase.com, paket Free. Proyek gratis berhenti sementara (pause) kalau
tidak aktif selama 7 hari.

| Tabel | Isi |
|---|---|
| `member` | akun dan akses: `koordinator`, `harian`, `penyetuju`, `admin` (dan `unggah_harian` bila diaktifkan) |
| `data_halaman` | data lengkap Koordinator dan Harian, diisi lewat Unggah Data |
| `harian_catatan` | persetujuan dan penghitung kunjungan Versi Harian |
| `pengaturan` | `menit_giliran`: berapa menit tidak aktif sebelum ID boleh dipakai perangkat lain (awal 15) |
| `sesi_id` | perangkat yang sedang memakai tiap ID |

File SQL di folder `member/`:
- `setup-supabase.sql`: susunan lengkap, untuk catatan atau proyek baru.
- `giliran-id.sql`: aturan satu ID untuk satu perangkat pada satu waktu. Sudah dijalankan.
- `tambah-pengunggah.sql`: hak `unggah_harian`, opsional. Jalankan kalau fitur ini diperlukan.
- `ganti-id.sql`: untuk mengganti ID seseorang. Ubah 2 nilai di dalamnya, lalu Run.

### Tugas admin sehari-hari
- **Menambah 1 member:** buka Authentication, Users, Add user. Isi email `info.bpkpkk.kaj+ID@gmail.com`, isi kata sandi (minimal 6 karakter), lalu centang **Auto Confirm User**. Setelah itu buka Table Editor, `member`, dan ubah aksesnya menjadi TRUE.
- **Menambah banyak member:** siapkan Sheet dengan kolom Nama, ID, Akses, dan Kata sandi. Minta Claude membuatkan SQL pendaftarannya, lalu jalankan di SQL Editor. SQL ini aman dijalankan ulang.
- **Member lupa kata sandi:** buka Authentication, Users, klik akun itu, lalu ganti password-nya.
- **Akses Harian = juga Versi Koordinator:** akun dengan akses Harian (atau pengunggah Harian) otomatis boleh membuka Versi Koordinator. Aturan ini dipasang dengan `member/harian-lihat-koordinator.sql` (sudah termasuk di `setup-supabase.sql`). Koordinator tetap hanya melihat Versi Koordinator.
- **Membebaskan ID yang sedang dipakai:** buka Table Editor, `sesi_id`, lalu hapus baris akun itu.
- **Mengubah batas giliran:** buka Table Editor, `pengaturan`, lalu ubah nilai `menit_giliran`.
- **Melihat ID dan akses:** buka Table Editor, `member`, atau gulir ke bagian bawah halaman Unggah Data.
- **Display name di daftar Users:** salin isi kolom `nama` ke metadata pengguna dengan SQL berikut. SQL ini aman dijalankan ulang:
  ```sql
  update auth.users u set raw_user_meta_data = coalesce(u.raw_user_meta_data,'{}'::jsonb)
    || jsonb_build_object('display_name', m.nama, 'full_name', m.nama)
  from public.member m where m.user_id = u.id and m.nama is not null;
  ```

### Login dengan ID
ID `budi.s` sama dengan email `info.bpkpkk.kaj+budi.s@gmail.com`. Pola ini diatur di `member/config.js`.
Huruf besar dan kecil dianggap sama. Gunakan huruf, angka, titik, atau strip, tanpa spasi.
Member yang mendaftar dengan email biasa tetap login memakai emailnya.

## 7. Keamanan

- Jangan pernah memasukkan **service_role/secret key** Supabase ke repo atau ke chat. Yang dipakai hanya kunci *publishable* di `config.js`, dan kunci itu aman karena RLS aktif.
- File RAHASIA, seperti data-*.json, daftar akun, dan SQL yang berisi kata sandi, disimpan di laptop saja.
- Artifact lama yang berisi data pribadi di akun Claude tidak boleh dibagikan lagi. Jadikan artifact itu Private.

## Tim FKPP (`/member/fkpp/`)

- Akses fkpp dan fkpp_tulis juga membuka Versi Koordinator (`member/fkpp-lihat-koordinator.sql`).
- Hanya akun dengan kolom **fkpp** dicentang (Table Editor > member) dan admin yang bisa membuka halaman ini. Akses koordinator/harian tidak otomatis ikut.
- Datanya (termasuk nomor HP) tidak ada di repo: unggah `data-fkpp.json` (RAHASIA) di halaman Unggah Data, bagian Tim FKPP.
- **Tambah perutusan** (tab di halaman Tim FKPP): hanya untuk akun dengan kolom **fkpp_tulis** dicentang (dan admin). Isian langsung ditulis ke Google Sheet tab "7. Data Perutusan" lewat Apps Script `member/fkpp-tulis.gs` yang dipasang di Sheet itu (Ekstensi > Apps Script, Deploy sebagai Web app: Execute as Me, Who has access Anyone). Alamat Web app-nya diisi di `member/config.js` (`FKPP_TULIS_URL`). Skrip memeriksa token login ke Supabase (`punya_akses('fkpp_tulis')`) dan hanya boleh menulis ke tab itu; setiap sel yang ditambah diberi catatan siapa pengisinya. SQL: `member/tambah-fkpp-tulis.sql`.
- Tabel di halaman Tim FKPP baru ikut berubah untuk semua orang setelah data Tim FKPP diperbarui (data-fkpp.json diunggah ulang).
- Foto diambil dari `pewarta/foto/`; foto yang tidak ada di sana disimpan di `member/fkpp/foto/`.

## Penghitung pengunjung

- Beranda, Kalender, dan Pewarta memuat `member/kunjungan.js` (dipasang otomatis oleh `buat_halaman_member.py`). Satu browser dihitung sekali per hari. Tidak ada data pribadi yang disimpan, hanya angka per halaman per tanggal (tabel `kunjungan`).
- Angka tampil di kaki Beranda: hari ini, bulan ini, total. Arahkan kursor ke angka untuk melihat jumlah per halaman.
- SQL: `member/kunjungan.sql`.

## Unduh Excel & PDF (Kalender, tab Tabel)

- Tombol "Unduh PDF" membuat PDF dari tabel yang sedang tampil (bulan + saringan), atau hanya kegiatan yang dicentang.
- Pembuat PDF (jsPDF + AutoTable, lisensi MIT) disimpan di `kalender/lib/` dan baru dimuat saat tombol diklik.
- Tombol "Unduh Excel" (`kalender/unduh-excel.js`, pustaka ExcelJS di `kalender/lib/`) berisi kegiatan yang sama dengan PDF.
- Kalender umum: semua pengunjung boleh mengunduh tanpa akun, **tanpa biaya**. Data biaya memang tidak ada di `kegiatan.json`.
- Versi Harian, tab Tabel: "Unduh Excel" dan "Unduh PDF" **dengan biaya dan totalnya**, hanya untuk akses Harian dan Admin. Nomor WA tidak ikut.
