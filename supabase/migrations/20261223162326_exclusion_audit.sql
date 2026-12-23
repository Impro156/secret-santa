create or replace function public.audit_exclusion_change()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_room_id uuid; v_giver uuid; v_recipient uuid; v_kind text;
begin
 if tg_op='DELETE' then v_room_id:=old.room_id; v_giver:=old.giver_id; v_recipient:=old.recipient_id; v_kind:='exclusion_removed';
 else v_room_id:=new.room_id; v_giver:=new.giver_id; v_recipient:=new.recipient_id; v_kind:='exclusion_added'; end if;
 insert into public.audit_events(room_id,actor_id,event_type,details)
 values(v_room_id,auth.uid(),v_kind,jsonb_build_object('giver_id',v_giver,'recipient_id',v_recipient));
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
revoke all on function public.audit_exclusion_change() from public,anon,authenticated;
create trigger exclusions_audit_event after insert or delete on public.exclusions
for each row execute function public.audit_exclusion_change();
