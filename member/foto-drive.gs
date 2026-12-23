/**
 * Info BPK PKK KAJ - tombol "Kirim ke Drive" di ADM > Lihat hasil (Formulir Persetujuan).
 * Menyalin foto formulir dari Supabase ke folder Drive "Foto Pengajar 2026 - JPG".
 *
 * Dipasang SEKALI sebagai PROYEK TERPISAH dengan akun info.bpkpkk.kaj@gmail.com:
 *   script.google.com > New project > hapus isi Code.gs > tempel seluruh file ini > Simpan
 *   Pilih fungsi "cekFolder" > Run > izinkan akses
 *   Deploy > New deployment > jenis "Web app"
 *     Execute as: Me            Who has access: Anyone
 *   > Deploy > salin "Web app URL" (berakhiran /exec) ke FOTO_DRIVE_URL di member/config.js.
 *
 * Keamanan: setiap permintaan membawa token login Area Member. Daftar jawaban dan foto diambil dari Supabase dengan token itu,
 * dan Supabase hanya memberikannya ke akun admin. Selain admin ditolak. Kunci di bawah adalah kunci publik (sama dengan config.js).
 * Skrip hanya MENAMBAH file ke folder itu; tidak menghapus atau menimpa file yang sudah ada.
 */
var SUPABASE_URL = 'https://tzkwrtjqnqgaowxfomvb.supabase.co';
var SUPABASE_KEY = 'sb_publishable_YQb-C1Ezb-kvWicfa_Nj-w_JJix6NOX';
var FOLDER_ID = '1T5oD3R0ZiD39NUBnushMldZ1h1fPadpv';
var MAKS = 40; // foto per permintaan (batas waktu Apps Script 6 menit)

function cekFolder() {
  console.log('Folder tujuan: ' + DriveApp.getFolderById(FOLDER_ID).getName());
  console.log('Status Supabase: ' + UrlFetchApp.fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_KEY }, muteHttpExceptions: true }).getResponseCode());
}

function doGet() {
  return jawab_({ ok: true, pesan: 'Layanan Kirim ke Drive aktif.' });
}

function doPost(e) {
  try {
    var q = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var baris = ambilHasil_(q.token, q.formulir);
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { return jawab_({ ok: true, hasil: kirim_(baris, q.token, q.foto || null) }); }
    finally { lock.releaseLock(); }
  } catch (err) {
    return jawab_({ ok: false, pesan: String(err && err.message || err) });
  }
}

function jawab_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function kepala_(token) { return { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token }; }

// Hanya admin: fungsi hasil_persetujuan1/2 di Supabase menolak akun lain
function ambilHasil_(token, formulir) {
  if (!token) throw new Error('Silakan login ulang.');
  if (formulir !== 1 && formulir !== 2) throw new Error('Formulir tidak dikenali.');
  var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/hasil_persetujuan' + formulir, {
    method: 'post', contentType: 'application/json', headers: kepala_(token), payload: '{}', muteHttpExceptions: true });
  if (r.getResponseCode() === 401) throw new Error('Sesi login sudah habis. Muat ulang halaman lalu login lagi.');
  if (r.getResponseCode() !== 200) throw new Error('Hanya akun admin yang boleh mengirim foto ke Drive.');
  return JSON.parse(r.getContentText()) || [];
}

function kirim_(baris, token, satu) {
  var folder = DriveApp.getFolderById(FOLDER_ID), prop = PropertiesService.getScriptProperties();
  var h = { terkirim: [], sudah: 0, dilewati: [], gagal: [], sisa: 0 };
  baris.forEach(function (x) {
    if (!x.foto || (satu && x.foto !== satu)) return;
    if (!/^(p1\/)?[0-9a-f-]{36}\.jpg$/.test(x.foto)) { h.gagal.push(x.nama); return; }
    if (prop.getProperty(x.foto)) { h.sudah++; return; }
    if (x.izin_publik === false) { h.dilewati.push(x.nama); return; }
    if (h.terkirim.length + h.gagal.length >= MAKS) { h.sisa++; return; }
    try {
      var r = UrlFetchApp.fetch(SUPABASE_URL + '/storage/v1/object/authenticated/foto-persetujuan/' + x.foto, { headers: kepala_(token), muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) throw new Error('foto tidak ditemukan');
      var nama = namaBaru_(folder, x.nama);
      var f = folder.createFile(r.getBlob().setContentType('image/jpeg').setName(nama));
      prop.setProperty(x.foto, f.getId());
      f.setDescription('Dari Formulir Persetujuan. Perutusan: ' + (x.pd || '-'));
      h.terkirim.push(nama);
    } catch (err) { h.gagal.push(x.nama); }
  });
  return h;
}

// Nama yang sudah ada tidak ditimpa: "Nama.jpg" -> "Nama (formulir).jpg" -> "Nama (formulir 2).jpg"
function namaBaru_(folder, nama) {
  var n = String(nama || '').replace(/[\\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Tanpa nama';
  var ada = function (s) { return ['.jpg', '.jpeg', '.png', '.JPG'].some(function (a) { return folder.getFilesByName(s + a).hasNext(); }); };
  if (!ada(n)) return n + '.jpg';
  for (var i = 1; ; i++) { var s = n + (i === 1 ? ' (formulir)' : ' (formulir ' + i + ')'); if (!ada(s)) return s + '.jpg'; }
}
