create schema if not exists private;
grant usage on schema private to authenticated;

create table public.room_organizers (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','organizer')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (room_id,user_id)
);

insert into public.room_organizers(room_id,user_id,role)
select id,organizer_id,'owner' from public.rooms
on conflict (room_id,user_id) do nothing;

create index room_organizers_user_room_idx on public.room_organizers(user_id,room_id);

create table public.organizer_invitations (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  email text not null check (email=lower(trim(email)) and char_length(email) between 3 and 320),
  token_hash bytea not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index organizer_invitations_open_email_idx
  on public.organizer_invitations(room_id,email)
  where accepted_at is null and revoked_at is null;

alter table public.rooms
  add column allowed_email_domains text[] not null default '{}',
  add column avoid_same_group boolean not null default false,
  add column theme_key text not null default 'classic'
    check (theme_key in ('classic','pine','berry','candle')),
  add column reveal_at timestamptz,
  add column party_mode_enabled boolean not null default false,
  add constraint rooms_email_domains_valid check (
    cardinality(allowed_email_domains)<=20 and array_position(allowed_email_domains,null) is null
  );

alter table public.participants
  add column group_label text check (group_label is null or (char_length(trim(group_label)) between 1 and 80)),
  add column auth_user_id uuid references auth.users(id) on delete set null,
  add column verified_email text check (verified_email is null or char_length(verified_email)<=320),
  add constraint participants_room_id_id_unique unique(room_id,id);

create unique index participants_room_auth_user_idx
  on public.participants(room_id,auth_user_id) where auth_user_id is not null;

alter table public.invitations
  add column expected_nickname text check (
    expected_nickname is null or (char_length(trim(expected_nickname)) between 1 and 50)
  );

create table public.room_announcements (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index room_announcements_room_created_idx on public.room_announcements(room_id,created_at desc);

create table public.participant_hints (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  giver_id uuid not null,
  recipient_id uuid not null,
  sender_id uuid not null,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  check (giver_id<>recipient_id),
  check (sender_id in (giver_id,recipient_id)),
  foreign key (room_id,giver_id) references public.participants(room_id,id) on delete cascade,
  foreign key (room_id,recipient_id) references public.participants(room_id,id) on delete cascade,
  foreign key (room_id,sender_id) references public.participants(room_id,id) on delete cascade
);

create index participant_hints_pair_created_idx
  on public.participant_hints(room_id,giver_id,recipient_id,created_at);

create table public.participant_gift_status (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  status text not null default 'planned'
    check (status in ('planned','purchased','wrapped','delivered')),
  updated_at timestamptz not null default now()
);

create table public.room_party_presence (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  foreign key (room_id,participant_id) references public.participants(room_id,id) on delete cascade
);
create index room_party_presence_room_idx on public.room_party_presence(room_id,checked_in_at);

alter table public.room_organizers enable row level security;
alter table public.organizer_invitations enable row level security;
alter table public.room_announcements enable row level security;
alter table public.participant_hints enable row level security;
alter table public.participant_gift_status enable row level security;
alter table public.room_party_presence enable row level security;

create policy "Organizers view own memberships" on public.room_organizers
  for select to authenticated using (user_id=(select auth.uid()));

create policy "Room organizers view announcements" on public.room_announcements
  for select to authenticated using (exists(
    select 1 from public.room_organizers m
    where m.room_id=room_announcements.room_id and m.user_id=(select auth.uid())
  ));

drop policy if exists "Organizers manage their rooms" on public.rooms;
drop policy if exists "Organizers view their rooms" on public.rooms;
create policy "Room organizers view their rooms" on public.rooms
  for select to authenticated using (exists(
    select 1 from public.room_organizers m where m.room_id=rooms.id and m.user_id=(select auth.uid())
  ));

drop policy if exists "Organizers manage room invitations" on public.invitations;
drop policy if exists "Organizers view room invitations" on public.invitations;
create policy "Room organizers view invitations" on public.invitations
  for select to authenticated using (exists(
    select 1 from public.room_organizers m where m.room_id=invitations.room_id and m.user_id=(select auth.uid())
  ));

drop policy if exists "Organizers view room participants" on public.participants;
create policy "Room organizers view participants" on public.participants
  for select to authenticated using (exists(
    select 1 from public.room_organizers m where m.room_id=participants.room_id and m.user_id=(select auth.uid())
  ));

drop policy if exists "Organizers manage exclusions" on public.exclusions;
drop policy if exists "Organizers manage same-room exclusions" on public.exclusions;
create policy "Room organizers view exclusions" on public.exclusions
  for select to authenticated using (exists(
    select 1 from public.room_organizers m where m.room_id=exclusions.room_id and m.user_id=(select auth.uid())
  ));

drop policy if exists "Organizers view private draws" on public.draws;
create policy "Room organizers view private draws" on public.draws
  for select to authenticated using (exists(
    select 1 from public.room_organizers m where m.room_id=draws.room_id and m.user_id=(select auth.uid())
  ));

drop policy if exists "Organizers view audit events" on public.audit_events;
create policy "Room organizers view audit events" on public.audit_events
  for select to authenticated using (exists(
    select 1 from public.room_organizers m where m.room_id=audit_events.room_id and m.user_id=(select auth.uid())
  ));

drop policy if exists "Organizers view participant wishlists" on public.wishlists;
create policy "Room organizers view participant wishlists" on public.wishlists
  for select to authenticated using (exists(
    select 1 from public.participants p join public.room_organizers m on m.room_id=p.room_id
    where p.id=wishlists.participant_id and m.user_id=(select auth.uid())
  ));

revoke all on public.room_organizers,public.organizer_invitations,public.room_announcements,
  public.participant_hints,public.participant_gift_status,public.room_party_presence from anon,authenticated;
grant select on public.room_organizers,public.room_announcements to authenticated;

revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create or replace function public.create_secret_santa_room(
  p_name text,
  p_pin text,
  p_event_date date default null,
  p_budget_amount numeric default null,
  p_currency_code text default 'USD',
  p_instructions text default ''
)
returns uuid language plpgsql security definer
set search_path=pg_catalog,public,extensions as $$
declare v_room_id uuid;
begin
  if auth.uid() is null then raise exception 'Organizer authentication required'; end if;
  if p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN must contain 4 to 8 digits'; end if;
  insert into public.rooms(organizer_id,name,event_date,budget_amount,currency_code,instructions,pin_hash)
  values(auth.uid(),trim(p_name),p_event_date,p_budget_amount,upper(p_currency_code),trim(p_instructions),extensions.crypt(p_pin,extensions.gen_salt('bf',12)))
  returning id into v_room_id;
  insert into public.room_organizers(room_id,user_id,role) values(v_room_id,auth.uid(),'owner');
  insert into public.audit_events(room_id,actor_id,event_type) values(v_room_id,auth.uid(),'room_created');
  return v_room_id;
end $$;

revoke all on function public.create_secret_santa_room(text,text,date,numeric,text,text) from public,anon;
grant execute on function public.create_secret_santa_room(text,text,date,numeric,text,text) to authenticated;
