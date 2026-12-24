# Secret Santa development status

Current release branch: `development` / `main` (Next.js app deployed to Vercel production).

| Phase | Status | Evidence and remaining checks |
| --- | --- | --- |
| 0. Dedicated infrastructure | Complete with environment limitation | Dedicated GitHub repository, healthy Supabase project, and linked Vercel project; both Git branches exist; Vercel Node 22 and all three env scopes configured. Development and production currently share the same Supabase project. The dedicated project is in the Free-plan Supabase organization, which also contains separate Student Voice projects; its database and project ID are distinct. |
| 1. Application foundation | Complete | Next.js/React/TypeScript/Tailwind app; Supabase clients and auth callback; responsive public and feature pages; lint, TypeScript build, and local start/build verified. |
| 2. Database and security | V1 and V2 schemas deployed; account-level review pending | V2 adds organizer memberships, group constraints, verified email domains, announcements, hints, gift progress, party attendance, recovery, and CSV support. RLS remains enabled; authenticated cross-account and concurrent-operation tests remain outstanding. |
| 3. Organizer features | Implemented; live account E2E pending | Room creation, invitation lifecycle, roster/wishlist status, exclusions, preview/reroll/lock, completion/reset. Organizer signup and operations need verification after Supabase Auth callback configuration. |
| 4. Participant features | Implemented; live account E2E pending | Private join, profile and wishlist updates, locked-draw reveal. Invalid/no-cookie routes reject access; authenticated multi-participant isolation remains to be tested. |
| 5. Matching engine | Implemented and unit tested | Crypto-randomized augmenting-path matching covers derangement, exclusions, impossible configuration, difficult valid matching, and same-group avoidance. Database validates mappings on save. |
| 6. Design and accessibility | Implemented; visual audit passed, keyboard audit pending | Reviewed the production build at 320px, 390px, 768px, and 1440px. Fixed a header wrapping issue at 320px. Join and organizer sign-in layouts were also reviewed at 390px. Keyboard-only and screen-reader checks remain. |
| 7. Testing and security review | Partial | Automated matching tests, lint/build/audit, anonymous boundaries, Supabase advisors. The full functional/security matrix and concurrency checks require an authenticated E2E session. |
| 8. Deployment | V1 and V2 deployed; operational settings and authenticated E2E pending | Latest Vercel Production and Preview deployments are READY on commit `7ec2567`. HTTPS pages return 200; no-cookie participant routes return 401; invalid invite lookup returns 404. The uptime workflow checks the home page and participant API every 15 minutes. Auth URL allow-list is not verified. The encrypted weekly backup workflow skips until its three repository secrets are configured. |
| 9. V2 implementation | Deployed; authenticated feature verification pending | All eleven enhancement areas have database and UI paths. The hosted database has 18 migrations and local filenames match remote history. Automated draw tests, lint, build, dependency audit, preview checks, and public production checks pass. Account-level feature and privacy tests remain. See `docs/v2-roadmap.md`. |

## Immediate outstanding items

1. Set Supabase Auth Site URL to `https://secret-santa-liart-phi.vercel.app` and add `https://secret-santa-liart-phi.vercel.app/auth/callback` to Redirect URLs. The available Supabase connector has no Auth URL settings operation and the desktop browser helper cannot start.
2. Set and verify the Supabase Auth redirect allow-list, then run organizer and participant account flows in production: domain-gated joins, organizer roles, groups, CSV workflows, hints, scheduled reveal, recovery, and participant isolation.
3. Configure the encrypted backup workflow’s `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, and `SECRET_SANTA_BACKUP_PASSPHRASE` repository secrets. Free-plan automatic backups are unavailable; the no-cost weekly export workflow is now implemented but has not yet produced a backup artifact.
4. Complete keyboard-only and screen-reader checks.

## Release files

Architecture and migrations are in `src/` and `supabase/migrations/`. Local setup, deployment, and recovery are in `docs/setup-and-deployment.md`; test results and smoke steps are in `docs/verification.md`. Keep this status file current when one of the remaining items is verified.
