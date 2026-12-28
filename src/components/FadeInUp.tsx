"use client";

import { useEffect, useRef } from "react";

interface FadeInUpProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export default function FadeInUp({ children, className = "", delay = 0 }: FadeInUpProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Langsung visible kalau sudah ada di viewport saat halaman load
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (delay > 0) {
            setTimeout(() => el.classList.add("visible"), delay);
          } else {
            el.classList.add("visible");
          }
          observer.unobserve(el);
        }
      },
      {
        threshold: 0,
        // rootMargin positif: trigger lebih awal (200px sebelum masuk viewport)
        rootMargin: "0px 0px 200px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [delay]);

  return (
    <div ref={ref} className={`fade-up ${className}`}>
      {children}
    </div>
  );
}
