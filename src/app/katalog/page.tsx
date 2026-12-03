import type { Metadata } from "next";
import { CatalogueList } from "@/components/catalogue-list";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Kataloger" };
export const dynamic = "force-dynamic";

export default async function CataloguesPage() {
  const catalogues = await db.catalogue.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">Kataloger</h1>
      <p className="mt-3 max-w-3xl text-lg leading-snug">
        Bibliotekets kortkataloger i fem delar. Den nyaste, 1913–1960, går att söka i fritt. De fyra äldre bläddrar du
        i via ämnen.
      </p>
      <div className="mt-8">
        <CatalogueList catalogues={catalogues} />
      </div>
    </div>
  );
}
