# Security Setup — Supabase Auth + RLS

Dokumen ini adalah lanjutan dari `004_supabase_auth_rls.sql`. Jalankan berurutan.
Jangan deploy kode baru sebelum langkah 1–3 selesai, karena login lama sudah
dihapus.

## 1. Jalankan migration

**Urutan wajib:** jalankan `004_supabase_auth_rls.sql` dulu, kemudian `005_rls_fixes.sql`.

1. Buka Supabase Dashboard → **SQL Editor** → **New query**.
2. Copy seluruh isi `migrations/004_supabase_auth_rls.sql`.
3. Klik **Run**. Pastikan tidak ada error.
4. Ulangi langkah 1–3 untuk `migrations/005_rls_fixes.sql`.
5. Cek cepat:
   ```sql
   select tablename, policyname from pg_policies
   where schemaname = 'public'
   order by tablename, policyname;
   ```

Tabel yang diharapkan punya policy (setelah 004 + 005):

| Tabel | Policy |
| --- | --- |
| `admin_users` | `admin_users_admin_all`, `admin_users_select_self` |
| `anggota` | `anggota_admin_all`, `anggota_public_read` |
| `apresiasi` | `apresiasi_admin_all`, `apresiasi_public_insert`, `apresiasi_public_read` |
| `galeri` | `galeri_admin_all`, `galeri_public_read` |
| `galeri_foto` | `galeri_foto_admin_all`, `galeri_foto_public_read` |
| `kegiatan` | `kegiatan_admin_all`, `kegiatan_penulis_all`, `kegiatan_public_read` |
| `komentar` | `komentar_admin_all`, `komentar_public_insert`, `komentar_public_read` |
| `kursus` | `kursus_admin_all`, `kursus_public_read` |
| `penulis` | `penulis_admin_all`, `penulis_select_self` |
| `profil_firzan` | `profil_firzan_admin_all`, `profil_firzan_public_read` |
| `twibbon` | `twibbon_admin_all`, `twibbon_public_read` |

## 2. Buat akun admin di Supabase Auth

Login admin sekarang memakai **email + password Supabase Auth**, bukan lagi
username/password di tabel `admin_users`.

1. Buka **Authentication → Users → Add user**.
2. Isi email admin (email yang benar-benar dipakai) dan password baru yang kuat.
3. Centang **Auto Confirm User**.
4. Klik **Create user**.

## 3. Hubungkan akun admin ke tabel `admin_users`

Ganti `admin@contoh.com` dengan email yang dipakai di langkah 2, lalu jalankan
di SQL Editor:

```sql
update public.admin_users
set email = 'admin@contoh.com',
    auth_id = (
      select id from auth.users
      where lower(email) = lower('admin@contoh.com')
      limit 1
    )
where username = 'admin';
```

Cek hasilnya:

```sql
select a.username, a.email, a.auth_id, u.email as auth_email
from public.admin_users a
left join auth.users u on u.id = a.auth_id;
```

`auth_id` dan `auth_email` harus terisi.

## 4. Login admin

1. Jalankan aplikasi (`npm run dev`).
2. Buka `/604b372a5fea5412409e90b8`.
3. Masuk dengan **email + password** dari langkah 2.

Kalau muncul “Akun ini belum terdaftar sebagai admin”, ulangi langkah 3.

## 5. Akun penulis

Password penulis lama (SHA-256 tanpa salt) **tidak bisa diimpor** ke Supabase
Auth. Semua penulis perlu mendaftar ulang:

1. Penulis membuka `/daftar-penulis`.
2. Isi nama, **username baru**, **email aktif**, dan password.
   Username lama masih dipakai baris akun lama, jadi pakai username baru dulu.
3. Konfirmasi email (kalau fitur konfirmasi email aktif).
4. Admin menyetujui akun di **Pengaturan → Manajemen Penulis**.

Akun lama ditandai `nonaktif` oleh migration. Berita yang sudah ada tetap aman.
Untuk memindahkan berita lama ke akun baru:

```sql
-- Lihat akun lama yang belum terhubung
select id, nama, username, email, auth_id from public.penulis where auth_id is null;

-- Pindahkan berita dari akun lama ke akun baru (ganti dua id di bawah)
update public.kegiatan
set penulis_id = '<ID_PENULIS_BARU>',
    penulis_nama = '<NAMA_PENULIS_BARU>'
where penulis_id = '<ID_PENULIS_LAMA>';
```

Setelah semua berita dipindahkan, hapus akun lama lewat
**Pengaturan → Manajemen Penulis** (tombol Hapus) atau SQL:

```sql
delete from public.penulis where auth_id is null;
```

Kalau penulis ingin memakai username lamanya, hapus dulu akun lamanya (setelah
berita dipindahkan), baru daftar ulang. Kalau pendaftaran gagal karena email
lama masih menempel di akun lama, kosongkan dulu:

```sql
update public.penulis set email = null where auth_id is null;
```

## 6. Konfirmasi email pendaftaran & URL redirect

Pengaturan default Supabase: konfirmasi email **aktif**. Artinya setelah daftar,
penulis harus klik tautan di email sebelum bisa login. Ini lebih aman.

Atur juga URL di **Authentication → URL Configuration**:

- **Site URL**: alamat website produksi, misalnya
  `https://pmii-rayon-hasyim-asyari.vercel.app`
- **Redirect URLs**: tambahkan
  - `http://localhost:3000/**`
  - `https://domain-produksi-anda/**`

Tanpa ini, tautan konfirmasi bisa diarahkan ke halaman yang salah.

Kalau email konfirmasi tidak sampai (batas kirim email Supabase gratis), admin
bisa mematikan sementara di:

**Authentication → Providers → Email → Confirm email (OFF)**

Setelah itu pendaftaran langsung aktif, tetapi tetap harus disetujui admin.
Jangan biarkan OFF dalam jangka panjang.

## 7. Verifikasi keamanan

Dari terminal, pakai anon key yang sama dengan website:

```powershell
$url = "https://<project>.supabase.co"
$key = "<ANON_KEY>"

# Harus gagal / kosong
curl.exe -s "$url/rest/v1/admin_users?select=*" -H "apikey: $key" -H "Authorization: Bearer $key"
curl.exe -s "$url/rest/v1/penulis?select=*" -H "apikey: $key" -H "Authorization: Bearer $key"

# Harus tetap bisa (konten publik)
curl.exe -s "$url/rest/v1/kegiatan?select=id,judul&limit=1" -H "apikey: $key" -H "Authorization: Bearer $key"
curl.exe -s "$url/rest/v1/twibbon?select=judul,aktif" -H "apikey: $key" -H "Authorization: Bearer $key"
```

Yang diharapkan:

| Aksi anon | Hasil |
| --- | --- |
| Baca `admin_users` | ditolak / `[]` |
| Baca `penulis` | ditolak / `[]` |
| Baca `twibbon`, `kegiatan`, `galeri`, `anggota` | boleh |
| Insert/update/delete `twibbon` | ditolak |
| Insert `komentar` / `aspirasi` | boleh (dengan validasi) |
| Upload/hapus file storage | ditolak |

## 8. Deploy

Urutan aman:

1. Jalankan migration + buat akun admin.
2. Baru deploy kode baru.
3. Tes login admin, daftar penulis, upload foto, twibbon, komentar.

Kalau langkah 1 belum selesai, **jangan deploy** kode ini karena halaman admin
dan penulis akan gagal login.
