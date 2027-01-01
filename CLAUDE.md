# CLAUDE.md – Situs Info BPK PKK KAJ

Baca file ini dan **`PANDUAN.md`** sebelum mengubah apa pun. Balas pengguna dalam **Bahasa Indonesia**, langkah jelas dan
bertahap (pengguna memakai Mac, GitHub Desktop, Finder).

Kondisi per **1 Jan 2027**: pewarta, Koordinator & Tim FKPP terakhir diperbarui 1 Jan 2027, 11.02 WIB; kalender & Versi Harian 1 Jan 2027, 11.06 WIB; data Struktur 25 Des 2026, 16.34 WIB.

## Aturan utama

1. **Repo publik: data pribadi tidak boleh masuk repo** (nomor HP/WA, umur, nama pengisi formulir, biaya, timestamp formulir).
   Data pribadi hanya di Supabase proyek **InfoBPKPKKKAJ** (ref `tzkwrtjqnqgaowxfomvb`), tabel `data_halaman`
   (id `harian`, `koordinator`, `fkpp`).
2. Jangan pakai/minta `service_role`/secret key. Jangan minta kata sandi di chat.
3. Pembaruan **data** (kalender umum & pewarta umum) boleh langsung di-push ke `main` setelah diuji.
   Perubahan tampilan/skrip perlu konfirmasi pengguna dulu.
4. Setiap kali pengguna minta "perbarui data kalender & pewarta", **lima** hal wajib diperbarui sekaligus, termasuk stempel
   waktunya meski isi tidak berubah: kalender umum (GitHub), Versi Harian (`harian`), pewarta umum (GitHub),
   Versi Koordinator (`koordinator`), Tim FKPP (`fkpp`). Untuk Supabase: kirim tambalan dengan pemeriksaan md5;
   kalau isi sama, tetap perbarui `label` & `diperbarui`.
5. Setelah mengubah `pewarta/index.html` atau `kalender/index.html`, jalankan `python3 member/buat_halaman_member.py`.
   Lalu kembalikan file yang hanya berubah nomor versi `?v=` (jangan commit perubahan versi yang tidak perlu).
6. Setelah memperbarui kalender, wajib jalankan `python3 kalender/saring_umum.py` (menyembunyikan kegiatan internal di
   `kalender/sembunyikan.json` dari kalender umum).

## WAJIB setelah setiap push: periksa versi yang terbit

GitHub Pages kadang menerbitkan commit **sebelumnya**, padahal push berhasil (terjadi 26 & 27 Des 2026). Jangan bilang "sudah terbit" sebelum diperiksa:

1. Tunggu 1–3 menit, lalu bandingkan commit yang terbit dengan `git rev-parse HEAD`:
   `gh api repos/infobpk/Info-BPK/deployments --jq '.[0]|"\(.id) \(.sha)"'`, lalu
   `gh api repos/infobpk/Info-BPK/deployments/<id>/statuses --jq '.[0].state'` harus `success`.
   Kalau `gh` tidak ada, buka halaman yang diubah di situs dan pastikan perubahannya tampil.
2. Kalau commit-nya masih yang lama setelah ±3 menit, picu ulang:
   `git commit --allow-empty -m "Terbitkan ulang situs" && git push origin HEAD:main`, lalu periksa lagi dari langkah 1.
   Jangan memakai "Re-run" di tab Actions: itu mengulang commit lama yang sama.
3. Sebelum mulai bekerja, selalu `git fetch` dan ambil `origin/main` terbaru, karena pengguna memakai lebih dari satu akun Claude.

## Kecepatan Area Member (`member/akses.js`)

- Cek akun (`member`), giliran perangkat (`klaim_sesi`) dan data halaman (`data_halaman`) dikirim bersamaan.
- Data halaman disimpan sementara per tab di `sessionStorage` (kunci `bpk-data-<id>`, berisi user id). Sebelum dipakai,
  halaman hanya meminta kolom `label,diperbarui`; kalau `diperbarui` beda, isi diambil ulang. Simpanan dihapus saat
  Keluar (akses.js & nav.js) atau sesi habis. Jadi setiap pembaruan data WAJIB mengubah kolom `diperbarui` (`now()`).
  Simpanan juga kedaluwarsa setelah 30 menit (unggahan Harian memakai waktu dari label).
- Pustaka Supabase dikunci di `@supabase/supabase-js@2.120.1/dist/umd/supabase.js` dengan `integrity` (SRI). Untuk naik
  versi: `npm pack @supabase/supabase-js@<versi>`, hitung `openssl dgst -sha384 -binary dist/umd/supabase.js | base64`,
  lalu ganti di `member/*/index.html`, `member/buat_halaman_member.py`, `member/buat_struktur.py`.

## Menu atas (`member/nav.js`, fungsi `pasang()`)

- Belum login: menu SAMA di semua halaman, termasuk halaman member yang meminta login: Beranda, Kalender Kegiatan
  (`kalender/`), Pewarta & Pengajar (`pewarta/`), **Struktur (`struktur/`, umum tanpa password)**.
  Link bawaan di HTML disembunyikan dan diganti daftar `UMUM` (sejak 20 Des 2026).
- **Tombol Masuk (31 Des 2026, permintaan pengguna)** menggantikan kotak ID yang dijelaskan di bawah: `pasangLogin()` membuat tombol `.sn-login` di ujung kanan menu dan panel `#sn-panel` (ID, kata sandi, tampilkan kata sandi). Alur masuknya tetap sama.
- **Kontak di bawah semua halaman**, kecuali ADM dan Versi Harian (permintaan pengguna) (`pasangKontak()` di nav.js; formulir evaluasi/laporan ditulis langsung di HTML-nya). Urutan tab Harian = akun lain (Kalender lalu Pewarta). Saringan Kalender & Versi Harian di HP dilipat di tombol `#fsr`.
- **Admin: satu tab pewarta saja, yaitu Tim FKPP** (31 Des 2026, permintaan pengguna). Versi Koordinator tetap ada di `member/koordinator/`, tanpa tab untuk admin.
- **Kontak admin** (lupa kata sandi) = daftar Hubungi Kami di `pewarta/#hubungi` (keputusan pengguna); ditautkan dari panel Masuk dan layar login member.
- **Tim FKPP: foto di Data PD** (koordinator PD, koordinator dekenat, FKPPD/FKPMD) memakai foto halaman Struktur: jalankan `python3 member/foto_fkpp.py` setiap foto di Struktur bertambah.
- Kegiatan PDPKK, Data PD, dan jadwal di Struktur SENGAJA tetap TAMPIL di tiga tempat, tetapi **sumber jadwalnya satu: Sheet Tim FKPP tab "6. Data PD" kolom G** (keputusan pengguna 31 Des 2026).
  Setiap "perbarui data pewarta": `python3 member/samakan_jadwal.py sheet6.json ~/work/rahasia/data-struktur.json` (data-struktur.json = isi baris `struktur` di Supabase) → `buat_struktur.py` → `kalender/buat_pdpkk.py`
  → naikkan `laporan.js?v=` kalau DEK berubah → tulis baris `struktur` ke Supabase. Jadwal kosong di sheet tidak menghapus yang lama; laporkan ke pengguna. Penulisan baku: "Senin, pk 19.00", "Selasa III, pk 10.00".
- Ejaan baku: David Eko Yuwono, Mariana Yenny Pantouw, Ina Anastasia, Linda Valentina Budiman (31 Des 2026).
- **Tim FKPP: kotak cari** ikut ke tab Daftar, Profil, dan Pewarta & pengajar (`samaCari()`), mencari nama, PD, dekenat, paroki. Buka profil dari klik nama lewat `bukaProfil()`.
- **HP: Daftar pewarta** (`pewarta/`, Versi Koordinator) tampil 20 nama + tombol "Tampilkan … nama lagi" (`nW`, `#wlagi`), saringan dilipat di tombol **Saring** (`#fsar`). Laptop tetap semua nama.
- **Evaluasi SHDR** menyimpan isian sementara di browser (`bpk-evaluasi-shdr-draf`), dihapus setelah terkirim atau 14 hari.
- Menu tarik-turun "Halaman Khusus" sudah DIHAPUS (20 Des 2026). Gantinya **kotak login di ujung kanan** (`pasangLogin()`):
  kotak ID; setelah ID diisi muncul kotak kata sandi + tombol Masuk. Pustaka Supabase (URL + SRI sama dengan halaman member)
  baru dimuat saat kotak ID disentuh. Login disimpan di kunci `bpk-member-auth` (sama dengan akses.js), akses ditulis ke
  `bpk-member-akses`, lalu **semua akun ke Beranda** (permintaan pengguna 22 Des 2026; sebelumnya ke halaman utama tiap akses).
  Giliran perangkat diperiksa akses.js saat halaman member dibuka.
