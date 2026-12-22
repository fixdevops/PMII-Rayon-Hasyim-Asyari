'use client'

import Link from 'next/link'
import FadeInUp from '@/components/FadeInUp'

interface Activity {
  id: string
  judul: string
  slug?: string | null
  tanggal: string
  deskripsi?: string | null
  foto_url?: string | null
  lokasi?: string | null
  konten?: string | null
}

interface Props {
  activities: Activity[]
}

function readTime(konten?: string | null) {
  const words = (konten ?? '').replace(/(<([^>]+)>)/gi, '').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

function formatDate(t: string) {
  return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function NewsListClient({ activities }: Props) {
  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-[#6b6b6b] gap-2">
        <p className="text-sm">Belum ada news.</p>
      </div>
    )
  }

  const featured = activities[0]
  const topRow = activities.slice(1, 5)   // 4 artikel thumbnail di atas
  const listItems = activities.slice(5)   // sisanya jadi list bawah

  return (
    <div>
      {/* ── Bagian atas: hero besar + 4 thumbnail ── */}
      <div className="mb-8 pb-8 border-b border-[#e5e5e5]">

        {/* Hero artikel utama */}
        <FadeInUp>
          <Link href={`/news/${featured.slug ?? featured.id}`} className="group block mb-6">
            <article className="flex flex-col sm:flex-row gap-4">
              {/* Foto besar */}
              <div
                className="w-full sm:w-[340px] flex-shrink-0 rounded overflow-hidden bg-[#f2f2f2]"
                style={{ aspectRatio: '16/9' }}
              >
                {featured.foto_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={featured.foto_url}
                    alt={featured.judul}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <svg className="w-10 h-10 text-gray-300" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M21 15l-5-5-4 4-3-3-5 5V5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10zm0 2.828l-5-5-4 4-3-3-5 4.172V19a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-1.172z"/>
                    </svg>
                  </div>
                )}
              </div>

              {/* Teks */}
              <div className="flex-1 flex flex-col justify-center">
                <h2 className="text-[clamp(1.1rem,2.5vw,1.4rem)] font-bold text-[#1a1a1a] leading-snug mb-3 group-hover:text-[#0059bb] transition-colors line-clamp-3">
                  {featured.judul}
                </h2>
                {featured.deskripsi && (
                  <p className="text-[13px] text-[#6b6b6b] leading-relaxed line-clamp-2 mb-3">
                    {featured.deskripsi}
                  </p>
                )}
                <div className="flex items-center gap-2 text-[12px] text-[#6b6b6b]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logorayon.png" alt="Redaksi" className="w-5 h-5 rounded-full object-cover" />
                  <span className="text-[#1a1a1a] font-medium">Redaksi</span>
                  <span>·</span>
                  <span>{formatDate(featured.tanggal)}</span>
                  <span>·</span>
                  <span>{readTime(featured.konten)} menit baca</span>
                </div>
              </div>
            </article>
          </Link>
        </FadeInUp>

        {/* 4 artikel thumbnail kecil dalam satu baris */}
        {topRow.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-[#e5e5e5]">
            {topRow.map((item, i) => (
              <FadeInUp key={item.id} delay={i * 50}>
                <Link href={`/news/${item.slug ?? item.id}`} className="group flex flex-col gap-2">
                  <div className="w-full rounded overflow-hidden bg-[#f2f2f2]" style={{ aspectRatio: '4/3' }}>
                    {item.foto_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.foto_url}
                        alt={item.judul}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M21 15l-5-5-4 4-3-3-5 5V5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10zm0 2.828l-5-5-4 4-3-3-5 4.172V19a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-1.172z"/>
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className="text-[12px] font-semibold text-[#1a1a1a] leading-snug line-clamp-3 group-hover:text-[#0059bb] transition-colors">
                    {item.judul}
                  </p>
                  <p className="text-[11px] text-[#6b6b6b]">{formatDate(item.tanggal)}</p>
                </Link>
              </FadeInUp>
            ))}
          </div>
        )}
      </div>

      {/* ── Daftar berita (list) ── */}
      {listItems.map((act, i) => (
        <FadeInUp key={act.id} delay={i * 50}>
          <Link
            href={`/news/${act.slug ?? act.id}`}
            className="flex justify-between gap-4 py-4 border-b border-[#e5e5e5] hover:bg-[#f5f8ff] -mx-3 px-3 rounded-lg transition group"
          >
            {/* Kiri: teks */}
            <div className="flex-1 min-w-0">
              <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1a1a1a] leading-snug mb-1.5 line-clamp-2 group-hover:text-[#0059bb] transition-colors">
                {act.judul}
              </h3>
              {act.deskripsi && (
                <p className="hidden sm:block text-[#6b6b6b] text-[13px] leading-relaxed line-clamp-1 mb-2">
                  {act.deskripsi}
                </p>
              )}
              <div className="flex items-center gap-1.5 text-[11px] text-[#6b6b6b]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logorayon.png" alt="Redaksi" className="w-4 h-4 rounded-full object-cover" />
                <span className="text-[#1a1a1a] font-medium">Redaksi</span>
                <span>·</span>
                <span>{formatDate(act.tanggal)}</span>
              </div>
            </div>

            {/* Kanan: thumbnail */}
            <div
              className="flex-shrink-0 rounded overflow-hidden bg-[#f2f2f2]"
              style={{ width: 'clamp(80px, 18vw, 130px)', aspectRatio: '4/3' }}
            >
              {act.foto_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={act.foto_url}
                  alt={act.judul}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-gray-300" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M21 15l-5-5-4 4-3-3-5 5V5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10zm0 2.828l-5-5-4 4-3-3-5 4.172V19a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-1.172z"/>
                  </svg>
                </div>
              )}
            </div>
          </Link>
        </FadeInUp>
      ))}
    </div>
  )
}
