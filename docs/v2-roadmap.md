# V2 roadmap

These are future options only; none is part of the V1 release promise.

| Idea | Dependencies and likely changes | Security and effort |
| --- | --- | --- |
| College email verification | Verified domain list, email delivery, signup/join policy | Protects group membership; medium effort and support burden |
| Department or group constraints | Group labels and matching graph constraints | Must preserve satisfiable matching and prevent sensitive group leakage; medium/high effort |
| Multiple organizers | Room membership and role tables, invitations, RLS policy redesign | Role and ownership review across every privileged function; high effort |
| Announcements | Room message records and delivery or in-app inbox | Organizer-only posting, escaping, moderation and retention; medium effort |
| Anonymous hints/Q&A | Per-pair message channel and notification delivery | Sender identity privacy and abuse controls; high effort |
| Gift-status tracking | Participant-owned status events | Ensure status doesn’t leak giver/recipient mappings; medium effort |
| Reveal countdown / live reveal | Scheduled state and coordinated reveal experience | Reliable time zones and non-leaking realtime channels; medium/high effort |
| Custom themes | Theme preference and accessible design tokens | Low security impact; low/medium effort |
| Participant import/export | CSV processing and download | Minimize PII, authorize exports, validate files; medium effort |
| Lost-link recovery | Verified identity or organizer-issued replacement credentials | Credential rotation, account binding, and audit trail; high effort |

Prioritize delivery, account recovery, and multiple organizers only after V1 privacy boundaries and recovery expectations are validated with actual college groups. Preserve backward compatibility by adding forward-only migrations and explicit versioned API behavior.
