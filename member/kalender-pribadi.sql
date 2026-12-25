-- 25 Des 2026: kalender pribadi yang bisa diubah (centang/hapus di infobpk.my.id/kalender/). Aman diulang.
-- Tidak ada nama, email, atau alamat IP: hanya kode acak dan daftar kunci kegiatan.
-- Browser menyimpan "kunci" rahasia; database hanya menyimpan kode = sidik SHA-256 dari kunci itu.
-- Yang tahu kode (ada di alamat kalender) hanya bisa membaca; mengubah perlu kuncinya.
create table if not exists public.kalender_pribadi (
  kode       text primary key,
  isi        jsonb not null,
  dibuat     timestamptz not null default now(),
  diperbarui timestamptz not null default now()
);
alter table public.kalender_pribadi enable row level security;
-- tidak ada akses langsung: hanya lewat dua fungsi di bawah
revoke all on public.kalender_pribadi from anon, authenticated;

create or replace function public.kalender_simpan(p_kunci text, p_isi jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare v_kode text; v_isi jsonb; r record;
begin
  if p_kunci is null or p_kunci !~ '^[0-9a-f]{64}$' then raise exception 'kunci tidak sah'; end if;
  if p_isi is null or jsonb_typeof(p_isi) <> 'object' or length(p_isi::text) > 60000 then raise exception 'isi tidak sah'; end if;
  -- k = kegiatan (10 huruf), s = seksi penuh (4 huruf), x = dikecualikan dari seksi (10 huruf)
  for r in select * from (values ('k', '^[0-9a-z]{10}$', 1500), ('s', '^[0-9a-z]{4}$', 100), ('x', '^[0-9a-z]{10}$', 1500)) v(n, pola, maks) loop
    if jsonb_typeof(p_isi -> r.n) is distinct from 'array' or jsonb_array_length(p_isi -> r.n) > r.maks
       or exists (select 1 from jsonb_array_elements(p_isi -> r.n) e where jsonb_typeof(e) <> 'string' or (e #>> '{}') !~ r.pola)
    then raise exception 'isi tidak sah'; end if;
  end loop;
  v_isi := jsonb_build_object('k', p_isi -> 'k', 's', p_isi -> 's', 'x', p_isi -> 'x');
  v_kode := left(encode(sha256(convert_to(p_kunci, 'UTF8')), 'hex'), 32);
  update public.kalender_pribadi set isi = v_isi, diperbarui = now() where kode = v_kode;
  if not found then
    if (select count(*) from public.kalender_pribadi) >= 20000 then raise exception 'penuh'; end if;
    insert into public.kalender_pribadi (kode, isi) values (v_kode, v_isi)
      on conflict (kode) do update set isi = excluded.isi, diperbarui = now();
  end if;
  return v_kode;
end $$;

create or replace function public.kalender_baca(p_kode text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select isi from public.kalender_pribadi where kode = p_kode
$$;

revoke all on function public.kalender_simpan(text, jsonb) from public;
revoke all on function public.kalender_baca(text) from public;
grant execute on function public.kalender_simpan(text, jsonb) to anon, authenticated;
grant execute on function public.kalender_baca(text) to anon, authenticated;
