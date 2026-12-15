-- =====================================================================
-- Tambahan: hak "fkpp_tulis" = boleh menambah data perutusan dari halaman Tim FKPP
-- (ditulis langsung ke Google Sheet tab "7. Data Perutusan").
-- Jalankan SEKALI di Supabase: SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang. Akses lain tidak berubah.
-- Centang kolom fkpp_tulis di Table Editor > member untuk akun yang boleh menambah.
-- (Akun fkpp_tulis otomatis juga bisa membuka halaman Tim FKPP.)
-- =====================================================================

alter table public.member add column if not exists unggah_harian boolean not null default false;
alter table public.member add column if not exists fkpp boolean not null default false;
alter table public.member add column if not exists fkpp_tulis boolean not null default false;
comment on column public.member.fkpp_tulis is 'Boleh menambah data perutusan dari halaman Tim FKPP';

alter table public.data_halaman drop constraint if exists data_halaman_id_check;
alter table public.data_halaman add constraint data_halaman_id_check
  check (id in ('koordinator', 'harian', 'fkpp'));

create or replace function public.punya_akses(hal text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case hal
      when 'koordinator'   then m.koordinator or m.harian or m.unggah_harian
      when 'harian'        then m.harian or m.unggah_harian
      when 'penyetuju'     then m.penyetuju
      when 'admin'         then m.admin
      when 'unggah_harian' then m.unggah_harian or m.admin
      when 'fkpp'          then m.fkpp or m.fkpp_tulis
      when 'fkpp_tulis'    then m.fkpp_tulis or m.admin
      else false end
    from public.member m where m.user_id = auth.uid()
  ), false)
$$;
grant execute on function public.punya_akses(text) to authenticated;

-- Cek cepat (opsional):
-- select email, nama, fkpp, fkpp_tulis, admin from public.member where fkpp or fkpp_tulis or admin order by nama;
