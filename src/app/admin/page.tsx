import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatNumber, getCatalogueConfig, yearLabel } from "@/lib/catalogues";
import { db } from "@/lib/db";
import { atLeast } from "@/lib/roles";

export default async function AdminPage() {
  const user = await requireRole("innehall");
  const [catalogues, hidden, corrected, infos] = await Promise.all([
    db.catalogue.findMany({ orderBy: { sortOrder: "asc" } }),
    db.card.groupBy({
      by: ["catalogueSlug"],
      where: { hidden: true },
      _count: true,
    }),
    db.cardEdit.groupBy({ by: ["catalogueSlug"], _count: true }),
    db.catalogueInfo.findMany({
      select: { catalogueSlug: true, intro: true },
    }),
  ]);
  const count = (
    rows: { catalogueSlug: string; _count: number }[],
    slug: string,
  ) => rows.find((r) => r.catalogueSlug === slug)?._count ?? 0;
  const hasInfo = new Set(
    infos.filter((i) => i.intro).map((i) => i.catalogueSlug),
  );

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">Administration</h1>
      <p className="mt-3 max-w-3xl text-lg leading-snug">
        Här kan du skriva texter om katalogerna
        {atLeast(user.role, "redaktor")
          ? ", dölja kort och rätta den maskinlästa texten på dem"
          : ""}
        . Ändringarna finns kvar när katalogerna importeras om.
      </p>
      <div className="card-shadow mt-8 overflow-x-auto rounded-xl bg-white">
        <table className="w-full min-w-[34rem] text-left">
          <caption className="sr-only">
            Katalogerna med antal kort, dolda kort och rättade kort
          </caption>
          <thead>
            <tr className="border-b border-kth-line text-sm text-kth-muted">
              <th scope="col" className="px-5 py-3 font-medium">
                Katalog
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Kort och sidor
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Dolda
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Rättade
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Egen text
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-kth-line">
            {catalogues.map((c) => {
              const cfg = getCatalogueConfig(c.slug);
              return (
                <tr key={c.slug}>
                  <th scope="row" className="px-5 py-3 font-semibold">
                    <Link
                      href={`/admin/kataloger/${c.slug}`}
                      className="prose-link"
                    >
                      {cfg ? yearLabel(cfg) : c.slug}
                    </Link>
                  </th>
                  <td className="px-5 py-3 text-right">
                    {formatNumber(c.cardCount)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {formatNumber(count(hidden, c.slug))}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {formatNumber(count(corrected, c.slug))}
                  </td>
                  <td className="px-5 py-3">
                    {hasInfo.has(c.slug) ? "Ja" : "Nej"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
