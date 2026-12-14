-- =====================================================================
-- Giliran ID: satu akun hanya dipakai di SATU perangkat pada satu waktu.
-- Perangkat lain baru boleh masuk setelah pemakai sebelumnya menekan "Keluar"
-- atau tidak aktif selama "menit_giliran" menit (awal: 15). Admin tidak dibatasi.
-- Jalankan SEKALI di Supabase: SQL Editor > New query > tempel > Run. Aman dijalankan ulang.
--
-- Mengubah batas waktu : Table Editor > pengaturan > baris menit_giliran > ubah nilai.
-- Membebaskan satu ID  : Table Editor > sesi_id > hapus baris akun tersebut.
-- =====================================================================

create table if not exists public.pengaturan (
  kunci text primary key,
  nilai text not null,
  keterangan text
);
insert into public.pengaturan (kunci, nilai, keterangan)
values ('menit_giliran', '15', 'Menit tidak aktif sebelum ID boleh dipakai perangkat lain')
on conflict (kunci) do nothing;

create table if not exists public.sesi_id (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  email     text,
  perangkat text not null,
  terakhir  timestamptz not null default now()
);

-- Kedua tabel hanya diakses lewat fungsi di bawah (dan oleh admin di dashboard).
alter table public.pengaturan enable row level security;
alter table public.sesi_id    enable row level security;
revoke all on public.pengaturan, public.sesi_id from anon, authenticated;

-- Minta/perpanjang giliran untuk perangkat ini.
-- Hasil: {"ok":true,...} atau {"ok":false,"bebas":"<waktu ID bisa dipakai>"}
create or replace function public.klaim_sesi(p_perangkat text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  menit int;
  r public.sesi_id%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'alasan', 'login'); end if;
  if coalesce(p_perangkat, '') = '' then return jsonb_build_object('ok', false, 'alasan', 'perangkat'); end if;
  if exists (select 1 from public.member m where m.user_id = uid and m.admin) then
    return jsonb_build_object('ok', true, 'admin', true);
  end if;
  select coalesce(nullif(trim(nilai), '')::int, 15) into menit from public.pengaturan where kunci = 'menit_giliran';
  menit := greatest(coalesce(menit, 15), 1);
  select * into r from public.sesi_id where user_id = uid for update;
  if found and r.perangkat <> p_perangkat and r.terakhir > now() - make_interval(mins => menit) then
    return jsonb_build_object('ok', false, 'bebas', r.terakhir + make_interval(mins => menit), 'menit', menit);
  end if;
  insert into public.sesi_id (user_id, email, perangkat, terakhir)
  values (uid, (select email from auth.users where id = uid), p_perangkat, now())
  on conflict (user_id) do update set perangkat = excluded.perangkat, terakhir = now();
  return jsonb_build_object('ok', true, 'menit', menit);
end $$;

-- Lepas giliran (dipanggil saat menekan "Keluar").
create or replace function public.lepas_sesi(p_perangkat text)
returns void language sql volatile security definer set search_path = '' as $$
  delete from public.sesi_id where user_id = auth.uid() and perangkat = p_perangkat;
$$;

revoke all on function public.klaim_sesi(text), public.lepas_sesi(text) from public, anon;
grant execute on function public.klaim_sesi(text), public.lepas_sesi(text) to authenticated;
