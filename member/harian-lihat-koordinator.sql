-- =====================================================================
-- Akses Harian juga boleh membuka Versi Koordinator (Pewarta & Pengajar)
-- Jalankan SEKALI di Supabase: SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang. Tidak mengubah data member; hanya aturan aksesnya.
--
-- Sesudah ini:
--   koordinator          -> Versi Koordinator
--   harian / pengunggah  -> Versi Harian + Versi Koordinator
--   admin                -> semuanya (lewat kebijakan "baca sesuai akses")
-- Untuk membatalkan: jalankan ulang bagian 2 dari tambah-pengunggah.sql.
-- =====================================================================

-- Kolom "unggah_harian" dipakai aturan di bawah; dibuat bila belum ada (default: tidak dicentang).
alter table public.member add column if not exists unggah_harian boolean not null default false;

create or replace function public.punya_akses(hal text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case hal
      when 'koordinator'   then m.koordinator or m.harian or m.unggah_harian
      when 'harian'        then m.harian or m.unggah_harian
      when 'penyetuju'     then m.penyetuju
      when 'admin'         then m.admin
      when 'unggah_harian' then m.unggah_harian or m.admin
      else false end
    from public.member m where m.user_id = auth.uid()
  ), false)
$$;

-- Cek cepat (opsional): daftar member yang sekarang boleh membuka Versi Koordinator.
-- select email, nama, koordinator, harian, unggah_harian, admin
--   from public.member
--  where koordinator or harian or unggah_harian or admin
--  order by nama;
