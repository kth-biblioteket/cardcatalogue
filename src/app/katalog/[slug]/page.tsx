import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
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

function SubjectList({ nodes, slug }: { nodes: Node[]; slug: string }) {
  return (
    <ul className="ml-4 border-l border-line-soft pl-3">
      {nodes.map((n) => (
        <li key={n.id} className="py-0.5">
          {n.children.length ? (
            <details>
              <summary className="cursor-pointer">
                <Link href={`/kort/${slug}/${n.startPosition}`} className="text-kth-blue hover:underline">
                  {n.nameSv}
                </Link>{" "}
                <span className="text-xs text-faint">
                  kort {n.startPosition}–{n.endPosition}
                </span>
              </summary>
              <SubjectList nodes={n.children} slug={slug} />
            </details>
          ) : (
            <>
              <Link href={`/kort/${slug}/${n.startPosition}`} className="text-kth-blue hover:underline">
                {n.nameSv}
              </Link>{" "}
              <span className="text-xs text-faint">
                kort {n.startPosition}–{n.endPosition}
              </span>
            </>
          )}
        </li>
      ))}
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
  if (!catalogue) notFound();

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
        <Link href="/katalog" className="text-kth-blue underline">
          Kataloger
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold text-kth-navy">{catalogue.tabTitleSv}</h1>
      <p className="mt-2 text-muted">
        {catalogue.imageCount.toLocaleString("sv-SE")} kort ·{" "}
        {catalogue.kind === "SYSTEMATIC" ? "ordnad efter ämne" : "alfabetisk"}
      </p>

      <form method="get" className="mt-4 flex items-center gap-2 text-sm">
        <label htmlFor="pos">Gå till kort nr</label>
        <input
          id="pos"
          name="pos"
          type="number"
          min={1}
          max={catalogue.cardCount}
          required
          className="w-28 rounded border border-faint px-2 py-1"
        />
        <button type="submit" className="rounded bg-kth-blue px-3 py-1 font-semibold text-white hover:bg-kth-navy">
          Gå
        </button>
        <Link href={`/kort/${slug}/1`} className="ml-4 text-kth-blue underline">
          Börja från första kortet
        </Link>
      </form>

      {tree.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Ämnesträd</h2>
          <p className="text-sm text-muted">
            Katalogen är ordnad efter ämne. Notera att material som tillkommit senare finns i de andra delkatalogerna
            (tillväxtkatalogerna), så sök i samma ämne i alla delar.
          </p>
          <div className="mt-3 -ml-4">
            <SubjectList nodes={tree} slug={slug} />
          </div>
        </section>
      )}
    </div>
  );
}
