// Pengaturan Supabase untuk Area Member.
// Isi dua baris di bawah dengan nilai dari Supabase:
//   Project Settings > API (atau Data API)
//   - Project URL                    -> SUPABASE_URL
//   - Publishable key / anon key     -> SUPABASE_KEY
// Kunci ini memang boleh terlihat publik, karena data dilindungi
// aturan Row Level Security di database.
// JANGAN PERNAH menaruh "service_role" / "secret" key di sini.
window.BPK_SUPABASE = {
  SUPABASE_URL: 'https://tzkwrtjqnqgaowxfomvb.supabase.co',
  SUPABASE_KEY: 'sb_publishable_YQb-C1Ezb-kvWicfa_Nj-w_JJix6NOX',
  // Login dengan ID: member mengetik ID (tanpa @), lalu {id} diganti dengan ID itu.
  // Contoh: ID "budi.s" -> akun Supabase "info.bpkpkk.kaj+budi.s@gmail.com".
  ID_EMAIL: 'info.bpkpkk.kaj+{id}@gmail.com',
  // Alamat Web app Apps Script untuk "Tambah perutusan" di halaman Tim FKPP (member/fkpp-tulis.gs).
  // Kosong = form tidak aktif.
  FKPP_TULIS_URL: 'https://script.google.com/macros/s/AKfycbwV5ADEuZk-0hUMlu7dKyWPVi37y57Ew8v32S_dYIJxSfNV3iFo_pkktqhnRBmtpeeaRg/exec'
};