- Sudah login: tautan ke `kalender/` dan `pewarta/` di isi halaman (Beranda, kalender mini, `?tgl=`) diarahkan ke versi sesuai
  akses (`versiAkses()`, mengikuti `susunMenu()`): Harian/Admin → `member/harian/`, Pewarta → `member/koordinator/`
  (Tim FKPP tanpa Koordinator → `member/fkpp/`). Versi Harian membaca `?tgl=YYYY-MM-DD` (di `muat()`, sumber `harian-artifact.html`). Kalau versi pustaka Supabase dinaikkan, ganti juga `PUSTAKA`/`PUSTAKA_SRI` di nav.js.
- **Semua kotak cari** (`input[type=search]` di luar menu atas, di semua halaman) diberi gaya yang sama dengan kotak ID login:
  latar krem `#fff8e1`, garis emas 2px `#c9a227`, fokus putih (`gayaCari()` di nav.js, 21 Des 2026). Kotak cari baru otomatis ikut.
- Layar ≤640 px: saat kotak login tampil, label menu dipendekkan (kelas `sn-ada-login`); di HP kotak login melebar menutupi menu
  selama kotak kata sandi terbuka.
- Sudah login: `susunMenu()` per akses; semua akun mendapat Struktur **versi umum** (`struktur/`), karena versi member
  menunggu login + data Supabase (jeda) padahal isinya sama. `member/struktur/` tetap ada tapi tidak ditautkan di menu.

## Pindah halaman cepat (`member/nav.js`, fungsi `percepat()`)

- Chrome/Edge: Speculation Rules. Halaman umum di-*prerender* saat kursor diam di link menu / mulai ditekan (eagerness
  `moderate`); halaman `member/*` hanya *prefetch* (jangan prerender: akses.js memanggil `klaim_sesi`). Safari: `<link rel=prefetch>`.
- `member/kunjungan.js` menunggu `prerenderingchange` sebelum menghitung kunjungan (halaman yang disiapkan tapi tidak dibuka
  tidak dihitung). Di Playwright prerender selalu gagal (`PrerenderingDisabledByDevTools`); itu normal.
- Setelah mengubah `nav.js`, naikkan `?v=` di SEMUA halaman (termasuk member/admin, fkpp, harian yang tidak dibangun ulang otomatis).

## Pengunjung (`member/kunjungan.js`, tabel `kunjungan`)

- Halaman umum (Beranda, Kalender, Pewarta, Struktur) mencatat kunjungan lewat `catat_kunjungan` (satu browser sekali per hari
  per halaman, tanpa data pribadi). Fungsi SQL: `member/kunjungan.sql` (awal, JANGAN dijalankan ulang: berisi `delete`) dan
  `member/kunjungan-2.sql` (21 Des 2026, aman diulang: Struktur ikut dihitung, `ringkas_kunjungan` + angka `hari` per halaman,
  `laporan_kunjungan()` khusus admin).
- Beranda: ringkasan di footer (`#kunjungan`). Kalender, Pewarta, Struktur: baris "N pengunjung" di bawah halaman
  (`bpkKunjunganBaris`; angka hari ini hanya di tooltip). Angka = pengunjung (browser) per hari, bukan jumlah kali dibuka.
- Halaman khusus (21 Des 2026): Versi Harian (`harian`), Versi Koordinator (`koordinator`), Tim FKPP (`fkpp`) ikut dihitung,
  TERPISAH (tidak menambah "situs"), hanya setelah login berhasil: `akses.js` → `hitungKunjungan()` memuat `kunjungan.js`
  dengan `data-hal` setelah `tutupGate()`. Baris "N pengunjung" juga tampil di bawah halaman itu. Admin tidak dihitung.
  Di grafik Admin ada grup pilihan "Halaman khusus". Kalau `kunjungan.js` berubah, naikkan juga `?v=` di `hitungKunjungan()`.
- Halaman Admin: kartu **Data halaman member** (1 Jan 2027, permintaan pengguna): waktu data Koordinator, Harian, Tim FKPP selalu terlihat; tiga formulir unggah dilipat di
  `<details id="unggah-manual">` "Unggah manual (cadangan)", dipakai hanya kalau konektor Supabase gagal. Untuk pengunggah harian (bukan admin) bagian itu langsung terbuka.
- Halaman Admin (`member/admin/`): kartu **Pengunjung situs**, khusus akun admin (dihapus untuk non-admin): kotak Hari ini /
  7 hari / Bulan ini / Total, pilihan halaman, grafik batang per hari (30 hari) atau per bulan (12 bulan), tooltip, tabel angka.

## Tampilan Kalender & Versi Harian (29 Des 2026, keputusan pengguna)

Berlaku di `kalender/index.html` DAN `member/sumber/harian-artifact.html` (lalu bangun ulang Versi Harian).

- **Tabel di laptop hanya satu gulir**, mulai tepat di bawah baris tombol Unduh: yang bergulir `.tbg` (keterangan + tabel), `.isi` dikunci, judul kolom
  menempel. Lebar >= 821 px (umum) / >= 900 px (Harian) dan tinggi >= 480 px. `atas()` juga mengembalikan `.tbg` ke atas.
- Tombol di kepala halaman bertuliskan **Lihat Tabel / Lihat Kalender** di kedua versi. Link "Kembali ke kalender" di Tabel disembunyikan (`#tbBack`), di laptop dan HP;
  di Rangkuman dan Perlu dicek tetap ada.
- **Warna tombol**: Kalender umum = hitam saat tidak aktif, emas saat aktif (satu tombol). Versi Harian = biru garis putih saat tidak aktif, **putih = sedang dibuka**;
  Perlu dicek merah, putih saat dibuka. Sempat dibalik lalu dikembalikan; jangan dibalik lagi.
- HP (<= 640 px), Kalender umum: tombol Lihat Tabel sejajar kotak cari untuk semua akun (`.cari.sejajar`, `susun()`). KECUALI Versi Harian:
  susunannya tetap (permintaan pengguna 29 Des 2026).
- HP: Unduh Excel & Unduh PDF sebaris (`.tbakt` grid 2 kolom).
- **Huruf semua kotak isian/pilihan minimal 16 px di HP**, termasuk kotak login `nav.js`. Di bawah itu Safari dan Chrome di iPhone memperbesar halaman saat disentuh,
  lalu halaman tertinggal bergeser.
- Teks bidang/seksi yang panjang harus boleh turun baris di HP (jangan `nowrap`). Uji lebar 320-440 px dengan huruf asli Plus Jakarta Sans.

## Foto orang yang sama di Pewarta dan Struktur (29 Des 2026, permintaan pengguna)

- Orang yang ada di dua halaman memakai **satu file**: `pewarta/foto/<slug>.jpg`; `const F` di `member/sumber/struktur-artifact.html` menunjuk ke
  `../pewarta/foto/...`. Ganti foto = ganti file itu saja, kedua halaman ikut berubah. **Setiap ada foto yang diganti, naikkan `?v=` foto**
  (sekarang `202612290745`; cari `?v=2026` di dekat `esc(p.ph)`, `esc(w.ph)`, `FOTO[`, dan `av()`) di `pewarta/index.html`, `member/fkpp/index.html`,
  `member/sumber/fkpp-artifact.html`, dan `member/sumber/struktur-artifact.html`, lalu jalankan `buat_struktur.py` dan `buat_halaman_member.py`. Kalau tidak, browser tetap menampilkan foto lama.
- Yang dipakai adalah foto **terbaru**: foto formulir > folder Drive "Foto Koordinator" (18 Des 2026) > foto pengurus (18 Des 2026) > foto lama pewarta (12 Des 2026).
- Cocokkan orang lewat nama dan pastikan dengan nomor WA (data RAHASIA), jangan dari wajah. Nama di dua halaman sering beda panjangnya.
- **Pilihan pengguna** (29 Des 2026) mengalahkan aturan di atas: Lilik Krisiawati, Krisnanda, John Purnomo Budihardjo, Rita Wijaya, dan Septy Mellia memakai foto
  pewarta 12 Des; Ignatius Susanto memakai foto pengurus. Jangan diganti kecuali ada foto baru dari orangnya atau permintaan pengguna.
