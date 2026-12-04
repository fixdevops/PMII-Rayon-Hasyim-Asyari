'use client'

import TwibbonEditor from '@/components/TwibbonEditor'

interface Twibbon {
  id: string
  judul: string
  frame_url: string
  instagram_caption: string | null
}

export default function TwibbonClient({ twibbon }: { twibbon: Twibbon }) {
  return (
    <TwibbonEditor
      judul={twibbon.judul}
      frameUrl={twibbon.frame_url}
      instagramCaption={twibbon.instagram_caption}
      accent="purple"
      badge="Info Pendaftaran"
      fileNamePrefix="twibbon-pmii"
    />
  )
}
