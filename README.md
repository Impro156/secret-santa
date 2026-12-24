# Secret Santa

A private Secret Santa exchange for college friends, built with Next.js 16, React 19, TypeScript, Tailwind CSS, Supabase Auth, and PostgreSQL.

## Release status

- Dedicated GitHub, Supabase, and Vercel resources are provisioned and linked. The Supabase project is in Mumbai (`ap-south-1`); Vercel Functions run in `bom1`.
- Organizer email/password auth, room creation, private invitations, participant joining, nickname and wishlist editing, organizer-managed exclusions, constrained draw preview/reroll, atomic draw lock, private reveal, participant removal, invitation revocation, room completion, and reset are implemented.
- The hosted database has the V1 schema plus V2 migrations for email-domain restrictions, organizer memberships, group constraints, announcements, private hints, gift progress, reveal scheduling, party attendance, CSV workflows, and participant recovery. Every application table has RLS; scoped database functions enforce writes and participant privacy.
- Unit tests, lint, build, dependency audit, database advisors, and anonymous route/data boundary checks have been run. See [docs/verification.md](docs/verification.md).
- V1 and the planned V2 feature set are deployed at [secret-santa-liart-phi.vercel.app](https://secret-santa-liart-phi.vercel.app). Authenticated end-to-end verification remains pending.
- Supabase Auth’s production redirect allow-list still needs to be confirmed before account verification and account-dependent flows can be called live-verified; see [setup and deployment](docs/setup-and-deployment.md).

## Local setup

Use Node.js 22 or newer (`.nvmrc` pins 22) and npm 9 or newer.

```sh
npm ci
cp .env.example .env.local
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the dedicated Supabase project. They are public client configuration values; database RLS and RPC authorization enforce access. The app does not require a service-role key. Never put one in a `NEXT_PUBLIC_` variable or commit it.

```sh
npm run dev
npm run lint
npm run test
npm run build
```

## Documentation

- [Project setup and deployment](docs/setup-and-deployment.md)
- [Architecture and database security](docs/architecture.md)
- [Organizer and participant workflows](docs/workflows.md)
- [Verification, known limits, and operations](docs/verification.md)
- [V1 phase status](docs/status.md)
- [Competitor research and V1 positioning](docs/competitor-research.md)
- [V2 roadmap](docs/v2-roadmap.md)

## Environment variables

| Variable | Use | Secret? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key | No |

Vercel has these values configured for development, preview, and production. Server-side secrets should be added only when a feature needs them and only through Vercel encrypted environment settings.

## Branches

- `development` is the implementation and preview branch.
- `main` is the configured Vercel production branch.

See the deployment guide before changing branches or production configuration.
