'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Node, mergeAttributes } from '@tiptap/core'
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type NodeViewProps } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { supabase } from '@/lib/supabase'

export interface KegiatanData {
  id: string
  judul: string
  slug: string | null
  deskripsi: string | null
  konten: string | null
  tanggal: string
  lokasi: string | null
  foto_url: string | null
  kategori?: string | null
}

interface Props {
  initial?: KegiatanData | null
  authorName?: string
  onClose: () => void
  onSaved: () => void
}

const CTA_STYLE_CSS =
  'display:inline-block;background:#FF6719;color:#ffffff;font-weight:600;font-size:14px;line-height:1;padding:11px 22px;border-radius:999px;text-decoration:none;'

const CTA_STYLE: React.CSSProperties = {
  display: 'inline-block',
  background: '#FF6719',
  color: '#ffffff',
  fontWeight: 600,
  fontSize: 14,
  lineHeight: 1,
  padding: '11px 22px',
  borderRadius: 999,
  textDecoration: 'none',
}

const KATEGORI_OPTIONS = ['umum', 'kajian', 'pelatihan', 'aksi sosial', 'kaderisasi', 'keagamaan', 'rapat']

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function ctaAnchor(text: string, href = '#') {
  const safe = escapeHtml(text)
  const safeHref = escapeHtml(href || '#')
  return `<a data-cta-button="true" data-cta-text="${safe}" data-cta-href="${safeHref}" href="${safeHref}" style="${CTA_STYLE_CSS}" target="_blank" rel="noopener noreferrer">${safe}</a>`
}

function generateSlug(judul: string, id: string): string {
  const base = judul
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
    .replace(/-$/, '')
  return `${base}-${id.slice(0, 8)}`
}

function initials(name: string) {
  return (name || 'Admin')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('') || 'A'
}

/* -------------------------------------------------------------------------- */
/*  Custom node: tombol CTA ala Substack                                       */
/* -------------------------------------------------------------------------- */

function CtaButtonNodeView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(String(node.attrs.text ?? ''))
  const [href, setHref] = useState(String(node.attrs.href ?? ''))

  useEffect(() => {
    setText(String(node.attrs.text ?? ''))
    setHref(String(node.attrs.href ?? ''))
  }, [node.attrs.text, node.attrs.href])

  if (editing) {
    return (
      <NodeViewWrapper className="my-5" contentEditable={false}>
        <div className="rounded-2xl border border-[#ff6719]/40 bg-[#fff8f4] p-4 space-y-3 shadow-sm">
          <p className="text-xs font-bold text-[#202020]">Edit Tombol</p>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Teks tombol"
            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:border-[#ff6719]"
          />
          <input
            value={href}
            onChange={e => setHref(e.target.value)}
            placeholder="https://... (tautan opsional)"
            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:border-[#ff6719]"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                updateAttributes({ text: text.trim() || 'Baca Selengkapnya', href: href.trim() })
                setEditing(false)
              }}
              className="px-3 py-1.5 rounded-lg bg-[#ff6719] text-white text-xs font-bold hover:bg-[#e85d14]"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={deleteNode}
              className="ml-auto px-3 py-1.5 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-50"
            >
              Hapus
            </button>
          </div>
        </div>
      </NodeViewWrapper>
    )
  }

  return (
    <NodeViewWrapper className="my-5" contentEditable={false}>
      <div className={`group/cta inline-flex items-center gap-2 rounded-full ${selected ? 'ring-2 ring-[#ff6719]/60 ring-offset-2' : ''}`}>
        <a
          href={String(node.attrs.href || '#')}
          style={CTA_STYLE}
          target="_blank"
          rel="noopener noreferrer"
          onClick={e => e.preventDefault()}
          className="hover:brightness-95 transition"
        >
          {String(node.attrs.text || 'Baca Selengkapnya')}
        </a>
        <div className="flex items-center gap-1 opacity-0 group-hover/cta:opacity-100 transition">
          <button
            type="button"
            title="Edit tombol"
            onClick={() => setEditing(true)}
            className="w-7 h-7 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center text-gray-600 hover:text-[#ff6719]"
          >
            <span className="material-symbols-outlined text-[15px]">edit</span>
          </button>
          <button
            type="button"
            title="Hapus tombol"
            onClick={deleteNode}
            className="w-7 h-7 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center text-gray-500 hover:text-red-500"
          >
            <span className="material-symbols-outlined text-[15px]">close</span>
          </button>
        </div>
      </div>
    </NodeViewWrapper>
  )
}

const CtaButton = Node.create({
  name: 'ctaButton',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      text: {
        default: 'Baca Selengkapnya',
        parseHTML: el => el.getAttribute('data-cta-text') || el.textContent || 'Baca Selengkapnya',
        renderHTML: attrs => ({ 'data-cta-text': attrs.text }),
      },
      href: {
        default: '',
        parseHTML: el => el.getAttribute('data-cta-href') || el.getAttribute('href') || '',
        renderHTML: attrs => ({ 'data-cta-href': attrs.href || '', href: attrs.href || '#' }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'a[data-cta-button]', priority: 100 }]
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      'a',
      mergeAttributes(
        {
          'data-cta-button': 'true',
          class: 'substack-cta-button',
          style: CTA_STYLE_CSS,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        HTMLAttributes,
      ),
      String(node.attrs.text || 'Baca Selengkapnya'),
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(CtaButtonNodeView)
  },
})

/* -------------------------------------------------------------------------- */
/*  Template starter                                                           */
/* -------------------------------------------------------------------------- */

interface Template {
  id: string
  name: string
  desc: string
  judul?: string
  subtitle?: string
  html: string
}

