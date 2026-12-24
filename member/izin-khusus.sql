-- Pengecualian izin untuk Versi Koordinator (24 Des 2026).
-- Dipakai bila seseorang menjawab "Tidak" di formulir tetapi kemudian menyetujui sebagian (mis. no HP saja).
-- Dibaca hanya lewat SQL Editor/konektor saat memperbarui data; tertutup untuk situs (RLS aktif tanpa kebijakan).
-- Nama orang TIDAK ditulis di file ini karena repo publik. Aman dijalankan ulang.
create table if not exists public.izin_khusus (
  nama text primary key,
  tampil_hp boolean not null default false,
  tampil_usia boolean not null default false,
  catatan text,
  dicatat timestamptz not null default now()
);
alter table public.izin_khusus enable row level security;
revoke all on public.izin_khusus from anon, authenticated;
