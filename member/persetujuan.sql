-- Formulir Persetujuan Data Pewarta & Pengajar (BPK PKK KAJ)
-- Jalankan sekali di Supabase proyek InfoBPKPKKKAJ (sudah dijalankan 17 Des 2026): SQL Editor > New query > tempel > Run.
-- Aman dijalankan ulang.

create table if not exists public.persetujuan_pewarta (
  id               uuid primary key default gen_random_uuid(),
  dikirim          timestamptz not null default now(),
  nama             text not null check (char_length(btrim(nama)) between 2 and 120),
  pd               text not null check (char_length(pd) between 1 and 200),
  izin_publik      boolean not null,   -- no. 3: sosmed & email boleh dipublikasikan
  izin_koordinator boolean not null,   -- no. 4: usia & no HP hanya untuk koordinator/seksi pewartaan PD
  sosmed           text[] check (sosmed is null or (cardinality(sosmed) <= 10 and char_length(array_to_string(sosmed, '')) <= 2000)),
  email            text check (email is null or (char_length(email) <= 200 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')),
  whatsapp         text check (whatsapp is null or whatsapp ~ '^62[0-9]{8,13}$'),
  tanggal_lahir    date check (tanggal_lahir is null or tanggal_lahir between date '1920-01-01' and current_date),
  -- No. 5–6 (sosmed, email) hanya diisi kalau no. 3 = Ya.
  constraint sosmed_hanya_jika_izin_publik check (
    izin_publik or (sosmed is null and email is null)
  ),
  -- No. 7–8 (WhatsApp, tanggal lahir) hanya diisi kalau no. 4 = Ya.
  constraint hp_hanya_jika_izin_koordinator check (
    izin_koordinator or (whatsapp is null and tanggal_lahir is null)
  ),
  -- Kalau no. 4 dijawab "Ya", WhatsApp & tanggal lahir wajib.
  constraint wajib_jika_izin check (
    not izin_koordinator or (whatsapp is not null and tanggal_lahir is not null)
  )
);

alter table public.persetujuan_pewarta enable row level security;

-- Pengunjung hanya boleh MENGIRIM jawaban. Tidak ada aturan "select",
-- jadi jawaban tidak bisa dibaca lewat situs. Admin membacanya di
-- Supabase: Table Editor > persetujuan_pewarta (atau SQL Editor).
revoke all on public.persetujuan_pewarta from anon, authenticated;
grant insert (nama, pd, izin_publik, izin_koordinator, sosmed, email, whatsapp, tanggal_lahir)
  on public.persetujuan_pewarta to anon, authenticated;

drop policy if exists "kirim formulir" on public.persetujuan_pewarta;
create policy "kirim formulir" on public.persetujuan_pewarta
  for insert to anon, authenticated
  with check (true);

-- Tampilan untuk admin: jawaban TERBARU per nama, lengkap dengan usia.
-- Hanya bisa dibuka dari dasbor Supabase (bukan dari situs).
create or replace view public.persetujuan_pewarta_terbaru
with (security_invoker = true) as
select distinct on (lower(btrim(nama)))
  nama, pd, izin_publik, izin_koordinator, sosmed, email,
  whatsapp, tanggal_lahir,
  extract(year from age(current_date, tanggal_lahir))::int as usia,
  dikirim
from public.persetujuan_pewarta
order by lower(btrim(nama)), dikirim desc;

revoke all on public.persetujuan_pewarta_terbaru from anon, authenticated;
