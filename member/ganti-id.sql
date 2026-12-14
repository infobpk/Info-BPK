-- =====================================================================
-- GANTI ID (atau ubah akun email biasa menjadi ID)
-- Hanya dipakai bila perlu. Supabase: SQL Editor > New query > tempel > ubah 2 nilai > Run.
--
-- ID "budi.s" = email "info.bpkpkk.kaj+budi.s@gmail.com"
-- Contoh ganti ID : lama = info.bpkpkk.kaj+pd-lama@gmail.com, baru = info.bpkpkk.kaj+pd-baru@gmail.com
-- Contoh email->ID: lama = nama@gmail.com,                     baru = info.bpkpkk.kaj+nama@gmail.com
--
-- Kata sandi dan semua akses tetap sama. Hasil: satu baris berisi email baru.
-- Hasil kosong = email/ID lama salah ketik. Pesan "duplicate key" = ID baru sudah dipakai
-- (tidak ada yang berubah).
-- =====================================================================

with g as (select 'info.bpkpkk.kaj+pd-lama@gmail.com'::text as lama,   -- <-- ganti
                  'info.bpkpkk.kaj+pd-baru@gmail.com'::text as baru),  -- <-- ganti
u as (
  update auth.users set email = lower(g.baru), email_confirmed_at = coalesce(email_confirmed_at, now())
  from g where lower(auth.users.email) = lower(g.lama) returning auth.users.id
),
i as (
  update auth.identities set identity_data = jsonb_set(identity_data, '{email}', to_jsonb((select lower(baru) from g)))
  where user_id in (select id from u) returning user_id
)
update public.member set email = (select lower(baru) from g)
where user_id in (select id from u)
returning email as email_baru;
