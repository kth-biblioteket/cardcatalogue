import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Kataloger" };
export const dynamic = "force-dynamic";

export default async function CataloguesPage() {
  const catalogues = await db.catalogue.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <h1 className="text-3xl font-semibold text-kth-navy">Kataloger</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Bibliotekets kortkataloger i fem delar. De fyra äldsta är ordnade efter ämne; den femte, 1913–1960, är ordnad
        alfabetiskt och sökbar i hela texten.
      </p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {catalogues.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/katalog/${c.slug}`}
              className="block rounded border border-line p-4 hover:border-kth-blue hover:bg-kth-light-blue/40"
            >
              <span className="block text-xl font-semibold text-kth-blue">{c.tabTitleSv}</span>
              <span className="mt-1 block text-sm text-muted">
                {c.kind === "SYSTEMATIC" ? "Ordnad efter ämne" : "Alfabetisk, fulltextsökbar"} ·{" "}
                {c.imageCount.toLocaleString("sv-SE")} kort
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
