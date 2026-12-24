# Secret Santa development status

Current release branch: `development` / `main` (Next.js app deployed to Vercel production).

| Phase | Status | Evidence and remaining checks |
| --- | --- | --- |
| 0. Dedicated infrastructure | Complete with environment limitation | Dedicated GitHub repository, healthy Supabase project, and linked Vercel project; both Git branches exist; Vercel Node 22 and all three env scopes configured. Development and production currently share the same Supabase project. The dedicated project is in the Free-plan Supabase organization, which also contains separate Student Voice projects; its database and project ID are distinct. |
| 1. Application foundation | Complete | Next.js/React/TypeScript/Tailwind app; Supabase clients and auth callback; responsive public and feature pages. GitHub CI now runs lint, the draw test suite, and the production build on pushes to `main` and pull requests; current CI run passes. Organizer routes render dynamically so Supabase session time reads do not fail during prerendering. |
| 2. Database and security | 20 migrations deployed; account-level review pending | All 14 public tables have RLS enabled. A forward migration fixed draft persistence by replacing the unsupported `jsonb_object_length` call with a count of `jsonb_object_keys`; the hosted draw, lock, scheduled-gate, private-reveal, and invalid-token paths now pass database checks. Supabase reports no critical findings; 13 warnings identify the intended token-scoped participant RPCs. Authenticated cross-account and concurrency tests remain outstanding. |
| 3. Organizer features | Implemented; live browser E2E pending | Room creation, invitations, roster/wishlist status, exclusions, preview/reroll/lock, completion/reset. The production database confirms one organizer-owned open room with 12 active participants. The lock control stays visible and enables after a valid draft is returned. Authenticated browser confirmation remains pending. |
| 4. Participant features | Implemented; live browser E2E pending | Private join, profile and wishlist updates, locked-draw reveal. Database checks confirmed reveal withholding before its scheduled time, one match returned for one test token after the gate, and zero rows for an invalid token. Participant-to-participant isolation in a signed-in browser remains to be tested. |
| 5. Matching engine | Implemented and unit tested | Crypto-randomized augmenting-path matching covers derangement, exclusions, impossible configuration, difficult valid matching, and same-group avoidance. Database validates mappings on save. |
| 6. Design and accessibility | Implemented; visual audit passed, keyboard audit pending | Reviewed the production build at 320px, 390px, 768px, and 1440px. Fixed a header wrapping issue at 320px. Join and organizer sign-in layouts were also reviewed at 390px. Keyboard-only and screen-reader checks remain. |
| 7. Testing and security review | Partial | GitHub CI passes ESLint, all 7 draw tests, and the Next.js production build. Anonymous boundaries, Supabase advisors, RLS coverage, and database draw/reveal paths have been checked. The full signed-in browser matrix, cross-account isolation, concurrency checks, and screen-reader review remain. |
| 8. Deployment | Deployed; authenticated E2E and Auth URL review pending | Production and preview deployments are READY on the current `main` history. The public sign-in route returns 200; anonymous `/organizer` correctly streams a redirect to sign-in; anonymous participant status returns 401. Uptime workflow runs pass. The prior Next.js runtime errors are tied to the old deployment and have no logs on the current dynamic routes. The encrypted weekly backup workflow remains configured and its first artifact is documented below. |
| 9. V2 implementation | Deployed; authenticated feature verification pending | All eleven enhancement areas have database and UI paths. The hosted database and migration filenames now agree at 20 versions. Automated draw tests, lint, build, and public production checks pass. Account-level feature and privacy tests remain. See `docs/v2-roadmap.md`. |

## Immediate outstanding items

1. Confirm the Supabase Auth Site URL and production callback allow-list, then verify organizer signup and sign-in.
2. Re-save the organizer’s intended reveal time if one was previously saved; then complete authenticated organizer and participant browser checks, including private access, valid/impossible draws, locking, and reveal. Confirm cross-account and concurrent-operation protections.
3. Complete keyboard-only and screen-reader accessibility checks.

## Release files

Architecture and migrations are in `src/` and `supabase/migrations/`. Local setup, deployment, and recovery are in `docs/setup-and-deployment.md`; test results and smoke steps are in `docs/verification.md`. Keep this status file current when one of the remaining items is verified.
