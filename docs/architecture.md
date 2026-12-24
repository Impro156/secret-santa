# Architecture and security

## Request flow

Next.js App Router renders public landing/join pages, authenticated organizer pages, participant pages, and narrow participant API routes. `src/proxy.ts` refreshes Supabase Auth cookies and checks claims for organizer routes. Organizer server pages still verify the user with Supabase Auth. Supabase PostgreSQL is the authority for ownership, draw state, participant credential validity, and privacy.

The browser uses the Supabase publishable key for organizer sign-in and scoped organizer reads. Server actions call organizer-only RPCs using the authenticated session. Participant APIs read an HTTP-only cookie and call narrowly scoped participant RPCs. There is no privileged service-role client in the application.

## Data model

The schema in `supabase/migrations/` contains:

- `rooms`: organizer owner, event configuration, bcrypt PIN hash, lifecycle state, and lock state.
- `invitations`: room, token hash, expiry/revocation state, and creator.
- `participants`: room membership, nickname, credential hash/expiry, and removal state.
- `wishlists`: participant-owned text entries.
- `exclusions`: directed giver-to-recipient restrictions within one room.
- `draws`: private full mapping and lock metadata, readable only by the organizer.
- `audit_events`: room lifecycle and exclusion events.
- `invitation_attempts`: per-invitation PIN attempt throttling.
- `room_organizers` and `organizer_invitations`: owner/co-organizer membership and verified email-bound invitations.
- `room_announcements`, `participant_hints`, `participant_gift_status`, and `room_party_presence`: room updates and token-scoped participant features.
- Room settings and participant fields for verified email domains, themes, reveal times, groups, and account-bound recovery.

Foreign keys, uniqueness, checks, indexes, and transaction-level validation enforce data integrity. Draw writes take a room row lock and reject mappings that are incomplete, duplicated, self-assigned, contain inactive participants, violate exclusions, or target an already locked room.

## Authentication and credential handling

Organizers authenticate with Supabase Auth email/password. Verified participants may use Supabase email OTP when a room restricts joiners by domain. The callback exchanges the one-time PKCE code on the server. Auth cookies are refreshed by the Next.js proxy. Organizer authorization is checked from room membership and the signed-in user ID in every database function; page hiding is not the security boundary.

Invitation tokens and participant access tokens are generated from 32 cryptographically random bytes. The database stores SHA-256 digests, not raw tokens. The invitation token is carried in a URL fragment so it is not sent to the server in the initial HTTP request or normal Referer header. On join, the token and room PIN are submitted over same-origin HTTPS; success returns an opaque participant credential which is set in a Secure, HttpOnly, SameSite=Lax cookie. The cookie is limited to the participant route and expires with the database credential (90 days). PIN attempts are serialized per invitation and temporarily blocked after repeated failures.

The PIN is hashed with PostgreSQL `pgcrypto` bcrypt. Request bodies are validated, mutations require same-origin requests, responses are `no-store`, and invalid/expired/revoked tokens return no participant information. Nicknames and wishlists are editable before the draw is locked; only the participant’s own record is addressable with their credential.

## RLS and database functions

RLS is enabled on every public application table. Authenticated organizers can select only their rooms and related records. Direct browser writes to core tables are denied except same-room exclusion edits; privileged writes go through functions that verify organizer membership and room lifecycle. Participant credentials do not grant SQL table access. Participant operations are limited to join, own status/wishlist/profile/reveal, pair-scoped anonymous hints, gift progress, and party check-in counts.

Supabase’s security advisor reports `SECURITY DEFINER` warnings for participant RPCs granted to `anon` and organizer RPCs granted to `authenticated`. Those functions are the deliberate, narrow interface: they have fixed `search_path`, validate caller identity or credential hash, enforce room/participant state, and return restricted results. Review the current advisor output and function grants whenever changing these RPCs.

The performance advisor currently reports eight unused indexes. This is a fresh database with little traffic, so usage counters are not evidence that the indexes are unnecessary. Revisit them after representative usage and inspect query plans before removing any.

## Constrained draw algorithm

The server uses randomized Kuhn augmenting-path bipartite matching. Each active participant is a giver and each active participant is a candidate recipient. Self-edges, organizer exclusions, and (when enabled) same-group edges are removed. Candidate ordering and giver ordering are cryptographically shuffled. Augmenting paths reassign earlier tentative matches when necessary, yielding a complete one-to-one mapping if one exists. If the graph has no perfect matching, the preview fails without changing the stored draw. Database validation independently checks the final mapping at save time.

Before lock, organizers can generate and reroll previews. Lock is confirmed in the UI and is persisted transactionally; it prevents later changes. Participants can then request only their own assignment through the reveal function. Organizers can see the complete mapping because organizer-only visibility is part of V1’s event management model.

## Security boundaries and known trade-offs

- Participant credentials are bearer secrets. Anyone who obtains a participant’s cookie or copied invite token can act as that participant; use HTTPS and do not share browser profiles.
- Organizer email confirmation and password policy depend on Supabase Auth project settings. Configure the deployed callback origin in Auth URL settings before public use.
- V1 uses per-invitation PIN throttling. It does not implement a global IP reputation service.
- No email or SMS delivery is configured. Organizers copy invitation links and distribute them themselves.

## Technical references

- [Next.js Proxy convention](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [Supabase Auth with Next.js server-side rendering](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [Supabase PostgreSQL Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase database security advisors](https://supabase.com/docs/guides/database/database-linter)
- [PostgreSQL explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [Node.js cryptographic random bytes](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback)
- Database `SECURITY DEFINER` functions are intentionally exposed only for the operations above; security tests should verify both grants and returned data boundaries.
