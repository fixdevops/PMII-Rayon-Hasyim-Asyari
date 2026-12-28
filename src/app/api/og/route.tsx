import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'

export const runtime = 'nodejs'

// Fallback: render OG dari params langsung (judul, deskripsi, foto)
// Utama: render dari slug (lebih pendek URL-nya, aman untuk WA)

const ALLOWED_FOTO_HOSTS = ['ajlsffxxlvnzukevlcna.supabase.co', 'lh3.googleusercontent.com']

function isSafeFotoUrl(url: string): boolean {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:') return false
    return ALLOWED_FOTO_HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h))
  } catch { return false }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)

  let judul = searchParams.get('judul') ?? ''
  let deskripsi = searchParams.get('deskripsi') ?? ''
  let foto = ''

  const slug = searchParams.get('slug')

  // Mode slug: ambil data dari DB agar URL OG tetap pendek
  if (slug) {
    const { data } = await supabase
      .from('kegiatan')
      .select('judul, deskripsi, foto_url')
      .or(`slug.eq.${slug},id.eq.${slug}`)
      .maybeSingle()

    if (data) {
      judul = data.judul ?? judul
      deskripsi = data.deskripsi ?? deskripsi
      const rawFoto = data.foto_url ?? ''
      foto = rawFoto && isSafeFotoUrl(rawFoto) ? rawFoto : ''
    }
  } else {
    // Mode lama: baca dari query params (fallback)
    const rawFoto = searchParams.get('foto') ?? ''
    foto = rawFoto && isSafeFotoUrl(rawFoto) ? rawFoto : ''
  }

  if (!judul) judul = "PMII Rayon Hasyim Asy'ari"
  if (!deskripsi) deskripsi = 'Berita dan kegiatan terkini'

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          backgroundColor: '#0a1628',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Background foto artikel */}
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={foto}
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        ) : null}

        {/* Overlay gelap gradient bawah */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: foto
              ? 'linear-gradient(to bottom, rgba(10,22,40,0.2) 0%, rgba(10,22,40,0.55) 40%, rgba(10,22,40,0.92) 100%)'
              : 'linear-gradient(135deg, #0a1628 0%, #0d3060 100%)',
          }}
        />

        {/* Konten */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '48px 60px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* Logo + nama */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: '#fbbf24',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
                fontWeight: 700,
                color: '#0a1628',
              }}
            >
              R
            </div>
            <span style={{ color: '#e5e5e5', fontSize: '18px', fontWeight: 600 }}>
              PMII Rayon Hasyim Asy&apos;ari
            </span>
          </div>

          {/* Judul */}
          <div
            style={{
              color: '#ffffff',
              fontSize: judul.length > 60 ? '36px' : '44px',
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: '-0.5px',
              maxWidth: '1000px',
            }}
          >
            {judul.length > 80 ? judul.slice(0, 80) + '…' : judul}
          </div>

          {/* Deskripsi */}
          {deskripsi && (
            <div
              style={{
                color: '#d1d5db',
                fontSize: '22px',
                lineHeight: 1.5,
                maxWidth: '900px',
                fontStyle: 'italic',
              }}
            >
              {deskripsi.length > 120 ? deskripsi.slice(0, 120) + '…' : deskripsi}
            </div>
          )}

          {/* Domain */}
          <div style={{ color: '#9ca3af', fontSize: '16px', marginTop: '4px' }}>
            pmiirayonhasyimasyari.my.id
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  )
}
