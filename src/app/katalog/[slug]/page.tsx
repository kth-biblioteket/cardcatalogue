import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { catalogueLabel, formatNumber, getCatalogueConfig, unitFor, yearLabel } from "@/lib/catalogues";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

type Subject = { id: number; parentId: number | null; startPosition: number; endPosition: number; nameSv: string };
type Node = Subject & { children: Node[] };

function buildTree(flat: Subject[]): Node[] {
  const byId = new Map<number, Node>(flat.map((s) => [s.id, { ...s, children: [] }]));
  const roots: Node[] = [];
  for (const n of byId.values()) {
    const parent = n.parentId == null ? undefined : byId.get(n.parentId);
    (parent ? parent.children : roots).push(n);
  }
  return roots;
}

function Range({ n }: { n: Node }) {
  return (
    <span className="whitespace-nowrap text-sm text-kth-muted">
      {n.startPosition === n.endPosition ? n.startPosition : `${n.startPosition}–${n.endPosition}`}
    </span>
  );
}

function SubjectList({ nodes, slug, top = false }: { nodes: Node[]; slug: string; top?: boolean }) {
  return (
    <ul className={top ? "divide-y divide-kth-line" : "ml-3 border-l-2 border-kth-line pl-4"}>
      {nodes.map((n) => {
        const link = (
          <Link
            href={`/kort/${slug}/${n.startPosition}`}
            className={`rounded-md hover:text-kth-blue hover:underline hover:underline-offset-4 ${top ? "text-lg font-semibold" : ""}`}
          >
            {n.nameSv}
          </Link>
        );
        return (
          <li key={n.id} className={top ? "py-3" : "py-1"}>
            {n.children.length ? (
              <details className="group">
                <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3">
                  <span
                    aria-hidden="true"
                    className="inline-block w-3 shrink-0 text-kth-muted transition-transform group-open:rotate-90 motion-reduce:transition-none"
                  >
                    ›
                  </span>
                  {link} <Range n={n} />
                </summary>
                <div className="mt-1">
                  <SubjectList nodes={n.children} slug={slug} />
                </div>
              </details>
            ) : (
              <div className="flex flex-wrap items-baseline gap-x-3 pl-6">
                {link} <Range n={n} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export async function generateMetadata({ params }: PageProps<"/katalog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await db.catalogue.findUnique({ where: { slug }, select: { tabTitleSv: true } });
  return { title: c?.tabTitleSv ?? "Katalog" };
}

export default async function CataloguePage({ params, searchParams }: PageProps<"/katalog/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const catalogue = await db.catalogue.findUnique({ where: { slug } });
  const cfg = getCatalogueConfig(slug);
  if (!catalogue || !cfg) notFound();
  const unit = unitFor(catalogue.kind);

  // "Gå till kort nr" form (GET ?pos=123)
  const pos = Number(typeof sp.pos === "string" ? sp.pos : NaN);
  if (Number.isInteger(pos) && pos >= 1) redirect(`/kort/${slug}/${Math.min(pos, catalogue.cardCount)}`);

  const subjects = await db.subject.findMany({
    where: { catalogueSlug: slug },
    orderBy: [{ position: "asc" }],
  });
  const tree = buildTree(subjects);

  return (
    <div>
      <p className="text-sm">
        <Link href="/katalog" className="prose-link">
          Kataloger
        </Link>
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{yearLabel(cfg)}</h1>
      <p className="mt-1 text-xl font-semibold">{catalogueLabel(cfg)}</p>
      <p className="mt-3 max-w-3xl">
        {formatNumber(catalogue.imageCount)} {unit.many},{" "}
        {catalogue.kind === "SYSTEMATIC" ? "ordnade efter ämne." : "ordnade alfabetiskt och sökbara i hela texten."}
      </p>

      <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4">
        <form method="get" className="flex items-end gap-2">
          <div>
            <label htmlFor="pos" className="block text-sm font-medium">
              Gå till {unit.one} nummer
            </label>
            <input
              id="pos"
              name="pos"
              type="number"
              min={1}
              max={catalogue.cardCount}
              required
              className="mt-1 w-36 rounded-md border border-kth-line bg-white px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 items-center rounded-md bg-kth-blue px-6 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
          >
            Gå
          </button>
        </form>
        <Link href={`/kort/${slug}/1`} className="prose-link py-2">
          Börja från första {unit.one === "sida" ? "sidan" : "kortet"}
        </Link>
        {catalogue.kind === "ALPHABETICAL" && (
          <Link href={`/?k=${slug}`} className="prose-link py-2">
            Sök i katalogen
          </Link>
        )}
      </div>

      {tree.length > 0 && (
        <section className="mt-10" aria-labelledby="amnen">
          <h2 id="amnen" className="text-2xl">
            Ämnen
          </h2>
          <p className="mt-2 max-w-3xl">
            Välj ett ämne för att komma till dess första sida. Siffrorna visar vilka sidor ämnet omfattar.
          </p>
          <div className="card-shadow mt-4 rounded-xl bg-white px-5 py-2 sm:px-6">
            <SubjectList nodes={tree} slug={slug} top />
          </div>
        </section>
      )}
    </div>
  );
}
