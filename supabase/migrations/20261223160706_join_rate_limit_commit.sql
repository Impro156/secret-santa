create or replace function public.join_secret_santa_room(p_invite_token text,p_pin text,p_nickname text)
returns table(participant_id uuid,participant_token text,room_name text,event_date date,budget_amount numeric,currency_code text)
language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_inv public.invitations%rowtype; v_room public.rooms%rowtype; v_token text;
begin
 select i.* into v_inv from public.invitations i where i.token_hash=extensions.digest(p_invite_token,'sha256') and i.status='active' and i.expires_at>now();
 if not found then return; end if;
 insert into public.invitation_attempts(invitation_id) values(v_inv.id) on conflict do nothing;
 perform 1 from public.invitation_attempts where invitation_id=v_inv.id for update;
 if (select blocked_until from public.invitation_attempts where invitation_id=v_inv.id)>now() then return; end if;
 select r.* into v_room from public.rooms r where r.id=v_inv.room_id and r.status='open';
 if not found then return; end if;
 if extensions.crypt(p_pin,v_room.pin_hash)<>v_room.pin_hash then
  update public.invitation_attempts set failed_attempts=failed_attempts+1,
   blocked_until=case when failed_attempts>=7 then now()+interval '15 minutes' else blocked_until end where invitation_id=v_inv.id;
  return;
 end if;
 if trim(p_nickname)='' or char_length(trim(p_nickname))>50 then return; end if;
 v_token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into public.participants(room_id,nickname,token_hash) values(v_room.id,trim(p_nickname),extensions.digest(v_token,'sha256')) returning id into participant_id;
 insert into public.wishlists(participant_id) values(participant_id);
 update public.invitation_attempts set failed_attempts=0,blocked_until=null where invitation_id=v_inv.id;
 insert into public.audit_events(room_id,event_type,details) values(v_room.id,'participant_joined',jsonb_build_object('participant_id',participant_id));
 participant_token:=v_token; room_name:=v_room.name; event_date:=v_room.event_date; budget_amount:=v_room.budget_amount; currency_code:=v_room.currency_code;
 return next;
exception when unique_violation then return;
end $$;
