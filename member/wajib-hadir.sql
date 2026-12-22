-- 22 Des 2026: kelompok wajib hadir rapat per akun (lihat CLAUDE.md "Wajib hadir rapat"). Aman diulang.
alter table public.member add column if not exists wajib_hadir text[] not null default '{}';
alter table public.member drop constraint if exists member_wajib_hadir_kode;
alter table public.member add constraint member_wajib_hadir_kode
  check (wajib_hadir <@ array['HARIAN','KORBID','SEKSI','KORDEK','KOORDINATOR']::text[]);
comment on column public.member.wajib_hadir is 'Kelompok wajib hadir rapat untuk akun ini: HARIAN, KORBID, SEKSI, KORDEK, KOORDINATOR. Kosong = tidak ada tanda.';
-- Isian awal (22 Des 2026, sudah dijalankan): akun PD/Komunitas/Kategorial/Perduki = KOORDINATOR
-- (Marcella St. Theresia Pagi + KORDEK); Ferdie, Lilik, Rachmat, Elis = HARIAN; Anne, Christian = KORBID;
-- Han han, Purnomo = SEKSI; Patricya Mok = KOORDINATOR; Tim FKPP & admin kosong. Ubah lewat Table Editor > member > wajib_hadir.

-- 22 Des 2026 (sore, sudah dijalankan): Korbid masuk Harian -> kode KORBID dihapus.
update public.member set wajib_hadir = array['HARIAN'] where 'KORBID' = any(wajib_hadir);
alter table public.member drop constraint if exists member_wajib_hadir_kode;
alter table public.member add constraint member_wajib_hadir_kode
  check (wajib_hadir <@ array['HARIAN','SEKSI','KORDEK','KOORDINATOR']::text[]);
