-- =====================================================================
-- Penghitung pengunjung halaman umum (Beranda, Kalender, Pewarta)
-- Jalankan SEKALI di Supabase: SQL Editor > New query > tempel > Run.
-- Tidak menyimpan data pribadi apa pun:
-- hanya angka per halaman per tanggal.
-- Satu browser dihitung sekali per hari (dicatat di browser pengunjung).
-- PERHATIAN: bagian paling bawah MENGOSONGKAN hitungan (mulai dari nol).
-- Kalau nanti dijalankan ulang hanya untuk memperbarui fungsi, hapus dulu baris "delete" di bawah.
-- =====================================================================

create table if not exists public.kunjungan (
  hal     text not null,
  tanggal date not null,
  jumlah  integer not null default 0,
  primary key (hal, tanggal)
);
alter table public.kunjungan enable row level security;
-- tidak ada aturan baca/tulis langsung: hanya lewat dua fungsi di bawah
revoke all on public.kunjungan from anon, authenticated;

create or replace function public.catat_kunjungan(p_hal text[])
returns void language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  if p_hal is null or array_length(p_hal, 1) > 4 then return; end if;
  foreach h in array p_hal loop
    if h in ('situs', 'beranda', 'kalender', 'pewarta') then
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
    'hari_ini',  coalesce(sum(jumlah) filter (where hal = 'situs' and tanggal = t.d), 0),
    'bulan_ini', coalesce(sum(jumlah) filter (where hal = 'situs' and date_trunc('month', tanggal) = date_trunc('month', t.d)), 0),
    'total',     coalesce(sum(jumlah) filter (where hal = 'situs'), 0),
    'halaman',   json_build_object(
      'beranda',  coalesce(sum(jumlah) filter (where hal = 'beranda'), 0),
      'kalender', coalesce(sum(jumlah) filter (where hal = 'kalender'), 0),
      'pewarta',  coalesce(sum(jumlah) filter (where hal = 'pewarta'), 0)))
  from public.kunjungan, t
  group by t.d
$$;

revoke all on function public.catat_kunjungan(text[]) from public;
revoke all on function public.ringkas_kunjungan() from public;
grant execute on function public.catat_kunjungan(text[]) to anon, authenticated;
grant execute on function public.ringkas_kunjungan() to anon, authenticated;

-- Mulai dari nol: kosongkan semua hitungan.
delete from public.kunjungan;
