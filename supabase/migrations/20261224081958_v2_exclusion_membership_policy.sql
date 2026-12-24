drop policy if exists "Room organizers manage same-room exclusions" on public.exclusions;
create policy "Room organizers manage same-room exclusions" on public.exclusions
  for all to authenticated using (exists(
    select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
    where r.id=exclusions.room_id and r.status='open' and m.user_id=(select auth.uid())
  )) with check (exists(
    select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
    where r.id=exclusions.room_id and r.status='open' and m.user_id=(select auth.uid())
      and exists(select 1 from public.participants g where g.id=exclusions.giver_id and g.room_id=r.id)
      and exists(select 1 from public.participants p where p.id=exclusions.recipient_id and p.room_id=r.id)
  ));
