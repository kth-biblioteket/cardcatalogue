"use client";

import { useState } from "react";

/** Skannad bild som förstoras på plats: klicka för att zooma, flytta musen för att panorera, klicka igen för att gå tillbaka. */
export function ZoomImage({ src, alt }: { src: string; alt: string }) {
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");

  function follow(e: React.PointerEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setOrigin(`${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%`);
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        if (!zoomed) {
          const r = e.currentTarget.getBoundingClientRect();
          setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
        }
        setZoomed(!zoomed);
      }}
      onPointerMove={zoomed ? follow : undefined}
      aria-label={zoomed ? "Zooma ut" : "Zooma in på bilden"}
      aria-pressed={zoomed}
      className={`scan block w-full overflow-hidden rounded-sm bg-white ${zoomed ? "cursor-zoom-out touch-none" : "cursor-zoom-in"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="block h-auto w-full select-none transition-transform duration-200 motion-reduce:transition-none"
        style={{ transform: zoomed ? "scale(2.5)" : "none", transformOrigin: origin }}
      />
    </button>
  );
}
