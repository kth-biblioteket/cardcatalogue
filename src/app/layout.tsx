import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import Link from "next/link";
import "./globals.css";

// Figtree is KTH's official brand typeface (see KTH's graphic manual).
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Kortkatalogen", template: "%s · Kortkatalogen" },
  description: "KTH Bibliotekets gamla kataloger, 1827–1960: sök och bläddra bland de inskannade katalogkorten.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sv" className={`${figtree.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-baseline gap-x-8 gap-y-2 px-4 py-4">
            <Link href="/" className="text-xl font-semibold text-kth-blue">
              KTH Biblioteket <span className="font-normal text-ink">Kortkatalogen</span>
            </Link>
            <nav className="flex gap-6 text-sm font-medium">
              <Link href="/" className="hover:underline">
                Sök
              </Link>
              <Link href="/katalog" className="hover:underline">
                Kataloger
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-line py-6 text-center text-sm text-muted">
          KTH Biblioteket · inskannade kortkataloger 1827–1960
        </footer>
      </body>
    </html>
  );
}
