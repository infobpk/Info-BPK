-- =====================================================================
-- Laporan PDPKK: koordinator login di laporan/ dan hanya bisa MENGIRIM untuk PD-nya sendiri,
-- hanya ADM laporan dan admin situs yang boleh MEMBACA dan MENGHAPUS (member/laporan/).
-- Aman dijalankan ulang. Tabel member hanya ditambah satu kolom: laporan.
-- =====================================================================
create table if not exists public.laporan_pd (
  id       bigint generated always as identity primary key,
  dikirim  timestamptz not null default now(),
  dek      text not null check (length(dek) between 1 and 80),
  nama     text not null check (length(nama) between 1 and 160),
  pelapor  text not null check (length(pelapor) between 1 and 160),
  pleno    date not null,
  oleh     uuid default auth.uid(),
  isi      jsonb not null check (jsonb_typeof(isi) = 'object' and octet_length(isi::text) <= 200000)
);
create index if not exists laporan_pd_pleno on public.laporan_pd (pleno, dikirim desc);
comment on table public.laporan_pd is 'Kiriman formulir laporan PDPKK. Kirim ulang menambah baris baru; ADM menampilkan yang terbaru.';

-- ADM laporan: hak tersendiri, terpisah dari admin situs. Admin situs yang menunjuk orangnya.
alter table public.member add column if not exists laporan boolean not null default false;
comment on column public.member.laporan is 'ADM laporan PDPKK: boleh melihat, mengunduh, dan menghapus laporan (member/laporan/)';

create or replace function public.adm_laporan()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select m.laporan or m.admin from public.member m where m.user_id = auth.uid()), false)
$$;
revoke all on function public.adm_laporan() from public, anon;
grant execute on function public.adm_laporan() to authenticated;

