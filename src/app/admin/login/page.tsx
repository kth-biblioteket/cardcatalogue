import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { appUrl } from "@/lib/urls";

export const metadata: Metadata = { title: "Logga in" };

export default async function LoginPage({
  searchParams,
}: PageProps<"/admin/login">) {
  const { error } = await searchParams;
  if (await getCurrentUser()) redirect("/admin");

  // KTH login is handled by librarytools-auth at the sibling path /mrbs, not under this app's basePath: the href has no
  // basePath, but the paths it sends the browser back to must be full paths including it.
  const kthLoginHref = `/mrbs/login?returnTo=${encodeURIComponent(appUrl("/admin"))}&errorTo=${encodeURIComponent(
    appUrl("/admin/login"),
  )}`;
  const oidcEnabled = Boolean(process.env.KTH_AUTH_JWKS_URL);

  return (
    <div className="mx-auto max-w-md pt-8">
      <h1 className="text-3xl font-extrabold">Logga in</h1>
      <p className="mt-3 text-lg leading-snug">
        Administrationen av Kortkatalogen är bara för personal.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-5 rounded-md bg-red-50 px-4 py-3 font-medium text-red-900"
        >
          {error === "oidc_state"
            ? "Inloggningen tog för lång tid. Försök igen."
            : "Inloggningen misslyckades. Försök igen."}
        </p>
      )}
      {oidcEnabled ? (
        <a
          href={kthLoginHref}
          className="mt-7 inline-flex h-12 items-center rounded-md bg-kth-blue px-8 text-base font-medium text-white shadow hover:bg-kth-blue/90"
        >
          Logga in med KTH-konto
        </a>
      ) : (
        <p className="mt-6 text-kth-muted">
          KTH-inloggning är inte konfigurerad (KTH_AUTH_JWKS_URL).
        </p>
      )}
    </div>
  );
}
