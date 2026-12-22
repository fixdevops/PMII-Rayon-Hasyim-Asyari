import Link from "next/link";
import { supabase } from "@/lib/supabase";
import FadeInUp from "@/components/FadeInUp";

interface Kegiatan {
  id: string;
  judul: string;
  slug: string | null;
  deskripsi: string | null;
  tanggal: string;
  foto_url: string | null;
  konten: string | null;
}

async function getBeritaTerbaru(): Promise<Kegiatan[]> {
  const { data } = await supabase
    .from("kegiatan")
    .select("id, judul, slug, deskripsi, tanggal, foto_url, konten")
    .order("tanggal", { ascending: false })
    .limit(7);
  return data ?? [];
}

function formatRelative(t: string) {
  const diff = Date.now() - new Date(t).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} menit yang lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam yang lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari yang lalu`;
  return new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function formatTanggal(t: string) {
  return new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export default async function BeritaTerbaru() {
  const berita = await getBeritaTerbaru();
  if (berita.length === 0) return null;

  const [utama, ...sisanya] = berita;
  // 5 artikel thumbnail atas, sisanya jadi "Berita Terkait"
  const thumbnails = sisanya.slice(0, 4);
  const terkait = sisanya.slice(4, 6);

  return (
    <section className="py-14 bg-white">
      <div className="w-full px-[var(--page-padding)]">
        <div className="mx-auto max-w-[var(--container-width)]">

          {/* Header */}
          <FadeInUp className="flex items-end justify-between mb-6 border-b-2 border-[#0059bb] pb-3">
            <div>
              <h2 className="font-[family-name:var(--font-playfair)] italic font-black text-[clamp(1.4rem,3vw,1.8rem)] text-[#0a1628] leading-none tracking-tight">
                hasyara<span className="text-[#0059bb]">.</span>
              </h2>
              <p className="text-[10px] font-bold text-[#0059bb] uppercase tracking-[0.2em] mt-1">
                Read · Write · Publish
              </p>
            </div>
            <Link
              href="/hasyara"
              className="hidden md:inline-flex items-center gap-1 text-sm font-semibold text-[#0059bb] hover:underline"
            >
              Lihat semua
              <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none">
                <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </FadeInUp>

          {/* Row thumbnail 5 artikel (desktop) */}
          {thumbnails.length > 0 && (
            <FadeInUp className="hidden md:grid grid-cols-5 gap-3 mb-6 pb-6 border-b border-[#e5e5e5]">
              {[utama, ...thumbnails].map((item, i) => (
                <Link
                  key={item.id}
                  href={`/hasyara/${item.slug ?? item.id}`}
                  className="group flex flex-col gap-2"
                >
                  <div className="w-full overflow-hidden rounded bg-[#f2f2f2] aspect-[4/3]">
                    {item.foto_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.foto_url}
                        alt={item.judul}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="material-symbols-outlined text-[32px] text-gray-300">image</span>
                      </div>
                    )}
                  </div>
                  <p className="text-[12px] font-semibold text-[#1a1a1a] leading-snug line-clamp-3 group-hover:text-[#0059bb] transition-colors">
                    {item.judul}
                  </p>
                  {i === 0 && (
                    <p className="text-[11px] text-[#6b6b6b]">{formatRelative(item.tanggal)}</p>
                  )}
                </Link>
              ))}
            </FadeInUp>
          )}

          {/* Layout utama: hero kiri + sidebar kanan */}
          <div className="flex flex-col lg:flex-row gap-6">

            {/* KIRI: Berita utama (hero) */}
            <FadeInUp className="flex-1 min-w-0" delay={0}>
              <Link
                href={`/hasyara/${utama.slug ?? utama.id}`}
                className="group block relative rounded overflow-hidden bg-[#111] aspect-video"
              >
                {utama.foto_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={utama.foto_url}
                    alt={utama.judul}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#1a2a3a]">
                    <span className="material-symbols-outlined text-[64px] text-gray-600">image</span>
                  </div>
                )}

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Caption */}
                <div className="absolute bottom-0 left-0 right-0 p-4 md:p-5">
                  <h3 className="text-white font-bold text-[clamp(1rem,2.5vw,1.3rem)] leading-snug line-clamp-3 mb-2 drop-shadow">
                    {utama.judul}
                  </h3>
                  <p className="text-white/70 text-[12px]">{formatRelative(utama.tanggal)}</p>
                </div>
              </Link>

              {/* Berita Terkait — strip di bawah hero */}
              {terkait.length > 0 && (
                <div className="mt-0 border border-t-0 border-[#e5e5e5] rounded-b overflow-hidden">
                  <div className="bg-[#0059bb] px-4 py-1.5">
                    <span className="text-white font-bold text-[12px] uppercase tracking-wide">Berita Terkait</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 divide-x divide-y divide-[#e5e5e5] bg-white">
                    {terkait.map((item) => (
                      <Link
                        key={item.id}
                        href={`/hasyara/${item.slug ?? item.id}`}
                        className="px-4 py-2.5 hover:bg-[#f5f8ff] transition-colors group"
                      >
                        <p className="text-[13px] font-semibold text-[#1a1a1a] line-clamp-2 leading-snug group-hover:text-[#0059bb] transition-colors">
                          {item.judul}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </FadeInUp>

            {/* KANAN: Daftar berita kecil */}
            {sisanya.slice(0, 4).length > 0 && (
              <FadeInUp className="w-full lg:w-[280px] flex-shrink-0 flex flex-col divide-y divide-[#e5e5e5]" delay={80}>
                {sisanya.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    href={`/hasyara/${item.slug ?? item.id}`}
                    className="group flex gap-3 py-3 first:pt-0"
                  >
                    {/* Thumbnail */}
                    <div className="w-[90px] h-[65px] rounded overflow-hidden flex-shrink-0 bg-[#f2f2f2]">
                      {item.foto_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.foto_url}
                          alt={item.judul}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-[20px] text-gray-300">image</span>
                        </div>
                      )}
                    </div>

                    {/* Teks */}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-[13px] text-[#1a1a1a] leading-snug line-clamp-3 group-hover:text-[#0059bb] transition-colors">
                        {item.judul}
                      </h4>
                      <p className="text-[11px] text-[#6b6b6b] mt-1">{formatTanggal(item.tanggal)}</p>
                    </div>
                  </Link>
                ))}
              </FadeInUp>
            )}
          </div>

          {/* Mobile: tombol lihat semua */}
          <div className="mt-8 flex justify-center md:hidden">
            <Link
              href="/hasyara"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#0059bb] text-[#0059bb] text-sm font-semibold hover:bg-[#0059bb] hover:text-white transition"
            >
              Lihat semua berita
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}