- Foto orang yang menjawab Tidak di izin publik (Formulir Persetujuan-1) **tetap ditampilkan** (keputusan pengguna 29 Des 2026); medsos & email mereka tetap disembunyikan.
  Jangan tulis namanya di repo.
- Setelah menambah foto untuk nama yang belum punya, isi juga peta `<script id="foto">` di `member/fkpp/index.html`.

## Data Tim FKPP (`fkpp`)

Dibangun dengan `member/buat_data_fkpp.py` dari Sheet Tim FKPP (masukan sama dengan paket pewarta):
`master.json` (tab 1, C2:N), `pew.json` (tab 0, dengan judul), `pd.json` (tab 6), `sem.json` (`{"sp": tab 8, "dp": tab 7}`,
isinya daftar baris, bukan `{"values":..}`). Daftar seminar & sesi tetap: `member/fkpp-seminar.json`.

```
python3 member/buat_data_fkpp.py --master master.json --pewarta pew.json --pd pd.json --sem sem.json \
    --waktu "18 Desember 2026, 17.38 WIB" --keluar ~/work/rahasia/data-fkpp.json
```

Hasilnya RAHASIA (berisi nomor HP). Sebelum dipasang, bandingkan dengan isi Supabase sekarang. Untuk tambalan md5:
ikuti urutan baris lama (rows, pw, koor.pd) dan sisipkan yang baru, supaya tambalan hanya berisi perubahan isi
(perubahan urutan di Sheet membuat tambalan ratusan potongan dan rawan salah salin).

## Medsos & Email di kartu Pewarta & Pengajar

- Sejak 20 Des 2026 kartu pewarta dan kartu pengajar punya baris **Medsos** (logo Instagram/Facebook/TikTok/YouTube + akun,
  bisa diklik) dan **Email** (mailto). Kosong → `-`. Sumber: tab 0 kolom judul `Instagram`, `Facebook`, `Tiktok`, `Youtube`,
  `Email` (R–V), dibaca dari judul oleh `update.py` → field `ms` ({ig,fb,tt,yt}) dan `em`. Ditampilkan juga di versi umum
  karena diizinkan lewat Formulir Persetujuan (izin_publik: sosmed & email boleh dipublikasikan).
- Handle yang bukan nama akun valid (mis. berisi spasi) tampil sebagai teks tanpa link.
- **Formulir Persetujuan-1 ikut diterapkan** (22 Des 2026, keputusan pengguna: di situs saja, tidak ditulis ke Sheet). WAJIB setiap kali data
  pewarta diperbarui: ambil `persetujuan_pewarta1_terbaru` (RAHASIA, di luar repo), lalu setelah `pewarta.py` jalankan
  `python3 member/terapkan_persetujuan.py jawaban.json --publik pewarta/index.html --data <data-koordinator.json> --khusus <izin-khusus.json> --laporan <cek.json>`.
  **Pengecualian** (24 Des 2026): tabel Supabase `izin_khusus` (SQL `member/izin-khusus.sql`, tertutup untuk situs) untuk orang yang menjawab Tidak tetapi
  menyetujui no HP dan/atau usia tampil di Versi Koordinator. WAJIB ambil isinya setiap kali (`select coalesce(json_agg(k),'[]') from public.izin_khusus k;`), simpan di luar repo, jangan tulis namanya di repo.
  Izin publik Ya → medsos & email tampil (juga umum); Tidak → dihapus. Izin koordinator Tidak → no HP & usia disembunyikan di Versi
  Koordinator (termasuk kontak PD-nya). Izin publik Tidak tetapi izin koordinator Ya → no HP tetap tampil untuk koordinator
  (keputusan pengguna 22 Des 2026, 17.51). **Tim FKPP: semua no HP & usia SELALU tampil, apa pun jawabannya** (keputusan pengguna
  24 Des 2026; formulir hanya menanyakan izin ke koordinator/seksi pewartaan PD), jadi `data-fkpp.json` tidak lewat skrip ini. Tanpa langkah ini nomor HP yang ditolak akan tampil lagi. Medsos tanpa nama platform tidak ditebak; hasil cek
  pengguna ditulis di `pewarta/medsos-manual.json`. Akun tanpa platform dianggap **Instagram** (keputusan pengguna 23 Des 2026); alamat email & inisial dilewati.
  **Lebih dari satu akun di platform yang sama: semua ditampilkan** (keputusan pengguna 24 Des 2026): `ms.ig` dst. boleh teks atau daftar `["a","b"]`. Nama orang yang menolak jangan ditulis di repo.
- **Foto dari formulir** (23 Des 2026): diambil dari folder Drive "Foto Pengajar 2026 - JPG" (hasil tombol Kirim foto ke Drive), dipotong persegi di wajah
  (maks 600 px) → `pewarta/foto/<slug nama>.jpg`; foto formulir menggantikan foto lama (keputusan pengguna). Sesudahnya isi juga peta `<script id="foto">`
  di `member/fkpp/index.html` (JANGAN pakai `--fkpp`: sumbernya belum memuat `nav-putih`). Titik dobel di email formulir dibetulkan otomatis.

## Tab "6. Data PD" (sejak 20 Des 2026)

- Kolom: A No, B Area, C Nama PD, D Paroki, E Koordinator, F No WA, **G Jadwal PD**, H Nama Moderator,
  I No. Kontak Moderator (data pribadi, TIDAK dibaca), **J Website**. Ambil `'6. Data PD'!A1:J200`.
- `update.py` (paket pewarta) dan `member/buat_data_fkpp.py` sudah membaca G = jadwal, J = website. Tampilan Koordinator PD tidak diubah.

## Sumber data (Google Sheet)

- Kalender: Sheet "Tambah Kegiatan (Responses)" id `1J213XuIA5Gpwu8T5Onc4o4nvEkiv7BiTaXbgg1i6LcI`, tab "Form responses 1".
- Pewarta, Koordinator, Tim FKPP: Sheet "Tim FKPP_Data 2026_061" id `19GEszf5R7Sh7UygCusHJHq6zex44Cf_UrpMkVmHd_F0`
  (tab 0, 1, 4, 6, 7, 8). Hasil besar dari `get_values` disimpan ke file; untuk tab yang datang inline, ambil ulang
  dengan `get_spreadsheet includeGridData` + `fields` agar tersimpan ke file, lalu ubah dengan `griddata2values.py`.
  Gambar PNG ber-alpha: tempel ke latar putih sebelum dipotong (kalau tidak, bagian transparan jadi hitam).

## Wajib hadir rapat (sejak 22 Des 2026)

- Sheet kalender, kolom judul **"HARIAN, KORBID, SEKSI"** (dulu "WAJIB HADIR RAPAT") = kelompok yang wajib hadir. Kelompok (keputusan
  pengguna 22 Des 2026, 15.04): `HARIAN` (Moderator, Penasehat 1–2, Koordinator Umum & Wakil, Sekretaris 1–2, Bendahara 1–2 **+ semua Korbid**;
  kode `KORBID` dibaca HARIAN, tidak ada label Korbid lagi), `SEKSI` (semua pengurus unit di bawah 6 bidang termasuk YCCR), `KORDEK`
  (9 koordinator dekenat + koordinator Komunitas & Perduki; ejaan baku KORDEK, bukan KOORDEK), `KOORDINATOR` (koordinator PD, Komunitas,
  Kategorial, Chapter Perduki). Gabungan: `INTI` = HARIAN+SEKSI+KORDEK; `PLENO KECIL` = HARIAN+KORDEK (Temu Pleno Kecil di Sheet diisi
  "HARIAN, KORDEK"); `PLENO` = `PLENO BESAR` = HARIAN+SEKSI+KORDEK+KOORDINATOR. Rapat tanpa isian (rapat internal bidang) diabaikan.
- **FKPM & FKPP** (26 Des 2026, permintaan pengguna): kode `FKPM`, `FKPP` di kolom yang sama = semua anggota forum itu. Tidak termasuk
  INTI/PLENO. Labelnya diklik = keterangan singkat + tautan `pewarta/` (`KET` di `wajib-hadir.js`), BUKAN daftar nama, jadi tidak ada di
  `kelompok.json`. Tanpa tanda "Anda wajib hadir" (tidak ada di `member.wajib_hadir`). Kalender Admin memakai
  `ics/harian-seksi-kordek-koordinator-fkpm-fkpp.ics`; file ics lain tetap. Nama kegiatannya di Sheet diakhiri "(Wajib)" supaya ketemu saat kotak cari diisi "wajib" (permintaan pengguna 26 Des 2026).
