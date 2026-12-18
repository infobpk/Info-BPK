-- =====================================================================
-- Halaman Struktur Pengurus versi member (member/struktur/), dengan nomor WA.
-- Data lengkap disimpan di data_halaman id 'struktur' (bukan di repo).
-- Yang boleh membaca: semua akun member (Koordinator, Harian, Tim FKPP) dan admin.
-- Aman dijalankan ulang.
-- =====================================================================
create or replace function public.punya_akses(hal text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case hal
      when 'koordinator'   then m.koordinator or m.harian or m.unggah_harian or m.fkpp or m.fkpp_tulis
      when 'harian'        then m.harian or m.unggah_harian
      when 'penyetuju'     then m.penyetuju
      when 'admin'         then m.admin
      when 'unggah_harian' then m.unggah_harian or m.admin
      when 'fkpp'          then m.fkpp or m.fkpp_tulis
      when 'fkpp_tulis'    then m.fkpp_tulis or m.admin
      when 'struktur'      then m.koordinator or m.harian or m.unggah_harian or m.fkpp or m.fkpp_tulis or m.admin
      else false end
    from public.member m where m.user_id = auth.uid()
  ), false)
$$;
-- Izinkan id 'struktur' di data_halaman.
alter table public.data_halaman drop constraint if exists data_halaman_id_check;
alter table public.data_halaman add constraint data_halaman_id_check
  check (id = any (array['koordinator','harian','fkpp','struktur']));

-- Isi data: baris data_halaman id 'struktur' (isi = JSON lengkap dari data-struktur.json RAHASIA),
-- dibuat ulang dengan:  python3 member/buat_struktur.py data-struktur.json
