'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

interface Activity {
  id: string
  judul: string
  slug?: string | null
  tanggal: string
  deskripsi?: string | null
  foto_url?: string | null
  lokasi?: string | null
  konten?: string | null
  penulis_nama?: string | null
}

interface Props {
  activities: Activity[]
}

function stripHtml(html?: string | null) {
  return (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

function readTime(konten?: string | null) {
  const words = stripHtml(konten).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

function formatDate(t: string) {
  return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function loadSet(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export default function NewsListClient({ activities }: Props) {
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [liked, setLiked] = useState<string[]>([])
  const [saved, setSaved] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2400)
  }, [])

  useEffect(() => {
    setLiked(loadSet('hasyara-liked'))
    setSaved(loadSet('hasyara-saved'))
  }, [])

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setQuery('')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function toggleIn(list: string[], setter: (v: string[]) => void, key: string, id: string) {
    const next = list.includes(id) ? list.filter(x => x !== id) : [...list, id]
    setter(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* ignore */ }
    return next.includes(id)
  }

  function toggleLike(id: string) {
    const on = toggleIn(liked, setLiked, 'hasyara-liked', id)
    showToast(on ? 'Tulisan disukai' : 'Suka dibatalkan')
  }

  function toggleSave(id: string) {
    const on = toggleIn(saved, setSaved, 'hasyara-saved', id)
    showToast(on ? 'Disimpan ke daftar baca' : 'Dihapus dari daftar baca')
  }

  async function sharePost(act: Activity) {
    const url = `${window.location.origin}/hasyara/${act.slug ?? act.id}`.replace('://www.', '://')
    try {
      if (navigator.share) {
        await navigator.share({ title: act.judul, url })
        return
      }
      await navigator.clipboard.writeText(url)
      showToast('Tautan tulisan disalin')
    } catch {
      showToast('Tautan: ' + url)
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return activities
    return activities.filter(a =>
      a.judul.toLowerCase().includes(q) ||
      (a.deskripsi ?? '').toLowerCase().includes(q) ||
      stripHtml(a.konten).toLowerCase().includes(q) ||
      (a.lokasi ?? '').toLowerCase().includes(q)
    )
  }, [activities, query])

  const PostActions = ({ act, compact = false }: { act: Activity; compact?: boolean }) => {
    const isLiked = liked.includes(act.id)
    const isSaved = saved.includes(act.id)
    return (
      <div className={`flex items-center gap-0.5 ${compact ? '' : 'ml-auto'}`}>
        <button
          type="button"
          title={isLiked ? 'Batal suka' : 'Suka'}
          onClick={() => toggleLike(act.id)}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
            isLiked ? 'text-[#0059bb]' : 'text-[#8a8a8a] hover:text-[#0059bb] hover:bg-[#f3f6fa]'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]" style={isLiked ? { fontVariationSettings: "'FILL' 1" } : undefined}>
            favorite
          </span>
        </button>
        <button
          type="button"
          title={isSaved ? 'Hapus dari tersimpan' : 'Simpan'}
          onClick={() => toggleSave(act.id)}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
            isSaved ? 'text-[#0059bb]' : 'text-[#8a8a8a] hover:text-[#0059bb] hover:bg-[#f3f6fa]'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]" style={isSaved ? { fontVariationSettings: "'FILL' 1" } : undefined}>
            {isSaved ? 'bookmark_added' : 'bookmark'}
          </span>
        </button>
        <button
          type="button"
          title="Bagikan"
          onClick={() => sharePost(act)}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#8a8a8a] hover:text-[#0059bb] hover:bg-[#f3f6fa] transition"
        >
          <span className="material-symbols-outlined text-[16px]">share</span>
        </button>
      </div>
    )
  }

  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-[#6b6b6b] gap-2">
        <p className="text-sm">Belum ada news.</p>
      </div>
    )
  }

  const featured = filtered[0]
  const rest = filtered.slice(1)

  return (
    <div className="text-[#1a1a1a]">
      {/* Pencarian cepat (tekan /) */}
      {searchOpen && (
        <div className="border-b border-[#e5e5e5] bg-white">
          <div className="flex items-center gap-2 py-2">
            <span className="material-symbols-outlined text-[18px] text-[#8a8a8a]">search</span>
            <input
              ref={searchRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Cari tulisan... (Esc untuk tutup)"
              className="flex-1 bg-transparent outline-none text-[13px] text-[#1a1a1a] placeholder:text-[#9a9a9a]"
            />
            <button
              type="button"
              aria-label="Tutup pencarian"
              onClick={() => { setSearchOpen(false); setQuery('') }}
              className="text-[#8a8a8a] hover:text-[#1a1a1a]"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>
      )}

      {featured && (
        <article className="group flex flex-col md:flex-row items-center gap-4 mb-6">
          <Link
            href={`/hasyara/${featured.slug ?? featured.id}`}
            className="block w-full md:w-[344px] flex-shrink-0 aspect-[344/192] rounded-[4px] overflow-hidden bg-[#f5f5f5]"
          >
            {featured.foto_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={featured.foto_url}
                alt={featured.judul}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#c8c8c8]">
                <span className="material-symbols-outlined text-[44px]">article</span>
              </div>
            )}
          </Link>

          <div className="flex-1 min-w-0">
            <Link href={`/hasyara/${featured.slug ?? featured.id}`} className="block">
              <h2 className="text-[22px] font-bold leading-[1.28] text-[#1a1a1a] hover:text-[#0059bb] transition-colors">
                {featured.judul}
              </h2>
              {(featured.deskripsi ?? '').trim() && (
                <p className="text-[15px] leading-[1.5] text-[#6b6b6b] mt-2 line-clamp-2">
                  {stripHtml(featured.deskripsi)}
                </p>
              )}
            </Link>
            <div className="flex items-center gap-2 mt-4 text-[12px] text-[#6b6b6b]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logorayon.png" alt="" className="w-5 h-5 rounded-full object-cover border border-[#e5e5e5]" />
              <span className="font-medium text-[#1a1a1a]">{featured.penulis_nama || 'Redaksi'}</span>
              <span>·</span>
              <span>{formatDate(featured.tanggal)}</span>
              <span>·</span>
              <span>{readTime(featured.konten)} menit baca</span>
              <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <PostActions act={featured} />
              </div>
            </div>
          </div>
        </article>
      )}

      <hr className="border-[#e5e5e5] mb-6" />

      {rest.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 pb-8">
          {rest.map(act => {
            const href = `/hasyara/${act.slug ?? act.id}`
            return (
              <article key={act.id} className="group min-w-0">
                <Link
                  href={href}
                  className="block relative aspect-[207/152] rounded-[4px] overflow-hidden bg-[#f5f5f5]"
                >
                  {act.foto_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={act.foto_url}
                      alt={act.judul}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#c8c8c8]">
                      <span className="material-symbols-outlined text-[32px]">article</span>
                    </div>
                  )}
                  <div className="absolute bottom-1.5 right-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity bg-white/95 rounded-full shadow-sm">
                    <PostActions act={act} compact />
                  </div>
                </Link>
                <Link href={href} className="block mt-2">
                  <h3 className="text-[13px] font-bold leading-[1.45] text-[#1a1a1a] hover:text-[#0059bb] transition-colors line-clamp-2">
                    {act.judul}
                  </h3>
                  <p className="text-[11px] text-[#6b6b6b] mt-1">{formatDate(act.tanggal)}</p>
                </Link>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="py-10 text-center text-[#6b6b6b] text-[13px]">
          {query ? 'Tidak ada tulisan lain yang cocok dengan pencarian.' : 'Belum ada tulisan lain.'}
        </div>
      )}

      <hr className="border-[#e5e5e5]" />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1a1a1a] text-white text-[13px] px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 max-w-[90vw]">
          <span className="material-symbols-outlined text-[16px] text-[#8dc2ff]">check_circle</span>
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  )
}
