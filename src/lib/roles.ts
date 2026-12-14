/**
 * Who may do what on the admin pages. A higher role can do everything the lower ones can:
 * - innehall (Innehåll): write the texts about the catalogues
 * - redaktor (Redaktör): also hide cards and correct their OCR text
 * - it (IT): everything, also the log of changes
 */
export type Role = "innehall" | "redaktor" | "it";

const RANK: Record<Role, number> = { innehall: 1, redaktor: 2, it: 3 };

export const ROLE_LABEL: Record<Role, string> = {
  innehall: "Innehåll",
  redaktor: "Redaktör",
  it: "IT",
};

export function atLeast(role: Role | null, min: Role): boolean {
  return role !== null && RANK[role] >= RANK[min];
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && value in RANK;
}
