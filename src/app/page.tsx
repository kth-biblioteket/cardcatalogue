import { Search } from "lucide-react";
import Link from "next/link";
import { AddToOrder } from "@/components/add-to-order";
import { CatalogueList } from "@/components/catalogue-list";
import { formatNumber, getCatalogueConfig, unitFor } from "@/lib/catalogues";
import { db } from "@/lib/db";
import { searchCards, tokenize } from "@/lib/search";
import { imageUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;

const outlineButton =
  "inline-flex h-10 items-center rounded-md border border-kth-line bg-white px-5 text-sm font-medium shadow-sm hover:bg-kth-pale";

/** «match» markers from ts_headline → <mark> */
function Snippet({ text }: { text: string }) {
  const parts = text.split(/(«[^»]*»)/g);
  return (
    <p className="mt-2 whitespace-pre-line text-base leading-relaxed">
      {parts.map((p, i) => (p.startsWith("«") ? <mark key={i}>{p.slice(1, -1)}</mark> : p))}
    </p>
  );
}

export default async function SearchPage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const catalogue = typeof sp.k === "string" && sp.k ? sp.k : undefined;
  const fuzzy = sp.fuzzy === "1";
  const page = Math.max(1, Number(typeof sp.sida === "string" ? sp.sida : 1) || 1);

  const catalogues = await db.catalogue.findMany({ orderBy: { sortOrder: "asc" } });
  const titles = new Map(catalogues.map((c) => [c.slug, c.tabTitleSv]));
  const searched = tokenize(q).length > 0;
  const result = searched
    ? await searchCards({ q, catalogue, fuzzy, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
    : null;

  const pageHref = (n: number) => {
    const u = new URLSearchParams({ q, ...(catalogue ? { k: catalogue } : {}), ...(fuzzy ? { fuzzy: "1" } : {}), sida: String(n) });
    return `/?${u.toString()}`;
  };
  const example = (term: string) => `/?${new URLSearchParams({ q: term }).toString()}`;

  return (
    <div>
      <section>
        <h1 className="text-2xl sm:text-3xl">Sök i bibliotekets gamla kataloger</h1>
        {!searched && (
          <p className="mt-3 max-w-3xl text-lg leading-snug">
            Här kan du söka i KTH Bibliotekets inskannade kortkataloger från 1827 till 1960. Sök på ett ord i alla katalogerna, eller
            bläddra bland ämnen i de äldre.
          </p>
        )}

        <form method="get" className="card-shadow mt-5 rounded-xl bg-white p-4 sm:p-5">
          <label htmlFor="q" className="sr-only">
            Sökord
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search aria-hidden="true" className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-kth-muted" />
              <input
                id="q"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Sök i katalogerna, till exempel Polhem"
                className="w-full rounded-full border border-kth-line bg-white py-3 pl-12 pr-4 text-base"
                autoFocus={!searched}
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center rounded-md bg-kth-blue px-8 text-base font-medium text-white shadow hover:bg-kth-blue/90"
            >
              Sök
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-medium">
            <label className="flex items-center gap-2">
              Katalog
              <select name="k" defaultValue={catalogue ?? ""} className="rounded-md border border-kth-line bg-white px-3 py-1.5 font-normal">
                <option value="">Alla</option>
                {catalogues.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.tabTitleSv}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" name="fuzzy" value="1" defaultChecked={fuzzy} className="size-4 rounded accent-kth-blue" />
              Tillåt stavfel och OCR-fel
            </label>
          </div>
        </form>

        {!searched && (
          <p className="mt-4 max-w-3xl">
            Du kan till exempel söka på{" "}
            <Link href={example("Polhem")} className="prose-link">
              Polhem
            </Link>
            ,{" "}
            <Link href={example("Christopher Polhem")} className="prose-link">
              Christopher Polhem
            </Link>{" "}
            eller{" "}
            <Link href={example("elektr*")} className="prose-link">
              elektr*
            </Link>
            , där stjärnan står för resten av ordet.
          </p>
        )}
      </section>

      {result && (
        <section className="mt-8" aria-live="polite">
          <h2 className="text-xl">
            {result.total === 0
              ? `Inga träffar för ”${q}”`
              : `${result.capped ? `Fler än ${formatNumber(result.total - 1)}` : formatNumber(result.total)} träffar för ”${q}”`}
          </h2>
          {result.total === 0 && (
            <p className="mt-2 max-w-3xl">
              Prova färre ord, skriv början av ordet med en stjärna (till exempel <strong>polh*</strong>)
              {fuzzy ? "." : " eller kryssa i att stavfel ska tillåtas."} Texten i katalogerna från före 1913 är
              maskinläst och innehåller fler fel, så bläddra gärna bland ämnena där också.
            </p>
          )}
          <ul className="mt-4 space-y-4">
            {result.hits.map((h) => {
              const cfg = getCatalogueConfig(h.catalogueSlug);
              const unit = unitFor(cfg?.kind ?? "ALPHABETICAL");
              return (
                <li
                  key={`${h.catalogueSlug}/${h.position}`}
                  className="card-shadow card-shadow-hover flex gap-4 rounded-xl bg-white p-4 sm:gap-5 sm:p-5"
                >
                  <Link href={`/kort/${h.catalogueSlug}/${h.position}`} className="shrink-0 self-start rounded-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl(h.catalogueSlug, h.position, 240)}
                      alt={`${unit.cap} ${h.position} i ${titles.get(h.catalogueSlug) ?? h.catalogueSlug}`}
                      width={240}
                      height={145}
                      loading="lazy"
                      className="scan h-auto w-32 rounded-md sm:w-56"
                    />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      href={`/kort/${h.catalogueSlug}/${h.position}`}
                      className="rounded-md text-lg font-semibold hover:text-kth-blue md:text-xl"
                    >
                      {unit.cap} {formatNumber(h.position)}
                    </Link>
                    <p className="text-sm text-kth-muted">{titles.get(h.catalogueSlug) ?? h.catalogueSlug}</p>
                    <Snippet text={h.snippet} />
                    <div className="mt-3">
                      <AddToOrder
                        compact
                        slug={h.catalogueSlug}
                        position={h.position}
                        label={`${unit.cap} ${formatNumber(h.position)}, ${titles.get(h.catalogueSlug) ?? h.catalogueSlug}`}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <nav className="mt-6 flex gap-3" aria-label="Sidor med träffar">
            {page > 1 && (
              <Link href={pageHref(page - 1)} className={outlineButton}>
                Föregående
              </Link>
            )}
            {result.hits.length === PAGE_SIZE && page * PAGE_SIZE < result.total && (
              <Link href={pageHref(page + 1)} className={outlineButton}>
                Nästa
              </Link>
            )}
          </nav>
        </section>
      )}

      {!searched && (
        <section className="mt-12" aria-labelledby="kataloger">
          <h2 id="kataloger" className="mb-5 text-2xl">
            Kataloger
          </h2>
          <CatalogueList catalogues={catalogues} hideSearchLink />
        </section>
      )}
    </div>
  );
}
