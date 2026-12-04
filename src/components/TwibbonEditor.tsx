'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Cropper from 'react-easy-crop'
import type { Area } from 'react-easy-crop'

type Accent = 'purple' | 'blue'

export interface TwibbonEditorProps {
  frameUrl: string
  /** Hanya dipakai untuk caption, tidak ditampilkan di gambar twibbon. */
  judul?: string
  instagramCaption?: string | null
  accent?: Accent
  badge?: string
  fileNamePrefix?: string
}

const THEMES = {
  purple: {
    main: '#6b46c1',
    dark: '#553c9a',
    soft: '#f4f0ff',
    ring: 'rgba(107,70,193,0.22)',
  },
  blue: {
    main: '#0059bb',
    dark: '#0047a0',
    soft: '#eef5ff',
    ring: 'rgba(0,89,187,0.22)',
  },
} satisfies Record<Accent, Record<string, string>>

const MAX_FILE_SIZE = 10 * 1024 * 1024
// Hasil mengikuti ukuran asli frame. Batas ini hanya pengaman agar canvas
// tidak terlalu besar di perangkat low-end.
const MAX_CANVAS_SIDE = 3840

function loadImage(src: string, cors = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    if (cors) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src}`))
    img.src = src
  })
}

function dataUrlToBlob(dataUrl: string) {
  const [meta, base64] = dataUrl.split(',')
  const mime = /:(.*?);/.exec(meta)?.[1] ?? 'image/jpeg'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

export default function TwibbonEditor({
  frameUrl,
  judul,
  instagramCaption,
  accent = 'purple',
  badge = 'Info Pendaftaran',
  fileNamePrefix = 'twibbon-pmii',
}: TwibbonEditorProps) {
  const theme = THEMES[accent]

  const [userPhoto, setUserPhoto] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
  const [frameSize, setFrameSize] = useState<{ width: number; height: number } | null>(null)
  const [frameError, setFrameError] = useState(false)

  const [result, setResult] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const frameAspect = frameSize ? frameSize.width / frameSize.height : 1

  // Ukuran hasil akhir mengikuti frame yang diupload admin.
  const outputSize = useMemo(() => {
    if (!frameSize) return null
    const scale = Math.min(
      1,
      MAX_CANVAS_SIDE / Math.max(frameSize.width, frameSize.height)
    )
    return {
      width: Math.max(1, Math.round(frameSize.width * scale)),
      height: Math.max(1, Math.round(frameSize.height * scale)),
    }
  }, [frameSize])

  const captionFinal = useMemo(() => {
    const kegiatan = judul?.trim()
      ? `kegiatan ${judul.trim()}`
      : `kegiatan PMII Rayon Hasyim Asy'ari FST UNUGIRI`
    const fallback = `Alhamdulillah, saya telah mengikuti ${kegiatan} 🤲\n\n#PMIIRayonHasyimAsyari #PMII #FSTUnugiri`
    // `{nama}` tetap didukung agar caption lama tidak menampilkan placeholder.
    return (instagramCaption?.trim() || fallback).replace(/\{nama\}/g, 'saya')
  }, [instagramCaption, judul])

  // Ambil ukuran asli frame supaya rasio canvas tidak dipaksa 1:1.
  useEffect(() => {
    let active = true
    setFrameSize(null)
    setFrameError(false)

    if (!frameUrl) {
      setFrameSize({ width: 1080, height: 1080 })
      setFrameError(true)
      return
    }

    loadImage(frameUrl)
      .then(img => {
        if (!active) return
        setFrameSize({
          width: img.naturalWidth || 1080,
          height: img.naturalHeight || 1080,
        })
      })
      .catch(() => {
        if (!active) return
        setFrameSize({ width: 1080, height: 1080 })
        setFrameError(true)
      })

    return () => {
      active = false
    }
  }, [frameUrl])

  useEffect(() => {
    if (!result) return
    const timer = window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [result])

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels)
  }, [])

  function openFilePicker() {
    fileInputRef.current?.click()
  }

  function processFile(file: File | null | undefined) {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('File yang dipilih harus berupa gambar (JPG, PNG, atau WebP).')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Ukuran foto terlalu besar. Maksimal 10 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setUserPhoto(reader.result as string)
      setCrop({ x: 0, y: 0 })
      setZoom(1)
      setCroppedAreaPixels(null)
      setResult(null)
      setError(null)
    }
    reader.onerror = () => setError('Gagal membaca file foto. Coba pilih foto lain.')
    reader.readAsDataURL(file)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    processFile(e.target.files?.[0])
    e.target.value = ''
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    processFile(e.dataTransfer.files?.[0])
  }

  function resetPosition() {
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setResult(null)
  }

  async function generateTwibbon() {
    if (!userPhoto) {
      setError('Upload foto kamu dulu ya.')
      return
    }

    if (!frameSize) {
      setError('Frame belum siap. Tunggu sebentar lalu coba lagi.')
      return
    }

    if (!croppedAreaPixels) {
      setError('Posisi foto belum siap. Coba geser atau zoom foto sedikit, lalu coba lagi.')
      return
    }

    setIsProcessing(true)
    setError(null)

    try {
      const naturalWidth = frameSize?.width ?? 1080
      const naturalHeight = frameSize?.height ?? 1080
      // Pakai ukuran frame apa adanya; hanya diperkecil kalau melewati batas aman.
      const scale = Math.min(1, MAX_CANVAS_SIDE / Math.max(naturalWidth, naturalHeight))
      const outputWidth = Math.max(1, Math.round(naturalWidth * scale))
      const outputHeight = Math.max(1, Math.round(naturalHeight * scale))

      const canvas = document.createElement('canvas')
      canvas.width = outputWidth
      canvas.height = outputHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas tidak tersedia')

      const [photoImg, frameImg] = await Promise.all([
        loadImage(userPhoto),
        loadImage(frameUrl, true),
      ])

      // 1. Foto user, sudah diposisikan & di-zoom lewat cropper.
      ctx.drawImage(
        photoImg,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        outputWidth,
        outputHeight
      )

      // 2. Frame twibbon di atas foto.
      ctx.drawImage(frameImg, 0, 0, outputWidth, outputHeight)

      setResult(canvas.toDataURL('image/jpeg', 0.95))
    } catch (err) {
      console.error(err)
      setError('Gagal membuat twibbon. Pastikan foto dan frame valid, lalu coba lagi.')
    } finally {
      setIsProcessing(false)
    }
  }

  function downloadResult() {
    if (!result) return
    const link = document.createElement('a')
    link.href = result
    link.download = `${fileNamePrefix || 'twibbon'}.jpg`
    document.body.appendChild(link)
    link.click()
    link.remove()
    // Caption ikut disalin agar siap di-paste saat upload ke Instagram.
    void copyCaption()
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(captionFinal)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 4000)
      return true
    } catch {
      setError('Caption tidak bisa disalin otomatis. Salin manual dari kotak caption di bawah.')
      return false
    }
  }

  function shareResult() {
    if (!result) return
    void copyCaption()

    try {
      const blob = dataUrlToBlob(result)
      const file = new File([blob], 'twibbon.jpg', { type: 'image/jpeg' })
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        navigator
          .share({ files: [file], title: 'Twibbon PMII', text: captionFinal })
          .catch(err => {
            if ((err as Error).name !== 'AbortError') downloadResult()
          })
        return
      }
    } catch {
      // Lanjut ke fallback download di bawah.
    }

    downloadResult()
  }

  async function shareToInstagram() {
    if (!result) return

    void copyCaption()

    const blob = dataUrlToBlob(result)
    const file = new File([blob], 'twibbon-pmii.jpg', { type: 'image/jpeg' })

    // Web Share API dengan file — satu-satunya cara dari browser yang bisa
    // membuka share sheet native. User pilih Instagram dari share sheet,
    // lalu di Instagram pilih Post (bukan Stories).
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: "Twibbon PMII Rayon Hasyim Asy'ari",
          text: captionFinal,
        })
        return
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
      }
    }

    // Fallback: download otomatis, user upload manual dari galeri
    downloadResult()
  }

  function resetAll() {
    setUserPhoto(null)
    setResult(null)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setError(null)
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-4 md:px-6">
      {/* Header */}
      <div className="text-center mb-7 md:mb-9">
        <div
          className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full mb-4"
          style={{ background: theme.soft, color: theme.main }}
        >
          <span className="material-symbols-outlined text-[16px]">photo_frame</span>
          {badge}
        </div>
        <p className="text-gray-500 text-sm max-w-lg mx-auto">
          Upload foto, lalu atur posisi dan ukurannya di belakang frame. Ukuran dan rasio hasil
          otomatis mengikuti frame dari admin.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 md:gap-6 items-start">
        {/* ── Preview ── */}
        <div className="bg-white rounded-2xl border border-[#e5e5e5] p-4 md:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#1a1a1a]">Pratinjau Twibbon</h2>
              <p className="text-[11px] text-gray-400 mt-0.5">
                {userPhoto
                  ? 'Geser foto untuk mengatur posisi · cubit/scroll untuk zoom'
                  : outputSize
                    ? `Frame aktif · ${outputSize.width} × ${outputSize.height} px`
                    : 'Frame aktif'}
              </p>
            </div>
            {userPhoto && (
              <button
                type="button"
                onClick={openFilePicker}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition"
              >
                <span className="material-symbols-outlined text-[15px]">refresh</span>
                Ganti Foto
              </button>
            )}
          </div>

          <div
            className="mx-auto w-full"
            style={{ maxWidth: frameAspect < 1 ? `${Math.max(58, frameAspect * 100)}%` : '100%' }}
          >
            <div
              className={`relative w-full overflow-hidden rounded-xl bg-[#0f0f0f] select-none transition ${
                isDragging ? 'ring-4' : ''
              }`}
              style={{
                aspectRatio: frameAspect,
                containerType: 'inline-size',
                ...(isDragging ? { boxShadow: `0 0 0 4px ${theme.ring}` } : {}),
              }}
              onDragOver={e => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              {userPhoto ? (
                <Cropper
                  image={userPhoto}
                  crop={crop}
                  zoom={zoom}
                  rotation={0}
                  aspect={frameAspect}
                  minZoom={1}
                  maxZoom={4}
                  showGrid={false}
                  objectFit="cover"
                  onCropChange={value => {
                    setCrop(value)
                    setResult(null)
                  }}
                  onZoomChange={value => {
                    setZoom(value)
                    setResult(null)
                  }}
                  onCropComplete={onCropComplete}
                  style={{
                    containerStyle: { position: 'absolute', inset: 0 },
                    mediaStyle: { maxWidth: 'none' },
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="absolute inset-0 z-0 flex flex-col items-center justify-center gap-2 text-center px-6 group"
                >
                  <span className="material-symbols-outlined text-[52px] text-white/70 group-hover:text-white transition">
                    add_photo_alternate
                  </span>
                  <span className="text-white font-bold text-sm">Klik atau tarik foto ke sini</span>
                  <span className="text-white/50 text-xs">Foto tampil di belakang frame · JPG, PNG, WebP · Maks 10 MB</span>
                </button>
              )}

              {/* Frame overlay — selalu di atas foto, pointer-events none */}
              {frameUrl && !frameError && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={frameUrl}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full object-fill"
                />
              )}

            </div>
          </div>

          {frameError && (
            <p className="text-[11px] text-orange-600 bg-orange-50 border border-orange-100 rounded-lg px-3 py-2">
              Frame twibbon belum bisa dimuat. Coba refresh halaman atau hubungi admin.
            </p>
          )}

          {userPhoto && (
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[18px] text-gray-400">zoom_in</span>
              <input
                type="range"
                min={1}
                max={4}
                step={0.01}
                value={zoom}
                onChange={e => {
                  setZoom(Number(e.target.value))
                  setResult(null)
                }}
                className="flex-1 h-1.5 cursor-pointer accent-[var(--twibbon-accent)]"
                style={{ '--twibbon-accent': theme.main } as React.CSSProperties}
              />
              <button
                type="button"
                onClick={resetPosition}
                className="text-[11px] font-semibold text-gray-500 hover:text-[#1a1a1a] transition whitespace-nowrap"
              >
                Reset posisi
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* ── Controls ── */}
        <div className="bg-white rounded-2xl border border-[#e5e5e5] p-4 md:p-5 space-y-5">
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: theme.soft, color: theme.main }}
            >
              <span className="material-symbols-outlined text-[17px]">tune</span>
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#1a1a1a]">Pengaturan</h2>
              <p className="text-[11px] text-gray-400">Sesuaikan twibbon kamu</p>
            </div>
          </div>

          {/* Upload */}
          <button
            type="button"
            onClick={openFilePicker}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition hover:opacity-90"
            style={{ background: theme.main }}
          >
            <span className="material-symbols-outlined text-[19px]">
              {userPhoto ? 'swap_horiz' : 'upload'}
            </span>
            {userPhoto ? 'Ganti Foto' : 'Upload Foto'}
          </button>

          {error && (
            <div className="flex gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">
              <span className="material-symbols-outlined text-[17px] flex-shrink-0">error</span>
              <p>{error}</p>
            </div>
          )}

          <button
            type="button"
            onClick={generateTwibbon}
            disabled={!userPhoto || !frameSize || frameError || isProcessing}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: theme.main }}
          >
            {isProcessing ? (
              <>
                <span className="material-symbols-outlined text-[19px] animate-spin">progress_activity</span>
                Memproses...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[19px]">auto_fix_high</span>
                Buat Twibbon
              </>
            )}
          </button>

          {!userPhoto && (
            <p className="text-[11px] text-gray-400 text-center -mt-2">
              Upload foto dulu untuk mengaktifkan tombol ini.
            </p>
          )}
          {userPhoto && frameError && (
            <p className="text-[11px] text-orange-600 text-center -mt-2">
              Tombol aktif setelah frame twibbon berhasil dimuat.
            </p>
          )}
        </div>
      </div>

      {/* ── Result ── */}
      {result && (
        <div ref={resultRef} className="mt-6 bg-white rounded-2xl border border-[#e5e5e5] p-4 md:p-5 scroll-mt-24">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-5 items-start">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#1a1a1a]">Hasil Twibbon</h2>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {outputSize
                      ? `${outputSize.width} × ${outputSize.height} px · siap diunduh`
                      : 'Siap diunduh dan dibagikan'}
                  </p>
                </div>
                <span
                  className="text-[10px] font-bold px-2 py-1 rounded-full"
                  style={{ background: theme.soft, color: theme.main }}
                >
                  HD
                </span>
              </div>
              <div
                className="relative w-full overflow-hidden rounded-xl bg-[#0f0f0f]"
                style={{ aspectRatio: frameAspect }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={result} alt="Hasil twibbon" className="h-full w-full object-contain" />
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={downloadResult}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white bg-[#1a1a1a] hover:bg-[#333] transition"
              >
                <span className="material-symbols-outlined text-[19px]">download</span>
                Download Twibbon
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={shareResult}
                  className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition hover:opacity-90"
                  style={{ background: theme.main }}
                >
                  <span className="material-symbols-outlined text-[18px]">share</span>
                  Bagikan
                </button>
                <button
                  type="button"
                  onClick={shareToInstagram}
                  className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition hover:opacity-90"
                  style={{
                    background:
                      'linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)',
                  }}
                >
                  <span className="material-symbols-outlined text-[18px]">photo_camera</span>
                  Post ke Instagram
                </button>
              </div>

              {copied && (
                <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-xs text-green-700 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[17px] flex-shrink-0">check_circle</span>
                  <p>Caption sudah tersalin otomatis — tinggal paste saat upload.</p>
                </div>
              )}

              {/* Panduan upload Instagram */}
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[15px]" style={{ color: '#dc2743' }}>
                    photo_camera
                  </span>
                  <p className="text-xs font-bold text-[#1a1a1a]">Cara post ke Instagram</p>
                </div>
                <div className="px-3.5 py-3 space-y-2">
                  <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">📱 HP Android / iPhone</p>
                  <ol className="text-[11px] text-gray-600 space-y-1.5 list-none pl-0">
                    <li className="flex gap-2">
                      <span className="font-bold text-[#dc2743] flex-shrink-0">1.</span>
                      Ketuk <strong>Post ke Instagram</strong> — muncul share sheet.
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#dc2743] flex-shrink-0">2.</span>
                      Pilih <strong>Instagram</strong> dari daftar app di share sheet.
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#dc2743] flex-shrink-0">3.</span>
                      Instagram terbuka — pilih <strong>Post</strong> <span className="text-gray-400">(bukan Stories)</span>.
                    </li>
                    <li className="flex gap-2">
                      <span className="font-bold text-[#dc2743] flex-shrink-0">4.</span>
                      Paste caption yang sudah tersalin, lalu bagikan.
                    </li>
                  </ol>
                  <div className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 text-[11px] text-amber-700 flex gap-1.5">
                    <span className="flex-shrink-0">⚠️</span>
                    <span>Kalau share sheet tidak muncul, foto otomatis diunduh — buka Instagram, ketuk <strong>+</strong> → <strong>Post</strong> → pilih foto dari galeri.</span>
                  </div>
                  <div className="border-t border-gray-100 pt-2">
                    <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">💻 Komputer</p>
                    <p className="text-[11px] text-gray-600">Download foto → kirim ke HP via WhatsApp/kabel → upload dari HP ke Instagram.</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-gray-50 border-b border-gray-200">
                  <p className="text-xs font-bold text-[#1a1a1a]">Caption Instagram</p>
                  <button
                    type="button"
                    onClick={copyCaption}
                    className="text-[11px] font-semibold flex items-center gap-1 hover:opacity-70 transition"
                    style={{ color: theme.main }}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {copied ? 'check' : 'content_copy'}
                    </span>
                    {copied ? 'Tersalin!' : 'Salin'}
                  </button>
                </div>
                <pre className="px-3.5 py-3 text-[11px] leading-relaxed text-gray-600 whitespace-pre-wrap font-sans max-h-44 overflow-y-auto">
                  {captionFinal}
                </pre>
              </div>

              <button
                type="button"
                onClick={resetAll}
                className="w-full py-2.5 rounded-xl text-xs font-semibold text-gray-500 border border-gray-200 hover:bg-gray-50 transition"
              >
                Buat Ulang dari Awal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
