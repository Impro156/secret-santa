# V2 implementation and verification status

V2 database migrations and application flows are deployed to preview and production. Authenticated end-to-end verification remains because the production Supabase Auth callback allow-list is not yet verified.

| Feature | Planned behavior | Security and data rules | Verification |
| --- | --- | --- | --- |
| College email verification | Organizers may restrict a room to verified college email domains. | Domain checks use a Supabase-confirmed email; participant email is never returned to other participants. | Reject unverified and off-domain joins; accept verified allowed domains. |
| Department and group constraints | Organizers assign participants to groups and can prevent same-group assignments. | Group labels are organizer-managed; the matching engine and database validator both enforce the rule. | Test satisfiable and impossible group graphs and stored mappings. |
| Multiple organizers | Owners can invite another verified organizer by email and revoke that membership. | Owner and organizer roles are checked in RLS and every privileged RPC; only owners can manage membership. | Test cross-room access, role boundaries, invite expiry, and revocation. |
| Room announcements | Organizers post event updates; participants see room-scoped messages. | Participants access announcements only through their own session token. | Test room isolation, lifecycle behavior, and HTML/script escaping. |
| Anonymous hints | A giver can ask their assigned recipient for a hint; the recipient can reply without seeing the giver’s identity. | Messages are scoped to one locked assignment; APIs never return the full mapping or sender identity to the recipient. | Test pair isolation, anonymous responses, rate limits, and removed participants. |
| Gift-status tracking | A participant can update their own progress through planned, purchased, wrapped, and delivered. | Each participant can read and update only their own status; organizers receive aggregate progress only. | Test status transitions and cross-participant isolation. |
| Reveal countdown | Organizers can schedule the reveal; the database clock controls availability. | Client clocks cannot unlock an early reveal. | Test before, at, and after the scheduled time in different time zones. |
| Live reveal party | A room-wide party view coordinates the reveal without broadcasting assignments. | Realtime or polling events carry only room state, never recipient mappings. | Test concurrent participants and private assignment responses. |
| Custom themes | Organizers choose from an accessible set of room themes. | Theme keys are validated against an allow-list and cannot inject CSS. | Check every theme at phone, tablet, and desktop sizes and with reduced motion. |
| Participant CSV import/export | Import names into one-time, name-bound invites; export organizer-authorized roster and wishlists. | Invitation tokens are returned once and stored hashed; CSV output is escaped and excludes access tokens. | Test malformed CSV, duplicate names, formula injection, and export authorization. |
| Lost-link recovery | A participant can recover through a verified email account or an organizer-issued replacement link. | Recovery rotates the token, invalidates the old credential, and records an audit event. | Test ownership, replay, expiry, rotation, and old-token rejection. |

## Implementation order

1. Establish the role and participant-identity model, room settings, and forward-only migration strategy.
2. Implement verified email, organizer membership, recovery, and group-aware draw validation.
3. Add announcements, hints, gift status, scheduled reveal, and party coordination.
4. Add themes and CSV workflows.
5. Generate database types, update documentation, and run database advisors.
6. Run feature, privacy, lifecycle, concurrency, responsive, and accessibility tests before preview and production release.

## Deployment constraints

- Development and production currently share one Supabase project. No second project has been created because that can incur cost and would require a separate project decision.
- Production Auth URL settings remain unavailable through the current Supabase connector, and the desktop browser helper fails to start. Auth-dependent V2 flows need the production callback allow-list before live account tests.
- The weekly encrypted backup workflow is implemented but will skip until its three repository secrets are configured.
