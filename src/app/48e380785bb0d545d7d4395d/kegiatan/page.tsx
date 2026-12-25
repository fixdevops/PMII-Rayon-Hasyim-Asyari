'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { getAdminProfile } from '@/lib/auth'
import SubstackEditor, { type KegiatanData } from '@/components/SubstackEditor'

interface Kegiatan extends KegiatanData {
  kategori: string | null
  penulis_nama?: string | null
}

export default function AdminKegiatanPage() {
  const [list, setList] = useState<Kegiatan[]>([])
  const [loading, setLoading] = useState(true)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<KegiatanData | null>(null)
  const [authorName, setAuthorName] = useState('Admin')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('kegiatan').select('*').order('tanggal', { ascending: false })
    setList(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { getAdminProfile().then(p => { if (p?.username) setAuthorName(p.username) }) }, [])

  function openTambah() {
    setEditing(null)
    setEditorOpen(true)
  }

  function openEdit(k: Kegiatan) {
    setEditing(k)
    setEditorOpen(true)
  }

  async function handleDelete(id: string, fotoUrl: string | null) {
    if (!confirm('Hapus kegiatan ini?')) return
    if (fotoUrl) {
      const path = fotoUrl.split('/kegiatan/')[1]?.split('?')[0]
      if (path) await supabase.storage.from('kegiatan').remove([path])
    }
    await supabase.from('kegiatan').delete().eq('id', id)
    load()
  }

  const filtered = list.filter(k =>
    k.judul.toLowerCase().includes(search.toLowerCase()) ||
    (k.deskripsi ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (k.lokasi ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-[#0a1628]">Manajemen Kegiatan</h2>
          <p className="text-sm text-gray-500 mt-0.5">Kelola berita dan kegiatan rayon</p>
        </div>
        <button onClick={openTambah}
          className="flex items-center gap-2 bg-[#0059bb] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-[#0047a0] transition">
          <span className="material-symbols-outlined text-[18px]">edit_note</span>
          Tulis Kegiatan
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-gray-400 text-[18px]">search</span>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Cari kegiatan..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0059bb] focus:ring-2 focus:ring-[#0059bb]/20" />
      </div>

      {/* Grid cards */}
      {loading ? (
        <div className="flex items-center justify-center h-40 text-gray-400">
          <span className="material-symbols-outlined text-[32px] animate-spin">progress_activity</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-gray-400 gap-2 bg-white rounded-2xl border border-gray-100">
          <span className="material-symbols-outlined text-[40px]">event_busy</span>
          <p className="text-sm">Belum ada kegiatan</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(k => (
            <div key={k.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition">
              <div className="aspect-video bg-gray-50 overflow-hidden relative">
                {k.foto_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={k.foto_url} alt={k.judul} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-gray-200 text-[48px]">image</span>
                  </div>
                )}
                {k.kategori && (
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/90 text-[11px] font-semibold capitalize text-[#0a1628] shadow-sm">
                    {k.kategori}
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">calendar_today</span>
                    {new Date(k.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <h3 className="font-bold text-[#0a1628] text-sm mb-1 line-clamp-1">{k.judul}</h3>
                {k.deskripsi && <p className="text-xs text-gray-500 line-clamp-2 mb-3">{k.deskripsi}</p>}
                {k.lokasi && (
                  <p className="text-xs text-gray-400 flex items-center gap-1 mb-3">
                    <span className="material-symbols-outlined text-[13px]">location_on</span>
                    {k.lokasi}
                  </p>
                )}
                <div className="flex gap-2">
                  <button onClick={() => openEdit(k)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 border border-blue-200 text-blue-600 rounded-xl text-xs font-semibold hover:bg-blue-50 transition">
                    <span className="material-symbols-outlined text-[15px]">edit</span>Edit
                  </button>
                  <a href={`/hasyara/${k.slug ?? k.id}`} target="_blank" rel="noopener noreferrer"
                    title="Lihat di website"
                    className="flex items-center justify-center gap-1 py-2 px-3 border border-gray-200 text-gray-500 rounded-xl text-xs font-semibold hover:bg-gray-50 transition">
                    <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                  </a>
                  <button onClick={() => handleDelete(k.id, k.foto_url)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 border border-red-200 text-red-500 rounded-xl text-xs font-semibold hover:bg-red-50 transition">
                    <span className="material-symbols-outlined text-[15px]">delete</span>Hapus
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor ala Substack */}
      {editorOpen && (
        <SubstackEditor
          initial={editing}
          authorName={authorName}
          onClose={() => setEditorOpen(false)}
          onSaved={() => {
            setEditorOpen(false)
            load()
          }}
        />
      )}
    </div>
  )
}
