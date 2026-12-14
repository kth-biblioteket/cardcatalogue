import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, roleOf } from "@/lib/auth";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Ingen behörighet" };

export default async function ForbiddenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (roleOf(user)) redirect("/admin");

  return (
    <div className="mx-auto max-w-md pt-8">
      <h1 className="text-3xl font-extrabold">Ingen behörighet</h1>
      <p className="mt-3 text-lg leading-snug">
        Du är inloggad som {user.email}, men kontot har inte behörighet till
        administrationen. Kontakta den som förvaltar Kortkatalogen.
      </p>
      {/* Behörigheten (grupperna) läses vid inloggningen: logga ut och in igen efter en ändring */}
      <form action={logout} className="mt-6">
        <button
          type="submit"
          className="h-10 rounded-md border border-kth-line bg-white px-5 text-sm font-medium shadow-sm hover:bg-kth-pale"
        >
          Logga ut
        </button>
      </form>
    </div>
  );
}
