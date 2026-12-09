import type { Metadata } from "next";
import { CatalogueList } from "@/components/catalogue-list";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Äldre kataloger 1827–1913" };
export const dynamic = "force-dynamic";

export default async function OlderCataloguesPage() {
  const catalogues = await db.catalogue.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">Äldre kataloger 1827–1913</h1>
      <div className="mt-8">
        <CatalogueList catalogues={catalogues} onlyOlder />
      </div>
    </div>
  );
}
