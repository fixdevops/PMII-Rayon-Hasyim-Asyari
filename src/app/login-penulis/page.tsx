'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { getPenulisProfile, loginErrorMessage } from '@/lib/auth'

export default function PenulisLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const errorParam = params.get('error')

    if (errorParam === 'pending') {
      setError('Akun belum disetujui admin.')
    } else if (errorParam === 'nonaktif') {
      setError('Akun dinonaktifkan.')
    } else if (errorParam === 'not_penulis') {
      setError('Akun ini bukan akun penulis.')
    }

    async function init() {
      if (params.get('confirmed')) {
        const profile = await getPenulisProfile()
        if (profile?.status === 'aktif') {
          router.replace('/penulis')
          return
        }
        if (profile) {
          await supabase.auth.signOut()
          setSuccess('Email berhasil dikonfirmasi. Akun menunggu persetujuan admin.')
          return
        }
        setSuccess('Email berhasil dikonfirmasi. Silakan masuk.')
        return
      }

      // Kalau sesi penulis aktif masih ada, langsung masuk dashboard.
      const profile = await getPenulisProfile()
      if (profile?.status === 'aktif') {
        router.replace('/penulis')
      }
    }

    init()
  }, [router])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (authError) {
      setLoading(false)
      setError(loginErrorMessage(authError.message))
      return
    }

    const profile = await getPenulisProfile()
    setLoading(false)

    if (!profile) {
      await supabase.auth.signOut()
      setError('Akun ini bukan akun penulis.')
      return
    }

    if (profile.status === 'pending') {
      await supabase.auth.signOut()
      setError('Akun belum disetujui admin.')
      return
    }

    if (profile.status === 'nonaktif') {
      await supabase.auth.signOut()
      setError('Akun dinonaktifkan.')
      return
    }

    router.push('/penulis')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Image
              src="/logorayon.png"
              alt="Logo PMII Rayon"
              width={80}
              height={80}
              className="object-contain"
            />
          </div>
          <h1 className="text-[#1a1a1a] text-2xl font-bold">Penulis Berita</h1>
          <p className="text-[#6b6b6b] text-sm mt-1">PMII Rayon Hasyim Asy&apos;ari</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm p-8 border border-[#e5e5e5]">
          <h2 className="text-[#1a1a1a] font-bold text-xl mb-6 text-center">Masuk sebagai Penulis</h2>

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-[#1a1a1a] mb-1.5">
                Email
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#6b6b6b] text-[20px]">
                  mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="email@contoh.com"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 border border-[#e5e5e5] rounded-xl text-sm focus:outline-none focus:border-[#1a1a1a] focus:ring-2 focus:ring-[#1a1a1a]/10 transition"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-[#1a1a1a] mb-1.5">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#6b6b6b] text-[20px]">
                  lock
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-3 border border-[#e5e5e5] rounded-xl text-sm focus:outline-none focus:border-[#1a1a1a] focus:ring-2 focus:ring-[#1a1a1a]/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b6b6b] hover:text-[#1a1a1a] transition"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPass ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="flex items-start gap-2 bg-green-50 border border-green-200 text-green-700 text-sm rounded-xl px-4 py-3">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                {success}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1a1a1a] hover:bg-black text-white font-bold py-3 rounded-xl transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
                  Memverifikasi...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]">login</span>
                  Masuk
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-[#6b6b6b] mt-6">
            Belum punya akun?{' '}
            <Link href="/daftar-penulis" className="font-semibold text-[#1a1a1a] hover:underline">
              Daftar jadi penulis
            </Link>
          </p>

          <p className="text-center text-xs text-[#6b6b6b] mt-3">
            Lupa password? Hubungi admin untuk reset.
          </p>
        </div>

        <p className="text-center text-[#6b6b6b]/60 text-xs mt-6">
          © 2026 PMII Rayon Hasyim Asy&apos;ari FST UNUGIRI
        </p>
      </div>
    </div>
  )
}
