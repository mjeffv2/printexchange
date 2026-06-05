# PrintExchange

A website that helps photographers exchange physical prints. Members sign up,
build a profile, and set how far they're willing to trade — **local**,
**regional** (e.g. the EU), or **international**.

This is the first milestone: **authentication + profiles**. Listings, matching,
and discovery are planned for later iterations.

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
prisma/schema.prisma          Database schema (User + ExchangeScope enum)
src/auth.ts                    Auth.js configuration (credentials provider)
src/lib/prisma.ts              PrismaClient singleton
src/lib/validation.ts         Zod schemas + exchange-scope metadata
src/app/                       App Router pages
  page.tsx                     Landing page
  signup/                      Sign-up form + server action
  login/                       Log-in form + server action
  profile/                     Protected profile editor + server action
  api/auth/[...nextauth]/      Auth.js route handler
```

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

- Print listings (upload photos, descriptions)
- Browse & discovery filtered by region preference
- Exchange proposals and tracking
