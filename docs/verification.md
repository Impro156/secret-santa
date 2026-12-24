# Verification and operations

## Automated checks

Run with Node 22:

```sh
npm run test
npm run lint
npm run build
npm audit --audit-level=low
```

Latest local run: five draw algorithm tests pass; ESLint passes; Next.js production build passes; npm audit reports zero vulnerabilities. The matcher tests cover no self-matches, respected exclusions, impossible constraints, and a non-trivial satisfiable constraint graph. One test exhaustively compares all 4,096 directed exclusion graphs for four participants against a brute-force matching oracle.

## Hosted checks already performed

- Confirmed all 11 local migration versions and names match the dedicated Supabase project’s migration history.
- Confirmed Supabase reports healthy project status.
- Supabase security advisor reports only expected `SECURITY DEFINER` function exposure warnings for the scoped participant and organizer RPCs described in [architecture.md](architecture.md).
- Performance advisor reports eight unused indexes on a new database; no index was removed based on empty usage statistics.
- An anonymous direct REST select against `rooms` was rejected (401).
- An invalid participant reveal token returned an empty result. A participant status request without a cookie returned 401.
- Local route smoke check: `/` returned 200, `/organizer` redirected to sign-in (307), and `/api/participant/status` without a cookie returned 401.
- The production deployment is READY at `https://secret-santa-liart-phi.vercel.app`. Public production `/`, `/organizer/sign-in`, `/join`, and `/participant` returned page responses; `/api/participant/status` without a cookie returned 401. The unauthenticated organizer redirect is encoded by Next.js as `NEXT_REDIRECT` in its PPR stream (the edge response itself is 200).
- Production Auth redirect allow-list is not verified. The Supabase connector does not expose Auth URL configuration, and no Supabase CLI access token is configured in this workspace. Complete the exact URL configuration in [setup-and-deployment.md](setup-and-deployment.md) before organizer signup is considered verified.
- `.github/workflows/uptime.yml` checks the production landing page and confirms anonymous participant status requests return 401 every 15 minutes; it uses no credentials.
- Reviewed the production build locally in Chrome at 320px, 390px, 768px, and 1440px. Home-page and 390px join/sign-in layouts fit; the 320px home header was corrected. Chrome keyboard traversal reached the sign-in fields and actions, and the 320px home/sign-in document widths matched the viewport. Screen-reader testing is still pending.
- `.github/workflows/supabase-backup.yml` runs weekly after its access-token, database-password, and encryption-passphrase secrets are configured. It encrypts dumps of `public`, `auth`, and `extensions` before artifact upload. No backup artifact has been produced yet.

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

- Automated matching tests and anonymous security boundaries are covered, but an authenticated production E2E exchange still needs the post-deploy smoke flow above. Use a clearly marked temporary room and remove it afterward.
- V1 does not send email/SMS invitations or reveal notifications; organizers copy links.
- A participant who loses their bearer session cannot recover it in V1; rejoin/recovery is a V2 item.
- One organizer owns each room. Multi-organizer management is deferred.
- Supabase Auth redirect URL configuration must include the production Vercel origin before signup/callback works there.
- The dedicated Supabase project is in a Free-plan organization. Supabase documents that Free projects do not get automatic daily backups or PITR. The no-cost manual CLI dump path and paid-plan cost are documented in [setup-and-deployment.md](setup-and-deployment.md); no backup job is currently scheduled.

## Incident response

For a leaked invite, revoke it from the room dashboard. For a leaked participant credential, remove that participant while the room is open, then issue a replacement invite. If a draw is locked incorrectly, there is no silent mutation path; use the organizer’s reset operation before participants reveal, and communicate the reset to participants. If the deployment fails, restore the prior Vercel deployment; database migrations need their own forward repair and are not undone by a code rollback.
