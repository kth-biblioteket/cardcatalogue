# cardcatalogue

KTH Bibliotekets gamla kortkataloger (1827–1960) som sök- och bläddringsbar webbapp. Ersätter de två
Softagent-sajterna `hosting.softagent.se/kth-1913` och `hosting.softagent.se/kth-1960`.

Next.js 16, React 19, Tailwind 4, Prisma och PostgreSQL 16, Docker. Samma uppsättning som
[publicomtools](../publicomtools).

## Rådata (`data/`, utanför git)

Bilder, OCR och JSON ligger i `DATA_DIR` (default `./data`) och ändras aldrig av appen. Mappen är 8 GB och
ignoreras av git.

```
data/
  1913-1960/                    209 141 kort, alfabetiskt, fulltextsökbart
    pictures/<NNN>/<NNNNNNNN>.jpg   1000 bilder per undermapp (kort 143106 → 143/00143106.jpg)
    ocr/<NNN>/<NNNNNNNN>.txt        OCR per kort (samma text finns även i cards.json)
    metadata/{cards,catalogue,subjects}.json
  1827-1913/                    fyra delkataloger, ordnade efter ämne, ingen OCR
    1848/  1849-1853/  1854-1887/  1888-1913/
      pictures/<NNNN>.jpg           platt
      metadata/{cards,catalogue,subjects}.json + subjects_sv.csv, subjects_en.csv
```

Mapplayouten och filnamnsreglerna finns i `src/lib/catalogues.ts`.

Kända egenheter i exporten (hanteras av `scripts/import.ts`):

- `cards.json` för 1848 listar 446 kort två gånger, och dubbletterna slås ihop.
- `cards.json` för 1849–1853 och 1854–1887 har fler rader (548) än det finns bilder (64 och 344). Rader utan bild
  hoppas över i de ämnesordnade katalogerna.
- `parent` i `subjects.json` är hela föräldraobjektet, inte bara ett id.
- OCR-texten börjar med ett osynligt BOM-tecken som tas bort.
- Bildfil med fel antal siffror i namnet räknas inte som bild till något kort.

## Lokal utveckling

```bash
cp .env.example .env                                   # fyll i DB_PASSWORD (och samma lösenord i DATABASE_URL)
docker compose -f docker-compose-dev.yml up -d cardcatalogue-db
npm install
npx prisma migrate dev
npm run import                                         # ca 50 s; kan köras om, alla fem kataloger
npm run dev                                            # http://localhost:3004
```

`npm run import -- 1913-1960` importerar bara en katalog. Importen ersätter katalogens kort och ämnen i en
transaktion.

## Sökning

PostgreSQL, inga externa tjänster. Indexen skapas av migrationen `*_init` (finns inte i `schema.prisma`).

- **Exakt:** `to_tsvector('simple', …)` med prefix (`polh*`).
- **Luddig:** `pg_trgm` `word_similarity`, som hittar kort trots OCR-fel (`Ghristopher` → Christopher).

Koden är `src/lib/search.ts`. Uttrycken där måste vara exakt desamma som i migrationens index, annars används de inte.

## Produktion

`docker-compose.yml` + `Dockerfile`, samma mönster som publicomtools: avbilden byggs av CI till
`ghcr.io/kth-biblioteket/cardcatalogue`, körs på `apps-net` bakom Traefik under `PATHPREFIX`. Rådata monteras
skrivskyddat från `/local/docker/cardcatalogue/data`. Efter första deployen och efter dataändringar:

```bash
docker compose exec cardcatalogue npx tsx scripts/import.ts
```

## Öppna punkter

- Åtta bilder (`00136121`–`00136128`) saknades i leveransen och hämtades från Softagent. En avklippt kopia av
  `00151103.jpg` ligger kvar i `data/_problems/`.
- "Beställ"-knappen från Softagent finns inte med än.
- UI:t är bara på svenska än. Svenska och engelska namn finns redan i databasen.
- Bilderna skalas om i farten med `sharp`. Lägg till en diskcache eller CDN om belastningen kräver det.
- Katalogtexterna (`description`/`about`, HTML från Softagent) är importerade men visas inte.