- Kolom seksi di Sheet (26 Des 2026): satu kolom **SEKSI** di kanan BIDANG; 6 kolom seksi lama disembunyikan (tidak bisa dihapus selama Google Form tertaut).
- `kalender.py` (skill perbarui-situs-bpk) menjabarkan kolom itu ke field `hadir` di `kalender/kegiatan.json` (urutan baku) dan TIDAK
  menganggapnya kolom seksi. Versi Harian menjabarkan sendiri dari data mentah lewat `BPKHadir.urai()`.
- `kalender/wajib-hadir.js` (dipakai `kalender/index.html` dan Versi Harian lewat `../../kalender/wajib-hadir.js`): baris "Wajib hadir:" berisi
  label yang bisa diklik → jendela daftar nama; tombol saring **Pertemuan wajib saya** (dulu "Rapat wajib saya", diganti 1 Jan 2027 atas permintaan pengguna; kata di layar: "pertemuan", bukan "rapat"; teks sama untuk semua akun; Admin: semua rapat yang punya daftar wajib hadir; paling atas, sebelum kotak cari; di `kalender/` hanya tampil untuk akun Koordinator/Harian/Admin/Kalender yang login lewat `BPKHadir.bolehTombol()`, tidak untuk pengunjung umum & Tim FKPP; warna merah `#b3121f` (sama dengan label "Anda wajib hadir") tulisan putih, saat aktif hitam `#1d1012` dan teksnya jadi "Lihat semua kegiatan" (nama saringan untuk PDF di `data-nama`); 22 Des 2026); ikut di tabel, pencarian, dan PDF.
- Daftar nama: `kalender/kelompok.json`, dibuat `python3 kalender/buat_kelompok.py` dari data Struktur umum (`struktur/index.html`, tanpa WA).
  **Jalankan ulang setiap kali Struktur diperbarui.** Kalau `wajib-hadir.js` berubah, naikkan `?v=` di kedua halaman.
- **Tanda per akun** (22 Des 2026): kolom `member.wajib_hadir text[]` (SQL `member/wajib-hadir.sql`; kode yang boleh: HARIAN, SEKSI, KORDEK, KOORDINATOR; akun Korbid = HARIAN).
  `akses.js` (`simpanAkses`) dan `nav.js` (login) menyimpannya sebagai `wajib` di `bpk-member-akses`; `wajib-hadir.js` membacanya
  (`BPKHadir.saya()`, kosong untuk admin/belum login). Semua rapat tetap tampil; rapat yang cocok diberi pita merah **"Anda wajib hadir"**,
  label kelompoknya merah, titik tanggalnya dilingkari merah; tombol saring hanya menampilkan rapat akun itu.
  Isian: akun PD/Komunitas/Kategorial/Perduki = KOORDINATOR. Rangkap: Marcella St. Theresia Pagi = KORDEK+KOORDINATOR, Perduki Chapter
  Selatan 1 = HARIAN+KOORDINATOR, Keluarga Kasih Yesus = SEKSI+KOORDINATOR (Kordek Timur = Laurentius Prajogi, bukan Patricya Mok/St. Gabriel); Tim FKPP & admin kosong (keputusan pengguna). Akun baru: isi kolom ini juga.
- **Tombol "+ Google Kalender" per kegiatan dihapus** (25 Des 2026, permintaan pengguna): semua lewat centang. `gkUrl()` tetap dipakai: kalau hanya satu
  kegiatan dicentang, jendela kalender menampilkan "Simpan kegiatan ini" (salinan, bisa dari HP Android) lewat `accounts.google.com/AccountChooser?continue=`.
- **Tombol "+ Tambah ke kalender saya"** (25 Des 2026): di bawah tombol Pertemuan wajib saya saat saringannya aktif (Kalender & Versi Harian, dari
  `wajib-hadir.js` `bukaKalender()`). Kalender langganan `kalender/ics/<kelompok>.ics` dibuat `kalender/buat_ics.py`, dijalankan otomatis oleh
  `saring_umum.py`: **push juga folder `kalender/ics/` setiap data kalender diperbarui.** Nama file ics jangan diganti (sudah dilanggan orang).
- **Unduh Excel & PDF** (27 Des 2026, tab Tabel, `kalender/unduh-excel.js` + `kalender/lib/exceljs.min.js`): Kalender umum untuk semua orang tanpa akun, TANPA biaya;
  Versi Harian dengan biaya + total, hanya akses Harian/Admin (dijaga RLS `data_halaman`). Jangan menambah kolom biaya, nama pengisi, atau no WA di kalender umum.
- **Kalender pribadi** (25 Des 2026, `kalender/pribadi.js` + SQL `member/kalender-pribadi.sql`): kotak "Pilih" (agenda) / kotak centang tabel (`PIL`, sama dengan pilihan PDF) →
  bilah `#plB` → disimpan ke tabel `kalender_pribadi` lewat RPC `kalender_simpan(kunci, isi)`; tiap browser punya satu alamat kalender tetap
  `functions/v1/kalender-pilihan?p=<kode>` (Edge Function, verify_jwt=false, sumber `member/fungsi/kalender-pilihan.js`; `?k=`/`?s=` = bentuk lama, tetap dilayani).
  Kegiatan yang sudah masuk tampil "✓ Di kalender saya" + **Hapus**; tombol hijau **Kalender saya (n)** menyaring daftar. Isi: k = kegiatan (kunci 10 huruf), s = seksi penuh,
  x = dihapus dari seksi. `sidik()/kunci()/cari()` harus sama di halaman dan fungsi; JANGAN ubah bentuk kunci (sudah dilanggan orang).
  Kunci pengubah hanya ada di localStorage `bpk-kalender-pribadi`; database hanya menyimpan sidiknya, tanpa data pribadi. Data browser terhapus = tidak bisa mengubah lagi.
  **Versi Harian** punya fitur yang sama (25 Des 2026, ditulis di `member/sumber/harian-artifact.html`): hanya kegiatan yang ada di `kalender/kegiatan.json` (`_pub`, dicocokkan
  id+tanggal+nama) yang bisa masuk kalender; kegiatan internal disimpan satu per satu sebagai salinan ke Google Kalender orang itu (`simpanInt()`), JANGAN lewat alamat `?p=`. Ubah kode centang di kalender umum = ubah juga di sini.
- **Catatan lain anti-dobel**: localStorage `bpk-kalender-ditambah` (`BPKHadir.catat()`): k = "Simpan kegiatan ini" (salinan), w = kelompok kalender rapat wajib yang sudah ditambahkan.
- **Akses "Kalender"** (Kordek & Seksi, 22 Des 2026): akun tanpa `koordinator/harian/fkpp/admin` tetapi `wajib_hadir` terisi. Diterima login
  di `nav.js`, hanya memakai halaman umum + tanda wajib hadir; data bernomor HP tetap ditolak Supabase (`punya_akses`). Perubahan kelompok
  baru terlihat setelah login ulang. Menu akun kiri bawah (Ganti kata sandi, Keluar) di Beranda dan `kalender/` dari `nav.js` `pasangAkun()`.
- **Kirim foto ke Drive** (23 Des 2026): ADM > Lihat hasil, tombol **Kirim foto ke Drive** (semua foto baru) dan **Kirim ke Drive** (satu foto, di jendela
  Lihat foto) → Web app Apps Script `member/foto-drive.gs` (proyek "Kirim Foto ke Drive", akun info.bpkpkk.kaj; alamat di `FOTO_DRIVE_URL` di config.js)
  → folder Drive **Foto Pengajar 2026 - JPG** (id `1T5oD3R0ZiD39NUBnushMldZ1h1fPadpv`). Hanya menambah file; nama yang sudah ada jadi "Nama (formulir).jpg";
  yang menolak publikasi dilewati; foto yang sudah dikirim dicatat di Script Properties. Foto di Drive tidak otomatis tampil di situs.
  Kalau `foto-drive.gs` berubah: tempel ulang di Apps Script, lalu Deploy > Manage deployments > Edit > New version (alamat tetap).
