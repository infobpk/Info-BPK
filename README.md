# BPK PKK KAJ

Situs statis BPK PKK KAJ, berisi dua halaman:

- `kalender/` : Kalender Kegiatan BPK. Data kegiatan ada di `kalender/kegiatan.json`.
- `pewarta/` : Data Pewarta & Pengajar FKPM FKPP (versi umum, tanpa nomor HP dan usia). Foto ada di `pewarta/foto/`.

Halaman `index.html` di folder utama berisi tautan ke kedua halaman.

## Memperbarui data

- Kalender: ganti file `kalender/kegiatan.json`, lalu commit dan push.
- Pewarta & Pengajar: ganti `pewarta/index.html` (data ada di dalam file ini). Foto baru diletakkan di `pewarta/foto/`.

Jangan unggah versi koordinator (yang memuat nomor HP dan usia) ke repositori ini, karena repositori GitHub Pages gratis harus publik.
