-- Tabel twibbon untuk halaman Info Pendaftaran.
--
-- Catatan storage:
-- Frame twibbon disimpan di bucket media `kegiatan` (folder `twibbon/`),
-- bucket yang sama dengan foto berita. Bucket ini sudah bisa diupload oleh
-- admin memakai kunci anon, jadi tidak perlu bucket/policy tambahan.

CREATE TABLE IF NOT EXISTS twibbon (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  judul TEXT NOT NULL,
  frame_url TEXT NOT NULL,
  instagram_caption TEXT,
  aktif BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Hanya satu twibbon yang boleh aktif pada satu waktu.
CREATE UNIQUE INDEX IF NOT EXISTS twibbon_single_active
  ON twibbon (aktif)
  WHERE aktif = true;

ALTER TABLE twibbon ENABLE ROW LEVEL SECURITY;

-- Aplikasi memakai login admin sendiri (bukan Supabase Auth), jadi akses
-- memakai kunci anon. Samakan dengan pola tabel lain di proyek ini.
DROP POLICY IF EXISTS "Public can view active twibbon" ON twibbon;
DROP POLICY IF EXISTS "Admin can manage twibbon" ON twibbon;
DROP POLICY IF EXISTS "allow_all_twibbon" ON twibbon;

CREATE POLICY "allow_all_twibbon" ON twibbon
  FOR ALL USING (true) WITH CHECK (true);