- **Ubah akses & Tambah akun** (23 Des 2026): ADM > Daftar member, tombol **Ubah** dan **+ Tambah akun** (jendela `#ubah`), lewat fungsi
  `atur_akses()` dan `tambah_akun()` (SQL `member/atur-akses.sql`, khusus admin). Akun admin & tanda admin/penyetuju/unggah_harian hanya bisa
  diubah lewat Supabase. Kata sandi diketik admin sendiri; Sheet tab "User ID" tidak ikut berubah.
- Daftar ID, akses, dan kelompok: tab "User ID" di Sheet Tim FKPP (kolom H = kelompok wajib hadir, I = jabatan).

## Hari libur di Kalender (26 Des 2026)

- Daftar `const LIBUR` (`[nama, 1 = cuti bersama]`) ada di EMPAT file: `index.html`, `kalender/index.html`, `member/sumber/harian-artifact.html`,
  `member/harian/index.html`. 2027 sudah dicocokkan dengan SKB 3 Menteri (18 libur nasional + 8 cuti bersama). Tahun baru: isi keempatnya.
- Nama libur ditulis di bawah tiap bulan (tampilan 12 bulan) dan di bawah kalender bulan di HP (`liburBln()`, `#lbk`); di Tabel jadi baris
  merah/oranye (`liburTr()`), hanya tanpa saringan, tidak dihitung sebagai kegiatan dan tidak ikut PDF.

## Pilihan bulan (26 Des 2026)

- Tombol 12 bulan di samping/atas kalender diganti dropdown `<select id="months">` di sebelah pilihan tahun (permintaan pengguna): "Semua bulan (n)" = -1,
  lalu "Januari (n)" dst. Juga menyaring Tabel (`TBB`) dan Rangkuman (`RKB`). Sama di `kalender/index.html` dan Versi Harian (`member/sumber/harian-artifact.html`).

## Pilihan bidang (29 Des 2026)

- Tombol-tombol bidang diganti satu dropdown `#bidang` (permintaan pengguna, supaya tidak ramai): boleh pilih lebih dari satu, dengan titik warna dan jumlah kegiatan
  (`isiBidang()`, `bidangLabel()`, pilihan disimpan di `sel`). Sama di `kalender/index.html` dan Versi Harian (`member/sumber/harian-artifact.html`). Di HP dropdown ini sebaris penuh, di atas Seksi dan Tempat.

## Laporan Koordinator (dulu "Laporan PDPKK", 26 Des 2026)

- Nama di semua layar: **Laporan Koordinator** (permintaan pengguna 1 Jan 2027; dulu "Laporan Kegiatan PDPKK/Komkat/Perduki"). Kode `laporan_pd`, nama tabel, alamat halaman, dan judul file Excel per PD/dekenat tidak berubah. "Kegiatan PDPKK" di Kalender adalah hal lain dan tetap.
- **Formulir** `laporan/` (login koordinator) dan **halaman ADM laporan** `member/laporan/` (lihat, unduh Excel, ID koordinator, tunjuk ADM).
  Tidak tampil untuk umum dan `noindex`; tautannya: tab Laporan (setelah login) dan kartu **Laporan Koordinator** di `member/admin/` (khusus admin, kelompok Laporan; kartu Laporan Kegiatan Seksi di sebelahnya). Kode bersama: `laporan/laporan.js` (daftar PD `DEK`, tanggal `PLENO`, susunan bagian `SEC`,
  pembuat Excel lewat ExcelJS). Kalau `laporan.js` berubah, naikkan `?v=` di kedua halaman.
- Kepala formulir: `kalender/logo.png` + judul "Formulir Laporan Koordinator" (halaman ADM: "Laporan Koordinator"; seksi: "(Formulir) Laporan Kegiatan Seksi"; judul huruf besar tiap kata, tombol & keterangan hanya di awal kalimat, permintaan pengguna 28 Des 2026); bagian diberi huruf A–G sesuai urutan `SEC`, H = Masukan (permintaan pengguna).
- Bagian A–F: pilihan bulan (E sama seperti C = bulan pleno + 2 bulan sebelumnya; F sama seperti D = 3 bulan sesudahnya; permintaan pengguna) punya "Tidak ada kegiatan" (`r.m=='-'`), dikirim sebagai satu baris dengan nama "Tidak ada kegiatan". Bagian G: pilihan "Kegiatan persekutuan doa" → Ada / Tidak ada kegiatan (`r.z=='-'`), dikirim sebagai nama PD + "Tidak ada kegiatan" di kolom jadwal temu doa. Tombol Keluar meminta konfirmasi.
  Keterangan bagian A & B khusus "Koordinator Dekenat" ada di `dk` pada `SEC` (27 Des 2026); yang lain memakai `d`.
- **Tab Laporan sedang DISEMBUNYIKAN, hanya admin yang melihat** (`LAPORAN_UJI = true` di `nav.js`, permintaan pengguna 27 Des 2026). Untuk membuka: ubah ke `false`,
  naikkan `?v=` nav.js di semua halaman; hanya atas permintaan pengguna.
- **Tab Laporan** (27 Des 2026): `nav.js` menambah tab "Laporan" → `pilih-laporan/` hanya setelah login. Hak dihitung `hakLaporan()`:
  `wajib_hadir` KOORDINATOR → formulir PDPKK; SEKSI → **Laporan Seksi** (lihat bagiannya di bawah); `member.laporan` → Laporan masuk;
  admin → semuanya. Kordek/Harian/Tim FKPP tanpa kode itu tidak mendapat tab. Pengelola laporan (`member.laporan`) boleh login lewat kotak login, tetapi TIDAK boleh ke ADM situs.
  Itu hanya tampilan; penjaga sebenarnya aturan akses Supabase. Field `laporan` ikut disimpan di `bpk-member-akses` (`nav.js` dan `akses.js`).
- Formulir dan halaman ADM laporan punya tombol "← Kembali" di kepala halaman: ke halaman situs sebelumnya, atau Beranda kalau dibuka langsung (permintaan pengguna).
- Formulir memakai login situs (`bpk-member-auth`) kalau akunnya terhubung ke PD, jadi tidak perlu masuk dua kali; kalau tidak, pakai layar masuk sendiri (`laporan-pd-auth`).
  Keluar dari formulir dalam keadaan itu juga keluar dari Area Member.
- **SQL** `member/laporan.sql` (aman diulang): tabel `laporan_pd` (isi laporan) dan `laporan_akun` (ID terikat pada PD-nya), kolom `member.laporan` (ADM laporan).
  Koordinator hanya bisa mengirim untuk PD-nya (`boleh_kirim`), setelah sandi awal diganti (`sandi_pd_diganti` membandingkan hash).
  Hanya ADM laporan & admin situs yang membaca. Kirim ulang = baris baru; ADM menampilkan yang terbaru per PD.
- **Koordinator Dekenat, Komkat, Perduki** (27 Des 2026): pilihan pertama di 9 dekenat ("Koordinator Dekenat"), di Komunitas ("Koordinator Komkat", untuk
  Komunitas + Kategorial, satu orang) dan di Perduki ("Koordinator Perduki") pada `DEK` (nama dari `kalender/kelompok.json`; perbarui kalau berganti).
  Semuanya sudah dihubungkan ke ID lama di `laporan_akun`, sandi sekarang, tanpa wajib ganti (persetujuan pengguna).
- **Satu ID, dua laporan** (27 Des 2026): kunci `laporan_akun` = (user_id, dek, nama). ID PD Marcella St. Theresia Pagi juga untuk Koordinator Dekenat Pusat; formulir menampilkan
  pilihan "Laporan yang diisi" (`PUNYA`, `pakai()`), draf dan kiriman tiap laporan terpisah. Nonaktif/atur ulang sandi berlaku untuk ID itu, jadi untuk semua laporannya.
  Halaman ADM hanya bisa menghubungkan satu laporan per ID; laporan kedua ditambah lewat Supabase.
