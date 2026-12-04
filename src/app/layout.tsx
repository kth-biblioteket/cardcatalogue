import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import Link from "next/link";
import { OrderLink } from "@/components/order-link";
import { assetUrl } from "@/lib/urls";
import "./globals.css";

// Figtree is KTH's brand typeface, used for all text on the web.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: "Kortkatalogen | KTH Biblioteket", template: "%s | Kortkatalogen | KTH Biblioteket" },
  description: "KTH Bibliotekets gamla kataloger 1827–1960: sök och bläddra bland de inskannade katalogkorten.",
};

const navLink = "rounded px-0.5 py-1 text-base font-medium text-white hover:underline";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sv" className={`${figtree.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="on-dark bg-kth-navy text-white">
          <div className="mx-auto flex min-h-24 w-full max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
            {/* The white logotype on navy, 64 px high (the profile's minimum is 40 px wide). */}
            <a href="https://www.kth.se/biblioteket" className="shrink-0 rounded">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetUrl("/img/kth-logo-white.svg")}
                alt="KTH Biblioteket, gå till bibliotekets startsida"
                width={57}
                height={64}
                className="h-16 w-auto"
              />
            </a>
            <Link href="/" className="rounded leading-tight text-white hover:underline" aria-label="KTH Biblioteket, Kortkatalogen, startsidan">
              <span className="block text-base font-medium">KTH Biblioteket</span>
              <span className="block text-2xl font-bold">Kortkatalogen</span>
            </Link>
            <nav aria-label="Huvudmeny" className="ml-auto">
              <ul className="flex items-center gap-8">
                <li>
                  <Link href="/" className={navLink}>
                    Sök
                  </Link>
                </li>
                <li>
                  <Link href="/katalog" className={navLink}>
                    Kataloger
                  </Link>
                </li>
                <li>
                  <OrderLink className={navLink} />
                </li>
              </ul>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-8 sm:px-6">{children}</main>

        <footer className="on-dark bg-kth-navy text-white">
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[2fr_1fr]">
            <div>
              <p className="text-lg font-bold">KTH Biblioteket</p>
              <p className="mt-2 max-w-prose">
                Hör av dig till biblioteket om du behöver hjälp att hitta i det äldre materialet.
              </p>
              <p className="mt-3">
                <a href="https://www.kth.se/biblioteket" className="font-semibold underline underline-offset-4">
                  Kontakta biblioteket
                </a>
              </p>
            </div>
            <div>
              <p className="font-bold">Mer från biblioteket</p>
              <p className="mt-2">
                <a
                  href="https://www.kth.se/biblioteket/soka-vardera/nya-bocker-pa-kth-biblioteket-1.1175846"
                  className="underline underline-offset-4"
                >
                  Nya böcker på KTH Biblioteket
                </a>
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
