create extension if not exists pgcrypto with schema extensions;

create type public.room_status as enum ('open', 'draw_locked', 'completed', 'reset');
create type public.invitation_status as enum ('active', 'revoked');

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 2 and 100),
  event_date date,
  budget_amount numeric(10,2) check (budget_amount is null or budget_amount >= 0),
  currency_code text not null default 'USD' check (currency_code ~ '^[A-Z]{3}$'),
  instructions text not null default '' check (char_length(instructions) <= 4000),
  pin_hash text not null,
  status public.room_status not null default 'open',
  draw_version integer not null default 0 check (draw_version >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  locked_at timestamptz,
  completed_at timestamptz
);

create index rooms_organizer_created_idx on public.rooms (organizer_id, created_at desc);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  token_hash bytea not null unique,
  status public.invitation_status not null default 'active',
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict
);

create index invitations_room_status_idx on public.invitations (room_id, status, expires_at);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 50),
  token_hash bytea not null unique,
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  unique (room_id, nickname)
);

create index participants_room_active_idx on public.participants (room_id) where removed_at is null;

create table public.wishlists (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  items text not null default '' check (char_length(items) <= 5000),
  updated_at timestamptz not null default now()
);

create table public.exclusions (
  room_id uuid not null references public.rooms(id) on delete cascade,
  giver_id uuid not null references public.participants(id) on delete cascade,
  recipient_id uuid not null references public.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room_id, giver_id, recipient_id),
  check (giver_id <> recipient_id)
);

create table public.draws (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  version integer not null check (version > 0),
  mapping jsonb not null,
  created_at timestamptz not null default now(),
  locked_at timestamptz,
  check (jsonb_typeof(mapping) = 'object')
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null check (char_length(event_type) between 1 and 80),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_events_room_created_idx on public.audit_events (room_id, created_at desc);

alter table public.rooms enable row level security;
alter table public.invitations enable row level security;
alter table public.participants enable row level security;
alter table public.wishlists enable row level security;
alter table public.exclusions enable row level security;
alter table public.draws enable row level security;
alter table public.audit_events enable row level security;

create policy "Organizers manage their rooms" on public.rooms
  for all to authenticated
  using (organizer_id = (select auth.uid()))
  with check (organizer_id = (select auth.uid()));

create policy "Organizers manage room invitations" on public.invitations
  for all to authenticated
  using (exists (select 1 from public.rooms r where r.id = room_id and r.organizer_id = (select auth.uid())))
  with check (exists (select 1 from public.rooms r where r.id = room_id and r.organizer_id = (select auth.uid())));

create policy "Organizers view room participants" on public.participants
  for select to authenticated
  using (exists (select 1 from public.rooms r where r.id = room_id and r.organizer_id = (select auth.uid())));

create policy "Organizers manage exclusions" on public.exclusions
  for all to authenticated
  using (exists (select 1 from public.rooms r where r.id = room_id and r.organizer_id = (select auth.uid())))
  with check (exists (select 1 from public.rooms r where r.id = room_id and r.organizer_id = (select auth.uid())));

create policy "Organizers view private draws" on public.draws
  for select to authenticated
  using (exists (select 1 from public.rooms r where r.id = room_id and r.organizer_id = (select auth.uid())));

create policy "Organizers view audit events" on public.audit_events
  for select to authenticated
  using (exists (select 1 from public.rooms r where r.id = room_id and r.organizer_id = (select auth.uid())));

revoke all on public.rooms, public.invitations, public.participants, public.wishlists,
  public.exclusions, public.draws, public.audit_events from anon, authenticated;
grant select, insert, update, delete on public.rooms, public.invitations, public.exclusions to authenticated;
grant select on public.participants, public.draws, public.audit_events to authenticated;
grant select, insert, update, delete on public.wishlists to authenticated;
