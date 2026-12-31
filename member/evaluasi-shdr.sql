-- Formulir Evaluasi SHDR (evaluasi-shdr/), proyek Supabase InfoBPKPKKKAJ. Aman dijalankan ulang.
create table if not exists public.evaluasi_shdr (
  id uuid primary key default gen_random_uuid(),
  dikirim timestamptz not null default now(),
  dekenat text not null check (char_length(dekenat) between 2 and 100),
  pd text not null check (char_length(btrim(pd)) between 2 and 200),
  pd_di_daftar boolean not null default true,
  jumlah_tim int not null check (jumlah_tim between 1 and 500),
  rata_kehadiran int not null check (rata_kehadiran between 0 and 5000),
  usia_tim int not null check (usia_tim between 10 and 99),
  usia_umat int not null check (usia_umat between 10 and 99),
  terakhir_shdr text not null check (terakhir_shdr in ('2026','2025','2024','Sebelum 2024','Belum pernah')),
  alasan_tidak_mengadakan text check (char_length(alasan_tidak_mengadakan) <= 3000),
  dari_shdr int not null check (dari_shdr between 0 and 10),
  jalur text[] not null check (cardinality(jalur) between 1 and 2 and jalur <@ array['SHDR','Ajakan teman atau keluarga','Datang langsung ke PD','KRK atau acara besar','Media sosial','Kegiatan paroki','Lainnya']),
  jalur_lain text check (char_length(jalur_lain) <= 200),
  bertahan int check (bertahan between 0 and 10),
  bertahan_ket text check (bertahan_ket in ('Tidak tahu','Tidak ada peserta')),
  pendampingan text check (char_length(pendampingan) <= 3000),
  relevansi int not null check (relevansi between 1 and 5),
  alasan_relevansi text not null check (char_length(btrim(alasan_relevansi)) between 2 and 3000),
  usulan text not null check (char_length(btrim(usulan)) between 2 and 3000),
  constraint bertahan_salah_satu check ((bertahan is null) <> (bertahan_ket is null))
);
comment on table public.evaluasi_shdr is 'Jawaban Formulir Evaluasi SHDR. Pengunjung hanya boleh insert.';

-- Pengunjung hanya boleh MENGIRIM, tidak bisa membaca, mengubah, atau menghapus.
alter table public.evaluasi_shdr enable row level security;
revoke all on public.evaluasi_shdr from anon, authenticated;
grant insert (dekenat, pd, pd_di_daftar, jumlah_tim, rata_kehadiran, usia_tim, usia_umat, terakhir_shdr, alasan_tidak_mengadakan,
  dari_shdr, jalur, jalur_lain, bertahan, bertahan_ket, pendampingan, relevansi, alasan_relevansi, usulan)
  on public.evaluasi_shdr to anon, authenticated;

-- Buka/tutup formulir: pengaturan.evaluasi_shdr_buka = ya / tidak
insert into public.pengaturan (kunci, nilai, keterangan)
values ('evaluasi_shdr_buka', 'ya', 'Formulir Evaluasi SHDR: ya = menerima isian; tidak = ditutup')
on conflict (kunci) do nothing;

create or replace function public.evaluasi_shdr_buka()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select lower(btrim(nilai)) from public.pengaturan where kunci = 'evaluasi_shdr_buka'), 'ya') = 'ya'
$$;
revoke all on function public.evaluasi_shdr_buka() from public;
grant execute on function public.evaluasi_shdr_buka() to anon, authenticated;

drop policy if exists "kirim evaluasi shdr" on public.evaluasi_shdr;
create policy "kirim evaluasi shdr" on public.evaluasi_shdr
  for insert to anon, authenticated with check (public.evaluasi_shdr_buka());

-- Jawaban terbaru per PD (untuk analisis; hanya dari dasbor Supabase)
create or replace view public.evaluasi_shdr_terbaru with (security_invoker = true) as
select distinct on (lower(btrim(pd))) * from public.evaluasi_shdr order by lower(btrim(pd)), dikirim desc;
revoke all on public.evaluasi_shdr_terbaru from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 29 Des 2026 (2): pertanyaan SHDR weekend (no. 6-8). Aman diulang.
alter table public.evaluasi_shdr
  add column if not exists bentuk_shdr text check (bentuk_shdr in ('Mingguan','Weekend','Mingguan dan weekend','Belum pernah mengadakan')),
  add column if not exists hasil_weekend text check (hasil_weekend in ('Lebih berhasil','Sama saja','Kurang berhasil','Belum bisa menilai')),
  add column if not exists catatan_weekend text check (char_length(catatan_weekend) <= 3000);
grant insert (bentuk_shdr, hasil_weekend, catatan_weekend) on public.evaluasi_shdr to anon, authenticated;
create or replace view public.evaluasi_shdr_terbaru with (security_invoker = true) as
select distinct on (lower(btrim(pd))) * from public.evaluasi_shdr order by lower(btrim(pd)), dikirim desc;
revoke all on public.evaluasi_shdr_terbaru from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 31 Des 2026: kartu Evaluasi SHDR di halaman ADM (status, buka/tutup, lihat hasil). Khusus admin. Aman diulang.
create or replace function public.atur_evaluasi_shdr(p_buka boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin yang boleh membuka/menutup formulir' using errcode = '42501';
  end if;
  insert into public.pengaturan (kunci, nilai, keterangan)
  values ('evaluasi_shdr_buka', case when p_buka then 'ya' else 'tidak' end,
          'Formulir Evaluasi SHDR: ya = menerima isian; tidak = ditutup')
  on conflict (kunci) do update set nilai = excluded.nilai;
  return p_buka;
end
$$;

create or replace function public.jumlah_evaluasi_shdr()
returns json language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin' using errcode = '42501';
  end if;
  return json_build_object(
    'jawaban', (select count(*) from public.evaluasi_shdr),
    'orang',   (select count(*) from public.evaluasi_shdr_terbaru),
    'terakhir',(select max(dikirim) from public.evaluasi_shdr));
end
$$;

create or replace function public.hasil_evaluasi_shdr()
returns json language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin' using errcode = '42501';
  end if;
  return coalesce((select json_agg(t order by t.dikirim desc) from public.evaluasi_shdr_terbaru t), '[]'::json);
end
$$;

revoke all on function public.atur_evaluasi_shdr(boolean), public.jumlah_evaluasi_shdr(), public.hasil_evaluasi_shdr() from public, anon;
grant execute on function public.atur_evaluasi_shdr(boolean), public.jumlah_evaluasi_shdr(), public.hasil_evaluasi_shdr() to authenticated;
