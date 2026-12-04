-- ============================================================================
-- 004 — Supabase Auth + Row Level Security
-- ============================================================================
-- Tujuan:
--   1. Login admin & penulis pindah ke Supabase Auth (email + password).
--   2. Hapus kredensial lama yang bisa dibaca publik (password_hash,
--      session_token).
--   3. Aktifkan RLS ketat: publik hanya bisa membaca konten dan mengirim
--      komentar/aspirasi/apresiasi. Admin dan penulis menulis lewat sesi login.
--   4. Batasi akses storage: publik hanya baca, admin/penulis yang menulis.
--
-- CARA PAKAI
--   1. Buka Supabase Dashboard -> SQL Editor -> New query.
--   2. Copy-paste seluruh file ini, lalu Run.
--   3. Lanjutkan langkah di migrations/SECURITY_SETUP.md (buat akun admin).
--
-- File ini idempotent: aman dijalankan ulang.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Skema auth
-- ---------------------------------------------------------------------------

alter table public.admin_users
  add column if not exists auth_id uuid unique references auth.users(id) on delete cascade,
  add column if not exists email text;

alter table public.penulis
  add column if not exists auth_id uuid unique references auth.users(id) on delete cascade;

-- Password lama tidak bisa diimpor ke Supabase Auth (SHA-256 tanpa salt).
-- Setelah kolom ini dihapus, akun penulis lama wajib mendaftar ulang.
alter table public.admin_users drop column if exists password_hash;
alter table public.admin_users drop column if exists session_token;
alter table public.penulis drop column if exists password_hash;

-- Username unik tanpa membedakan huruf besar/kecil.
create unique index if not exists penulis_username_lower_idx
  on public.penulis (lower(username));

-- ---------------------------------------------------------------------------
-- 2. Fungsi bantu
--    SECURITY DEFINER supaya pengecekan role tidak memicu rekursi RLS.
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users a
    where a.auth_id = auth.uid()
  );
$$;

create or replace function public.current_penulis_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id
  from public.penulis p
  where p.auth_id = auth.uid()
    and p.status = 'aktif'
  limit 1;
$$;

create or replace function public.is_penulis_aktif()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_penulis_id() is not null;
$$;

-- Dipakai halaman daftar-penulis sebelum signUp. Hanya mengembalikan boolean,
-- bukan data akun.
create or replace function public.username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.penulis p
    where lower(p.username) = lower(btrim(p_username))
  );
$$;

-- Hapus akun penulis beserta akun auth-nya. Hanya admin yang boleh.
create or replace function public.admin_hapus_penulis(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_auth_id uuid;
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  select auth_id into v_auth_id
  from public.penulis
  where id = p_id;

  delete from public.penulis where id = p_id;

  if v_auth_id is not null then
    delete from auth.users where id = v_auth_id;
  end if;
end;
$$;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.current_penulis_id() to anon, authenticated;
grant execute on function public.is_penulis_aktif() to anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.admin_hapus_penulis(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Trigger: buat profil penulis otomatis saat signUp
--    Admin yang dibuat lewat Dashboard tidak punya metadata "username",
--    jadi tidak ikut dibuatkan profil penulis.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_penulis()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')), '');
  v_nama     text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'nama', '')), '');
  v_bio      text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'bio', '')), '');
