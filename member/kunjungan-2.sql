-- =====================================================================
-- Penghitung pengunjung, tahap 2 (21 Des 2026). AMAN dijalankan ulang: tidak menghapus hitungan.
-- Jalankan di Supabase: SQL Editor > New query > tempel > Run (atau lewat konektor Supabase).
--   1. Halaman Struktur ikut dihitung (sebelumnya ditolak diam-diam).
--   2. ringkas_kunjungan: tambah Struktur dan angka "hari ini" per halaman
--      (dipakai penghitung "Dilihat ... kali" di bawah tiap halaman umum).
--   3. laporan_kunjungan: angka per halaman per tanggal untuk grafik di halaman Admin.
--      HANYA akun dengan akses admin; akun lain mendapat galat.
-- Tetap tanpa data pribadi: hanya angka per halaman per tanggal.
-- =====================================================================

create or replace function public.catat_kunjungan(p_hal text[])
returns void language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  if p_hal is null or array_length(p_hal, 1) > 4 then return; end if;
  foreach h in array p_hal loop
    if h in ('situs', 'beranda', 'kalender', 'pewarta', 'struktur') then
      insert into public.kunjungan (hal, tanggal, jumlah)
      values (h, (now() at time zone 'Asia/Jakarta')::date, 1)
      on conflict (hal, tanggal) do update set jumlah = public.kunjungan.jumlah + 1;
    end if;
  end loop;
end $$;

create or replace function public.ringkas_kunjungan()
returns json language sql stable security definer set search_path = '' as $$
  with t as (select (now() at time zone 'Asia/Jakarta')::date as d)
  select json_build_object(
    'hari_ini',  coalesce(sum(k.jumlah) filter (where k.hal = 'situs' and k.tanggal = t.d), 0),
    'bulan_ini', coalesce(sum(k.jumlah) filter (where k.hal = 'situs' and date_trunc('month', k.tanggal) = date_trunc('month', t.d)), 0),
    'total',     coalesce(sum(k.jumlah) filter (where k.hal = 'situs'), 0),
    'halaman',   json_build_object(
      'beranda',  coalesce(sum(k.jumlah) filter (where k.hal = 'beranda'), 0),
      'kalender', coalesce(sum(k.jumlah) filter (where k.hal = 'kalender'), 0),
      'pewarta',  coalesce(sum(k.jumlah) filter (where k.hal = 'pewarta'), 0),
      'struktur', coalesce(sum(k.jumlah) filter (where k.hal = 'struktur'), 0)),
    'hari',      json_build_object(
      'beranda',  coalesce(sum(k.jumlah) filter (where k.hal = 'beranda'  and k.tanggal = t.d), 0),
      'kalender', coalesce(sum(k.jumlah) filter (where k.hal = 'kalender' and k.tanggal = t.d), 0),
      'pewarta',  coalesce(sum(k.jumlah) filter (where k.hal = 'pewarta'  and k.tanggal = t.d), 0),
      'struktur', coalesce(sum(k.jumlah) filter (where k.hal = 'struktur' and k.tanggal = t.d), 0)))
  from t left join public.kunjungan k on true
  group by t.d
$$;

create or replace function public.laporan_kunjungan()
returns table (hal text, tanggal date, jumlah integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.punya_akses('admin') then
    raise exception 'Hanya admin' using errcode = '42501';
  end if;
  return query select k.hal, k.tanggal, k.jumlah from public.kunjungan k order by k.tanggal, k.hal;
end $$;

revoke all on function public.catat_kunjungan(text[]) from public;
revoke all on function public.ringkas_kunjungan() from public;
revoke all on function public.laporan_kunjungan() from public, anon;
grant execute on function public.catat_kunjungan(text[]) to anon, authenticated;
grant execute on function public.ringkas_kunjungan() to anon, authenticated;
grant execute on function public.laporan_kunjungan() to authenticated;