- Saat tab Laporan dibuka, `hakLaporan()` perlu ditambah supaya akun Kordek yang terhubung juga mendapat tab.
- **Format Excel** (27 Des 2026, keputusan pengguna; menggantikan format asli 2 lembar): `book()` membuat satu lembar, judul bagian A–H sama dengan formulir, kolom di `KOL`.
  Unduhan ADM mengikuti pilihan Dekenat dan Nama PD (`unduhan()`): satu PD/koordinator = laporan itu; selain itu gabungan dengan kolom dekenat & nama PD.
  Gabungan Koordinator Dekenat (9 dekenat saja) terpisah dari PD/Komkat/Perduki (`gabung(a,dek,pleno,kd)`). Laporan Koordinator Komkat dan Koordinator Perduki
  masing-masing satu file dengan tombol sendiri (keputusan pengguna 28 Des 2026).
  Judul Excel & nama file mengikuti pilihan (`judulLap()`): "Laporan Kegiatan PD …" / "… Komunitas …" untuk satu laporan, "Laporan Kegiatan Dekenat …" untuk beberapa.
- **ADM mengisi formulir** (27 Des 2026, permintaan pengguna; menggantikan mode lihat): admin situs dan ADM laporan (`member.laporan`) memilih dekenat & PD mana pun di `laporan/`
  tanpa ID PD, lalu bisa mengirim setelah konfirmasi (`cekAdm()`, `modeAdmin()`, `lihatAdmin()`; dijaga `boleh_kirim`). Nama pengirimnya disimpan di `isi.adm` dan tampil sebagai
  "(diisikan oleh …)" di halaman ADM dan Excel. Untuk mencoba login koordinator, pakai jendela penyamaran.
- ID dibuat admin situs di `member/laporan/` (satu per satu atau tempel dari Excel). ID Area Member yang sudah ada: kosongkan sandi = dihubungkan.
  Jangan minta kata sandi di chat dan jangan simpan daftar ID/sandi di repo.
  Akun = akun Area Member, jadi sandinya satu.
  **108 ID lama (26 Des 2026, keputusan pengguna): masuk formulir dengan sandi Area Member yang sekarang, TANPA wajib ganti** (`ganti_pada` diisi langsung).
  Wajib ganti hanya untuk ID baru, ID yang dihubungkan kemudian, atau yang sandinya diatur ulang ADM.
- **Kalau Struktur diperbarui** (nama PD, koordinator, jadwal), perbarui juga `DEK` di `laporan.js` dari `struktur/index.html` (`[nama + ", " + paroki, koordinator, jadwal]`,
  tanpa OMPKK & PD Kampus, keputusan pengguna). Kalau **nama/paroki/dekenat** PD berubah, kolom `dek`/`nama` di `laporan_akun` harus ikut diubah
  (harus sama persis), kalau tidak PD itu tidak bisa masuk. Jadwal pleno kecil baru: ubah `PLENO` (4 tanggal per tahun).
- Bulan kegiatan: "sudah terlaksana" = bulan pleno + 2 bulan sebelumnya; "rencana" = 3 bulan sesudahnya; sebulan penuh (keputusan pengguna).

### Laporan: belum selesai (serah terima 28 Des 2026)

Pekerjaan Laporan dipindahkan pengguna ke akun Claude lain (28 Des 2026, sore). Semua kode sudah di `main` dan SQL sudah terpasang di Supabase (`member/laporan.sql` sama dengan yang terpasang).
Hapus butir di bawah ini kalau sudah selesai:

1. **Buka tab Laporan**: tunggu permintaan pengguna. Ubah `LAPORAN_UJI` ke `false`, tambah hak untuk Koordinator Dekenat/Komkat/Perduki di `hakLaporan()`, naikkan `?v=` nav.js di semua halaman.
   Akun tanda `KORDEK` tidak semuanya terhubung ke formulir (ada akun umum `kordek`), jadi jangan menampilkan tombol yang berujung ditolak.
2. **Laporan Seksi**: masa coba, hanya admin situs (lihat bagian di bawah). Menunggu pengguna: buka untuk seksi, dan akun pengisi Shekinah Support.
3. **Laporan percobaan** di `laporan_pd` (26 & 27 Des 2026): masih dipakai pengguna untuk mencoba (28 Des 2026). Jangan dihapus tanpa diminta.
4. **Cara menguji**: pakai data tiruan (Playwright + database tiruan di luar repo). Jangan mengirim laporan percobaan ke Supabase asli.

### Laporan Seksi (28 Des 2026)

- Formulir `laporan-seksi/`, halaman ADM `member/laporan-seksi/`, kode bersama `laporan-seksi/seksi.js` + `seksi.css` (naikkan `?v=` di kedua halaman), memakai juga `laporan/laporan.js`.
  SQL `member/laporan-seksi.sql`: tabel `laporan_seksi` (satu baris per kiriman, terbaru yang tampil) dan `laporan_seksi_akun` (satu seksi = satu akun, keputusan pengguna).
- Kegiatan dari `kalender/kegiatan.json`; pilih tanggal → nama kegiatan terisi otomatis. Terlaksana = laporan + rincian pemasukan/pengeluaran; Tidak terlaksana = sebabnya. Kegiatan internal
  yang disembunyikan dari kalender umum tidak ikut. Kode seksi dibuat `pecah()` dari kolom seksi & bidang; kegiatan gabungan boleh dilaporkan salah satu seksinya.
- Laporan disambungkan ke kegiatan lewat tanggal + jam mulai + nama + seksi. Kalau itu berubah di Sheet, laporan lama tetap ada di ADM dengan keterangan, dan kegiatannya dianggap belum dilaporkan.
- Permintaan pengguna 28 Des 2026, 16.42: semua isian wajib kecuali Hasil, Kendala, Usulan; Rencana pengganti wajib "(boleh diisi: belum ada rencana pengganti)"; Unduh Excel ADM mengikuti periode, bidang, seksi, status, dan kotak cari
  (`tampil()`); Akun pengisi: pilih seksi dulu, akun mengikuti pengurusnya (`URUS`/`pengurus()` di `seksi.js`, dari `kalender/kelompok.json`). Seksi baru di kalender: tambahkan ke `NAMA_SEKSI` dan `URUS`.
- Excel (28 Des 2026, disetujui pengguna): lembar Rekap (per bidang & seksi, baris JUMLAH), Terlaksana (pelaksanaan & biaya), Uraian kegiatan, Rincian biaya, Tidak terlaksana, Belum dilaporkan. Kegiatan gabungan dua bidang
  (`pecahBidang()`) ikut di laporan kedua bidangnya, jadi jumlah semua bidang bisa melebihi laporan semua seksi.
- Tanggal di formulir: seksi hanya sampai hari pengisian (tanggal mendatang tidak muncul); admin selalu bisa memilih semua tanggal (permintaan pengguna 28 Des 2026).
- **MASA COBA: hanya admin situs yang bisa melihat dan mengisi** (permintaan pengguna 28 Des 2026). Untuk membuka, hanya atas permintaan pengguna: `SEKSI_UJI` → `false` di `seksi.js`, `adm_seksi()` di SQL → `m.admin or m.laporan`,
  lalu hubungkan akun ketua tiap seksi di halaman ADM (jabatan di tab "User ID", kolom I) dan buka tab Laporan. Rencana pengguna: tiap seksi masuk dengan ID & kata sandi dan hanya mengisi kegiatan seksinya.

## Beranda dua kolom & Kegiatan PDPKK/Komkat/Perduki (31 Des 2026)

- **Beranda** (susunan disetujui pengguna): kartu Kalender Kegiatan (tombol Kegiatan BPK → `kalender/`, Kegiatan PDPKK → `kalender/pdpkk/`) dan kartu Pewarta & Pengajar (logo tetap);
  "Kegiatan hari ini" = dua kolom (di HP bertumpuk): Kegiatan BPK lengkap, kolom PDPKK hanya jumlah ("Kegiatan rutin: n PD/Komkat/Perduki", dan "Seminar: n …" kalau ada) dengan tautan ke `kalender/pdpkk/?tgl=`;
  "Kegiatan terdekat" = semua kegiatan BPK di 4 tanggal berikutnya yang ada kegiatannya, tanpa batas hari (permintaan pengguna 1 Jan 2027; sebelumnya seminggu ke depan; pilihan dekenat & tombol pilihan HP di Beranda dihapus).
- **Pertemuan wajib saya di Beranda** (tahap 3, 1 Jan 2027, disetujui pengguna): di atas "Kegiatan hari ini", hanya akun yang punya tombol itu di Kalender (`BPKHadir.bolehTombol()`; Tim FKPP & pengunjung umum tidak),
  3 pertemuan terdekat tanpa batas 7 hari, hari ini = latar merah; "Lihat semua …" membuka Kalender / Versi Harian dengan `?wajib=1` (saringan aktif, langsung bentuk Tabel).
