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

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example env file and fill it in:

```bash
cp .env.example .env
npx auth secret   # writes/updates AUTH_SECRET in .env
```

`DATABASE_URL` already points at the bundled Docker Postgres (see below).

### 3. Start PostgreSQL

```bash
docker compose up -d
```

(Or point `DATABASE_URL` at any PostgreSQL instance you prefer.)

### 4. Create the database schema

```bash
npm run db:migrate    # creates tables from prisma/schema.prisma
```

### 5. Run the app

```bash
npm run dev
```

Open http://localhost:3000.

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
