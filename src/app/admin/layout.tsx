import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser, roleOf } from "@/lib/auth";
import { atLeast, ROLE_LABEL } from "@/lib/roles";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const navLink = "rounded px-1 py-1 font-medium text-kth-blue hover:underline";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const role = user ? roleOf(user) : null;
  // The login page and "ingen behörighet" are shown without the menu.
  if (!user || !role) return children;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-kth-line pb-3">
        <nav aria-label="Admin" className="flex flex-wrap gap-x-6 gap-y-1">
          <Link href="/admin" className={navLink}>
            Översikt
          </Link>
          <Link href="/admin/kataloger" className={navLink}>
            Kataloger
          </Link>
          {atLeast(role, "redaktor") && (
            <Link href="/admin/kort" className={navLink}>
              Kort
            </Link>
          )}
          {atLeast(role, "it") && (
            <Link href="/admin/logg" className={navLink}>
              Ändringslogg
            </Link>
          )}
        </nav>
        <form
          action={logout}
          className="ml-auto flex items-center gap-3 text-sm"
        >
          <span>
            {user.name}, {ROLE_LABEL[role]}
          </span>
          <button
            type="submit"
            className="rounded-md border border-kth-line bg-white px-3 py-1.5 font-medium shadow-sm hover:bg-kth-pale"
          >
            Logga ut
          </button>
        </form>
      </div>
      {children}
    </div>
  );
}
