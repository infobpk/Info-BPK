-- =====================================================================
-- Tambahan: halaman "Tim FKPP" (member/fkpp/), hanya untuk tim FKPP
-- Jalankan SEKALI di Supabase: SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang. Tidak mengubah akses yang sudah ada.
--
-- Sesudah ini:
--   * tabel member punya kolom baru "fkpp" (centang = boleh buka Tim FKPP);
--   * admin bisa mengunggah data-fkpp.json di halaman Unggah Data;
--   * akses lain tetap: koordinator / harian / pengunggah TIDAK otomatis
--     melihat Tim FKPP. Admin selalu bisa.
-- =====================================================================

-- Kolom "unggah_harian" dipakai aturan di bawah; dibuat bila belum ada (default: tidak dicentang).
alter table public.member add column if not exists unggah_harian boolean not null default false;

-- 1. Kolom akses baru
alter table public.member add column if not exists fkpp boolean not null default false;
comment on column public.member.fkpp is 'Boleh buka halaman Tim FKPP';

-- 2. Data halaman boleh ber-id 'fkpp'
alter table public.data_halaman drop constraint if exists data_halaman_id_check;
alter table public.data_halaman add constraint data_halaman_id_check
  check (id in ('koordinator', 'harian', 'fkpp'));

-- 3. Aturan akses (aturan lama tetap sama, ditambah 'fkpp')
create or replace function public.punya_akses(hal text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case hal
      when 'koordinator'   then m.koordinator or m.harian or m.unggah_harian
      when 'harian'        then m.harian or m.unggah_harian
      when 'penyetuju'     then m.penyetuju
      when 'admin'         then m.admin
      when 'unggah_harian' then m.unggah_harian or m.admin
      when 'fkpp'          then m.fkpp
      else false end
    from public.member m where m.user_id = auth.uid()
  ), false)
$$;

-- Cek cepat (opsional): siapa saja yang boleh membuka Tim FKPP.
-- select email, nama, fkpp, admin from public.member where fkpp or admin order by nama;
--
-- Memberi akses ke banyak akun sekaligus (ganti daftar ID-nya):
-- update public.member set fkpp = true
--  where email in ('info.bpkpkk.kaj+id1@gmail.com', 'info.bpkpkk.kaj+id2@gmail.com');
