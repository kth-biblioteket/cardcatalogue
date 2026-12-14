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
  1827-1913/                    fyra delkataloger, ordnade efter ämne, ingen OCR i exporten
    1848/  1849-1853/  1854-1887/  1888-1913/
      pictures/<NNNN>.jpg           platt
      metadata/{cards,catalogue,subjects}.json + subjects_sv.csv, subjects_en.csv
  ocr-old/                      egen OCR för de fyra äldre katalogerna (skapas av scripts/ocr-old.sh)
    1848/  1849-1853/  1854-1887/  1888-1913/
      <NNNN>.txt                    tesseract, 1950 sidor
```

`ocr-old/` är inte en del av leveransen utan vår egen text. Den läses av importen (`OCR_DIR`, som standard
`DATA_DIR/ocr-old`) och måste följa med när `data/` kopieras till servern. Utan den blir de äldre katalogerna utan
OCR vid nästa import. Skapa om den med `scripts/ocr-old.sh` (kräver `tesseract` med språken swe, deu, fra, eng och lat,
cirka 10 minuter).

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

Beställningsformuläret skickar mejl via SMTP. Utan `SMTP_HOST` skrivs mejlet bara till loggen. Vill du prova
formuläret lokalt med `npm run dev` lägger du `ORDER_TO=någon@adress` i `.env` (Next läser bara `.env`). Kör du appen
i Docker lägger du inställningarna i `cardcatalogue.env` (kopiera `cardcatalogue.env.example`).

`npm run import -- 1913-1960` importerar bara en katalog. Importen ersätter katalogens kort och ämnen i en
transaktion. Det som har ändrats på adminsidorna (dolda kort, rättad text) finns kvar: importen lägger tillbaka det.

## Administration (`/admin`)

Personalen loggar in med sitt KTH-konto och kan skriva en text om varje katalog, dölja kort och rätta den maskinlästa
texten på dem. Inloggningen fungerar som i publicomtools: `librarytools-auth` (`/mrbs/login`) sköter inloggningen,
`src/proxy.ts` verifierar dess token (`kth_identity`) och appen sparar inloggningen i en egen signerad cookie
(`cardcatalogue_session`). Det finns ingen användartabell, rollen avgörs vid varje anrop.

| Roll | Får |
| --- | --- |
| Innehåll (`CONTENT_*`) | skriva texter om katalogerna |
| Redaktör (`EDITOR_*`) | också dölja kort och rätta texten på dem |
| IT (`IT_*`) | allt, och se ändringsloggen |

Roller sätts i `cardcatalogue.env` med e-postadresser (`IT_EMAILS`, `EDITOR_EMAILS`, `CONTENT_EMAILS`) och/eller
KTH-grupper (`IT_GROUPS`, …); den högsta rollen gäller. Se `cardcatalogue.env.example`. Lokalt med `npm run dev` ger
`DEV_AUTH_BYPASS=true` i `.env` en inloggad admin utan KTH-inloggning (`DEV_ROLE` väljer roll).

Ändringarna sparas i tabellerna `CardEdit`, `CatalogueInfo` och `AdminLog`, inte bara på korten, eftersom importen
raderar och återskapar korten. En rättning skrivs både dit och på kortet, så sökningen ser den direkt.

## Databas

**Lösenord.** Lokalt duger vad som helst. På servern genererar du ett eget, bara bokstäver och siffror så
att det fungerar i `DATABASE_URL`:

```bash
openssl rand -hex 24
```

Lösenordet läggs i `DB_PASSWORD` i `.env` (samma värde i `DATABASE_URL` lokalt). Postgres sätter det första gången
volymen skapas. Räcker inte att ändra filen senare: byt lösenordet i databasen, eller radera volymen och importera om.

**pgAdmin (lokalt).** Dev-databasen publiceras på port 5436. Registrera en server med host `localhost`, port `5436`,
databas och användare `cardcatalogue` och lösenordet från `.env`. Produktionsdatabasen publiceras inte utanför Docker.
Titta i den via SSH-tunnel eller `docker compose exec cardcatalogue-db psql -U cardcatalogue`.

## Sökning

PostgreSQL, inga externa tjänster. Indexen skapas av migrationen `*_init` (finns inte i `schema.prisma`).

- **Exakt:** `to_tsvector('simple', …)` med prefix (`polh*`).
- **Luddig:** `pg_trgm` `word_similarity`, som hittar kort trots OCR-fel (`Ghristopher` → Christopher).

Koden är `src/lib/search.ts`. Uttrycken där måste vara exakt desamma som i migrationens index, annars används de inte.

## Produktion

`docker-compose.yml` + `Dockerfile`, samma mönster som publicomtools: avbilden byggs av CI till
`ghcr.io/kth-biblioteket/cardcatalogue`, körs på `apps-net` bakom Traefik under `PATHPREFIX`.

Servern behöver två filer bredvid `docker-compose.yml`: `.env` (från `.env.example`, för Compose) och
`cardcatalogue.env` (från `cardcatalogue.env.example`, läggs i containern: mejlinställningar för
beställningsformuläret). Serverns `.env` har bara `TZ`, `DB_*`, `REPO_TYPE`, `DOMAIN_NAME` och `PATHPREFIX`. Ta inte
med `DATABASE_URL` och `DATA_DIR`: Compose bygger den första och `Dockerfile` sätter den andra.

### Driftsättning

Push till `main` bygger en bild till `ghcr.io/kth-biblioteket/cardcatalogue` och driftsätter på `apps.lib.kth.se` via
webhook (`.github/workflows/deploy_main.yml`). Push till `ref` gör samma sak på `apps-ref.lib.kth.se`
(`deploy_ref.yml`). Migreringar körs automatiskt när containern startar. Importen av rådata körs för hand, se nedan.

Första gången:

1. Secrets i GitHub: `DEPLOY_TOKEN` och `WEBHOOK_SECRET` (samma som för de andra apparna). Ligger de på
   organisationsnivå ger du repot åtkomst: organisationen, Settings, Secrets and variables, Actions, klicka på
   pennan (Edit) vid secreten, Repository access. Står det "Selected repositories" lägger du till `cardcatalogue`. Gör det för
   båda secrets (kräver ägare eller admin i organisationen, och repot måste finnas). Annars läggs de in per repo
   under repots egna Settings, Secrets and variables, Actions.
2. Webhook-mottagaren (`api.lib.kth.se`, `api-ref.lib.kth.se`) väljer app på repots namn och kör `deploy.sh` i
   `/local/docker/cardcatalogue` på servern. Där behöver inget konfigureras, men `docker-compose.yml` måste ligga i
   den mappen. Saknas den skriver skriptet ändå "Deployment completed successfully", så ett grönt `deploy`-jobb i
   GitHub visar bara att anropet skickades, inte att något startade.
3. Lägg `docker-compose.yml`, `.env` och `cardcatalogue.env` i en katalog för appen på servern.
4. Kopiera data till servern (nedan).
5. Pusha till `ref` (eller `main`). **Bara driftsättningen misslyckas första gången**: bygget går igenom och bilden pushas, men
   paketet i ghcr.io blir privat första gången (bygget loggar in med `DEPLOY_TOKEN`), och servern kan då inte hämta
   bilden. Gör paketet publikt: GitHub, organisationen `kth-biblioteket`, Packages, `cardcatalogue`, Package settings,
   Change visibility, Public. Kör sedan om körningen (Actions, den misslyckade körningen, Re-run all jobs) eller pusha
   igen. Efter det räcker en push. Det här görs bara en gång: `ref` och `main` delar paket.
6. Kör `docker compose up -d` på servern om containern inte redan startats av webhooken, och sedan importen (nedan).

Bildtaggen i `docker-compose.yml` är `${REPO_TYPE}` från `.env`, och CI sätter den till grenens namn: `ref` på
referensservern och `main` i produktion. Det finns ingen `latest`-tagg. Står det fel i `.env` svarar Docker
"manifest unknown".

### Kopiera data till servern

Rådata monteras skrivskyddat från `/local/docker/cardcatalogue/data`, som containern ser som `/data` (`DATA_DIR`).
Mappen ska ha samma layout som `data/` ovan: `1913-1960/`, `1827-1913/` och `ocr-old/` direkt under den.
`_problems/` behövs inte på servern. Utan `ocr-old/` blir de äldre katalogerna utan OCR vid nästa import.

Kopieringen görs för hand, från din dator. Kommandona nedan använder SSH-aliaset `apps-ref` (referensservern):
**byt ut det mot aktuell server**, till exempel `<användare>@<server>` eller ett annat alias i `~/.ssh/config`.
Kör `rsync`-kommandona från projektets rotmapp (där `data/` ligger), så att `data/` pekar på rätt mapp.

Mapparna under `/local/docker/` skapas med `sudo` och ägs av `root`, och din SSH-användare ska inte äga dem. För att
`rsync` ska få skriva ger du därför mappen till din användare bara medan kopieringen pågår och tar tillbaka den
efteråt. `sudo` kräver lösenord, så `ssh -t` behövs, och `sudo` går inte att använda inuti `rsync`. Gå inte via
hemkatalogen: den ligger på rotdisken, som är för liten för 7 GB.

1. Skapa mappen och ge den till din användare, tillfälligt:

   ```bash
   ssh -t apps-ref 'sudo mkdir -p /local/docker/cardcatalogue/data && sudo chown "$(whoami)" /local/docker/cardcatalogue/data'
   ```

2. Provkör. `-n` kopierar ingenting utan visar bara vad som skulle kopieras. Behåll snedstrecket efter `data/`: det gör att innehållet
   kopieras och inte mappen i sig:

   ```bash
   rsync -avhn --no-owner --no-group --exclude _problems --exclude .gitignore data/ apps-ref:/local/docker/cardcatalogue/data/
   ```

3. Kopiera på riktigt, samma kommando utan `-n` och med `--progress`. Cirka 7 GB första gången. Avbryts det kör du
   samma kommando igen, så fortsätter `rsync` där det slutade. Lägg inte till `--delete`, det raderar filer på servern
   som inte finns lokalt:

   ```bash
   rsync -avh --progress --no-owner --no-group --exclude _problems --exclude .gitignore data/ apps-ref:/local/docker/cardcatalogue/data/
   ```

4. Ge tillbaka mappen till `root`:

   ```bash
   ssh -t apps-ref 'sudo chown -R root:root /local/docker/cardcatalogue/data'
   ```

5. Kontrollera på servern. Du ska se `1913-1960` (cirka 6,4 GB), `1827-1913` (cirka 800 MB) och `ocr-old` (cirka 7 MB), men
   ingen `_problems`, och 1 950 textfiler i `ocr-old`. Kontrollera också att `/local` har gott om plats kvar:

   ```bash
   ssh apps-ref "du -sh /local/docker/cardcatalogue/data/*; find /local/docker/cardcatalogue/data/ocr-old -name '*.txt' | wc -l; df -h /local"
   ```

Vid en senare uppdatering av datan gör du om steg 1 (utan `mkdir`, bara `chown`), 3, 4 och 5.

Efter första deployen och efter dataändringar körs importen:

```bash
docker compose exec cardcatalogue npx tsx scripts/import.ts
```

## Öppna punkter

- Åtta bilder (`00136121`–`00136128`) saknades i leveransen och hämtades från Softagent. En avklippt kopia av
  `00151103.jpg` ligger kvar i `data/_problems/`.
- "Beställ"-knappen från Softagent finns inte med än.
- UI:t är bara på svenska än. Svenska och engelska namn finns redan i databasen.
- Bilderna skalas om i farten med `sharp`. Lägg till en diskcache eller CDN om belastningen kräver det.
- Katalogtexterna (`description`/`about`, HTML från Softagent) är importerade men visas inte. Texterna som skrivs på
  adminsidan (`CatalogueInfo`) visas.
- Beställningar sparas inte, de skickas bara som mejl.
