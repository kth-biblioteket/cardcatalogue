# cardcatalogue

Webbapp för KTH Bibliotekets inskannade kortkataloger 1827–1960. Se README.md för layout, körning och egenheter i datan.

- Stack: Next.js 16 (App Router, `params`/`searchParams` är Promises), React 19, Tailwind 4, Prisma 6 (generatorn
  `prisma-client`, importera från `@/generated/prisma/client`), PostgreSQL 16. Node 22.23.2 (`.nvmrc`).
- Språk: svenska i UI, kommentarer och README. Kod och identifierare på engelska.
- `data/` (8 GB bilder, OCR, JSON) är rådata: ändra eller ta bort aldrig något där utan att fråga. Den är ignorerad av git
  och av `.dockerignore`.
- Nya sökindex läggs som råa SQL-rader i en migration (se `*_init`). Uttrycken i `src/lib/search.ts` måste matcha dem.
- Dev: `npm run dev` på port 3004, databasen via `docker-compose-dev.yml` på port 5436, `.env` från `.env.example`.
- Kontroller innan något är klart: `npx tsc --noEmit`, `npx eslint`, `npm run build`.
