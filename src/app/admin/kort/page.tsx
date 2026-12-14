import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import {
  formatNumber,
  getCatalogueConfig,
  unitFor,
  yearLabel,
} from "@/lib/catalogues";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Kort" };

export default async function AdminCardsPage({
  searchParams,
}: PageProps<"/admin/kort">) {
  await requireRole("redaktor");
  const sp = await searchParams;
  const k = typeof sp.k === "string" ? sp.k : "";
  const nr = Number(typeof sp.nr === "string" ? sp.nr : NaN);
  if (k && Number.isInteger(nr) && nr >= 1) redirect(`/admin/kort/${k}/${nr}`);

  const [catalogues, edits] = await Promise.all([
    db.catalogue.findMany({ orderBy: { sortOrder: "asc" } }),
    db.cardEdit.findMany({ orderBy: { editedAt: "desc" }, take: 200 }),
  ]);

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">Kort</h1>
      <p className="mt-3 max-w-3xl text-lg leading-snug">
        Välj ett kort eller en sida för att dölja den eller rätta den
        maskinlästa texten.
      </p>
      <form
        method="get"
        className="card-shadow mt-6 flex max-w-3xl flex-wrap items-end gap-4 rounded-xl bg-white p-5"
      >
        <label className="font-semibold">
          Katalog
          <select
            name="k"
            defaultValue="1913-1960"
            className="mt-1 block rounded-md border border-kth-line bg-white px-3 py-2 font-normal"
          >
            {catalogues.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.tabTitleSv}
              </option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Nummer
          <input
            type="number"
            name="nr"
            min={1}
            required
            inputMode="numeric"
            className="mt-1 block w-36 rounded-md border border-kth-line bg-white px-3 py-2 font-normal"
          />
        </label>
        <button
          type="submit"
          className="h-10 rounded-md bg-kth-blue px-8 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
        >
          Öppna
        </button>
      </form>

      <section className="mt-10" aria-labelledby="andrade">
        <h2 id="andrade" className="text-xl">
          Ändrade kort
        </h2>
        {edits.length === 0 ? (
          <p className="mt-3">Inga kort är ändrade ännu.</p>
        ) : (
          <div className="card-shadow mt-4 overflow-x-auto rounded-xl bg-white">
            <table className="w-full min-w-[40rem] text-left">
              <caption className="sr-only">
                Kort som är dolda eller har rättad text
              </caption>
              <thead>
                <tr className="border-b border-kth-line text-sm text-kth-muted">
                  <th scope="col" className="px-5 py-3 font-medium">
                    Kort
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Ändring
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Av
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    När
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kth-line">
                {edits.map((e) => {
                  const cfg = getCatalogueConfig(e.catalogueSlug);
                  const what = [
                    e.hidden === null ? null : e.hidden ? "Dolt" : "Visas",
                    e.ocrText === null ? null : "Rättad text",
                  ]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <tr key={`${e.catalogueSlug}/${e.position}`}>
                      <th scope="row" className="px-5 py-3 font-semibold">
                        <Link
                          href={`/admin/kort/${e.catalogueSlug}/${e.position}`}
                          className="prose-link"
                        >
                          {cfg ? unitFor(cfg.kind).cap : "Kort"}{" "}
                          {formatNumber(e.position)},{" "}
                          {cfg ? yearLabel(cfg) : e.catalogueSlug}
                        </Link>
                      </th>
                      <td className="px-5 py-3">{what}</td>
                      <td className="px-5 py-3">{e.editedBy}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        {e.editedAt.toLocaleString("sv-SE")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
