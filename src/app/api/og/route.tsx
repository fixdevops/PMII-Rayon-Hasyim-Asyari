import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'

export const runtime = 'nodejs'

const ALLOWED_FOTO_HOSTS = [
  'ajlsffxxlvnzukevlcna.supabase.co',
  'lh3.googleusercontent.com',
]

function isSafeFotoUrl(url: string): boolean {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:') return false
    return ALLOWED_FOTO_HOSTS.some(
      (h) => u.hostname === h || u.hostname.endsWith('.' + h)
    )
  } catch {
    return false
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)

  let judul = searchParams.get('judul') ?? ''
  let deskripsi = searchParams.get('deskripsi') ?? ''
  let foto = ''

  const slug = searchParams.get('slug')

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
    const rawFoto = searchParams.get('foto') ?? ''
    foto = rawFoto && isSafeFotoUrl(rawFoto) ? rawFoto : ''
  }

  if (!judul) judul = "PMII Rayon Hasyim Asy'ari"

  const hasFoto = !!foto

  // Hitung ukuran font judul agar tidak overflow
  const judulFontSize = judul.length > 70 ? 32 : judul.length > 50 ? 38 : 46

  return new ImageResponse(
    hasFoto ? (
      /* ── Layout 2 kolom: foto kiri, teks kanan ── */
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'row',
          backgroundColor: '#0a1628',
          fontFamily: 'sans-serif',
          overflow: 'hidden',
        }}
      >
        {/* Kolom kiri — foto, lebar 52%, tinggi penuh, tanpa crop */}
        <div
          style={{
            width: '624px',
            height: '630px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#060f1e',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={foto}
            alt=""
            style={{
              width: '624px',
              height: '630px',
              objectFit: 'contain',   // ← contain: foto tampil penuh, tidak terpotong
              objectPosition: 'center',
            }}
          />
        </div>

        {/* Kolom kanan — teks */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '48px 44px',
            background: 'linear-gradient(160deg, #0d2048 0%, #0a1628 100%)',
          }}
        >
          {/* Atas: label site */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: '#fbbf24',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                fontWeight: 800,
                color: '#0a1628',
                flexShrink: 0,
              }}
            >
              R
            </div>
            <span
              style={{ color: '#94a3b8', fontSize: '15px', fontWeight: 600, letterSpacing: '0.3px' }}
            >
              hasyara. · PMII Rayon Hasyim Asy&apos;ari
            </span>
          </div>

          {/* Tengah: judul + deskripsi */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                color: '#ffffff',
                fontSize: `${judulFontSize}px`,
                fontWeight: 800,
                lineHeight: 1.25,
                letterSpacing: '-0.3px',
              }}
            >
              {judul.length > 90 ? judul.slice(0, 90) + '…' : judul}
            </div>

            {deskripsi ? (
              <div
                style={{
                  color: '#94a3b8',
                  fontSize: '18px',
                  lineHeight: 1.6,
                  fontStyle: 'italic',
                }}
              >
                {deskripsi.length > 100 ? deskripsi.slice(0, 100) + '…' : deskripsi}
              </div>
            ) : null}
          </div>

          {/* Bawah: domain */}
          <div style={{ color: '#475569', fontSize: '14px' }}>
            pmiirayonhasyimasyari.my.id
          </div>
        </div>
      </div>
    ) : (
      /* ── Layout tanpa foto: full background gradient ── */
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 80px',
          background: 'linear-gradient(135deg, #0a1628 0%, #0d3060 60%, #0a1628 100%)',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Atas: label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: '#fbbf24',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              fontWeight: 800,
              color: '#0a1628',
              flexShrink: 0,
            }}
          >
            R
          </div>
          <span style={{ color: '#94a3b8', fontSize: '20px', fontWeight: 600 }}>
            hasyara. · PMII Rayon Hasyim Asy&apos;ari
          </span>
        </div>

        {/* Tengah: judul + deskripsi */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div
            style={{
              color: '#ffffff',
              fontSize: `${judulFontSize + 4}px`,
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: '-0.5px',
              maxWidth: '1000px',
            }}
          >
            {judul.length > 90 ? judul.slice(0, 90) + '…' : judul}
          </div>

          {deskripsi ? (
            <div
              style={{
                color: '#94a3b8',
                fontSize: '24px',
                lineHeight: 1.6,
                maxWidth: '900px',
                fontStyle: 'italic',
              }}
            >
              {deskripsi.length > 130 ? deskripsi.slice(0, 130) + '…' : deskripsi}
            </div>
          ) : null}
        </div>

        {/* Bawah: domain */}
        <div style={{ color: '#475569', fontSize: '16px' }}>
          pmiirayonhasyimasyari.my.id
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  )
}
