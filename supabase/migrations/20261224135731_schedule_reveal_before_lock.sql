create or replace function public.organizer_set_reveal_time(p_room_id uuid,p_reveal_at timestamptz,p_party_mode boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if auth.uid() is null then return false; end if;
  if p_reveal_at is not null and p_reveal_at<now()-interval '1 minute' then return false; end if;
  update public.rooms r
  set reveal_at=p_reveal_at,party_mode_enabled=coalesce(p_party_mode,false),updated_at=now()
  where r.id=p_room_id
    and r.status in ('open','draw_locked')
    and exists(select 1 from public.room_organizers m where m.room_id=r.id and m.user_id=auth.uid());
  if not found then return false; end if;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),'reveal_schedule_updated',jsonb_build_object('party_mode',coalesce(p_party_mode,false)));
  return true;
end $$;
revoke all on function public.organizer_set_reveal_time(uuid,timestamptz,boolean) from public,anon;
grant execute on function public.organizer_set_reveal_time(uuid,timestamptz,boolean) to authenticated;