const TEMPLATES: Template[] = [
  {
    id: 'blank',
    name: 'Halaman Kosong',
    desc: 'Mulai menulis dari nol',
    html: '<p></p>',
  },
  {
    id: 'laporan',
    name: 'Laporan Kegiatan',
    desc: 'Pendahuluan · Pelaksanaan · Dampak · Penutup',
    html: [
      '<h2>Pendahuluan</h2>',
      '<p>Tuliskan latar belakang dan tujuan penyelenggaraan kegiatan ini...</p>',
      '<h2>Pelaksanaan</h2>',
      '<p>Ceritakan rangkaian acara, peserta, dan suasana kegiatan...</p>',
      '<ul><li>Poin penting pertama</li><li>Poin penting kedua</li><li>Poin penting ketiga</li></ul>',
      '<h2>Hasil &amp; Dampak</h2>',
      '<blockquote>“Tuliskan kutipan atau pesan kesan dari peserta kegiatan.”</blockquote>',
      '<h2>Penutup</h2>',
      '<p>Sampaikan terima kasih dan harapan ke depan...</p>',
      ctaAnchor('Baca Galeri Kegiatan', ''),
    ].join(''),
  },
  {
    id: 'kajian',
    name: 'Kajian & Dakwah',
    desc: 'Dalil · Inti Pembahasan · Kesimpulan',
    html: [
      '<blockquote>“Tuliskan ayat, hadits, atau kutipan pembuka yang relevan.”</blockquote>',
      '<h2>Inti Kajian</h2>',
      '<p>Rangkum poin-poin utama yang disampaikan dalam kajian...</p>',
      '<h2>Pembahasan</h2>',
      '<p>Uraikan penjelasan lebih mendalam beserta contoh penerapannya...</p>',
      '<h2>Kesimpulan &amp; Amalan</h2>',
      '<ul><li>Amalan yang bisa diamalkan bersama</li><li>Undangan kajian berikutnya</li></ul>',
      ctaAnchor('Lihat Jadwal Kajian', ''),
    ].join(''),
  },
  {
    id: 'aksi',
    name: 'Aksi Sosial',
    desc: 'Latar · Aksi Nyata · Seruan Bersama',
    html: [
      '<h2>Latar Belakang</h2>',
      '<p>Jelaskan kondisi atau kebutuhan masyarakat yang melatarbelakangi aksi ini...</p>',
      '<h2>Aksi Nyata</h2>',
      '<p>Ceritakan bentuk kegiatan yang dilakukan dan siapa saja yang terlibat...</p>',
      '<h2>Dampak di Lapangan</h2>',
      '<ul><li>Hasil yang tercapai</li><li>Langkah lanjutan</li></ul>',
      '<h2>Seruan Bersama</h2>',
      '<p>Ajak pembaca untuk ikut berpartisipasi dalam kegiatan selanjutnya.</p>',
      ctaAnchor('Ikut Berpartisipasi', ''),
    ].join(''),
  },
]

/* -------------------------------------------------------------------------- */
/*  Small UI helpers                                                           */
/* -------------------------------------------------------------------------- */

