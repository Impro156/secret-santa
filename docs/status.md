# V1 development status

Current release branch: `development` / `main` (Next.js app deployed to Vercel production).

| Phase | Status | Evidence and remaining checks |
| --- | --- | --- |
| 0. Dedicated infrastructure | Complete with environment limitation | Dedicated GitHub repository, healthy Supabase project, and linked Vercel project; both Git branches exist; Vercel Node 22 and all three env scopes configured. Development and production currently share the same Supabase project. The dedicated project is in the Free-plan Supabase organization, which also contains separate Student Voice projects; its database and project ID are distinct. |
| 1. Application foundation | Complete | Next.js/React/TypeScript/Tailwind app; Supabase clients and auth callback; responsive public and feature pages; lint, TypeScript build, and local start/build verified. |
| 2. Database and security | Implemented; automated account-level review pending | Eleven migrations match hosted history; RLS enabled; security advisor reviewed; anon table select rejected; participant functions use hashed tokens, expiry, and scoped outputs. Authenticated cross-account and concurrent-operation tests remain in the E2E checklist. |
| 3. Organizer features | Implemented; live account E2E pending | Room creation, invitation lifecycle, roster/wishlist status, exclusions, preview/reroll/lock, completion/reset. Organizer signup and operations need verification after Supabase Auth callback configuration. |
| 4. Participant features | Implemented; live account E2E pending | Private join, profile and wishlist updates, locked-draw reveal. Invalid/no-cookie routes reject access; authenticated multi-participant isolation remains to be tested. |
| 5. Matching engine | Implemented and unit tested | Crypto-randomized augmenting-path matching; four tests cover derangement, exclusions, impossible configuration, and difficult valid matching. Database validates mappings on save. |
| 6. Design and accessibility | Implemented; visual device audit pending | Responsive layouts, form labels, status announcements, reduced-motion reveal and warm festive theme. Desktop/mobile/tablet visual and keyboard checks remain on the release smoke checklist because the desktop browser helper is unavailable. |
| 7. Testing and security review | Partial | Automated matching tests, lint/build/audit, anonymous boundaries, Supabase advisors. The full functional/security matrix and concurrency checks require an authenticated E2E session. |
| 8. Deployment | Deployed; operational settings and E2E pending | Preview and production READY; HTTPS, public routes and no-cookie API checks pass. A credential-free GitHub Actions uptime workflow checks the public home page and participant API every 15 minutes. Auth URL allow-list is not verified. The organization is on Supabase Free, which has no automatic backups; no scheduled manual backup is configured. |
| 9. V2 roadmap | Complete | Deferred features, dependencies, security impact, and relative effort documented in `docs/v2-roadmap.md`. |

## Immediate outstanding items

1. Set Supabase Auth Site URL to `https://secret-santa-liart-phi.vercel.app` and add `https://secret-santa-liart-phi.vercel.app/auth/callback` to Redirect URLs. The Supabase connector has no Auth URL settings operation and the browser helper cannot start.
2. Verify organizer signup/callback and sign-in on production, then perform a temporary three-or-more-participant exchange and validate exclusions, private previews, lock, reveal isolation, reset, and cleanup.
3. Choose a backup policy: approve a recurring Supabase Pro plan for automatic daily backups, or keep Free and establish scheduled CLI dumps with protected off-site storage. No service-role/DB credential is available in this workspace to configure a backup job.
4. Complete responsive/keyboard visual checks across phone, tablet, and desktop.

## Release files

Architecture and migrations are in `src/` and `supabase/migrations/`. Local setup, deployment, and recovery are in `docs/setup-and-deployment.md`; test results and smoke steps are in `docs/verification.md`. Keep this status file current when one of the remaining items is verified.
