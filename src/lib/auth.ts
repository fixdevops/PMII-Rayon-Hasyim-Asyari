import { supabase } from '@/lib/supabase'

export interface PenulisProfile {
  id: string
  nama: string
  username: string
  email: string | null
  status: 'pending' | 'aktif' | 'nonaktif'
}

export interface AdminProfile {
  id: string
  username: string
  email: string | null
}

/** Profil penulis milik sesi Supabase Auth yang sedang login. */
export async function getPenulisProfile(): Promise<PenulisProfile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('penulis')
    .select('id, nama, username, email, status')
    .eq('auth_id', user.id)
    .maybeSingle()

  return (data as PenulisProfile | null) ?? null
}

/** Profil admin milik sesi Supabase Auth yang sedang login. */
export async function getAdminProfile(): Promise<AdminProfile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('admin_users')
    .select('id, username, email')
    .eq('auth_id', user.id)
    .maybeSingle()

  return (data as AdminProfile | null) ?? null
}

export async function signOut() {
  await supabase.auth.signOut()
}

/** Pesan error login yang ramah untuk pengguna. */
export function loginErrorMessage(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Email atau password salah.'
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk Anda.'
  if (m.includes('too many requests')) return 'Terlalu banyak percobaan. Coba lagi beberapa saat.'
  return message
}