- **Kegiatan internal di Beranda** (akun Harian & Admin): `member/internal.js` mengambil baris `harian` dari Supabase setelah login, hanya yang sidiknya ada di `kalender/sembunyikan.json`, diberi tanda biru "Internal".
  Meminta giliran ID lalu langsung melepasnya; ID sedang dipakai di perangkat lain = kegiatan internal tidak tampil. Kalau pustaka Supabase dinaikkan, ganti juga `PUSTAKA`/`PUSTAKA_SRI` di sini; kalau file ini berubah, naikkan `?v=` di `index.html`.
- **Halaman** `kalender/pdpkk/`: Kegiatan Rutin (per hari) dan Seminar (`#seminar`), menerima `?hari=0-6&dek=` dan `?tgl=YYYY-MM-DD` (PD yang berkegiatan di tanggal itu + yang minggunya belum pasti (`BPKPD.belum()`), jumlahnya sama dengan angka di Beranda). Tombol pilihan `.kpl` ada juga di kepala Kalender dan Versi Harian (sumber `harian-artifact.html`). Kunjungan dihitung sebagai `kalender`.
- **Data** `kalender/pdpkk.json` dibuat `kalender/buat_pdpkk.py` (TANPA nama koordinator/pengajar & nomor HP): rutin dari `DEK` di `laporan/laporan.js`; seminar dari tab "8. SP" + tanggal di tab "7. Data Perutusan"
  (`--sp`, `--perutusan` = hasil get_values). **Jalankan ulang setiap memperbarui data pewarta, dan setiap `DEK` berubah.** Baca keluarannya: baris SP belum lengkap, tanggal tak terbaca, jam belum ada → laporkan ke pengguna.
  Jam seminar = jam temu doa PD; seminar weekend: jam dari surat perutusan lewat `--jam {"066-SHDR":"09.00"}` (keputusan pengguna). Jadwal "Sebulan 1x" tanpa minggu tidak ditaruh di tanggal tertentu.
  `kalender/pdpkk.js` dipakai kedua halaman; naikkan `?v=` di Beranda dan `kalender/pdpkk/` kalau berubah.
- **Tab Layanan** (`layanan/`, 31 Des 2026): **hanya admin** (`LAYANAN_UJI = true` di `nav.js`, permintaan pengguna); untuk admin menggantikan tab Laporan; ADM tetap tab tersendiri (keputusan pengguna). Hak dihitung `hakLayanan()`. Menu tanpa akses tidak ditampilkan (bukan abu-abu).
  **Susunan kartu** (1 Jan 2027, disetujui pengguna): dua bagian, **Isi Formulir** dan **Lihat Hasil**, kelompok Pendaftaran (merah), Evaluasi (biru), Laporan (hijau); ikon = logo BPK / FKPP (pengajaran) / FKPM (pewarta mimbar).
  ADM memakai kelompok yang sama + Data Pewarta (Persetujuan-1, tidak tampil di Layanan, dibagikan lewat tautan) + Situs dan member. `member/admin/#hasil-es` langsung membuka hasil Evaluasi SHDR.
  **Rencana yang sudah disetujui, belum dibuat** (1 Jan 2027; kerjakan atas permintaan pengguna):
  - **Izin membaca hasil: database & tombol Atur akses SUDAH dipasang** (1 Jan 2027, SQL `member/hasil-akses.sql`): tabel `hasil_akses` (formulir `evaluasi_shdr` / `laporan_pd` / `laporan_seksi`, `unduh`), fungsi `boleh_hasil()` dan `atur_hasil()`.
    Hanya izin baca; Persetujuan-1 sengaja tidak ikut. **Halaman hasil untuk pembaca** (1 Jan 2027): `member/hasil-evaluasi-shdr/`, `member/laporan/`, `member/laporan-seksi/` memakai `BPKMember.mulai({hal, hasil:'<formulir>'})`;
    `siap()` menerima `izin = {lihat, unduh}`. Pembaca tidak melihat Hapus, Isi formulir, dan bagian ID/akun; tombol Excel hanya kalau `unduh` (tampilan saja, datanya tetap bisa disalin). Izin ikut disimpan di `bpk-member-akses` (`hasil`: 1 = lihat, 2 = unduh) untuk kartu Layanan.
    Selama Layanan masih khusus admin, tautannya dibagikan dari jendela Atur akses (tombol Salin tautan hasil). Kolom hasil SHDR ada di dua tempat: `KOLES` (ADM) dan `KOL` (halaman hasil).
    Hati-hati: saat Evaluasi yang baru dibuat, tambahkan kodenya ke `check` tabel itu.
  - Akun pewarta: masuk dengan nama + kata sandi sendiri; undangan lewat email (tautan sekali pakai, 7 hari) dari Gmail BPK via Apps Script (batas 100 penerima/hari); tanpa email = tautan lewat WA; yang sudah punya akun lama dihubungkan.
  - Tema Pewartaan: tab `#tema` SUDAH ada di Versi Koordinator dan Tim FKPP, isinya masih "Segera hadir" (1 Jan 2027; kodenya di `pewarta/index.html`, disembunyikan di halaman umum lewat `TEMA`). Menunggu daftar tema per bulan dari pengguna; hanya koordinator & pewarta; datanya di Supabase, jangan di repo.
  - Evaluasi Pewarta Mimbar: diisi umat (tanpa login, nama wajib) dan koordinator (pertanyaan tambahan; pilihan tema hanya di sini). Evaluasi Pengajaran Seminar: diisi peserta. PERTANYAAN BELUM FINAL.
  - Pewarta melihat "Evaluasi Pewartaan untuk Saya" / pengajar "Evaluasi Pengajaran untuk Saya", tanpa nama pengisi (hanya admin yang melihat); saran tampil setelah disetujui admin. Akun pewarta/pengajar tidak mendapat formulir evaluasi.
  - Pendaftaran & Presensi tetap memakai aturan dan akun panitia yang ada. Tombol **Atur petugas** di kartu Pendaftaran ADM SUDAH dipasang (1 Jan 2027) dan membuka `Pendaftaran-BPK/presensi/#petugas`; lihat CLAUDE.md repo itu. Halaman Presensi sudah dicek pengguna dan oke (1 Jan 2027).
  Belum tersedia: Evaluasi Pengajaran Seminar & Evaluasi Pewarta Mimbar. Hasil & Presensi nanti juga untuk orang yang ditunjuk. Pendaftaran hanya tampil kalau sedang dibuka (`info_acara`).
  Kata yang dipakai di situs: "pertemuan rutin", bukan "temu doa rutin" (keputusan pengguna).
  Kalau dibuka untuk umum, di HP tombol Masuk pindah ke baris di atas tab supaya 5 tab muat.

## Formulir lain (repo terpisah, sengaja tidak ditaruh di Halaman Utama)

- **Formulir Persetujuan Data Pewarta & Pengajar**: repo `infobpk/Persetujuan-FKPMFKPP` (sejak 19 Des 2026 ada dua):
  Persetujuan-1 https://infobpk.github.io/Persetujuan-FKPMFKPP/formulir-1/ (tabel `persetujuan_pewarta1`) dan
  Persetujuan-2 (formulir lama) https://infobpk.github.io/Persetujuan-FKPMFKPP/formulir-2/ (tabel `persetujuan_pewarta2`,
  view `persetujuan_pewarta2_terbaru`). Link root tanpa nomor sudah dihapus. Riwayat SQL: `member/persetujuan.sql`.
  Lihat `CLAUDE.md` di repo itu.
- **Evaluasi SHDR** (29 Des 2026): ada di repo ini, `evaluasi-shdr/` → https://infobpk.my.id/evaluasi-shdr/ (alamat pilihan pengguna, bukan di repo Persetujuan). Tanpa login, `noindex`,
  tidak ditautkan dari Beranda/menu. Diisi Koordinator PD: dekenat → nama PD (dropdown berantai, blok `#data-pd`, sama dengan Persetujuan-2; Komunitas & Kategorial tetap terpisah), data PD, 10 pertanyaan (no. 6–8 tentang SHDR weekend = semua sesi dalam satu atau dua akhir pekan; no. 1, 3, 6, 7 dropdown, no. 3 = jalur utama + jalur kedua, urutan di kolom `jalur`; 31 Des 2026).
  Jawaban di Supabase InfoBPKPKKKAJ tabel `evaluasi_shdr`, view `evaluasi_shdr_terbaru` (terbaru per PD). Buka/tutup: `pengaturan.evaluasi_shdr_buka` (ya/tidak). Kartu **Formulir Evaluasi SHDR** di `member/admin/` (31 Des 2026, menggantikan kartu Persetujuan-2): status, tombol Tutup/Buka, Lihat hasil & Excel lewat `atur_evaluasi_shdr` / `jumlah_evaluasi_shdr` / `hasil_evaluasi_shdr` (khusus admin). SQL: `member/evaluasi-shdr.sql`. Jawaban tidak boleh masuk repo.
