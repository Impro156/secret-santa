drop policy if exists "Room organizers manage same-room exclusions" on public.exclusions;
drop policy if exists "Room organizers view exclusions" on public.exclusions;

create policy "Room organizers view exclusions" on public.exclusions
  for select to authenticated using (exists(
    select 1 from public.room_organizers m where m.room_id=exclusions.room_id and m.user_id=(select auth.uid())
  ));
create policy "Room organizers add same-room exclusions" on public.exclusions
  for insert to authenticated with check (exists(
    select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
    where r.id=exclusions.room_id and r.status='open' and m.user_id=(select auth.uid())
      and exists(select 1 from public.participants g where g.id=exclusions.giver_id and g.room_id=r.id and g.removed_at is null)
      and exists(select 1 from public.participants p where p.id=exclusions.recipient_id and p.room_id=r.id and p.removed_at is null)
  ));
create policy "Room organizers update same-room exclusions" on public.exclusions
  for update to authenticated using (exists(
    select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
    where r.id=exclusions.room_id and r.status='open' and m.user_id=(select auth.uid())
  )) with check (exists(
    select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
    where r.id=exclusions.room_id and r.status='open' and m.user_id=(select auth.uid())
      and exists(select 1 from public.participants g where g.id=exclusions.giver_id and g.room_id=r.id and g.removed_at is null)
      and exists(select 1 from public.participants p where p.id=exclusions.recipient_id and p.room_id=r.id and p.removed_at is null)
  ));
create policy "Room organizers remove same-room exclusions" on public.exclusions
  for delete to authenticated using (exists(
    select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
    where r.id=exclusions.room_id and r.status='open' and m.user_id=(select auth.uid())
  ));

create policy "No direct organizer invitation access" on public.organizer_invitations
  for all to anon,authenticated using (false) with check (false);
create policy "No direct gift status access" on public.participant_gift_status
  for all to anon,authenticated using (false) with check (false);
create policy "No direct participant hint access" on public.participant_hints
  for all to anon,authenticated using (false) with check (false);
create policy "No direct party presence access" on public.room_party_presence
  for all to anon,authenticated using (false) with check (false);

create index if not exists organizer_invitations_created_by_idx on public.organizer_invitations(created_by);
create index if not exists participant_hints_room_recipient_idx on public.participant_hints(room_id,recipient_id);
create index if not exists participant_hints_room_sender_idx on public.participant_hints(room_id,sender_id);
create index if not exists participants_auth_user_id_idx on public.participants(auth_user_id) where auth_user_id is not null;
create index if not exists room_announcements_created_by_idx on public.room_announcements(created_by);
create index if not exists room_organizers_invited_by_idx on public.room_organizers(invited_by);
create index if not exists room_party_presence_room_participant_idx on public.room_party_presence(room_id,participant_id);
