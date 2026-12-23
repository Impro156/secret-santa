create or replace function public.organizer_remove_participant(p_room_id uuid,p_participant_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if auth.uid() is null or not exists(select 1 from public.rooms where id=p_room_id and organizer_id=auth.uid() and status='open') then return false; end if;
 update public.participants set removed_at=now() where id=p_participant_id and room_id=p_room_id and removed_at is null;
 if not found then return false; end if;
 delete from public.draws where room_id=p_room_id and locked_at is null;
 insert into public.audit_events(room_id,actor_id,event_type,details) values(p_room_id,auth.uid(),'participant_removed',jsonb_build_object('participant_id',p_participant_id));
 return true;
end $$;

create or replace function public.organizer_revoke_invitation(p_invitation_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 update public.invitations i set status='revoked',revoked_at=now() from public.rooms r
 where i.id=p_invitation_id and r.id=i.room_id and r.organizer_id=auth.uid() and r.status='open' and i.status='active';
 if not found then return false; end if;
 insert into public.audit_events(room_id,actor_id,event_type) select i.room_id,auth.uid(),'invitation_revoked' from public.invitations i where i.id=p_invitation_id;
 return true;
end $$;

create or replace function public.organizer_complete_room(p_room_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 update public.rooms set status='completed',completed_at=now(),updated_at=now()
 where id=p_room_id and organizer_id=auth.uid() and status='draw_locked';
 if not found then return false; end if;
 insert into public.audit_events(room_id,actor_id,event_type) values(p_room_id,auth.uid(),'room_completed');
 return true;
end $$;

create or replace function public.organizer_reset_room(p_room_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 update public.rooms set status='reset',updated_at=now() where id=p_room_id and organizer_id=auth.uid() and status<>'reset';
 if not found then return false; end if;
 update public.invitations set status='revoked',revoked_at=now() where room_id=p_room_id and status='active';
 update public.participants set removed_at=coalesce(removed_at,now()) where room_id=p_room_id;
 delete from public.draws where room_id=p_room_id;
 insert into public.audit_events(room_id,actor_id,event_type) values(p_room_id,auth.uid(),'room_reset');
 return true;
end $$;

revoke all on function public.organizer_remove_participant(uuid,uuid),public.organizer_revoke_invitation(uuid),public.organizer_complete_room(uuid),public.organizer_reset_room(uuid) from public,anon;
grant execute on function public.organizer_remove_participant(uuid,uuid),public.organizer_revoke_invitation(uuid),public.organizer_complete_room(uuid),public.organizer_reset_room(uuid) to authenticated;