function ToolBtn({
  title,
  onClick,
  active,
  disabled,
  children,
  className = '',
}: {
  title: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={e => e.preventDefault()}
      onClick={onClick}
      className={[
        'h-8 min-w-8 px-1.5 flex items-center justify-center gap-1 rounded-lg text-[13px] font-medium transition select-none',
        active ? 'bg-[#202020] text-white' : 'text-[#454545] hover:bg-[#eeeeee]',
        disabled ? 'opacity-30 cursor-not-allowed' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/*  Main editor                                                                */
/* -------------------------------------------------------------------------- */

export default function SubstackEditor({ initial, authorName = 'Admin', onClose, onSaved }: Props) {
  const draftKey = `admin-kegiatan-draft-${initial?.id ?? 'new'}`

  const [judul, setJudul] = useState(initial?.judul ?? '')
  const [subtitle, setSubtitle] = useState(initial?.deskripsi ?? '')
  const [tanggal, setTanggal] = useState(initial?.tanggal ?? new Date().toISOString().slice(0, 10))
  const [lokasi, setLokasi] = useState(initial?.lokasi ?? '')
  const [kategori, setKategori] = useState(initial?.kategori ?? 'umum')
  const [fotoUrl, setFotoUrl] = useState<string | null>(initial?.foto_url ?? null)
  const [konten, setKonten] = useState(initial?.konten ?? '')

  const [showEmailBar, setShowEmailBar] = useState(false)
  const [emailHeader, setEmailHeader] = useState('')
  const [emailFooter, setEmailFooter] = useState('')

  const [previewMode, setPreviewMode] = useState(false)
  const [drawer, setDrawer] = useState<'publish' | 'settings' | null>(null)
  const [openMenu, setOpenMenu] = useState<'template' | 'more' | 'insert' | null>(null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved')
  const [toast, setToast] = useState<string | null>(null)
  const [pendingDraft, setPendingDraft] = useState<{
    judul: string; subtitle: string; konten: string; tanggal: string; lokasi: string
    kategori: string; fotoUrl: string | null; showEmailBar: boolean
    emailHeader: string; emailFooter: string
  } | null>(null)

  const coverInputRef = useRef<HTMLInputElement>(null)
  const inlineInputRef = useRef<HTMLInputElement>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const draftReady = useRef(false)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3500)
  }, [])

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, HTMLAttributes: { class: 'text-[#0059bb] underline' } },
        underline: {},
        bulletList: { keepMarks: true },
        orderedList: { keepMarks: true },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Image.configure({
        inline: false,
        HTMLAttributes: { class: 'rounded-xl max-w-full my-5 h-auto' },
      }),
      Placeholder.configure({ placeholder: 'Start writing...' }),
      CtaButton,
    ],
    content: initial?.konten || '',
    onUpdate({ editor: ed }) {
      setKonten(ed.getHTML())
    },
    editorProps: {
      attributes: {
        class: 'substack-prose outline-none min-h-[46vh] text-[17px] leading-[1.78] text-[#202020]',
      },
    },
  })

  /* --- Draft lokal (autosave ala Substack) --- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey)
      if (raw && !initial) {
        const parsed = JSON.parse(raw)
        if (parsed && (parsed.judul || parsed.konten || parsed.subtitle)) setPendingDraft(parsed)
      }
      if (raw) {
        const parsed = JSON.parse(raw)
        setShowEmailBar(!!parsed.showEmailBar)
        setEmailHeader(parsed.emailHeader ?? '')
        setEmailFooter(parsed.emailFooter ?? '')
      }
    } catch { /* abaikan draft rusak */ }
    draftReady.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey])

  useEffect(() => {
    if (!draftReady.current) return
    setSaveStatus('saving')
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({
          judul, subtitle, konten, tanggal, lokasi, kategori, fotoUrl,
          showEmailBar, emailHeader, emailFooter,
        }))
      } catch { /* storage penuh */ }
      setSaveStatus('saved')
    }, 650)
    return () => clearTimeout(t)
  }, [draftKey, judul, subtitle, konten, tanggal, lokasi, kategori, fotoUrl, showEmailBar, emailHeader, emailFooter])

  /* --- Tutup dropdown saat klik di luar --- */
  useEffect(() => {
    if (!openMenu) return
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-menu-root]')) setOpenMenu(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [openMenu])

  /* --- Upload gambar ke bucket kegiatan --- */
  const uploadImage = useCallback(async (file: File): Promise<string | null> => {
    setUploading(true)
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `admin/${initial?.id ?? 'draft'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error } = await supabase.storage.from('kegiatan').upload(path, file, {
      upsert: true,
      contentType: file.type,
    })
    setUploading(false)
    if (error) {
      showToast(`Gagal upload gambar: ${error.message}`)
      return null
    }
    const { data } = supabase.storage.from('kegiatan').getPublicUrl(path)
    return data.publicUrl
  }, [initial?.id, showToast])

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const url = await uploadImage(file)
    if (url) {
      setFotoUrl(url)
      showToast('Foto sampul berhasil diunggah')
    }
  }

  async function handleInlineImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const url = await uploadImage(file)
    if (url && editor) {
      editor.chain().focus().setImage({ src: url, alt: file.name }).run()
      showToast('Gambar ditambahkan ke tulisan')
    }
  }

  /* --- Aksi toolbar --- */
  function insertCta() {
    if (!editor) return
    editor.chain().focus().insertContent({ type: 'ctaButton', attrs: { text: 'Baca Selengkapnya', href: '' } }).run()
    setOpenMenu(null)
  }

  function setLink() {
    if (!editor) return
    const prev = editor.getAttributes('link').href ?? ''
    const url = window.prompt('URL tautan:', prev)
    if (url === null) return
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  function applyTemplate(tpl: Template) {
    if ((judul || subtitle || (editor && editor.getText().trim())) && !window.confirm(`Ganti isi saat ini dengan template "${tpl.name}"?`)) {
      return
    }
    if (tpl.judul !== undefined) setJudul(tpl.judul)
    if (tpl.subtitle !== undefined) setSubtitle(tpl.subtitle)
    editor?.commands.setContent(tpl.html, { emitUpdate: true })
    setKonten(tpl.html)
    setOpenMenu(null)
    showToast(`Template "${tpl.name}" diterapkan`)
  }

  function restoreDraft() {
    if (!pendingDraft) return
    setJudul(pendingDraft.judul)
    setSubtitle(pendingDraft.subtitle)
    setKonten(pendingDraft.konten)
    setTanggal(pendingDraft.tanggal || tanggal)
    setLokasi(pendingDraft.lokasi)
    setKategori(pendingDraft.kategori || 'umum')
    setFotoUrl(pendingDraft.fotoUrl)
    setShowEmailBar(!!pendingDraft.showEmailBar)
    setEmailHeader(pendingDraft.emailHeader ?? '')
    setEmailFooter(pendingDraft.emailFooter ?? '')
    editor?.commands.setContent(pendingDraft.konten || '<p></p>', { emitUpdate: false })
    setPendingDraft(null)
    showToast('Draf sebelumnya dipulihkan')
  }

  function discardDraft() {
    localStorage.removeItem(draftKey)
    setPendingDraft(null)
  }

  /* --- Simpan / publikasikan --- */
  async function handleSave() {
    if (!judul.trim()) {
      showToast('Judul wajib diisi sebelum melanjutkan.')
      setDrawer('publish')
      return
    }
    if (!tanggal) {
      showToast('Tanggal wajib diisi.')
      setDrawer('publish')
      return
    }
    setSaving(true)

    let targetId = initial?.id ?? null
    if (!targetId) {
      const { data: inserted, error } = await supabase.from('kegiatan').insert({
        judul: judul.trim(),
        deskripsi: subtitle.trim() || null,
        konten: konten || null,
        tanggal,
        lokasi: lokasi.trim() || null,
        kategori,
        foto_url: fotoUrl,
      }).select('id').single()

      if (error || !inserted) {
        showToast(`Gagal menyimpan: ${error?.message ?? 'unknown error'}`)
        setSaving(false)
        return
      }
      targetId = inserted.id
    }
    if (!targetId) { setSaving(false); return }

    const slug = generateSlug(judul.trim(), targetId)
    const { error: updateError } = await supabase.from('kegiatan').update({
      judul: judul.trim(),
      deskripsi: subtitle.trim() || null,
      konten: konten || null,
      tanggal,
      lokasi: lokasi.trim() || null,
      kategori,
      foto_url: fotoUrl,
      slug,
    }).eq('id', targetId)

    if (updateError) {
      showToast(`Gagal menyimpan: ${updateError.message}`)
      setSaving(false)
      return
    }

    localStorage.removeItem(draftKey)
    setSaving(false)
    showToast(initial ? 'Perubahan berhasil disimpan' : 'Kegiatan berhasil diterbitkan')
    onSaved()
  }

  async function handleDelete() {
    if (!initial) return
    if (!window.confirm(`Hapus kegiatan "${initial.judul}"?`)) return
    if (fotoUrl) {
      const path = fotoUrl.split('/kegiatan/')[1]?.split('?')[0]
      if (path) await supabase.storage.from('kegiatan').remove([path])
    }
    await supabase.from('kegiatan').delete().eq('id', initial.id)
    localStorage.removeItem(draftKey)
    showToast('Kegiatan dihapus')
    onSaved()
  }

  /* --- Ctrl+S untuk simpan cepat --- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
      }
      if (e.key === 'Escape') {
        if (drawer) setDrawer(null)
        else if (openMenu) setOpenMenu(null)
        else if (previewMode) setPreviewMode(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [judul, subtitle, konten, tanggal, lokasi, kategori, fotoUrl, initial, drawer, openMenu, previewMode])

  const wordCount = useMemo(() => {
    const plain = konten.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim()
    return plain ? plain.split(/\s+/).length : 0
  }, [konten])

  const formattedDate = useMemo(() => {
    if (!tanggal) return ''
    try {
      return new Date(tanggal).toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      })
    } catch { return tanggal }
  }, [tanggal])

  const proseClass =
    'prose prose-sm md:prose-base max-w-none ' +
    'prose-headings:text-[#001e40] prose-headings:font-bold prose-headings:mt-6 prose-headings:mb-3 ' +
    'prose-p:text-[#0f0f0f]/80 prose-p:leading-relaxed prose-p:mb-4 ' +
    'prose-a:text-[#0059bb] prose-a:no-underline hover:prose-a:underline ' +
    'prose-strong:text-[#001e40] ' +
    'prose-blockquote:border-l-4 prose-blockquote:border-[#0059bb] prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-[#3a4a5e] ' +
    'prose-ul:list-disc prose-ul:pl-5 prose-ol:list-decimal prose-ol:pl-5 ' +
    'prose-li:text-[#0f0f0f]/80 prose-li:mb-1'

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col text-[#202020]">
      {/* Input file tersembunyi */}
      <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCoverChange} className="hidden" />
      <input ref={inlineInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleInlineImageChange} className="hidden" />

      {/* ================= TOP BAR ================= */}
      <header className="h-14 flex-shrink-0 border-b border-[#eeeeee] px-4 sm:px-6 flex items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            title="Kembali ke daftar kegiatan"
            className="p-1.5 rounded-full hover:bg-[#eeeeee] text-[#454545] transition flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            <span className="hidden sm:inline text-xs font-medium">Kegiatan</span>
          </button>
          <span className="w-px h-5 bg-[#eeeeee]" />
          <span className="flex items-center gap-1.5 text-[13px] text-[#686868]">
            <span className={`material-symbols-outlined text-[16px] ${saveStatus === 'saving' ? 'animate-spin text-[#ff6719]' : 'text-[#22a06b]'}`}>
              {saveStatus === 'saving' ? 'progress_activity' : 'cloud_done'}
            </span>
            {saveStatus === 'saving' ? 'Saving...' : 'Saved'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode(v => !v)}
            className="flex items-center gap-1.5 bg-[#eeeeee] hover:bg-[#e2e2e2] text-[#202020] text-[13px] font-semibold px-4 py-2 rounded-full transition"
          >
            <span className="material-symbols-outlined text-[16px]">{previewMode ? 'edit' : 'visibility'}</span>
            {previewMode ? 'Edit' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={() => setDrawer('publish')}
            disabled={saving}
            className="flex items-center gap-1.5 bg-[#ff6719] hover:bg-[#e85d14] disabled:opacity-60 text-white text-[13px] font-bold px-4 py-2 rounded-full transition shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px] text-[#ffd43b]" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            {saving ? 'Menyimpan...' : 'Continue'}
          </button>
        </div>
      </header>

      {/* ================= TOOLBAR ================= */}
      {!previewMode && (
        <div className="border-b border-[#eeeeee] bg-white flex-shrink-0 px-3 py-1.5">
          <div className="max-w-[1120px] mx-auto flex flex-wrap items-center gap-0.5" data-menu-root>
            <ToolBtn title="Paragraf" onClick={() => editor?.chain().focus().setParagraph().run()} active={editor?.isActive('paragraph')}>
              <span className="font-bold text-[12px]">T</span>
            </ToolBtn>
            <ToolBtn title="Heading 2" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} active={editor?.isActive('heading', { level: 2 })}>
              <span className="font-bold text-[11px]">H2</span>
            </ToolBtn>
            <ToolBtn title="Heading 3" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} active={editor?.isActive('heading', { level: 3 })}>
              <span className="font-bold text-[10px]">H3</span>
            </ToolBtn>

            <span className="w-px h-5 bg-[#eeeeee] mx-1" />

            <ToolBtn title="Tebal (Ctrl+B)" onClick={() => editor?.chain().focus().toggleBold().run()} active={editor?.isActive('bold')}>
              <span className="material-symbols-outlined text-[17px]">format_bold</span>
            </ToolBtn>
            <ToolBtn title="Miring (Ctrl+I)" onClick={() => editor?.chain().focus().toggleItalic().run()} active={editor?.isActive('italic')}>
              <span className="material-symbols-outlined text-[17px]">format_italic</span>
            </ToolBtn>
            <ToolBtn title="Garis bawah (Ctrl+U)" onClick={() => editor?.chain().focus().toggleUnderline().run()} active={editor?.isActive('underline')}>
              <span className="material-symbols-outlined text-[17px]">format_underlined</span>
            </ToolBtn>
            <ToolBtn title="Coret" onClick={() => editor?.chain().focus().toggleStrike().run()} active={editor?.isActive('strike')}>
              <span className="material-symbols-outlined text-[17px]">strikethrough_s</span>
            </ToolBtn>
            <ToolBtn title="Sisipkan tautan" onClick={setLink} active={editor?.isActive('link')}>
              <span className="material-symbols-outlined text-[17px]">link</span>
            </ToolBtn>

            <span className="w-px h-5 bg-[#eeeeee] mx-1" />

            <ToolBtn title="Kutipan" onClick={() => editor?.chain().focus().toggleBlockquote().run()} active={editor?.isActive('blockquote')}>
              <span className="material-symbols-outlined text-[17px]">format_quote</span>
            </ToolBtn>
            <ToolBtn title="Daftar poin" onClick={() => editor?.chain().focus().toggleBulletList().run()} active={editor?.isActive('bulletList')}>
              <span className="material-symbols-outlined text-[17px]">format_list_bulleted</span>
            </ToolBtn>
            <ToolBtn title="Daftar angka" onClick={() => editor?.chain().focus().toggleOrderedList().run()} active={editor?.isActive('orderedList')}>
              <span className="material-symbols-outlined text-[17px]">format_list_numbered</span>
            </ToolBtn>
            <ToolBtn title="Kode" onClick={() => editor?.chain().focus().toggleCode().run()} active={editor?.isActive('code')}>
              <span className="material-symbols-outlined text-[17px]">code</span>
            </ToolBtn>
            <ToolBtn title="Pemisah garis" onClick={() => editor?.chain().focus().setHorizontalRule().run()}>
              <span className="material-symbols-outlined text-[17px]">horizontal_rule</span>
            </ToolBtn>

            <span className="w-px h-5 bg-[#eeeeee] mx-1" />

            <ToolBtn title="Rata kiri" onClick={() => editor?.chain().focus().setTextAlign('left').run()} active={editor?.isActive({ textAlign: 'left' })}>
              <span className="material-symbols-outlined text-[17px]">format_align_left</span>
            </ToolBtn>
            <ToolBtn title="Rata tengah" onClick={() => editor?.chain().focus().setTextAlign('center').run()} active={editor?.isActive({ textAlign: 'center' })}>
              <span className="material-symbols-outlined text-[17px]">format_align_center</span>
            </ToolBtn>
            <ToolBtn title="Rata kanan" onClick={() => editor?.chain().focus().setTextAlign('right').run()} active={editor?.isActive({ textAlign: 'right' })}>
              <span className="material-symbols-outlined text-[17px]">format_align_right</span>
            </ToolBtn>

            <span className="w-px h-5 bg-[#eeeeee] mx-1" />

            <ToolBtn title="Sisipkan gambar di dalam tulisan" onClick={() => inlineInputRef.current?.click()} disabled={uploading}>
              <span className="material-symbols-outlined text-[17px]">image</span>
            </ToolBtn>
            <ToolBtn title="Undo (Ctrl+Z)" onClick={() => editor?.chain().focus().undo().run()} disabled={!editor?.can().undo()}>
              <span className="material-symbols-outlined text-[17px]">undo</span>
            </ToolBtn>
            <ToolBtn title="Redo (Ctrl+Y)" onClick={() => editor?.chain().focus().redo().run()} disabled={!editor?.can().redo()}>
              <span className="material-symbols-outlined text-[17px]">redo</span>
            </ToolBtn>

            <div className="flex-1" />

            {/* Button */}
            <ToolBtn title="Sisipkan tombol ajakan (CTA)" onClick={insertCta}>
              <span className="material-symbols-outlined text-[16px]">smart_button</span>
              <span>Button</span>
            </ToolBtn>

            {/* Template */}
            <div className="relative">
              <ToolBtn
                title="Gunakan template tulisan"
                onClick={() => setOpenMenu(openMenu === 'template' ? null : 'template')}
                active={openMenu === 'template'}
              >
                <span className="material-symbols-outlined text-[16px]">dashboard_customize</span>
                <span>Template</span>
                <span className="material-symbols-outlined text-[14px]">expand_more</span>
              </ToolBtn>
              {openMenu === 'template' && (
                <div className="absolute right-0 top-full mt-1.5 w-72 bg-white rounded-2xl border border-[#e5e5e5] shadow-xl p-1.5 z-40">
                  <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-[#8a8a8a]">Pilih Template</p>
                  {TEMPLATES.map(tpl => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#f7f7f7] transition"
                    >
                      <p className="text-[13px] font-bold text-[#202020]">{tpl.name}</p>
                      <p className="text-[11px] text-[#7a7a7a] mt-0.5">{tpl.desc}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* More */}
            <div className="relative">
              <ToolBtn
                title="Opsi lainnya"
                onClick={() => setOpenMenu(openMenu === 'more' ? null : 'more')}
                active={openMenu === 'more'}
              >
                <span>More</span>
                <span className="material-symbols-outlined text-[14px]">expand_more</span>
              </ToolBtn>
              {openMenu === 'more' && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-2xl border border-[#e5e5e5] shadow-xl p-1.5 z-40">
                  <MenuRow icon="image" label="Foto sampul" onClick={() => { coverInputRef.current?.click(); setOpenMenu(null) }} />
                  <MenuRow icon="add_photo_alternate" label="Gambar dalam tulisan" onClick={() => { inlineInputRef.current?.click(); setOpenMenu(null) }} />
                  <MenuRow icon="smart_button" label="Tombol ajakan (CTA)" onClick={insertCta} />
                  <MenuRow icon="horizontal_rule" label="Pemisah garis" onClick={() => { editor?.chain().focus().setHorizontalRule().run(); setOpenMenu(null) }} />
                  <MenuRow icon="format_quote" label="Kutipan" onClick={() => { editor?.chain().focus().toggleBlockquote().run(); setOpenMenu(null) }} />
                  <span className="block h-px bg-[#eeeeee] my-1" />
                  <MenuRow
                    icon="mail"
                    label={showEmailBar ? 'Sembunyikan header/footer email' : 'Email header / footer'}
                    onClick={() => { setShowEmailBar(v => !v); setOpenMenu(null) }}
                  />
                  <MenuRow icon="settings" label="Pengaturan kegiatan" onClick={() => { setDrawer('settings'); setOpenMenu(null) }} />
                  <div className="px-3 py-2 text-[11px] text-[#8a8a8a] border-t border-[#eeeeee] mt-1">
                    {wordCount} kata · Ctrl+S untuk simpan
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= CANVAS ================= */}
      <div className="flex-1 overflow-y-auto">
        {previewMode ? (
          /* ---- Preview tampilan publik ---- */
          <div className="max-w-3xl mx-auto px-6 py-10">
            {showEmailBar && emailHeader && (
              <div className="mb-6 rounded-xl border border-[#eeeeee] bg-[#fafafa] px-5 py-3 text-xs text-[#6b6b6b]">
                <span className="font-bold uppercase tracking-wide text-[10px] text-[#8a8a8a] mr-2">Email header</span>
                {emailHeader}
              </div>
            )}
            <article>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-semibold capitalize border border-black/[0.06] bg-gray-100 text-gray-700">
                  {kategori}
                </span>
                <span className="flex items-center gap-1 text-[13px] text-[#0f0f0f]/40">
                  <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                  {formattedDate}
                </span>
                {lokasi && (
                  <span className="flex items-center gap-1 text-[13px] text-[#0f0f0f]/40">
                    <span className="material-symbols-outlined text-[14px]">location_on</span>
                    {lokasi}
                  </span>
                )}
              </div>

              <h1 className="text-[clamp(1.5rem,4vw,2.2rem)] font-bold text-[#001e40] leading-tight mb-6">
                {judul || 'Title'}
              </h1>

              {fotoUrl && (
                <div className="rounded-2xl overflow-hidden mb-8 border border-[#d0e4ff]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fotoUrl} alt={judul} className="w-full object-cover max-h-[480px]" />
                </div>
              )}

              {subtitle && (
                <p className="text-[16px] text-[#3a4a5e] leading-relaxed font-medium border-l-4 border-[#0059bb] pl-4 mb-8 italic">
                  {subtitle}
                </p>
              )}

              <div className={proseClass} dangerouslySetInnerHTML={{ __html: konten }} />
            </article>
            {showEmailBar && emailFooter && (
              <div className="mt-10 rounded-xl border border-[#eeeeee] bg-[#fafafa] px-5 py-3 text-xs text-[#6b6b6b]">
                <span className="font-bold uppercase tracking-wide text-[10px] text-[#8a8a8a] mr-2">Email footer</span>
                {emailFooter}
              </div>
            )}
          </div>
        ) : (
          /* ---- Editor ======================== */
          <div className="max-w-[720px] mx-auto px-6 py-8 pb-24">
            {pendingDraft && (
              <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#ffd8bf] bg-[#fff8f4] px-4 py-3 text-[13px]">
                <span className="material-symbols-outlined text-[18px] text-[#ff6719]">history</span>
                <span className="flex-1 text-[#454545]">Draf yang belum dipublikasikan ditemukan.</span>
                <button type="button" onClick={restoreDraft} className="px-3 py-1.5 rounded-lg bg-[#ff6719] text-white text-xs font-bold">Pulihkan</button>
                <button type="button" onClick={discardDraft} className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-xs font-semibold">Buang</button>
              </div>
            )}

            {/* Email header / footer */}
            <div className="mb-6">
              <button
                type="button"
                onClick={() => setShowEmailBar(v => !v)}
                className={`inline-flex items-center gap-1.5 text-[13px] transition ${showEmailBar ? 'text-[#ff6719] font-semibold' : 'text-[#686868] hover:text-[#202020]'}`}
              >
                <span className="material-symbols-outlined text-[17px]">mail_outline</span>
                Email header / footer
                <span className="material-symbols-outlined text-[14px]">{showEmailBar ? 'expand_less' : 'expand_more'}</span>
              </button>
              {showEmailBar && (
                <div className="mt-3 rounded-xl border border-[#eeeeee] bg-[#fafafa] p-4 space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-[#8a8a8a] mb-1">Header Email</label>
                    <input
                      value={emailHeader}
                      onChange={e => setEmailHeader(e.target.value)}
                      placeholder="Contoh: Assalamu'alaikum warahmatullahi wabarakatuh..."
                      className="w-full px-3 py-2 rounded-lg border border-[#e5e5e5] bg-white text-[13px] focus:outline-none focus:border-[#ff6719]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wide text-[#8a8a8a] mb-1">Footer Email</label>
                    <input
                      value={emailFooter}
                      onChange={e => setEmailFooter(e.target.value)}
                      placeholder="Contoh: PMII Rayon Hasyim Asy'ari — FST UNUGIRI"
                      className="w-full px-3 py-2 rounded-lg border border-[#e5e5e5] bg-white text-[13px] focus:outline-none focus:border-[#ff6719]"
                    />
                  </div>
                  <p className="text-[11px] text-[#8a8a8a]">Tampil pada pratinjau email saat tombol Preview ditekan.</p>
                </div>
              )}
            </div>

            {/* Title */}
            <input
              value={judul}
              onChange={e => setJudul(e.target.value)}
              placeholder="Title"
              className="w-full text-[clamp(2rem,4vw,2.75rem)] font-bold tracking-tight text-[#202020] placeholder:text-[#c4c4c4] bg-transparent border-none outline-none leading-tight mb-2"
            />

            {/* Subtitle */}
            <textarea
              value={subtitle}
              onChange={e => setSubtitle(e.target.value)}
              placeholder="Add a subtitle..."
              rows={1}
              className="w-full text-[18px] text-[#3a3a3a] placeholder:text-[#bdbdbd] bg-transparent border-none outline-none resize-none leading-relaxed mb-6 overflow-hidden"
              onInput={e => {
                const el = e.currentTarget
                el.style.height = 'auto'
                el.style.height = `${el.scrollHeight}px`
              }}
            />

            {/* Author row + insert "+" */}
            <div className="flex items-center gap-3 mb-6 relative" data-menu-root>
              <div className="w-9 h-9 rounded-full bg-[#202020] text-white flex items-center justify-center text-[12px] font-bold flex-shrink-0">
                {initial ? initials(initial.judul) : initials(authorName)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-[#202020] leading-tight uppercase tracking-wide">
                  {authorName || 'Admin'}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#8a8a8a] mt-0.5">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">calendar_today</span>
                    {formattedDate || 'Pilih tanggal'}
                  </span>
                  {lokasi && (
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px]">location_on</span>
                      {lokasi}
                    </span>
                  )}
                  <span className="capitalize">· {kategori}</span>
                </div>
              </div>
              <button
                type="button"
                title="Tambahkan elemen"
                onClick={() => setOpenMenu(openMenu === 'insert' ? null : 'insert')}
                className="w-8 h-8 rounded-full border border-[#e0e0e0] hover:bg-[#eeeeee] flex items-center justify-center text-[#454545] transition"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
              </button>
              {openMenu === 'insert' && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-2xl border border-[#e5e5e5] shadow-xl p-1.5 z-40">
                  <MenuRow icon="image" label="Foto sampul" onClick={() => { coverInputRef.current?.click(); setOpenMenu(null) }} />
                  <MenuRow icon="add_photo_alternate" label="Gambar dalam tulisan" onClick={() => { inlineInputRef.current?.click(); setOpenMenu(null) }} />
                  <MenuRow icon="smart_button" label="Tombol ajakan (CTA)" onClick={insertCta} />
                  <MenuRow icon="horizontal_rule" label="Pemisah garis" onClick={() => { editor?.chain().focus().setHorizontalRule().run(); setOpenMenu(null) }} />
                  <MenuRow icon="dashboard_customize" label="Pilih template" onClick={() => setOpenMenu('template')} />
                </div>
              )}
            </div>

            {/* Cover image */}
            {fotoUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-[#eeeeee] mb-8 group/cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fotoUrl} alt={judul || 'Foto sampul'} className="w-full max-h-[420px] object-cover" />
                <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover/cover:opacity-100 transition">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-full bg-black/65 text-white text-xs font-semibold hover:bg-[#ff6719] flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">upload</span>Ganti
                  </button>
                  <button
                    type="button"
                    onClick={() => setFotoUrl(null)}
                    className="px-3 py-1.5 rounded-full bg-black/65 text-white text-xs font-semibold hover:bg-red-600 flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">delete</span>Hapus
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploading}
                className="w-full mb-8 flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-[#dcdcdc] text-[13px] text-[#8a8a8a] hover:border-[#ff6719] hover:text-[#ff6719] transition"
              >
                <span className={`material-symbols-outlined text-[18px] ${uploading ? 'animate-spin' : ''}`}>
                  {uploading ? 'progress_activity' : 'add_photo_alternate'}
                </span>
                {uploading ? 'Mengunggah...' : 'Tambahkan foto sampul'}
              </button>
            )}

            {/* Body editor */}
            <div className="relative">
              {editor && (
                <BubbleMenu
                  editor={editor}
                  shouldShow={({ state }) => !state.selection.empty && editor.isEditable}
                  className="flex items-center gap-0.5 bg-[#202020] text-white rounded-xl shadow-lg px-1.5 py-1"
                >
                  <BubbleBtn title="Tebal" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
                    <span className="material-symbols-outlined text-[15px]">format_bold</span>
                  </BubbleBtn>
                  <BubbleBtn title="Miring" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
                    <span className="material-symbols-outlined text-[15px]">format_italic</span>
                  </BubbleBtn>
                  <BubbleBtn title="Garis bawah" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
                    <span className="material-symbols-outlined text-[15px]">format_underlined</span>
                  </BubbleBtn>
                  <BubbleBtn title="Tautan" active={editor.isActive('link')} onClick={setLink}>
                    <span className="material-symbols-outlined text-[15px]">link</span>
                  </BubbleBtn>
                  <BubbleBtn title="Kutipan" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
                    <span className="material-symbols-outlined text-[15px]">format_quote</span>
                  </BubbleBtn>
                </BubbleMenu>
              )}
              <EditorContent editor={editor} />
            </div>
          </div>
        )}
      </div>

      {/* ================= BOTTOM BAR ================= */}
      <footer className="h-14 flex-shrink-0 border-t border-[#eeeeee] px-4 sm:px-6 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Tambah gambar dalam tulisan"
            onClick={() => inlineInputRef.current?.click()}
            className="w-9 h-9 rounded-full bg-[#eeeeee] hover:bg-[#e2e2e2] flex items-center justify-center text-[#454545] transition"
          >
            <span className="material-symbols-outlined text-[19px]">add_photo_alternate</span>
          </button>
          <button
            type="button"
            title="Tambah tombol CTA"
            onClick={insertCta}
            className="w-9 h-9 rounded-full bg-[#eeeeee] hover:bg-[#e2e2e2] flex items-center justify-center text-[#454545] transition"
          >
            <span className="material-symbols-outlined text-[19px]">smart_button</span>
          </button>
          <span className="hidden sm:inline text-[12px] text-[#9a9a9a] ml-1">{wordCount} kata</span>
        </div>
        <button
          type="button"
          onClick={() => setDrawer('settings')}
          className="flex items-center gap-1.5 bg-[#eeeeee] hover:bg-[#e2e2e2] text-[#202020] text-[13px] font-semibold px-4 py-2 rounded-full transition"
        >
          <span className="material-symbols-outlined text-[17px]">settings</span>
          Settings
        </button>
      </footer>

      {/* ================= SETTINGS / PUBLISH DRAWER ================= */}
      {drawer && (
        <>
          <div className="fixed inset-0 bg-black/20 z-[55]" onClick={() => setDrawer(null)} />
          <aside className="fixed top-0 right-0 bottom-0 z-[60] w-full sm:w-[400px] bg-white border-l border-[#eeeeee] shadow-2xl flex flex-col">
            <div className="h-14 px-5 border-b border-[#eeeeee] flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="text-[15px] font-bold text-[#202020]">
                  {drawer === 'publish' ? 'Lanjutkan & Publikasikan' : 'Settings'}
                </h3>
                <p className="text-[11px] text-[#8a8a8a]">Detail kegiatan sebelum dipublikasikan</p>
              </div>
              <button type="button" onClick={() => setDrawer(null)} className="p-1.5 rounded-full hover:bg-[#eeeeee]">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Sampul */}
              <div>
                <label className="block text-xs font-bold text-[#202020] mb-2">Foto Sampul</label>
                {fotoUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-[#eeeeee]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fotoUrl} alt="Sampul" className="w-full h-36 object-cover" />
                    <button
                      type="button"
                      onClick={() => setFotoUrl(null)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-red-600"
                    >
                      <span className="material-symbols-outlined text-[15px]">close</span>
                    </button>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full mt-2 py-2.5 rounded-xl border border-dashed border-[#d5d5d5] text-xs font-semibold text-[#454545] hover:border-[#ff6719] hover:text-[#ff6719] transition"
                >
                  {uploading ? 'Mengunggah...' : fotoUrl ? 'Ganti Foto Sampul' : 'Upload Foto Sampul'}
                </button>
              </div>

              <Field label="Tanggal Kegiatan *">
                <input
                  type="date"
                  value={tanggal}
                  onChange={e => setTanggal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e5e5] text-sm focus:outline-none focus:border-[#ff6719]"
                />
              </Field>

              <Field label="Lokasi">
                <input
                  value={lokasi}
                  onChange={e => setLokasi(e.target.value)}
                  placeholder="Lokasi kegiatan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e5e5] text-sm focus:outline-none focus:border-[#ff6719]"
                />
              </Field>

              <Field label="Kategori">
                <select
                  value={kategori}
                  onChange={e => setKategori(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e5e5] text-sm capitalize bg-white focus:outline-none focus:border-[#ff6719]"
                >
                  {KATEGORI_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>

              <div className="rounded-xl bg-[#fafafa] border border-[#eeeeee] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#8a8a8a] mb-1">URL / Slug</p>
                <p className="text-[12px] text-[#454545] break-all">
                  /hasyara/{initial ? (initial.slug || generateSlug(judul || 'kegiatan', initial.id)) : generateSlug(judul || 'kegiatan', 'xxxxxxxx')}
                </p>
              </div>

              <div className="pt-2 border-t border-[#eeeeee]">
                <button
                  type="button"
                  onClick={() => setShowEmailBar(v => !v)}
                  className="flex items-center gap-2 text-[13px] font-semibold text-[#454545] hover:text-[#202020]"
                >
                  <span className="material-symbols-outlined text-[18px]">mail_outline</span>
                  Email header / footer
                  <span className="ml-auto text-[#ff6719] text-xs">{showEmailBar ? 'Aktif' : 'Nonaktif'}</span>
                </button>
              </div>

              {initial && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="w-full py-2.5 rounded-xl border border-red-200 text-red-500 text-xs font-bold hover:bg-red-50 transition flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">delete</span>
                  Hapus Kegiatan Ini
                </button>
              )}
            </div>

            <div className="p-5 border-t border-[#eeeeee] flex gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="flex-1 py-2.5 rounded-full border border-[#e5e5e5] text-sm font-semibold text-[#454545] hover:bg-[#f7f7f7]"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || uploading}
                className="flex-1 py-2.5 rounded-full bg-[#ff6719] hover:bg-[#e85d14] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-1.5"
              >
                {saving && <span className="material-symbols-outlined text-[17px] animate-spin">progress_activity</span>}
                {initial ? 'Simpan Perubahan' : 'Publikasikan'}
              </button>
            </div>
          </aside>
        </>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[70] bg-[#202020] text-white text-[13px] font-medium px-5 py-2.5 rounded-full shadow-xl flex items-center gap-2 max-w-[90vw]">
          <span className="material-symbols-outlined text-[16px] text-[#ffd43b]">info</span>
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-bold text-[#202020] mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function MenuRow({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-[#202020] hover:bg-[#f7f7f7] transition text-left"
    >
      <span className="material-symbols-outlined text-[17px] text-[#686868]">{icon}</span>
      {label}
    </button>
  )
}

function BubbleBtn({ title, active, onClick, children }: { title: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={e => e.preventDefault()}
      onClick={onClick}
      className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${active ? 'bg-[#ff6719] text-white' : 'text-white hover:bg-white/15'}`}
    >
      {children}
    </button>
  )
}
