/**
 * URLs for <img src>. <Link> adds BASE_PATH by itself, but a hand-built src does
 * not, so it is prefixed here (NEXT_PUBLIC_BASE_PATH is set from BASE_PATH in
 * next.config.ts).
 */
export const IMAGE_WIDTHS = [240, 480, 960, 1600] as const;

const base = () => process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** A card's picture, optionally scaled down */
export function imageUrl(slug: string, position: number, width?: (typeof IMAGE_WIDTHS)[number]): string {
  return `${base()}/api/image/${slug}/${position}${width ? `?w=${width}` : ""}`;
}

/**
 * A page of this app, for a hand-built <form action>. <Link> and redirect() add BASE_PATH by themselves, but a plain
 * form action does not, so under a path prefix (/cardcatalogue) it would end up on a 404.
 */
export function appUrl(path: string): string {
  return `${base()}${path}`;
}

/** A file in public/ */
export function assetUrl(path: string): string {
  return `${base()}${path}`;
}
