import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Ändringslogg" };

export default async function AdminLogPage() {
  await requireRole("it");
  const entries = await db.adminLog.findMany({
    orderBy: { at: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">Ändringslogg</h1>
      <p className="mt-3 text-lg">
        De senaste {entries.length} ändringarna i administrationen.
      </p>
      <div className="card-shadow mt-6 overflow-x-auto rounded-xl bg-white">
        <table className="w-full min-w-[40rem] text-left">
          <caption className="sr-only">Ändringar i administrationen</caption>
          <thead>
            <tr className="border-b border-kth-line text-sm text-kth-muted">
              <th scope="col" className="px-5 py-3 font-medium">
                När
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Av
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Vad
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Ändring
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-kth-line">
            {entries.map((e) => (
              <tr key={e.id}>
                <td className="px-5 py-3 whitespace-nowrap">
                  {e.at.toLocaleString("sv-SE")}
                </td>
                <td className="px-5 py-3">{e.who}</td>
                <td className="px-5 py-3">{e.target}</td>
                <td className="px-5 py-3">{e.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
