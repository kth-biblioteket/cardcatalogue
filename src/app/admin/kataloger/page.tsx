import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  catalogueLabel,
  getCatalogueConfig,
  yearLabel,
} from "@/lib/catalogues";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Kataloger" };

export default async function AdminCataloguesPage() {
  await requireRole("innehall");
  const [catalogues, infos] = await Promise.all([
    db.catalogue.findMany({ orderBy: { sortOrder: "asc" } }),
    db.catalogueInfo.findMany({
      select: { catalogueSlug: true, intro: true },
    }),
  ]);
  const hasInfo = new Set(
    infos.filter((i) => i.intro).map((i) => i.catalogueSlug),
  );

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">Kataloger</h1>
      <p className="mt-3 max-w-3xl text-lg leading-snug">
        Välj en katalog för att skriva en text som visas överst på dess sida.
      </p>
      <ul className="mt-6 space-y-3">
        {catalogues.map((c) => {
          const cfg = getCatalogueConfig(c.slug);
          return (
            <li key={c.slug}>
              <Link
                href={`/admin/kataloger/${c.slug}`}
                className="card-shadow card-shadow-hover flex flex-wrap items-baseline gap-x-6 gap-y-1 rounded-xl bg-white px-5 py-4"
              >
                <span className="text-xl font-bold text-kth-navy">
                  {cfg ? yearLabel(cfg) : c.slug}
                </span>
                <span className="font-semibold">
                  {cfg ? catalogueLabel(cfg) : ""}
                </span>
                <span className="ml-auto text-sm text-kth-muted">
                  {hasInfo.has(c.slug) ? "Har egen text" : "Ingen egen text"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
