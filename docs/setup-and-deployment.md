# Project setup and deployment

## Dedicated infrastructure

| Service | Resource | Configuration |
| --- | --- | --- |
| GitHub | `Impro156/secret-santa` | `development` for preview; `main` for production |
| Supabase | `secret-santa` (`xlilkliqekrlcdgrwmaz`) | Mumbai / `ap-south-1` |
| Vercel | `secret-santa` | Linked to the GitHub repository; production at `https://secret-santa-liart-phi.vercel.app`; function region `bom1`; Node.js 22 |

These are dedicated Secret Santa resources. No portfolio or Student Voice project is used. Vercel has the Supabase URL and publishable key in Development, Preview, and Production scopes. `NEXT_PUBLIC_SITE_URL` is set to the production origin in Vercel Production; Vercel preview links use the deployment's `VERCEL_URL`. No service-role key is needed by V1.

## Local development

1. Install Node 22 and npm 9+.
2. Clone the repository and check out `development`.
3. Run `npm ci`.
4. Copy `.env.example` to `.env.local` and enter the Supabase project URL and publishable key. Keep `NEXT_PUBLIC_SITE_URL=http://localhost:3000` for local invite links.
5. Run `npm run dev`, then open `http://localhost:3000`.
6. Run `npm run test`, `npm run lint`, and `npm run build` before publishing changes.

`.env.local` is ignored by Git. Do not commit credentials. The anon/publishable key is intentionally browser-visible; it grants no table access without the RLS policies and scoped RPCs described in [architecture.md](architecture.md).

## Database migrations

Migration files in `supabase/migrations/` are ordered by timestamp and match the migration history in the hosted project. For a schema change:

1. Review the current schema, policies, and function grants.
2. Add a new forward-only migration. Avoid editing a migration already applied to a shared database.
3. Apply it first to a non-production project when one is available; inspect the SQL result and Supabase security/performance advisors.
4. Confirm local migration history and remote migration history agree.
5. Run application tests/build, then deploy the matching code.

V1 and V2 migrations have been applied to the dedicated project through Supabase MCP, and all 20 migration names/versions match the repository. GitHub CI runs lint, unit tests, and a production build on pull requests and pushes to `main`; the build uses harmless placeholder Supabase values and no production credentials. There is no second Supabase project configured for staging; preview deployments therefore use the same hosted project. Keep test data clearly labeled and remove it after verification.

## Vercel release

Vercel is connected to `Impro156/secret-santa`; pushes to `development` create a preview and pushes to `main` create production deployments. Confirm the project ID and branch target before a release. Vercel project: `secret-santa` (`prj_s5AroS7fFD6IQPc9GNbbPbUme7Mp`).

Release sequence:

1. Wait for GitHub CI to pass lint, draw tests, and the optimized build under Node 22.
2. Push completed changes to `development`; inspect the preview build and routes.
3. In Supabase **Authentication → URL Configuration**, set Site URL to `https://secret-santa-liart-phi.vercel.app` and add the exact production callback `https://secret-santa-liart-phi.vercel.app/auth/callback`. Add localhost and the exact preview callback only if those environments need signup. Do not use a broad wildcard.
4. Promote the verified source to `main`, then inspect the production build and logs.
5. Check the home page, organizer redirect, join page, and unauthenticated participant API response over HTTPS.
6. Complete an organizer and participant end-to-end exchange using a clearly labeled temporary room, then remove or reset it.

The default `secret-santa.vercel.app` name was already owned by another Vercel project, so Vercel assigned the project domain `secret-santa-liart-phi.vercel.app`. The deployed project domain is verified and publicly reachable. Supabase Auth URL configuration could not be inspected or changed using the available project connector, which exposes database and project operations but no Auth URL settings. A safe recovery request against a nonexistent `.invalid` email returned a generic 200 and did not establish whether callback redirects are allow-listed. Set the exact Site URL and callback above in Supabase before relying on organizer signup.

## Troubleshooting

- **Auth callback says redirect URL is not allowed:** add the exact deployed origin and `/auth/callback` pattern in Supabase Auth URL configuration; keep localhost for development.
- **Participant link does not open a session:** preserve the URL fragment containing the invite token when copying the link. The token is intentionally read in the browser and exchanged for a secure, HTTP-only cookie.
- **Draft does not appear or Lock draw stays disabled:** refresh the room page, click Generate draft, and read the error/status message below the draw section. The lock action enables only after the database accepts a valid draft. If it still fails, check the latest CI deployment and Supabase `organizer_save_draw` logs; the deployed migration counts mapping keys using `jsonb_object_keys`.
- **Scheduled reveal:** set and save the desired future reveal time under **More room features → Reveal and party** while the room is open, then generate and lock the draw. The save control is disabled for completed/reset rooms. Without a saved schedule, a locked draw can be revealed immediately.
- **Vercel preview is protected:** use the Vercel project’s preview access mechanism for checks. Public production access must be verified separately from preview access.
- **Migration discrepancy:** stop release work, compare the migration history and schema, and add a forward migration to reconcile; do not edit or replay a migration already applied remotely.

## Recovery and backups

The Supabase organization is currently on the Free plan. Supabase documents that Free projects have no automatic daily database backups or PITR. The weekly encrypted backup secrets are configured in GitHub repository **Settings → Secrets and variables → Actions**. The secret names and purposes are:

| Secret | Value |
| --- | --- |
| `SUPABASE_ACCESS_TOKEN` | A project-scoped Supabase access token with project read and database pooling configuration read permissions |
| `SUPABASE_DB_PASSWORD` | The database password for the dedicated `secret-santa` project |
| `SECRET_SANTA_BACKUP_PASSPHRASE` | A strong random passphrase, stored separately in a password manager |

The first manual backup run completed successfully on 2026-12-24. GitHub Actions linked the dedicated Supabase project, dumped `public`, `auth`, and `extensions`, encrypted the archive with AES-256, and uploaded [artifact `secret-santa-db-51558310754`](https://github.com/Impro156/secret-santa/actions/runs/51558310754/artifacts/17756367492) with a SHA-256 checksum. The artifact is 22,834 bytes and expires on 2027-03-24. The scheduled workflow runs weekly and retains artifacts for 90 days. It skips when any of the three secrets is missing. The workflow dumps the `public`, `auth`, and `extensions` schemas, encrypts the archive, uploads only the encrypted file and its checksum, then removes plaintext from the runner. Supabase recommends free-tier projects regularly export data with the CLI and maintain off-site backups. Automatic daily backups require a paid plan; Supabase currently lists Pro at $25/month. PITR is a separate paid add-on and is not required for daily backups. No plan upgrade has been made.

To restore a downloaded artifact, verify its checksum, decrypt it with the passphrase, extract the archive, and restore it to a separate Supabase project before considering a production restore. Do not restore over production until the data and application compatibility have been reviewed.

Keep migrations in Git as the reproducible schema history. Vercel deployments are immutable and can be rolled back from the project dashboard; a code rollback does not roll back database migrations.
