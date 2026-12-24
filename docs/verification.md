# Verification and operations

## Automated checks

Run with Node 22 locally, or use the required GitHub CI workflow on `main` and pull requests:

```sh
npm run test
npm run lint
npm run build
npm audit --audit-level=low
```

GitHub CI run #5 passed on the draw-fix commit: ESLint passed, all 7 Vitest draw tests passed, and the optimized production build passed. `npm ci` reported zero vulnerabilities. Draw coverage includes same-group avoidance and impossible group configurations.

## Hosted checks already performed

- All 20 migration filenames and versions match the dedicated Supabase project’s history. The latest forward migration fixes draft persistence by counting `jsonb_object_keys` instead of calling the unsupported `jsonb_object_length`. V2 migrations cover the feature schema, secure operations, exclusion policies, self-recovery, policy/index hardening, named invite checks, and authenticated invite requirement lookup. Rollback-only SQL checks passed before migrations were applied.
- Confirmed Supabase reports healthy project status and RLS is enabled on all 14 public tables.
- Supabase security advisor reports only expected `SECURITY DEFINER` function exposure warnings for the scoped participant and organizer RPCs described in [architecture.md](architecture.md); explicit deny policies cover private feature tables.
- Performance advisor reports unused indexes on this low-traffic project; foreign-key indexes recommended by the advisor were added. No existing index was removed based on empty usage statistics.
- An anonymous direct REST select against `rooms` was rejected (401).
- An invalid participant reveal token returned an empty result. A participant status request without a cookie returned 401.
- Local route smoke check: `/` returned 200, `/organizer` redirected to sign-in (307), and `/api/participant/status` without a cookie returned 401.
- The current `main` deployments are READY at `https://secret-santa-liart-phi.vercel.app`. The sign-in page returns 200; `/organizer` encodes the expected anonymous redirect as `NEXT_REDIRECT`; the participant status API returns 401 without a valid participant cookie. `/`, `/join`, `/organizer/sign-in`, `/organizer/accept-invite`, and `/participant/recover` returned 200; participant status and feature APIs without a cookie returned 401; an invalid invite lookup returned 404. The unauthenticated organizer redirect is encoded by Next.js as `NEXT_REDIRECT` in its PPR stream (the edge response itself is 200).
- Production Auth redirect allow-list is not verified. The Supabase connector does not expose Auth URL configuration, and no Supabase CLI access token is configured in this workspace. Complete the exact URL configuration in [setup-and-deployment.md](setup-and-deployment.md) before organizer signup is considered verified.
- `.github/workflows/uptime.yml` checks the production landing page and confirms anonymous participant status requests return 401 every 15 minutes; it uses no credentials.
- Reviewed the production build locally in Chrome at 320px, 390px, 768px, and 1440px. Home-page and 390px join/sign-in layouts fit; the 320px home header was corrected. Chrome keyboard traversal reached the sign-in fields and actions, and the 320px home/sign-in document widths matched the viewport. Screen-reader testing is still pending.
- The draw lock control is always visible while a room is open and stays disabled until a valid draft is in client state. Database regression checks on the live room confirmed draw save/lock, scheduled reveal withholding, exactly one participant result after the schedule gate, and no result for an invalid token. A runtime defect in `organizer_save_draw` produced 12 SQLSTATE 42883 failures; migration `20261224141656` fixes it. The room is currently open with no persisted draft. Its reveal time is currently clear; ask the organizer to re-save the intended time if one had been set.
- The encrypted backup workflow completed successfully on 2026-12-24 (run [#1](https://github.com/Impro156/secret-santa/actions/runs/51558310754)). The configuration check and project link passed; database dump and AES-256 encryption succeeded. The uploaded, unexpired artifact [secret-santa-db-51558310754](https://github.com/Impro156/secret-santa/actions/runs/51558310754/artifacts/17756367492) is 22,834 bytes and contains the encrypted `.gpg` archive plus `.sha256` checksum. It expires 2027-03-24. The workflow is scheduled weekly.

## Release smoke checklist

After production deploy, check:

- HTTPS home, sign-in route, callback, join page, organizer guard, and mobile layout.
- Organizer signup/sign-in with the configured Supabase Auth redirect allow-list.
- Create a temporary room, issue and revoke an invite, and test valid/invalid PIN join attempts.
- Join at least three temporary participants; edit a nickname and wishlist; verify a participant cannot read another participant’s wishlist or assignment.
- Add exclusions, produce a valid draw, validate no self-match/duplicate recipient, and verify impossible constraints are reported without saving a partial mapping.
- Confirm preview is private; lock once; confirm reroll/edit is refused after lock; reveal a participant assignment and verify it contains only that participant’s recipient.
- Complete/reset the temporary room and remove test data.
- Check Vercel function logs and Supabase Auth/database logs for runtime errors without logging any credential or wishlist content.

## Known limitations

- Automated matching tests, anonymous boundaries, and database draw/reveal paths are covered, but an authenticated production browser exchange still needs the post-deploy smoke flow above. The current organizer room remains open with 12 participants and no saved draw. The reveal schedule is clear after database regression testing; the organizer should re-save their intended time before locking.
- Email/SMS invitation delivery is not configured; organizers copy links.
- Auth-dependent V2 paths require the production callback URL allow-list and an authenticated E2E run.
- Supabase Auth redirect URL configuration must include the production Vercel origin before signup/callback works there.
- The dedicated Supabase project is in a Free-plan organization, so Supabase automatic daily backups and PITR are unavailable. The encrypted GitHub Actions backup now runs weekly and retains artifacts for 90 days; restore steps and paid-plan options are documented in [setup-and-deployment.md](setup-and-deployment.md).

## Incident response

For a leaked invite, revoke it from the room dashboard. For a leaked participant credential, remove that participant while the room is open, then issue a replacement invite. If a draw is locked incorrectly, there is no silent mutation path; use the organizer’s reset operation before participants reveal, and communicate the reset to participants. If the deployment fails, restore the prior Vercel deployment; database migrations need their own forward repair and are not undone by a code rollback.
