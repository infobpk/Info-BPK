/**
 * Info BPK PKK KAJ - "Tambah perutusan" dari halaman Tim FKPP ke Google Sheet.
 *
 * Dipasang SEKALI di Google Sheet "Tim FKPP_Data 2026_061" dengan akun pemilik Sheet:
 *   Ekstensi > Apps Script > hapus isi Code.gs > tempel seluruh file ini > Simpan
 *   Deploy > New deployment > jenis "Web app"
 *     Execute as: Me            Who has access: Anyone
 *   > Deploy > izinkan akses > salin "Web app URL" (berakhiran /exec).
 *
 * Keamanan: setiap permintaan membawa token login Area Member. Skrip menanyakan ke
 * Supabase apakah akun itu punya hak "fkpp_tulis" (atau admin). Kalau tidak, ditolak.
 * Skrip hanya boleh membaca/menulis tab "7. Data Perutusan" di Sheet ini.
 * Kunci Supabase di bawah adalah kunci publik (sama dengan member/config.js).
 */
var SUPABASE_URL = 'https://tzkwrtjqnqgaowxfomvb.supabase.co';
var SUPABASE_KEY = 'sb_publishable_YQb-C1Ezb-kvWicfa_Nj-w_JJix6NOX';
var SHEET_ID = '19GEszf5R7Sh7UygCusHJHq6zex44Cf_UrpMkVmHd_F0';
var TAB = "'7. Data Perutusan'";
var NAMA_TAB = '7. Data Perutusan';

function doGet() {
  return jawab({ ok: true, pesan: 'Layanan Tambah perutusan aktif.' });
}

function doPost(e) {
  try {
    var q = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var email = cekAkses(q.token);
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      return jawab({ ok: true, hasil: jalankan(q.tool, q.input || {}, email) });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jawab({ ok: false, pesan: String(err && err.message || err) });
  }
}

function jawab(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// --- Cek login dan hak akses lewat Supabase ---
function cekAkses(token) {
  if (!token) throw new Error('Silakan login ulang.');
  var h = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token };
  var u = UrlFetchApp.fetch(SUPABASE_URL + '/auth/v1/user', { headers: h, muteHttpExceptions: true });
  if (u.getResponseCode() !== 200) throw new Error('Sesi login sudah habis. Muat ulang halaman lalu login lagi.');
  var email = JSON.parse(u.getContentText()).email || '';
  var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/punya_akses', {
    method: 'post', contentType: 'application/json', headers: h,
    payload: JSON.stringify({ hal: 'fkpp_tulis' }), muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200 || r.getContentText().trim() !== 'true')
    throw new Error('Akun ini belum diberi hak menambah data perutusan (permission denied).');
  return email;
}

// --- Perintah yang diizinkan (hanya tab 7. Data Perutusan) ---
function tab() {
  var sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(NAMA_TAB);
  if (!sh) throw new Error('Tab "' + NAMA_TAB + '" tidak ditemukan.');
  return sh;
}
function a1(range) {
  range = String(range || '');
  if (range.indexOf(TAB + '!') !== 0) throw new Error('Range tidak diizinkan: ' + range);
  var x = range.slice(TAB.length + 1);
  if (!/^[A-Z]{1,3}\d{1,4}(:[A-Z]{1,3}\d{1,4})?$/.test(x)) throw new Error('Range tidak dikenali: ' + range);
  return x;
}
function cekSheet(input) {
  if (input.spreadsheetId !== SHEET_ID) throw new Error('Spreadsheet tidak diizinkan.');
}

function jalankan(tool, input, email) {
  cekSheet(input);
  var sh = tab();
  if (tool === 'get_values') {
    var v = sh.getRange(a1(input.range)).getDisplayValues();
    // seperti Google Sheets API: sel kosong di ujung baris dan baris kosong di akhir dibuang
    v = v.map(function (r) { var n = r.length; while (n > 0 && r[n - 1] === '') n--; return r.slice(0, n); });
    while (v.length && !v[v.length - 1].length) v.pop();
    return { values: v };
  }
  if (tool === 'update_values') {
    var c = a1(input.range);
    if (c.indexOf(':') >= 0) throw new Error('Hanya boleh menulis satu sel.');
    var cell = sh.getRange(c);
    if (cell.getColumn() < 4) throw new Error('Kolom A-C tidak boleh diubah.');
    if (String(cell.getDisplayValue()).trim() !== '') throw new Error('Sel ' + c + ' sudah terisi (mungkin baru saja diisi orang lain). Coba simpan lagi.');
    var t = String(((input.values || [])[0] || [])[0] || '').slice(0, 300);
    if (!t) throw new Error('Isi kosong.');
    cell.setValue(t);
    cell.setNote('Ditambah lewat situs oleh ' + email + ', ' +
      Utilities.formatDate(new Date(), 'Asia/Jakarta', 'd MMM yyyy HH.mm') + ' WIB');
    return { updated: c };
  }
  if (tool === 'update_formulas') {
    var rg = sh.getRange(a1(input.range));
    if (rg.getColumn() !== 3 || rg.getNumColumns() !== 1) throw new Error('Rumus hanya boleh di kolom C.');
    var F = input.formulas || [];
    if (F.length !== rg.getNumRows()) throw new Error('Jumlah rumus tidak cocok.');
    F.forEach(function (f) { if (!/^=COUNTA\(D\d+:\d+\)$/.test(String(f[0]))) throw new Error('Rumus tidak diizinkan.'); });
    rg.setFormulas(F);
    return { updated: input.range };
  }
  if (tool === 'batch_clear_values') {
    (input.ranges || []).forEach(function (r) {
      var c = a1(r);
      if (c.indexOf(':') >= 0) throw new Error('Hanya boleh menghapus satu sel.');
      var cell = sh.getRange(c);
      if (cell.getColumn() < 4) throw new Error('Kolom A-C tidak boleh dihapus.');
      cell.clearContent(); cell.clearNote();
    });
    return { cleared: true };
  }
  if (tool === 'update_spreadsheet') {
    (input.requests || []).forEach(function (q) {
      var d = q.updateDimensionProperties;
      if (!d || d.range.sheetId !== sh.getSheetId() || d.range.dimension !== 'COLUMNS') throw new Error('Perubahan ini tidak diizinkan.');
      var px = Math.max(40, Math.min(600, +d.properties.pixelSize || 100));
      sh.setColumnWidths(d.range.startIndex + 1, d.range.endIndex - d.range.startIndex, px);
    });
    return { ok: true };
  }
  throw new Error('Perintah tidak dikenal: ' + tool);
}