create or replace function public.atur_laporan(p_user uuid, p_boleh boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin situs yang boleh menunjuk ADM laporan' using errcode = '42501';
  end if;
  update public.member set laporan = coalesce(p_boleh, false) where user_id = p_user;
  if not found then raise exception 'Akun tidak ditemukan'; end if;
end $$;
revoke all on function public.atur_laporan(uuid, boolean) from public, anon;
grant execute on function public.atur_laporan(uuid, boolean) to authenticated;

-- Akun pengisi: satu ID terikat pada satu PD. Sandi awal wajib diganti sebelum bisa mengirim.
create table if not exists public.laporan_akun (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  id_login   text not null,
  dek        text not null check (length(dek) between 1 and 80),
  nama       text not null check (length(nama) between 1 and 120),
  aktif      boolean not null default true,
  sandi_awal text not null,          -- sidik (md5) dari hash sandi awal, untuk memastikan sandi benar-benar diganti
  ganti_pada timestamptz,            -- kosong = sandi awal belum diganti
  dibuat     timestamptz not null default now()
);
-- 27 Des 2026: satu ID boleh punya lebih dari satu laporan (mis. koordinator PD yang juga Koordinator Dekenat).
alter table public.laporan_akun drop constraint if exists laporan_akun_pkey;
alter table public.laporan_akun add constraint laporan_akun_pkey primary key (user_id, dek, nama);
alter table public.laporan_akun enable row level security;
revoke all on public.laporan_akun from anon, authenticated;
grant select (user_id, id_login, dek, nama, aktif, ganti_pada, dibuat) on public.laporan_akun to authenticated;
drop policy if exists "lihat akun sendiri atau adm" on public.laporan_akun;
create policy "lihat akun sendiri atau adm" on public.laporan_akun
  for select to authenticated using (user_id = auth.uid() or public.adm_laporan());

-- Buat ID baru untuk satu PD. ID yang sudah ada: kosongkan sandi untuk menghubungkannya (sandinya tidak diubah).
create or replace function public.buat_akun_pd(p_id text, p_sandi text, p_dek text, p_nama text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id text := lower(btrim(coalesce(p_id, ''))); v_uid uuid;
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin situs yang boleh membuat ID' using errcode = '42501';
  end if;
  if btrim(coalesce(p_dek, '')) = '' or btrim(coalesce(p_nama, '')) = '' then raise exception 'PD belum dipilih'; end if;
  select u.id into v_uid from auth.users u where lower(u.email) = 'info.bpkpkk.kaj+' || v_id || '@gmail.com';
  if v_uid is null then
    v_uid := (public.tambah_akun(v_id, p_nama, p_sandi, false, false, false, false, '{}'::text[]) ->> 'user_id')::uuid;
  elsif coalesce(p_sandi, '') <> '' then
    raise exception 'ID ini sudah dipakai. Pakai ID lain, atau kosongkan kata sandi untuk menghubungkan akun yang sudah ada';
  end if;
  if exists (select 1 from public.laporan_akun a where a.user_id = v_uid) then raise exception 'ID ini sudah terhubung ke sebuah PD'; end if;
  insert into public.laporan_akun (user_id, id_login, dek, nama, sandi_awal)
  select u.id, v_id, btrim(p_dek), btrim(p_nama), md5(u.encrypted_password) from auth.users u where u.id = v_uid;
end $$;

-- Aktif/nonaktifkan ID, dan/atau beri sandi awal baru (wajib diganti lagi oleh pemiliknya).
create or replace function public.atur_akun_pd(p_user uuid, p_aktif boolean, p_sandi text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin situs yang boleh mengatur ID' using errcode = '42501';
  end if;
  if not exists (select 1 from public.laporan_akun a where a.user_id = p_user) then raise exception 'ID tidak ditemukan'; end if;
  if p_aktif is not null then update public.laporan_akun set aktif = p_aktif where user_id = p_user; end if;
  if p_sandi is not null then
    if exists (select 1 from public.member m where m.user_id = p_user and m.admin) then raise exception 'Sandi admin tidak bisa diatur di sini'; end if;
    if char_length(p_sandi) < 6 or octet_length(p_sandi) > 72 then raise exception 'Kata sandi minimal 6 karakter'; end if;
    update auth.users set encrypted_password = extensions.crypt(p_sandi, extensions.gen_salt('bf', 10)), updated_at = now() where id = p_user;
    delete from auth.sessions where user_id = p_user;
    update public.laporan_akun a set ganti_pada = null, sandi_awal = md5(u.encrypted_password) from auth.users u where u.id = p_user and a.user_id = p_user;
  end if;
end $$;

-- Dipanggil formulir setelah sandi diganti; hanya berhasil kalau hash sandinya memang berubah.
create or replace function public.sandi_pd_diganti()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.laporan_akun a set ganti_pada = now() from auth.users u
  where a.user_id = auth.uid() and u.id = a.user_id and a.ganti_pada is null and md5(u.encrypted_password) <> a.sandi_awal;
  return exists (select 1 from public.laporan_akun a where a.user_id = auth.uid() and a.ganti_pada is not null);
end $$;

-- Boleh mengirim: admin situs & ADM laporan untuk PD mana pun (27 Des 2026); selain itu ID aktif, sandi sudah diganti, PD sesuai, paling banyak 30 kiriman per jam.
create or replace function public.boleh_kirim(p_dek text, p_nama text)
returns boolean language sql volatile security definer set search_path = '' as $$
  select public.adm_laporan() or (exists (select 1 from public.laporan_akun a where a.user_id = auth.uid() and a.aktif and a.ganti_pada is not null and a.dek = p_dek and a.nama = p_nama)
    and (select count(*) < 30 from public.laporan_pd l where l.oleh = auth.uid() and l.dikirim > now() - interval '1 hour'))
$$;
revoke all on function public.buat_akun_pd(text,text,text,text), public.atur_akun_pd(uuid,boolean,text), public.sandi_pd_diganti(), public.boleh_kirim(text,text) from public, anon;
grant execute on function public.buat_akun_pd(text,text,text,text), public.atur_akun_pd(uuid,boolean,text), public.sandi_pd_diganti(), public.boleh_kirim(text,text) to authenticated;

alter table public.laporan_pd enable row level security;
revoke all on public.laporan_pd from anon, authenticated;
grant insert (dek, nama, pelapor, pleno, isi) on public.laporan_pd to authenticated;
grant select, delete on public.laporan_pd to authenticated;

drop policy if exists "kirim laporan" on public.laporan_pd;
create policy "kirim laporan" on public.laporan_pd
  for insert to authenticated with check (public.boleh_kirim(dek, nama));
drop policy if exists "admin baca laporan" on public.laporan_pd;
create policy "admin baca laporan" on public.laporan_pd
  for select to authenticated using (public.adm_laporan());
drop policy if exists "admin hapus laporan" on public.laporan_pd;
create policy "admin hapus laporan" on public.laporan_pd
  for delete to authenticated using (public.adm_laporan());
