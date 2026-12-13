-- =====================================================================
-- BPK PKK KAJ - Area Member (Supabase)
-- Jalankan SEKALI di Supabase: menu SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang (tidak menghapus data yang sudah ada).
-- =====================================================================

-- 1. Daftar member dan hak aksesnya ---------------------------------
create table if not exists public.member (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  email       text,
  nama        text,
  koordinator boolean not null default false,  -- boleh buka Pewarta & Pengajar (Versi Koordinator)
  harian      boolean not null default false,  -- boleh buka Kalender Kegiatan (Versi Harian)
  penyetuju   boolean not null default false,  -- boleh menyetujui di tab "Perlu Dicek" (Harian)
  admin       boolean not null default false,  -- boleh mengunggah data baru
  dibuat      timestamptz not null default now()
);
comment on table public.member is 'Satu baris per akun. Centang kolom akses untuk memberi izin.';

-- Setiap akun baru otomatis masuk ke tabel member (semua akses masih mati).
create or replace function public.member_baru()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.member (user_id, email) values (new.id, new.email)
  on conflict (user_id) do update set email = excluded.email;
  return new;
end $$;

drop trigger if exists member_baru on auth.users;
create trigger member_baru after insert on auth.users
  for each row execute function public.member_baru();

-- Akun yang sudah ada sebelum skrip ini dijalankan.
insert into public.member (user_id, email)
select id, email from auth.users
on conflict (user_id) do nothing;

-- Cek akses untuk akun yang sedang login.
create or replace function public.punya_akses(hal text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case hal
      when 'koordinator' then m.koordinator
      when 'harian'      then m.harian
      when 'penyetuju'   then m.penyetuju
      when 'admin'       then m.admin
      else false end
    from public.member m where m.user_id = auth.uid()
  ), false)
$$;

alter table public.member enable row level security;
drop policy if exists "member lihat diri sendiri" on public.member;
create policy "member lihat diri sendiri" on public.member
  for select to authenticated
  using (user_id = auth.uid() or public.punya_akses('admin'));
-- Tidak ada aturan insert/update/delete: hak akses hanya bisa diubah
-- admin lewat Table Editor di dashboard Supabase.

-- 2. Isi halaman (data koordinator & data harian) -------------------
create table if not exists public.data_halaman (
  id          text primary key check (id in ('koordinator', 'harian')),
  isi         text not null,               -- koordinator: JSON, harian: CSV
  label       text,                        -- teks "Data per ..."
  diperbarui  timestamptz not null default now(),
  oleh        uuid default auth.uid()
);

alter table public.data_halaman enable row level security;
drop policy if exists "baca sesuai akses" on public.data_halaman;
create policy "baca sesuai akses" on public.data_halaman
  for select to authenticated
  using (public.punya_akses(id) or public.punya_akses('admin'));
drop policy if exists "admin tambah" on public.data_halaman;
create policy "admin tambah" on public.data_halaman
  for insert to authenticated with check (public.punya_akses('admin'));
drop policy if exists "admin ubah" on public.data_halaman;
create policy "admin ubah" on public.data_halaman
  for update to authenticated
  using (public.punya_akses('admin')) with check (public.punya_akses('admin'));

-- 3. Catatan bersama halaman Harian (persetujuan & hitungan kunjungan)
create table if not exists public.harian_catatan (
  path    text primary key,                -- 'cek/...', 'kalender/...' atau 'kunjungan/<user_id>'
  isi     jsonb not null default '{}'::jsonb,
  diubah  timestamptz not null default now(),
  oleh    uuid default auth.uid()
);

alter table public.harian_catatan enable row level security;
drop policy if exists "harian baca" on public.harian_catatan;
create policy "harian baca" on public.harian_catatan
  for select to authenticated using (public.punya_akses('harian'));
drop policy if exists "harian tulis" on public.harian_catatan;
create policy "harian tulis" on public.harian_catatan
  for insert to authenticated with check (
    (path = 'kunjungan/' || auth.uid()::text and public.punya_akses('harian'))
    or ((path like 'cek/%' or path like 'kalender/%') and public.punya_akses('penyetuju')));
drop policy if exists "harian ubah" on public.harian_catatan;
create policy "harian ubah" on public.harian_catatan
  for update to authenticated
  using (
    (path = 'kunjungan/' || auth.uid()::text and public.punya_akses('harian'))
    or ((path like 'cek/%' or path like 'kalender/%') and public.punya_akses('penyetuju')))
  with check (
    (path = 'kunjungan/' || auth.uid()::text and public.punya_akses('harian'))
    or ((path like 'cek/%' or path like 'kalender/%') and public.punya_akses('penyetuju')));

-- 4. Pengunjung tanpa login tidak boleh membaca apa pun ---------------
revoke all on public.member, public.data_halaman, public.harian_catatan from anon;
grant select on public.member to authenticated;
grant select, insert, update on public.data_halaman, public.harian_catatan to authenticated;
