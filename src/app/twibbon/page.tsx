import type { Metadata } from 'next'
import { supabase } from '@/lib/supabase'
import TwibbonClient from './TwibbonClient'
import Navbar from '@/components/Navbar'
import MobileNav from '@/components/MobileNav'
import MobileHeader from '@/components/MobileHeader'
import Footer from '@/components/Footer'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Info Pendaftaran | PMII Rayon Hasyim Asy'ari",
  description:
    "Informasi pendaftaran dan twibbon resmi kegiatan PMII Rayon Hasyim Asy'ari FST UNUGIRI.",
}

interface Twibbon {
  id: string
  judul: string
  frame_url: string
  instagram_caption: string | null
}

async function getActiveTwibbon(): Promise<Twibbon | null> {
  const { data } = await supabase
    .from('twibbon')
    .select('id, judul, frame_url, instagram_caption')
    .eq('aktif', true)
    .not('frame_url', 'is', null)
    .neq('frame_url', '')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  return data
}

export default async function TwibbonPage() {
  const twibbon = await getActiveTwibbon()

  return (
    <div className="bg-[#f8f9fb] min-h-screen flex flex-col">
      <Navbar />
      <MobileNav />
      <MobileHeader crumbs={[{ label: 'Info Pendaftaran' }]} />

      <main className="flex-grow pt-20 md:pt-28 pb-16">
        {twibbon ? (
          <TwibbonClient twibbon={twibbon} />
        ) : (
          <div className="max-w-2xl mx-auto px-6 text-center py-20">
            <span className="material-symbols-outlined text-[80px] text-gray-300 mb-4 block">
              photo_frame
            </span>
            <h1 className="text-2xl font-bold text-[#1a1a1a] mb-3">
              Twibbon Info Pendaftaran Belum Tersedia
            </h1>
            <p className="text-gray-500">
              Admin belum mengunggah twibbon untuk info pendaftaran. Silakan cek kembali nanti.
            </p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
