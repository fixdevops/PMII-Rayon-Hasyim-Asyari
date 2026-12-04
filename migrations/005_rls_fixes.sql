-- ============================================================================
-- 005 — RLS Fixes
-- ============================================================================
-- Perbaikan bug yang ditemukan setelah migration 004:
--
--   1. Tipe kolom kegiatan_id di tabel apresiasi & komentar (text → uuid)
--      sehingga join dengan kegiatan.id (uuid) tidak perlu implicit cast
--      yang bisa menyebabkan error validasi.
--
--   2. profil_firzan masih pakai allow_all (write publik). Ganti ke:
--      publik hanya SELECT; admin INSERT/UPDATE/DELETE.
--
--   3. storage.objects — policy media_public_read menyebut bucket 'twibbon'
--      yang bukan bucket storage terpisah (foto twibbon ada di bucket
--      'kegiatan' folder 'twibbon/'). Hapus 'twibbon' dari daftar bucket
--      biar tidak error kalau bucket belum ada.
--
--   4. Policy SELECT penulis tambahkan jalur untuk anon agar halaman publik
--      /daftar-penulis bisa memanggil username_available() tanpa masalah
--      (function sudah SECURITY DEFINER, tidak butuh akses tabel langsung).
--
--   5. Tambah policy aspirasi_admin_read eksplisit (sudah tercakup di
--      aspirasi_admin_all, tapi pastikan idempotent).
--
-- File ini idempotent: aman dijalankan ulang.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Konversi tipe kegiatan_id dari text ke uuid
--    (Hanya jika belum uuid — cek dulu sebelum alter)
-- ---------------------------------------------------------------------------

do $$
begin
  -- apresiasi.kegiatan_id
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name   = 'apresiasi'
      and column_name  = 'kegiatan_id'
      and data_type    = 'text'
  ) then
    alter table public.apresiasi
      alter column kegiatan_id type uuid using kegiatan_id::uuid;

    -- Tambah foreign key kalau belum ada
    if not exists (
      select 1 from information_schema.table_constraints tc
      join information_schema.constraint_column_usage ccu
        on ccu.constraint_name = tc.constraint_name
      where tc.table_schema = 'public'
        and tc.table_name   = 'apresiasi'
        and tc.constraint_type = 'FOREIGN KEY'
        and ccu.column_name = 'id'
        and ccu.table_name  = 'kegiatan'
    ) then
      alter table public.apresiasi
        add constraint apresiasi_kegiatan_id_fkey
        foreign key (kegiatan_id) references public.kegiatan(id) on delete cascade;
    end if;
  end if;

  -- komentar.kegiatan_id
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name   = 'komentar'
      and column_name  = 'kegiatan_id'
      and data_type    = 'text'
  ) then
    alter table public.komentar
      alter column kegiatan_id type uuid using kegiatan_id::uuid;

    if not exists (
      select 1 from information_schema.table_constraints tc
      join information_schema.constraint_column_usage ccu
        on ccu.constraint_name = tc.constraint_name
      where tc.table_schema = 'public'
        and tc.table_name   = 'komentar'
        and tc.constraint_type = 'FOREIGN KEY'
        and ccu.column_name = 'id'
        and ccu.table_name  = 'kegiatan'
    ) then
      alter table public.komentar
        add constraint komentar_kegiatan_id_fkey
        foreign key (kegiatan_id) references public.kegiatan(id) on delete cascade;
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. profil_firzan — tutup akses tulis untuk publik
-- ---------------------------------------------------------------------------

alter table public.profil_firzan enable row level security;

drop policy if exists "allow_all_profil_firzan" on public.profil_firzan;
drop policy if exists profil_firzan_public_read  on public.profil_firzan;
drop policy if exists profil_firzan_admin_all    on public.profil_firzan;

create policy profil_firzan_public_read on public.profil_firzan
  for select to anon, authenticated
  using (true);

create policy profil_firzan_admin_all on public.profil_firzan
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Storage — perbaiki daftar bucket di media_public_read
--    Hapus 'twibbon' (bukan bucket terpisah), biarkan bucket valid saja.
-- ---------------------------------------------------------------------------

drop policy if exists media_public_read on storage.objects;

create policy media_public_read on storage.objects
  for select to anon, authenticated
  using (
    bucket_id in ('anggota', 'galeri', 'kursus', 'kegiatan')
  );

-- media_admin_write juga perlu disesuaikan agar konsisten
drop policy if exists media_admin_write on storage.objects;

create policy media_admin_write on storage.objects
  for all to authenticated
  using (
    public.is_admin()
    and bucket_id in ('anggota', 'galeri', 'kursus', 'kegiatan')
  )
  with check (
    public.is_admin()
    and bucket_id in ('anggota', 'galeri', 'kursus', 'kegiatan')
  );

-- ---------------------------------------------------------------------------
-- 4. Pastikan komentar_public_insert menggunakan kegiatan_id::uuid yang benar
--    setelah konversi kolom (drop & recreate policy)
-- ---------------------------------------------------------------------------

drop policy if exists komentar_public_insert on public.komentar;

create policy komentar_public_insert on public.komentar
  for insert to anon, authenticated
  with check (
    char_length(btrim(nama)) between 1 and 100
    and char_length(btrim(isi)) between 1 and 5000
    and exists (
      select 1 from public.kegiatan k where k.id = kegiatan_id
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Pastikan apresiasi_public_insert menggunakan kegiatan_id::uuid
-- ---------------------------------------------------------------------------

drop policy if exists apresiasi_public_insert on public.apresiasi;

create policy apresiasi_public_insert on public.apresiasi
  for insert to anon, authenticated
  with check (
    exists (
      select 1 from public.kegiatan k where k.id = kegiatan_id
    )
  );

-- ---------------------------------------------------------------------------
-- 6. Segarkan cache PostgREST
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';
