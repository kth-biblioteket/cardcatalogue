import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  catalogueLabel,
  formatNumber,
  getCatalogueConfig,
  unitFor,
  yearLabel,
} from "@/lib/catalogues";
import { JumpForm } from "@/components/jump-form";
import { db } from "@/lib/db";
import { SAMPLE_SCANS } from "@/lib/samples";
import { appUrl, imageUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

type Subject = {
  id: number;
  parentId: number | null;
  startPosition: number;
  endPosition: number;
  nameSv: string;
};
type Node = Subject & { children: Node[] };

function buildTree(flat: Subject[]): Node[] {
  const byId = new Map<number, Node>(
    flat.map((s) => [s.id, { ...s, children: [] }]),
  );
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
      {n.startPosition === n.endPosition
        ? n.startPosition
        : `${n.startPosition}–${n.endPosition}`}
    </span>
  );
}

function SubjectList({
  nodes,
  slug,
  top = false,
}: {
  nodes: Node[];
  slug: string;
  top?: boolean;
}) {
  return (
    <ul
      className={
        top
          ? "divide-y divide-kth-line"
          : "ml-3 border-l-2 border-kth-line pl-4"
      }
    >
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

export async function generateMetadata({
  params,
}: PageProps<"/katalog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await db.catalogue.findUnique({
    where: { slug },
    select: { tabTitleSv: true },
  });
  return { title: c?.tabTitleSv ?? "Katalog" };
}

export default async function CataloguePage({
  params,
  searchParams,
}: PageProps<"/katalog/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const catalogue = await db.catalogue.findUnique({ where: { slug } });
  const cfg = getCatalogueConfig(slug);
  if (!catalogue || !cfg) notFound();
  const unit = unitFor(catalogue.kind);

  // "Gå till kort nr" form (GET ?pos=123)
  const pos = Number(typeof sp.pos === "string" ? sp.pos : NaN);
  if (Number.isInteger(pos) && pos >= 1)
    redirect(`/kort/${slug}/${Math.min(pos, catalogue.cardCount)}`);

  const subjects = await db.subject.findMany({
    where: { catalogueSlug: slug },
    orderBy: [{ position: "asc" }],
  });
  const tree = buildTree(subjects);
  const info = await db.catalogueInfo.findUnique({ where: { catalogueSlug: slug } });
  const samples = SAMPLE_SCANS[slug] ?? [];

  return (
    <div>
      <p className="text-sm">
        <Link href="/katalog" className="prose-link">
          Kataloger
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap items-start gap-x-12 gap-y-8">
        <div className="min-w-0 flex-1 basis-96">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            {yearLabel(cfg)}
          </h1>
          <p className="mt-1 text-xl font-semibold">{catalogueLabel(cfg)}</p>
          <p className="mt-3 max-w-3xl">
            {formatNumber(catalogue.imageCount)} {unit.many},{" "}
            {catalogue.kind === "SYSTEMATIC"
              ? "ordnade efter ämne."
              : "ordnade alfabetiskt och sökbara i hela texten."}
          </p>
          {info?.intro && (
            <div className="mt-4 max-w-3xl space-y-3 text-lg leading-snug">
              {info.intro.split(/\n{2,}/).map((paragraph, i) => (
                <p key={i} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4">
            <JumpForm
              slug={slug}
              max={catalogue.cardCount}
              unit={unit.one}
              fallbackAction={appUrl(`/katalog/${slug}`)}
              variant="catalogue"
            />
            <Link href={`/kort/${slug}/1`} className="prose-link py-2">
              Börja från första {unit.one === "sida" ? "sidan" : "kortet"}
            </Link>
            {catalogue.kind === "ALPHABETICAL" && (
              <Link href={`/?k=${slug}`} className="prose-link py-2">
                Sök i katalogen
              </Link>
            )}
          </div>
        </div>
        {samples.length > 0 && (
          <div
            className="relative mx-auto h-60 w-72 shrink-0 sm:mx-0"
           
          >
            {samples.map((position, i) => (
              <Link
                key={position}
                href={`/kort/${slug}/${position}`}
                className={`absolute transition-transform hover:-translate-y-1 motion-reduce:transition-none ${
                  catalogue.kind === "ALPHABETICAL"
                    ? i === 0
                      ? "left-0 top-0 w-64 -rotate-3"
                      : "right-0 top-20 w-64 rotate-[3deg]"
                    : "left-1/2 top-0 w-40 -translate-x-1/2 -rotate-2 hover:-translate-y-1"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl(slug, position, 480)}
                  alt={`${unit.cap} ${position} i katalogen ${yearLabel(cfg)}`}
                  className="scan block h-auto w-full rounded-sm bg-white"
                />
              </Link>
            ))}
          </div>
        )}
      </div>

      {tree.length > 0 && (
        <section className="mt-10" aria-labelledby="amnen">
          <h2 id="amnen" className="text-2xl">
            Ämnen
          </h2>
          <p className="mt-2 max-w-3xl">
            Välj ett ämne för att komma till dess första sida. Siffrorna visar
            vilka sidor ämnet omfattar.
          </p>
          <div className="card-shadow mt-4 rounded-xl bg-white px-5 py-2 sm:px-6">
            <SubjectList nodes={tree} slug={slug} top />
          </div>
        </section>
      )}
    </div>
  );
}
