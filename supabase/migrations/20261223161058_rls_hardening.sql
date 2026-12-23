drop policy "Organizers manage their rooms" on public.rooms;
create policy "Organizers view their rooms" on public.rooms for select to authenticated using(organizer_id=(select auth.uid()));
drop policy "Organizers manage room invitations" on public.invitations;
create policy "Organizers view room invitations" on public.invitations for select to authenticated
using(exists(select 1 from public.rooms r where r.id=room_id and r.organizer_id=(select auth.uid())));
drop policy "Organizers manage exclusions" on public.exclusions;
create policy "Organizers manage same-room exclusions" on public.exclusions for all to authenticated
using(exists(select 1 from public.rooms r where r.id=exclusions.room_id and r.organizer_id=(select auth.uid())))
with check(exists(select 1 from public.rooms r join public.participants g on g.room_id=r.id and g.id=exclusions.giver_id
 join public.participants p on p.room_id=r.id and p.id=exclusions.recipient_id where r.id=exclusions.room_id and r.organizer_id=(select auth.uid())));

revoke insert,update,delete on public.rooms from authenticated;
revoke insert,update,delete on public.invitations from authenticated;
revoke insert,update,delete on public.participants from authenticated;
revoke insert,update,delete on public.draws from authenticated;
revoke insert,update,delete on public.audit_events from authenticated;
create index audit_events_actor_idx on public.audit_events(actor_id);
create index invitations_created_by_idx on public.invitations(created_by);
create index exclusions_giver_idx on public.exclusions(giver_id);
create index exclusions_recipient_idx on public.exclusions(recipient_id);
