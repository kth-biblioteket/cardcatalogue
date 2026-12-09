import Link from "next/link";
import { imageUrl } from "@/lib/urls";

/**
 * Real scans, loosely fanned out on the start page: one page from the oldest catalogue
 * and two cards from the alphabetical one. Each links to its own page.
 */
export function ScanFan() {
  return (
    <div className="relative mx-auto h-[26rem] w-full max-w-[28rem]" aria-label="Exempel på skannade kort och sidor">
      <Link
        href="/kort/1848/336"
        className="absolute left-0 top-0 w-[47%] -rotate-[5deg] transition-transform hover:-translate-y-1 motion-reduce:transition-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl("1848", 336, 480)} alt="Sida 336 i katalogen år 1848" className="scan block h-auto w-full bg-white" />
      </Link>
      <Link
        href="/kort/1913-1960/101"
        className="absolute right-0 top-9 w-[70%] rotate-[5deg] transition-transform hover:-translate-y-1 motion-reduce:transition-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl("1913-1960", 101, 960)} alt="Kort 101 i katalogen 1913–1960" className="scan block h-auto w-full bg-white" />
      </Link>
      <Link
        href="/kort/1913-1960/100"
        className="absolute right-[3%] top-[12.5rem] w-[76%] -rotate-[1.5deg] transition-transform hover:-translate-y-1 motion-reduce:transition-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl("1913-1960", 100, 960)} alt="Kort 100 i katalogen 1913–1960" className="scan block h-auto w-full bg-white" />
      </Link>
    </div>
  );
}
