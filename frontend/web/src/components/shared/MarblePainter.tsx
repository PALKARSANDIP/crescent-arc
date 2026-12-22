"use client";

import { useEffect } from "react";
import { paintMarble } from "@/lib/webgl/marble";

// Paints the book-matched marble once, at the viewport's shape, and hands it to CSS.
export function MarblePainter() {
  useEffect(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.min(2400, Math.round(window.innerWidth * dpr));
    const h = Math.round((w * window.innerHeight) / window.innerWidth);
    let url: string | null = null;
    paintMarble(w, h).then((result) => {
      url = result;
      if (url) document.documentElement.style.setProperty("--marble", `url("${url}")`);
    });
  }, []);
  return null;
}
