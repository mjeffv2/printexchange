# PrintExchange

A website that helps photographers **organise print exchanges and track who is
sending prints to whom**. Members sign up, build a profile, join (or organise) an
exchange round, get automatically matched, and then mark prints as shipped and
received.

### What it does

- **Profiles** — name, bio, location, and how far you'll trade: **local**,
  **regional** (e.g. the EU), or **international**.
- **Exchanges** — any member can start an exchange round (becoming its
  organiser), set its scope and an optional sign-up deadline, and others join.
- **Matching** — the organiser runs the match with one click. Everyone is paired
  in a single randomised cycle (a derangement): each member sends one print and
  receives one, and nobody is matched to themselves. Works for any group of two
  or more, odd or even.
- **Shipment tracking** — each member sees who they send to (with a contact email
  to arrange a postal address) and who they receive from. Senders mark prints
  **shipped** (with an optional tracking note); recipients confirm **received**.
- **Dashboard** — a single view of everything you're sending and receiving across
  all your exchanges.

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router, server actions)
- [Auth.js / NextAuth v5](https://authjs.dev/) — email + password (credentials)
- [Prisma](https://www.prisma.io/) ORM with **PostgreSQL**
- TypeScript, [Zod](https://zod.dev/) for validation, bcrypt for password hashing

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 18.18+ (Node 20+ recommended)
- [Docker](https://www.docker.com/) (for the bundled PostgreSQL), **or** your own
  PostgreSQL instance

### Quick start (fresh dev server)

Run these from the project root, top to bottom:

```bash
# 1. Install dependencies
npm install

# 2. Create your local env file, then generate an auth secret into it
cp .env.example .env
npx auth secret              # writes AUTH_SECRET into .env

# 3. Start PostgreSQL (bundled Docker container, user/pass/db = printexchange)
docker compose up -d

# 4. Create the database tables from the Prisma schema
npm run db:push

# 5. (Optional) Load demo photographers and exchanges
npm run db:seed

# 6. Start the dev server
npm run dev
```

Open **http://localhost:3000**.

If you ran the seed in step 5, log in with:

- **Email:** `alice@example.com`
- **Password:** `supersecret123`

### Port 5432 already in use? (`P1000: Authentication failed`)

This is the most common setup snag. If you already have a PostgreSQL installed
locally (very common on Windows/macOS), it occupies port 5432. The bundled
Docker container can't use that port, so your app connects to the **native**
Postgres instead — which has no `printexchange` user — and Prisma reports:

```
Error: P1000: Authentication failed against database server, the provided
database credentials for `printexchange` are not valid.
```

**Diagnose — find out what's on 5432:**

```bash
docker compose ps                 # is the "db" service Up? what host port does it map?

# Windows (PowerShell or Git Bash):
netstat -ano | findstr :5432      # note the PID(s) in the last column
tasklist | findstr <PID>          # postgres.exe = native install; com.docker* = Docker

# macOS / Linux:
lsof -i :5432
```

Seeing **two** listeners on 5432 (one `postgres.exe`, one Docker) confirms the
clash. Pick one of the fixes below.

**Fix A — run the bundled container on a different port (recommended; leaves
your existing Postgres untouched).** Set **both** of these in your `.env`:

```dotenv
DB_PORT=5433
DATABASE_URL="postgresql://printexchange:printexchange@localhost:5433/printexchange?schema=public"
```

Then recreate the container and continue:

```bash
docker compose down
docker compose up -d
docker compose ps                 # PORTS should now read 0.0.0.0:5433->5432/tcp
npm run db:push
npm run db:seed                   # optional
npm run dev
```

**Fix B — stop the native PostgreSQL so Docker can use 5432.**

- **Windows:** open `services.msc`, find **postgresql-x64-16** (or similar),
  **Stop** it (set Startup type to *Manual* to stop it auto-starting).
- **macOS (Homebrew):** `brew services stop postgresql`
- **Linux:** `sudo systemctl stop postgresql`

Then, because the Docker volume may have been created while the native server
was intercepting connections, recreate it cleanly:

```bash
docker compose down -v            # -v wipes the volume so credentials re-init
docker compose up -d
npm run db:push
npm run db:seed                   # optional
npm run dev
```

**Verify the container's credentials directly** (independent of which server the
app reaches):

```bash
docker compose exec db psql -U printexchange -d printexchange -c "select 'ok';"
```

> **Gotcha:** Prisma loads `.env`, but it will **not** override a `DATABASE_URL`
> that's already set in your shell or system environment. If edits to `.env`
> seem ignored, check `echo "$DATABASE_URL"` (or your OS environment variables)
> and `unset DATABASE_URL`.

### Other common issues

- **`Please make sure your database server is running` / `ECONNREFUSED`** —
  Postgres isn't up. Run `docker compose up -d` and check `docker compose ps`.
- **`MissingSecret` / `AUTH_SECRET` errors from Auth.js** — you skipped step 2.
  Run `npx auth secret` (it writes `AUTH_SECRET` into `.env`), or set any long
  random string there.
- **`@prisma/client did not initialize yet` / types missing** — run
  `npx prisma generate` (also runs automatically on `npm install` and
  `npm run build`).
- **Port 3000 already in use** — start the dev server on another port:
  `npm run dev -- -p 3001`.

### Resetting the database

Wipe all data and start clean:

```bash
docker compose down -v            # stops the container and deletes its data volume
docker compose up -d
npm run db:push
npm run db:seed                   # optional demo data
```

## Project structure

```
prisma/schema.prisma          Database schema (User, Exchange, ExchangeParticipant,
                              Assignment + ExchangeScope/Status/Shipment enums)
src/auth.ts                    Auth.js configuration (credentials provider)
src/lib/prisma.ts              PrismaClient singleton
src/lib/matching.ts            Derangement-based matching algorithm
src/lib/validation.ts          Zod schemas + exchange-scope metadata
src/lib/display.ts             Shared label/date formatting helpers
src/app/                       App Router pages
  page.tsx                     Landing page
  signup/ login/ profile/      Auth + profile (forms + server actions)
  exchanges/                   List, create, and exchange detail pages
    actions.ts                 Join, leave, match, close, ship, receive actions
    [id]/                      Exchange detail (join / match / track shipments)
    new/                       Create-exchange form
  dashboard/                   Aggregated sending/receiving view
  api/auth/[...nextauth]/      Auth.js route handler
```

## How an exchange works

1. A member opens **Start an exchange**, names it, picks a scope, and (optionally)
   a sign-up deadline. They become the organiser and are added as a participant.
2. Other members browse **Exchanges** and join the open ones.
3. When sign-ups close, the organiser clicks **Match participants**. Everyone is
   paired in a randomised cycle so each person sends to one member and receives
   from another, never themselves.
4. Each member opens the exchange (or their **Dashboard**) to see who they send
   to, contacts them for a postal address, and marks the print **shipped**.
5. Recipients confirm **received**. Once all prints arrive, the organiser closes
   the round.

## Available scripts

| Script             | Description                          |
| ------------------ | ------------------------------------ |
| `npm run dev`      | Start the dev server                 |
| `npm run build`    | Generate Prisma client + production build |
| `npm start`        | Run the production build             |
| `npm run db:migrate` | Create/apply migrations            |
| `npm run db:push`  | Push schema without a migration      |
| `npm run db:studio`| Open Prisma Studio                   |

## Roadmap

- Email notifications when matched / when a print is marked shipped
- Matching that respects members' scope preferences and locations
- Postal addresses stored (and shared only with your matched sender)
- Organiser tools: remind members, re-roll a match, handle drop-outs
