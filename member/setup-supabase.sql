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

-- =====================================================================
-- Akses Tim FKPP (fkpp / fkpp_tulis) juga boleh membuka Versi Koordinator
-- Jalankan SEKALI di Supabase: SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang. Akses lain tidak berubah.
--
-- Sesudah ini:
--   koordinator                -> Versi Koordinator
--   harian / pengunggah        -> Versi Harian + Versi Koordinator
--   fkpp                       -> Tim FKPP + Versi Koordinator
--   fkpp_tulis                 -> Tim FKPP (+ Tambah perutusan) + Versi Koordinator
--   admin                      -> semuanya
-- =====================================================================

alter table public.member add column if not exists unggah_harian boolean not null default false;
alter table public.member add column if not exists fkpp boolean not null default false;
alter table public.member add column if not exists fkpp_tulis boolean not null default false;

alter table public.data_halaman drop constraint if exists data_halaman_id_check;
alter table public.data_halaman add constraint data_halaman_id_check
  check (id in ('koordinator', 'harian', 'fkpp'));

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
      else false end
    from public.member m where m.user_id = auth.uid()
  ), false)
$$;
grant execute on function public.punya_akses(text) to authenticated;