begin
  -- Tanpa username berarti akun ini bukan penulis (misalnya akun admin yang
  -- dibuat lewat Dashboard), jadi tidak perlu membuat profil penulis.
  if v_username is null then
    return new;
  end if;

  -- Metadata bisa dikirim langsung lewat API, jadi validasi di sini juga.
  if v_username !~ '^[A-Za-z0-9_.]{3,30}$' then
    raise exception 'username tidak valid';
  end if;

  insert into public.penulis (auth_id, nama, username, email, bio, status)
  values (
    new.id,
    left(coalesce(v_nama, v_username), 80),
    v_username,
    new.email,
    left(v_bio, 500),
    'pending'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_penulis();

-- ---------------------------------------------------------------------------
-- 4. Bersihkan policy lama, lalu aktifkan RLS
-- ---------------------------------------------------------------------------

do $$
declare
  r record;
begin
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename::text = any (array[
        'admin_users', 'penulis', 'kegiatan', 'komentar', 'aspirasi',
        'apresiasi', 'anggota', 'galeri', 'galeri_foto', 'kursus', 'twibbon'
      ])
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.admin_users enable row level security;
alter table public.penulis     enable row level security;
alter table public.kegiatan    enable row level security;
alter table public.komentar    enable row level security;
alter table public.aspirasi    enable row level security;
alter table public.apresiasi   enable row level security;
alter table public.anggota     enable row level security;
alter table public.galeri      enable row level security;
alter table public.galeri_foto enable row level security;
alter table public.kursus      enable row level security;
alter table public.twibbon     enable row level security;

-- ---------------------------------------------------------------------------
-- 5. Policy tabel
-- ---------------------------------------------------------------------------

-- admin_users: hanya admin (diri sendiri) yang boleh membaca; tidak ada akses publik.
create policy admin_users_select_self on public.admin_users
  for select to authenticated
  using (auth_id = auth.uid());

create policy admin_users_admin_all on public.admin_users
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- penulis: pemilik profil atau admin. Insert hanya lewat trigger (SECURITY DEFINER).
create policy penulis_select_self on public.penulis
  for select to authenticated
  using (auth_id = auth.uid() or public.is_admin());

create policy penulis_admin_all on public.penulis
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- kegiatan: publik boleh baca; admin bebas; penulis hanya miliknya sendiri.
create policy kegiatan_public_read on public.kegiatan
  for select to anon, authenticated
  using (true);

create policy kegiatan_admin_all on public.kegiatan
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy kegiatan_penulis_all on public.kegiatan
  for all to authenticated
  using (penulis_id = public.current_penulis_id())
  with check (penulis_id = public.current_penulis_id());

-- komentar: publik baca + kirim; admin hapus/kelola.
create policy komentar_public_read on public.komentar
  for select to anon, authenticated
  using (true);

create policy komentar_public_insert on public.komentar
  for insert to anon, authenticated
  with check (
    char_length(btrim(nama)) between 1 and 100
    and char_length(btrim(isi)) between 1 and 5000
    and exists (
      select 1 from public.kegiatan k where k.id = kegiatan_id
    )
  );

create policy komentar_admin_all on public.komentar
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- aspirasi: publik hanya boleh mengirim; admin yang membaca/mengelola.
create policy aspirasi_public_insert on public.aspirasi
  for insert to anon, authenticated
  with check (
    (nama is null or char_length(btrim(nama)) <= 100)
    and char_length(btrim(pesan)) between 1 and 5000
    and (status is null or status = 'baru')
  );

create policy aspirasi_admin_all on public.aspirasi
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- apresiasi (like): publik baca + kirim; admin kelola.
create policy apresiasi_public_read on public.apresiasi
  for select to anon, authenticated
  using (true);

create policy apresiasi_public_insert on public.apresiasi
  for insert to anon, authenticated
  with check (
    exists (
      select 1 from public.kegiatan k where k.id = kegiatan_id
    )
  );

create policy apresiasi_admin_all on public.apresiasi
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Konten publik: baca untuk semua, tulis hanya admin.
create policy anggota_public_read on public.anggota
  for select to anon, authenticated
  using (true);

create policy anggota_admin_all on public.anggota
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy galeri_public_read on public.galeri
  for select to anon, authenticated
  using (true);

create policy galeri_admin_all on public.galeri
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy galeri_foto_public_read on public.galeri_foto
  for select to anon, authenticated
  using (true);

create policy galeri_foto_admin_all on public.galeri_foto
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Kursus hanya tampil publik jika aktif.
create policy kursus_public_read on public.kursus
  for select to anon, authenticated
  using (aktif is not false);

create policy kursus_admin_all on public.kursus
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Twibbon hanya tampil publik jika aktif.
create policy twibbon_public_read on public.twibbon
  for select to anon, authenticated
  using (aktif = true);

create policy twibbon_admin_all on public.twibbon
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Storage
--    Bucket tetap publik untuk dibaca (foto website), tetapi upload/ubah/hapus
--    wajib sesi admin atau penulis aktif.
-- ---------------------------------------------------------------------------

do $$
declare
  r record;
begin
  for r in
    select policyname
    from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
  loop
    execute format('drop policy if exists %I on storage.objects', r.policyname);
  end loop;
end $$;

alter table storage.objects enable row level security;

-- (storage.objects RLS sudah aktif secara default di Supabase; baris di atas
--  hanya memastikan. Kalau role SQL Editor tidak punya izin ALTER, baris ini
--  boleh dihapus tanpa mengurangi keamanan.)

create policy media_public_read on storage.objects
  for select to anon, authenticated
  using (
    bucket_id in ('anggota', 'galeri', 'kursus', 'kegiatan', 'twibbon')
  );

create policy media_admin_write on storage.objects
  for all to authenticated
  using (
    public.is_admin()
    and bucket_id in ('anggota', 'galeri', 'kursus', 'kegiatan', 'twibbon')
  )
  with check (
    public.is_admin()
    and bucket_id in ('anggota', 'galeri', 'kursus', 'kegiatan', 'twibbon')
  );

-- Penulis hanya boleh menulis di folder penulis/<penulis_id>/ pada bucket kegiatan.
create policy media_penulis_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'kegiatan'
    and public.is_penulis_aktif()
    and (storage.foldername(name))[1] = 'penulis'
    and (storage.foldername(name))[2] = public.current_penulis_id()::text
  );

create policy media_penulis_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'kegiatan'
    and public.is_penulis_aktif()
    and (storage.foldername(name))[1] = 'penulis'
    and (storage.foldername(name))[2] = public.current_penulis_id()::text
  )
  with check (
    bucket_id = 'kegiatan'
    and public.is_penulis_aktif()
    and (storage.foldername(name))[1] = 'penulis'
    and (storage.foldername(name))[2] = public.current_penulis_id()::text
  );

create policy media_penulis_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'kegiatan'
    and public.is_penulis_aktif()
    and (storage.foldername(name))[1] = 'penulis'
    and (storage.foldername(name))[2] = public.current_penulis_id()::text
  );

-- ---------------------------------------------------------------------------
-- 7. Akun penulis lama
--    Password SHA-256 lama tidak bisa dipindahkan ke Supabase Auth. Tandai
--    nonaktif agar jelas bahwa mereka perlu daftar ulang.
-- ---------------------------------------------------------------------------

update public.penulis
set status = 'nonaktif'
where auth_id is null
  and status = 'aktif';

-- ---------------------------------------------------------------------------
-- 8. Segarkan cache PostgREST
-- ---------------------------------------------------------------------------

notify pgrst, 'reload schema';
