-- 23 Des 2026: tombol "Ubah" di ADM > Daftar member. Aman diulang. Hanya akun admin yang boleh memanggil.
-- Akun admin sendiri dan tanda admin/penyetuju/unggah_harian tidak bisa diubah dari halaman (tetap lewat Supabase).
create or replace function public.atur_akses(
  p_user uuid, p_koordinator boolean, p_harian boolean, p_fkpp boolean, p_fkpp_tulis boolean, p_wajib text[])
returns json language plpgsql security definer set search_path = ''
as $$
declare r public.member%rowtype;
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin yang boleh mengubah akses' using errcode = '42501';
  end if;
  if p_koordinator is null or p_harian is null or p_fkpp is null or p_fkpp_tulis is null or p_wajib is null then
    raise exception 'Isian akses tidak lengkap';
  end if;
  update public.member m set
    koordinator = p_koordinator or p_harian,
    harian      = p_harian,
    fkpp        = p_fkpp or p_fkpp_tulis,
    fkpp_tulis  = p_fkpp_tulis,
    wajib_hadir = array(select k from unnest(array['HARIAN','SEKSI','KORDEK','KOORDINATOR']) k where k = any(p_wajib))
  where m.user_id = p_user and not m.admin
  returning * into r;
  if not found then raise exception 'Akun tidak ditemukan, atau akun admin (ubah lewat Supabase)'; end if;
  return row_to_json(r);
end
$$;
revoke all on function public.atur_akses(uuid, boolean, boolean, boolean, boolean, text[]) from public, anon;
grant execute on function public.atur_akses(uuid, boolean, boolean, boolean, boolean, text[]) to authenticated;

-- 23 Des 2026: tombol "Tambah akun" di ADM > Daftar member. Hanya admin. ID jadi email info.bpkpkk.kaj+<id>@gmail.com
-- (pola ID_EMAIL di member/config.js). Baris member dibuat trigger member_baru, aksesnya diisi lewat atur_akses().
create or replace function public.tambah_akun(
  p_id text, p_nama text, p_sandi text,
  p_koordinator boolean, p_harian boolean, p_fkpp boolean, p_fkpp_tulis boolean, p_wajib text[])
returns json language plpgsql security definer set search_path = ''
as $$
declare
  v_id text := lower(btrim(coalesce(p_id, '')));
  v_nama text := btrim(coalesce(p_nama, ''));
  v_email text;
  v_uid uuid := gen_random_uuid();
begin
  if not exists (select 1 from public.member m where m.user_id = auth.uid() and m.admin) then
    raise exception 'Hanya admin yang boleh menambah akun' using errcode = '42501';
  end if;
  if v_id !~ '^[a-z0-9][a-z0-9._-]{1,48}[a-z0-9]$' or v_id ~ '\.\.' then
    raise exception 'ID 3-50 karakter: huruf, angka, titik, garis bawah, atau strip, tanpa spasi';
  end if;
  if char_length(v_nama) not between 2 and 120 then raise exception 'Nama wajib diisi'; end if;
  if char_length(coalesce(p_sandi, '')) < 6 or octet_length(p_sandi) > 72 then raise exception 'Kata sandi minimal 6 karakter'; end if;
  v_email := 'info.bpkpkk.kaj+' || v_id || '@gmail.com';
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'ID ini sudah dipakai';
  end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_sandi, extensions.gen_salt('bf', 10)), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');
  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid::text, v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true), 'email', null, now(), now());
  update public.member set nama = v_nama where user_id = v_uid;
  return public.atur_akses(v_uid, p_koordinator, p_harian, p_fkpp, p_fkpp_tulis, p_wajib);
end
$$;
revoke all on function public.tambah_akun(text, text, text, boolean, boolean, boolean, boolean, text[]) from public, anon;
grant execute on function public.tambah_akun(text, text, text, boolean, boolean, boolean, boolean, text[]) to authenticated;
