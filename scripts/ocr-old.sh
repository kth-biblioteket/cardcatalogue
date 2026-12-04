#!/usr/bin/env bash
# OCR för de fyra äldre katalogerna (1827–1913) med tesseract.
# Läser bilder ur $DATA_DIR/1827-1913/<katalog>/pictures och skriver text till $OCR_DIR/<katalog>/NNNN.txt,
# som standard $DATA_DIR/ocr-old. Bilder och metadata ändras aldrig, bara den egna mappen ocr-old skapas.
# Redan körda sidor hoppas över, så skriptet kan avbrytas och startas om.
# Användning: scripts/ocr-old.sh [antal-sidor-per-katalog]   (utan argument: alla)
set -euo pipefail
DATA_DIR="${DATA_DIR:-./data}"
OCR_DIR="${OCR_DIR:-$DATA_DIR/ocr-old}"
LIMIT="${1:-0}"
JOBS="${JOBS:-8}"

ocr_one() {
  img="$1"; out="$2"
  [ -s "$out.txt" ] && return 0
  mkdir -p "$(dirname "$out")"
  OMP_THREAD_LIMIT=1 tesseract "$img" "$out.tmp" -l swe+deu+fra+eng+lat --psm 4 >/dev/null 2>&1 \
    && mv "$out.tmp.txt" "$out.txt"
}
export -f ocr_one

for dir in 1848 1849-1853 1854-1887 1888-1913; do
  ls "$DATA_DIR/1827-1913/$dir/pictures" | grep -E '\.jpg$' | { if [ "$LIMIT" -gt 0 ]; then head -n "$LIMIT"; else cat; fi; } |
    while read -r f; do printf '%s\0%s\0' "$DATA_DIR/1827-1913/$dir/pictures/$f" "$OCR_DIR/$dir/${f%.jpg}"; done
done | xargs -0 -n 2 -P "$JOBS" bash -c 'ocr_one "$0" "$1"'
echo "klart: $(find "$OCR_DIR" -name '*.txt' | wc -l) sidor"
