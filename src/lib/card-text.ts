/** What the search runs on: the OCR text and the index word of the card. Used by the import and the admin pages. */
export function searchTextOf(
  ocrText: string | null | undefined,
  indexText: string | null | undefined,
): string | null {
  return [ocrText, indexText].filter(Boolean).join("\n") || null;
}
