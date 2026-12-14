-- =====================================================================
-- Tambahan: hak "unggah_harian" (member terpilih boleh memperbarui data Versi Harian)
-- Jalankan SEKALI di Supabase: SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang.
-- =====================================================================

-- 1. Kolom baru di tabel member (awal: mati untuk semua).
alter table public.member
  add column if not exists unggah_harian boolean not null default false;
comment on column public.member.unggah_harian is 'Boleh memperbarui data Kalender Kegiatan (Versi Harian)';

-- 2. Fungsi cek akses mengenal hak baru.
create or replace function public.punya_akses(hal text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case hal
      when 'koordinator'   then m.koordinator
      when 'harian'        then m.harian or m.unggah_harian
      when 'penyetuju'     then m.penyetuju
      when 'admin'         then m.admin
      when 'unggah_harian' then m.unggah_harian or m.admin
      else false end
    from public.member m where m.user_id = auth.uid()
  ), false)
$$;

-- 3. Data halaman: admin boleh semua; pengunggah harian hanya data 'harian'.
drop policy if exists "admin tambah" on public.data_halaman;
create policy "admin tambah" on public.data_halaman
  for insert to authenticated with check (
    public.punya_akses('admin') or (id = 'harian' and public.punya_akses('unggah_harian')));
drop policy if exists "admin ubah" on public.data_halaman;
create policy "admin ubah" on public.data_halaman
  for update to authenticated
  using (public.punya_akses('admin') or (id = 'harian' and public.punya_akses('unggah_harian')))
  with check (public.punya_akses('admin') or (id = 'harian' and public.punya_akses('unggah_harian')));
