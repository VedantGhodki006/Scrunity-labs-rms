# Scrunity Labs money tracker

What clients pay, what we spend, and what is left. Next.js, Neon Postgres, Drizzle, Better Auth.

## Start it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values.
3. `npm run db:migrate`
4. `npm run dev`, then open http://localhost:3000/sign-up and use the `SIGN_UP_CODE` you set

Everyone with an account sees and can change the same things. There are no roles.
Creating an account at `/sign-up` needs the team code in `SIGN_UP_CODE`; without one set, sign-up is off.
To stop new sign-ups with an old code, change it. Existing accounts are not affected.

## Commands

| Command | What it does |
| --- | --- |
| `npm run db:generate` | Writes a new migration after `src/db/schema.ts` changes. Commit the result. |
| `npm run db:migrate` | Applies migrations, over the direct connection. |
| `npm run db:seed` | Adds sample data. Refuses if the database already has any. |
| `npm run user:add` | Adds someone from the terminal, without the team code. |
| `npm run user:reset-password` | Sets a new password and signs that person out everywhere. |
| `npm test` | Amount parsing, dates in the list, and totals. Totals run in a transaction that is rolled back. |
| `npm run typecheck`, `npm run lint`, `npm run build` | Checks. |

Every command uses the database in `.env.local`. Never use `drizzle-kit push`.

## Deploy

1. Set `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` on the host.
   `BETTER_AUTH_URL` is the public address, and the secret should be a new one: `openssl rand -base64 32`.
   Set `SIGN_UP_CODE` too, so people can create accounts: `openssl rand -hex 12`.
2. Run `npm run db:migrate` against the production database before the new version goes live.
3. Deploy. The build never touches the database.

## Where things are

- `src/db` – tables and migrations
- `src/server/queries`, `src/server/actions` – all reads and writes. Each one checks the session.
- `src/lib/money.ts` – amounts are whole paise. Parsing and formatting live here.
- `src/lib/ledger.ts` – groups, profit, and changes shown before the server replies
- `src/components` – screens
