-- =====================================================================
-- Izin membaca hasil formulir, per formulir dan per orang (1 Jan 2027).
-- Lihat = ada barisnya; unduh = boleh mengunduh Excel. Admin situs selalu boleh. Persetujuan-1 SENGAJA tidak ada di sini (tetap khusus admin).
-- Izin ini hanya membaca: menghapus laporan, membuka/menutup formulir, dan mengatur akun tetap khusus pengelola/admin.
-- Aman dijalankan ulang.
-- =====================================================================
create table if not exists public.hasil_akses (
  formulir text not null check (formulir in ('evaluasi_shdr','laporan_pd','laporan_seksi')),
  user_id  uuid not null references public.member(user_id) on delete cascade,
  unduh    boolean not null default false,
  diatur   timestamptz not null default now(),
  primary key (formulir, user_id)
);
comment on table public.hasil_akses is 'Siapa boleh membaca hasil formulir mana. Diatur admin di ADM > Atur akses.';
alter table public.hasil_akses enable row level security;
revoke all on public.hasil_akses from anon, authenticated;
grant select on public.hasil_akses to authenticated;
drop policy if exists "izin sendiri atau admin" on public.hasil_akses;
create policy "izin sendiri atau admin" on public.hasil_akses
  for select to authenticated using (user_id = auth.uid() or public.punya_akses('admin'));

create or replace function public.boleh_hasil(p_formulir text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin)
      or exists (select 1 from public.hasil_akses h where h.user_id = auth.uid() and h.formulir = p_formulir)
$$;

create or replace function public.atur_hasil(p_formulir text, p_user uuid, p_lihat boolean, p_unduh boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin yang boleh mengatur pembaca hasil' using errcode = '42501';
  end if;
  if coalesce(p_lihat, false) then
    if not exists (select 1 from public.member m where m.user_id = p_user) then raise exception 'Akun tidak ditemukan'; end if;
    insert into public.hasil_akses (formulir, user_id, unduh) values (p_formulir, p_user, coalesce(p_unduh, false))
    on conflict (formulir, user_id) do update set unduh = excluded.unduh, diatur = now();
  else
    delete from public.hasil_akses where formulir = p_formulir and user_id = p_user;
  end if;
end $$;

-- Hasil Evaluasi SHDR: admin atau orang yang diberi izin
create or replace function public.hasil_evaluasi_shdr()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.boleh_hasil('evaluasi_shdr') then
    raise exception 'Akun ini tidak punya izin membaca hasil' using errcode = '42501';
  end if;
  return coalesce((select json_agg(t order by t.dikirim desc) from public.evaluasi_shdr_terbaru t), '[]'::json);
end $$;

revoke all on function public.boleh_hasil(text), public.atur_hasil(text, uuid, boolean, boolean), public.hasil_evaluasi_shdr() from public, anon;
grant execute on function public.boleh_hasil(text), public.atur_hasil(text, uuid, boolean, boolean), public.hasil_evaluasi_shdr() to authenticated;

-- Laporan: aturan lama tetap, ditambah pembaca yang diberi izin (hanya SELECT)
drop policy if exists "pembaca hasil laporan" on public.laporan_pd;
create policy "pembaca hasil laporan" on public.laporan_pd for select to authenticated using (public.boleh_hasil('laporan_pd'));
drop policy if exists "pembaca hasil laporan seksi" on public.laporan_seksi;
create policy "pembaca hasil laporan seksi" on public.laporan_seksi for select to authenticated using (public.boleh_hasil('laporan_seksi'));
