'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'

interface Twibbon {
  id: string
  judul: string
  frame_url: string
  instagram_caption: string | null
  aktif: boolean
  created_at: string
}

const emptyForm = {
  judul: '',
  instagram_caption: '',
  aktif: true,
}

const MAX_FRAME_SIZE = 5 * 1024 * 1024

// Frame disimpan di bucket media yang sudah dipakai halaman admin lain
// (kegiatan) supaya upload bekerja dengan kunci anon tanpa policy tambahan.
const FRAME_BUCKET = 'kegiatan'
const FRAME_PREFIX = 'twibbon'

function storagePathFromUrl(url: string): string | null {
  const marker = `/object/public/${FRAME_BUCKET}/`
  const index = url.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(url.slice(index + marker.length).split('?')[0])
}

export default function AdminTwibbonPage() {
  const [list, setList] = useState<Twibbon[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState<string | null>(null)
  const [currentFrameUrl, setCurrentFrameUrl] = useState<string | null>(null)

  const [frameFile, setFrameFile] = useState<File | null>(null)
  const [framePreview, setFramePreview] = useState<string | null>(null)
  const [frameDims, setFrameDims] = useState<{ width: number; height: number } | null>(null)
  const [uploading, setUploading] = useState(false)
  const frameInputRef = useRef<HTMLInputElement>(null)

  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('twibbon')
      .select('*')
      .order('created_at', { ascending: false })
    setList(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // Bersihkan object URL preview saat frame diganti / modal ditutup.
  useEffect(() => {
    if (!framePreview?.startsWith('blob:')) return
    return () => URL.revokeObjectURL(framePreview)
  }, [framePreview])

  function openTambah() {
    setEditId(null)
    setForm(emptyForm)
    setCurrentFrameUrl(null)
    setFrameFile(null)
    setFramePreview(null)
    setFrameDims(null)
    setFormError(null)
    setShowModal(true)
  }

  function openEdit(t: Twibbon) {
    setEditId(t.id)
    setForm({
      judul: t.judul,
      instagram_caption: t.instagram_caption ?? '',
      aktif: t.aktif,
    })
    setCurrentFrameUrl(t.frame_url)
    setFrameFile(null)
    setFramePreview(t.frame_url)
    setFrameDims(null)
    setFormError(null)
    setShowModal(true)
  }

  function handleFrameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setFormError('File frame harus berupa gambar PNG atau WebP.')
      e.target.value = ''
      return
    }

    if (file.size > MAX_FRAME_SIZE) {
      setFormError('Ukuran frame terlalu besar. Maksimal 5 MB.')
      e.target.value = ''
      return
    }

    setFormError(null)
    setFrameDims(null)
    setFrameFile(file)
    setFramePreview(URL.createObjectURL(file))
  }

  function removeFrame() {
    setFrameFile(null)
    setFramePreview(null)
    setFrameDims(null)
    setCurrentFrameUrl(null)
    if (frameInputRef.current) frameInputRef.current.value = ''
  }

  async function uploadFrame(): Promise<string | null> {
    if (!frameFile) return currentFrameUrl || null
    setUploading(true)
    try {
      const ext = (frameFile.name.split('.').pop() || 'png').toLowerCase()
      const path = `${FRAME_PREFIX}/frame-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error } = await supabase.storage.from(FRAME_BUCKET).upload(path, frameFile, {
        upsert: false,
        contentType: frameFile.type || 'image/png',
      })
      if (error) throw error
      const { data } = supabase.storage.from(FRAME_BUCKET).getPublicUrl(path)
      return data.publicUrl
    } finally {
      setUploading(false)
    }
  }

  async function handleSave() {
    if (!form.judul.trim()) {
      setFormError('Judul twibbon wajib diisi.')
      return
    }

    if (!frameFile && !currentFrameUrl) {
      setFormError('Pilih frame twibbon terlebih dahulu.')
      return
    }

    setSaving(true)
    setFormError(null)

    let frame_url: string | null
    try {
      frame_url = await uploadFrame()
    } catch (err) {
      setSaving(false)
      console.error(err)
      const message = err instanceof Error ? err.message : ''
      setFormError(
        message
          ? `Gagal mengupload frame: ${message}`
          : 'Gagal mengupload frame. Periksa koneksi lalu coba lagi.',
      )
      return
    }

    if (!frame_url) {
      setSaving(false)
      setFormError('Gagal mengupload frame. Periksa koneksi lalu coba lagi.')
      return
    }

    // Pastikan hanya satu twibbon aktif.
    if (form.aktif) {
      const deactivate = supabase.from('twibbon').update({ aktif: false })
      await (editId ? deactivate.neq('id', editId) : deactivate.eq('aktif', true))
    }

    if (!editId) {
      const { error } = await supabase.from('twibbon').insert({
        judul: form.judul.trim(),
        frame_url,
        instagram_caption: form.instagram_caption || null,
        aktif: form.aktif,
      })

      setSaving(false)
      if (error) {
        console.error(error)
        setFormError('Gagal menyimpan twibbon. Coba lagi.')
        return
      }
    } else {
      const { error } = await supabase
        .from('twibbon')
        .update({
          judul: form.judul.trim(),
          frame_url,
          instagram_caption: form.instagram_caption || null,
          aktif: form.aktif,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editId)

      setSaving(false)
      if (error) {
        console.error(error)
        setFormError('Gagal menyimpan perubahan. Coba lagi.')
        return
      }

      // Bersihkan file frame lama kalau frame diganti.
      if (frameFile && currentFrameUrl && currentFrameUrl !== frame_url) {
        const oldPath = storagePathFromUrl(currentFrameUrl)
        if (oldPath) await supabase.storage.from(FRAME_BUCKET).remove([oldPath])
      }
    }

    setShowModal(false)
    setFrameFile(null)
    setFramePreview(null)
    setFrameDims(null)
    load()
  }

  async function handleDelete(id: string, frameUrl: string) {
    if (!confirm('Hapus twibbon ini?')) return
    setDeleting(id)
    const path = storagePathFromUrl(frameUrl)
    if (path) await supabase.storage.from(FRAME_BUCKET).remove([path])
    await supabase.from('twibbon').delete().eq('id', id)
    setDeleting(null)
    load()
  }

  async function toggleAktif(id: string, aktif: boolean) {
    if (!aktif) {
      // Hanya satu twibbon yang aktif agar halaman Info Pendaftaran konsisten.
      await supabase.from('twibbon').update({ aktif: false }).neq('id', id)
      await supabase.from('twibbon').update({ aktif: true }).eq('id', id)
    } else {
      await supabase.from('twibbon').update({ aktif: false }).eq('id', id)
    }
    load()
  }

  const isBusy = saving || uploading

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-[#0a1628]">Manajemen Twibbon</h2>
          <p className="text-sm text-gray-500 mt-0.5">Twibbon yang tampil di halaman Info Pendaftaran</p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/twibbon"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 border border-gray-200 text-gray-600 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 transition"
          >
            <span className="material-symbols-outlined text-[18px]">open_in_new</span>
            Lihat Info Pendaftaran
          </a>
          <button
            onClick={openTambah}
            className="flex items-center gap-2 bg-[#6b46c1] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-[#553c9a] transition"
          >
            <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
            Tambah Twibbon
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-40 text-gray-400">
          <span className="material-symbols-outlined text-[32px] animate-spin">progress_activity</span>
        </div>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-56 text-gray-400 gap-3 bg-white rounded-2xl border border-gray-100">
          <span className="material-symbols-outlined text-[48px]">photo_frame</span>
          <p className="text-sm">Belum ada twibbon. Tambahkan yang pertama!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map(t => (
            <div key={t.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Frame preview */}
              <div className="relative aspect-square bg-[repeating-conic-gradient(#f0f0f0_0%_25%,white_0%_50%)_0_0/16px_16px] overflow-hidden">
                {t.frame_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.frame_url} alt={t.judul} className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-400">
                    <span className="material-symbols-outlined text-[42px]">broken_image</span>
                    <p className="text-[11px] font-semibold">Frame belum diupload</p>
                  </div>
                )}
                {/* Status badge */}
                <div className={`absolute top-2 right-2 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  t.aktif ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'
                }`}>
                  {t.aktif ? 'Aktif' : 'Nonaktif'}
                </div>
              </div>

              <div className="p-4 space-y-3">
                <h3 className="font-bold text-[#0a1628] text-sm">{t.judul}</h3>
                {t.instagram_caption && (
                  <p className="text-xs text-gray-400 line-clamp-2 bg-gray-50 rounded-lg p-2 font-mono">
                    {t.instagram_caption}
                  </p>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => openEdit(t)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 border border-blue-200 text-blue-600 rounded-xl text-xs font-semibold hover:bg-blue-50 transition"
                  >
                    <span className="material-symbols-outlined text-[15px]">edit</span>Edit
                  </button>
                  <button
                    onClick={() => toggleAktif(t.id, t.aktif)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 border rounded-xl text-xs font-semibold transition ${
                      t.aktif
                        ? 'border-orange-200 text-orange-500 hover:bg-orange-50'
                        : 'border-green-200 text-green-600 hover:bg-green-50'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {t.aktif ? 'visibility_off' : 'visibility'}
                    </span>
                    {t.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button
                    onClick={() => handleDelete(t.id, t.frame_url)}
                    disabled={deleting === t.id}
                    className="flex items-center justify-center py-2 px-3 border border-red-200 text-red-500 rounded-xl text-xs font-semibold hover:bg-red-50 transition disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {deleting === t.id ? 'progress_activity' : 'delete'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="font-bold text-[#0a1628]">
                {editId ? 'Edit Twibbon' : 'Tambah Twibbon'}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 transition">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6 space-y-5">

              {/* Upload frame */}
              <div>
                <label className="block text-sm font-semibold text-[#0a1628] mb-1.5">
                  Frame Twibbon
                  <span className="ml-2 text-xs font-normal text-gray-400">PNG transparan</span>
                </label>
                {framePreview ? (
                  <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-[repeating-conic-gradient(#f0f0f0_0%_25%,white_0%_50%)_0_0/16px_16px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={framePreview}
                      alt="preview"
                      className="w-full max-h-56 object-contain"
                      onLoad={e =>
                        setFrameDims({
                          width: e.currentTarget.naturalWidth,
                          height: e.currentTarget.naturalHeight,
                        })
                      }
                    />
                    {frameDims && (
                      <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                        {frameDims.width} × {frameDims.height} px
                      </span>
                    )}
                    <button onClick={removeFrame}
                      className="absolute top-2 right-2 w-8 h-8 bg-black/60 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition">
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                    <label htmlFor="frame-upload"
                      className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-black/60 hover:bg-[#6b46c1] text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition">
                      <span className="material-symbols-outlined text-[14px]">upload</span>Ganti
                    </label>
                  </div>
                ) : (
                  <label htmlFor="frame-upload"
                    className="flex flex-col items-center justify-center gap-3 w-full h-40 border-2 border-dashed border-purple-200 rounded-xl cursor-pointer hover:border-purple-400 hover:bg-purple-50 transition">
                    <span className="material-symbols-outlined text-[36px] text-purple-300">photo_frame</span>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-purple-500">Upload frame PNG</p>
                      <p className="text-xs text-gray-400 mt-0.5">PNG transparan · ukuran & rasio mengikuti file</p>
                    </div>
                  </label>
                )}
                <input
                  ref={frameInputRef}
                  id="frame-upload"
                  type="file"
                  accept="image/png,image/webp"
                  onChange={handleFrameChange}
                  className="hidden"
                />
                <p className="text-[11px] text-gray-400 mt-1.5">
                  Hasil twibbon user akan otomatis memakai ukuran dan rasio frame ini.
                </p>
              </div>

              {/* Judul */}
              <div>
                <label className="block text-sm font-semibold text-[#0a1628] mb-1.5">
                  Judul Twibbon <span className="text-red-500">*</span>
                </label>
                <input
                  value={form.judul}
                  onChange={e => setForm({ ...form, judul: e.target.value })}
                  placeholder="Contoh: MAPABA PMII 2026"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#6b46c1] focus:ring-2 focus:ring-[#6b46c1]/20"
                />
              </div>

              {/* Caption Instagram */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-semibold text-[#0a1628]">
                    Caption Instagram
                  </label>
                  <span className="text-xs text-gray-400">{form.instagram_caption.length} karakter</span>
                </div>
                <p className="text-xs text-gray-400 mb-2">
                  Caption ini akan otomatis tersalin saat user klik bagikan ke Instagram.
                  Gunakan <code className="bg-gray-100 px-1 rounded">{'{nama}'}</code> untuk menampilkan nama user.
                </p>
                <textarea
                  value={form.instagram_caption}
                  onChange={e => setForm({ ...form, instagram_caption: e.target.value })}
                  rows={6}
                  placeholder={`Contoh:\nAlhamdulillah, {nama} telah mengikuti MAPABA PMII Rayon Hasyim Asy'ari FST UNUGIRI 🤲\n\nSemoga menjadi kader yang berilmu, berakhlak, dan berdaya guna.\n\n#PMIIRayonHasyimAsyari #PMII #FSTUnugiri`}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#6b46c1] focus:ring-2 focus:ring-[#6b46c1]/20 resize-none font-mono"
                />
              </div>

              {/* Status aktif */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="text-sm font-semibold text-[#0a1628]">Tampilkan di halaman publik</p>
                  <p className="text-xs text-gray-400 mt-0.5">Jika nonaktif, twibbon tidak akan terlihat oleh user</p>
                </div>
                <button
                  onClick={() => setForm({ ...form, aktif: !form.aktif })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${form.aktif ? 'bg-[#6b46c1]' : 'bg-gray-300'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.aktif ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>

              {formError && (
                <div className="flex gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">
                  <span className="material-symbols-outlined text-[17px] flex-shrink-0">error</span>
                  <p>{formError}</p>
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 border-t border-gray-100">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold hover:bg-gray-50 transition"
              >
                Batal
              </button>
              <button
                onClick={handleSave}
                disabled={isBusy || !form.judul || (!framePreview)}
                className="flex-1 bg-[#6b46c1] text-white py-2.5 rounded-xl text-sm font-bold hover:bg-[#553c9a] transition disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isBusy && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
                {uploading ? 'Mengupload...' : saving ? 'Menyimpan...' : editId ? 'Simpan Perubahan' : 'Tambahkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
