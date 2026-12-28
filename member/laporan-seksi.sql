-- =====================================================================
-- Laporan Seksi: tiap kegiatan di kalender dilaporkan "terlaksana" (laporan + biaya) atau "tidak terlaksana" (sebabnya).
-- Pengisi hanya bisa mengirim dan membaca laporan SEKSINYA SENDIRI; pengelola (adm_seksi) membaca dan menghapus semuanya.
-- MASA COBA (28 Des 2026): adm_seksi() = admin situs saja. Untuk membuka ke ADM laporan: ganti "m.admin" di adm_seksi() menjadi "m.admin or m.laporan".
-- Aman dijalankan ulang.
-- =====================================================================
create or replace function public.adm_seksi()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select m.admin from public.member m where m.user_id = auth.uid()), false)
$$;
revoke all on function public.adm_seksi() from public, anon;
grant execute on function public.adm_seksi() to authenticated;

create table if not exists public.laporan_seksi_akun (
  seksi   text primary key check (length(seksi) between 1 and 80),   -- kode dari pecah() di laporan-seksi/seksi.js; satu seksi = satu akun
  user_id uuid not null references auth.users(id) on delete cascade   -- satu akun boleh memegang lebih dari satu seksi
);
comment on table public.laporan_seksi_akun is 'Akun mana boleh mengisi laporan seksi mana. Diatur admin situs di member/laporan-seksi/.';

create table if not exists public.laporan_seksi (
  id      bigint generated always as identity primary key,
  dikirim timestamptz not null default now(),
  oleh    uuid default auth.uid(),
  pelapor text not null default '',     -- diisi server dari member.nama
  kunci   text not null check (length(kunci) between 1 and 400),   -- tanggal|menit mulai|nama|seksi di kalender
  seksi   text[] not null check (cardinality(seksi) between 1 and 6),
  bidang  text not null default '' check (length(bidang) <= 120),
  tgl     date not null,
  nama    text not null check (length(nama) between 1 and 300),
  status  text not null check (status in ('terlaksana', 'tidak')),
  isi     jsonb not null check (jsonb_typeof(isi) = 'object' and octet_length(isi::text) <= 100000)
);
create index if not exists laporan_seksi_tgl on public.laporan_seksi (tgl, id desc);
comment on table public.laporan_seksi is 'Kiriman Laporan Seksi per kegiatan. Kirim ulang menambah baris baru; yang terbaru yang ditampilkan.';

create or replace function public.seksi_saya(p_seksi text[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.laporan_seksi_akun a where a.user_id = auth.uid() and a.seksi = any(p_seksi))
$$;

-- Pengelola boleh kapan saja; pengisi mulai hari kegiatan, paling banyak 100 kiriman per jam.
create or replace function public.boleh_lapor_seksi(p_seksi text[], p_tgl date)
returns boolean language sql volatile security definer set search_path = '' as $$
  select public.adm_seksi() or (public.seksi_saya(p_seksi)
    and p_tgl <= (now() at time zone 'Asia/Jakarta')::date
    and (select count(*) < 100 from public.laporan_seksi l where l.oleh = auth.uid() and l.dikirim > now() - interval '1 hour'))
$$;

create or replace function public.isi_pelapor_seksi()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.pelapor := coalesce((select nullif(btrim(m.nama), '') from public.member m where m.user_id = auth.uid()), 'Tanpa nama');
  return new;
end $$;
drop trigger if exists isi_pelapor_seksi on public.laporan_seksi;
create trigger isi_pelapor_seksi before insert on public.laporan_seksi for each row execute function public.isi_pelapor_seksi();

create or replace function public.atur_seksi_akun(p_user uuid, p_seksi text, p_boleh boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin situs yang boleh mengatur pengisi laporan seksi' using errcode = '42501';
  end if;
  if coalesce(p_boleh, false) then
    if not exists (select 1 from public.member m where m.user_id = p_user) then raise exception 'Akun tidak ditemukan'; end if;
    insert into public.laporan_seksi_akun (seksi, user_id) values (btrim(p_seksi), p_user) on conflict (seksi) do update set user_id = excluded.user_id;
  else
    delete from public.laporan_seksi_akun where user_id = p_user and seksi = btrim(p_seksi);
  end if;
end $$;

revoke all on function public.seksi_saya(text[]), public.boleh_lapor_seksi(text[], date), public.atur_seksi_akun(uuid, text, boolean), public.isi_pelapor_seksi() from public, anon, authenticated;
grant execute on function public.seksi_saya(text[]), public.boleh_lapor_seksi(text[], date), public.atur_seksi_akun(uuid, text, boolean) to authenticated;

alter table public.laporan_seksi_akun enable row level security;
revoke all on public.laporan_seksi_akun from anon, authenticated;
grant select on public.laporan_seksi_akun to authenticated;
drop policy if exists "lihat seksi sendiri atau adm" on public.laporan_seksi_akun;
create policy "lihat seksi sendiri atau adm" on public.laporan_seksi_akun
  for select to authenticated using (user_id = auth.uid() or public.adm_seksi());

alter table public.laporan_seksi enable row level security;
revoke all on public.laporan_seksi from anon, authenticated;
grant insert (kunci, seksi, bidang, tgl, nama, status, isi) on public.laporan_seksi to authenticated;
grant select, delete on public.laporan_seksi to authenticated;
drop policy if exists "kirim laporan seksi" on public.laporan_seksi;
create policy "kirim laporan seksi" on public.laporan_seksi
  for insert to authenticated with check (public.boleh_lapor_seksi(seksi, tgl));
drop policy if exists "baca laporan seksi" on public.laporan_seksi;
create policy "baca laporan seksi" on public.laporan_seksi
  for select to authenticated using (public.adm_seksi() or public.seksi_saya(seksi));
drop policy if exists "adm hapus laporan seksi" on public.laporan_seksi;
create policy "adm hapus laporan seksi" on public.laporan_seksi
  for delete to authenticated using (public.adm_seksi());
