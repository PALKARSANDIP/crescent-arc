"use client";

import { useEffect, useRef, useState } from "react";
import { clipInfo, mediaUrl } from "@/lib/media";

type Props = { name: string; label: string; className?: string };

// A short silent clip. It plays only while on screen and only when motion is welcome;
// with reduced motion it shows controls and waits for the visitor.
export function AutoVideo({ name, label, className }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [manual, setManual] = useState(false);
  const { width, height } = clipInfo(name);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setManual(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.preload = "auto";
          video.play().catch(() => setManual(true));
        } else {
          video.pause();
        }
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      width={width}
      height={height}
      poster={mediaUrl(`${name}-poster.webp`)}
      muted
      loop
      playsInline
      preload="none"
      controls={manual}
      aria-label={label}
    >
      <source src={mediaUrl(`${name}.mp4`)} type="video/mp4" />
    </video>
  );
}