- **Pendaftaran & Presensi acara**: repo `infobpk/Pendaftaran-BPK`, Supabase proyek **Pendaftaran BPK**
  (ref `jryqiolpuaaujwrgddjk`, terpisah). Lihat `CLAUDE.md` di repo itu.
- `member/admin/` punya kartu **Formulir Persetujuan-1** (21 Des 2026: status, jumlah jawaban, tombol Tutup/Buka lewat
  `persetujuan1_buka` / `atur_persetujuan1` / `jumlah_persetujuan1`), kartu **Formulir Evaluasi SHDR** (31 Des 2026; Persetujuan-2 ditutup, `persetujuan2_buka` = tidak, dan kartunya dihapus atas permintaan pengguna; formulir, tabel, dan fungsinya masih ada); keduanya dari fungsi JS `kartuPersetujuan()`; tiap kartu punya tombol **Lihat hasil** (21 Des 2026): jendela `#hasil` berisi tabel jawaban terakhir per nama, kotak cari, **Unduh Excel** (.xlsx lewat SheetJS `xlsx@0.18.5` xlsx.mini + SRI, dimuat saat diklik; CSV dihentikan karena Excel memecah kolom di koma & nomor HP jadi 6,28E+12); data dari `hasil_persetujuan1()` / `hasil_evaluasi_shdr()` (khusus admin, tidak pernah masuk repo); kolom Foto berisi tombol **Lihat foto** (23 Des 2026, jendela `#foto`, bucket privat `foto-persetujuan`)) dan kartu **Formulir Pendaftaran Acara** (status via `info_acara` anon proyek
  Pendaftaran + tombol pintas ke halaman Presensi). Semua kartu itu dihapus untuk pengguna non-admin.

## Link

- Gambar pratinjau link (WhatsApp, 24 Des 2026): `pratinjau.jpg` di root (1200×630, logo BPK dari pengguna, tulisan BPK PKK KAJ di bawah),
  lewat tag `og:image` di Beranda, Kalender, Struktur (juga di sumber `struktur-artifact.html`). Pewarta memakai `pewarta/pratinjau.jpg` (logo FKPM & FKPP). Ganti gambar = naikkan `?v=` di tag itu.
  Repo Pendaftaran-BPK punya salinan sendiri; Formulir Persetujuan memakai logo FKPM & FKPP.

- Alamat situs: **https://infobpk.my.id** (domain .my.id dibeli di DomaiNesia atas akun infofBPK PKKKAJ, aktif s/d 20 Des 2027, Auto Renew aktif).
  DNS di DomaiNesia: 4 record A `@` → 185.199.108–111.153 dan CNAME `www` → infobpk.github.io. File `CNAME` di repo berisi
  `infobpk.my.id`, jangan dihapus. Alamat lama `infobpk.github.io/Info-BPK/` otomatis dialihkan. Formulir Persetujuan &
  Pendaftaran tetap di `infobpk.github.io/...`. Kalau domain tidak dipakai lagi: Settings → Pages → Remove custom domain
  sebelum masa aktif habis.

README berisi tabel "🔗 Link halaman" (Beranda, Kalender, Pewarta, Area Member). Formulir Persetujuan tidak dicantumkan di sana.

## Geser profil di HP (24 Des 2026)

- Tab Profil di `pewarta/`, Versi Koordinator (dibuat otomatis), dan Tim FKPP: geser kartu ke kiri = berikutnya, ke kanan = sebelumnya
  (cari `HP: geser kartu profil` dan `<style id="geser">`). Urutan sama dengan tombol Sebelumnya/Berikutnya.
- Tim FKPP: kode ini ditulis di `member/fkpp/index.html` DAN `member/sumber/fkpp-artifact.html`. Jangan sembarang menjalankan `--fkpp`:
  hasilnya kehilangan `<style id="nav-putih">` yang ditambahkan langsung di halaman.

## Struktur (`struktur/`, `member/struktur/`)

- Dibangun dengan `python3 member/buat_struktur.py data.json` dari `member/sumber/struktur-artifact.html`.
  Kalau hanya mengubah kode/tampilan, `data.json` boleh diambil dari data di `struktur/index.html` (versi umum, tanpa WA).
- Logo di kepala halaman (24 Des 2026): laptop `kalender/logo.png` (tulisan di kanan), HP ≤640 px `kalender/logo-bawah.png` (tulisan di bawah), lewat `<picture>`.
  Sama untuk Kalender dan Versi Harian (ditulis di sumber DAN halaman jadi). Di Struktur logo disembunyikan saat digulir di HP (kelas `ringkas`).
- Tombol aktif di menu atas memakai warna banner judul (`--band:#8a1a2c`, teks putih; diatur di `buat_struktur.py`).
  Aturan umum situs: tombol aktif = `var(--band)` halaman itu (Kalender emas, Kalender member biru); halaman tanpa banner berwarna tetap emas.
- Kelompok dekenat di tab Pengurus PD diurutkan abjad (Barat I … Utara, sama seperti Pewarta); Komunitas, Kategorial, Perduki, OMPKK, PD Kampus tetap di bawah.
- Kartu PD di tiap kelompok diurutkan abjad (nama PD). Keterangan jumlah (`#cnt`) ada di atas kartu (kolom kanan), bukan di kolom kiri.
- "Rita" (koord. Maria Bunda Perantara) memakai `foto/pd/rita.webp` (BUKAN Rita Wijaya). Foto Drive "Prajogi Sadikin.jpg" = Laurentius
  Prajogi Sadikin (Koord. Dekenat Timur), dikonfirmasi pengguna 19 Des (keterangan file di Drive keliru).
- Koordinator Komunitas & Kategorial memakai nama **Ng Yenni** (dulu Emanuella Yustina Yenni, orang yang sama; dikonfirmasi 23 Des 2026).
- Pilihan Dekenat di tab Pengurus PD diurutkan abjad. Keterangan jumlah hanya tampil di tab Pengurus PD.
- Kecepatan: `isiFP()` memakai data kartu yang disimpan sekali (`pdsData()`) dan hitungan satu putaran; `<select>` hanya ditulis ulang
  bila isinya berubah; `.ar,.bid` memakai `content-visibility:auto`. Jangan kembali ke penghitungan per pilihan (lambat di HP).
- Halaman berlatar putih (Pewarta, Versi Koordinator, Tim FKPP, Unggah data) memakai `<style id="nav-putih">` → tombol aktif menu atas putih.
- Tab Pengurus PD punya pilihan Nama PD, Paroki, Hari PD (`FP`, `isiFP()`; angka di tiap pilihan ikut filter lain).
- Foto koordinator PD dari folder Drive "Foto Koordinator" (id `1XlG0hqkqRx1z7hdG2OY_9oCfd5nqLepb`, ±80 file; hasil `search_files`
  dibagi per halaman, WAJIB ikuti `nextPageToken` sampai habis) → `struktur/foto/pd/<nama>.webp` 200×200, lalu daftarkan di `const F`.
- Foto bisa diklik untuk diperbesar (`#pzm`, sama seperti Pewarta).
- Sejak 19 Des 2026 **nomor WA tidak ditampilkan** di kedua versi (`wa()` mengembalikan kosong).
- Jumlah di tab Pengurus PD (ikut pilihan dekenat & pencarian): total PD, komunitas & kategorial; dekenat; PD parokial;
  komunitas (area KOMUNITAS); kategorial (area Kategorial); Perduki; OMPKK; PD Kampus. Baris pertama: total & dekenat sejajar, sisanya di bawah (grid 2 kolom).
- Data struktur diperbarui dari tab "6. Data PD" (area, PD, koordinator, jadwal, moderator, website) dan tab "Pengurus BPK".
  Jadwal lama yang sudah dirapikan dipertahankan bila isinya sama. Data lengkap (dengan WA) di `data_halaman` id `struktur`.
