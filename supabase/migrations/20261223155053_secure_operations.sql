create table public.invitation_attempts (
  invitation_id uuid primary key references public.invitations(id) on delete cascade,
  failed_attempts integer not null default 0,
  blocked_until timestamptz
);
alter table public.invitation_attempts enable row level security;
revoke all on public.invitation_attempts from anon, authenticated;

create policy "Organizers view participant wishlists" on public.wishlists for select to authenticated
using (exists (select 1 from public.participants p join public.rooms r on r.id = p.room_id
  where p.id = participant_id and r.organizer_id = (select auth.uid())));

create or replace function public.create_secret_santa_room(p_name text, p_pin text, p_event_date date default null,
 p_budget_amount numeric default null, p_currency_code text default 'USD', p_instructions text default '')
returns uuid language plpgsql security definer set search_path = pg_catalog, public, extensions as $$
declare v_room_id uuid;
begin
 if auth.uid() is null then raise exception 'Organizer authentication required'; end if;
 if p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN must contain 4 to 8 digits'; end if;
 insert into public.rooms (organizer_id,name,event_date,budget_amount,currency_code,instructions,pin_hash)
 values (auth.uid(),trim(p_name),p_event_date,p_budget_amount,upper(p_currency_code),trim(p_instructions),extensions.crypt(p_pin,extensions.gen_salt('bf',12)))
 returning id into v_room_id;
 insert into public.audit_events(room_id,actor_id,event_type) values(v_room_id,auth.uid(),'room_created');
 return v_room_id;
end $$;

create or replace function public.create_secret_santa_invitation(p_room_id uuid,p_expires_in_days integer default 14)
returns text language plpgsql security definer set search_path = pg_catalog,public,extensions as $$
declare v_token text := encode(extensions.gen_random_bytes(32),'hex');
begin
 if auth.uid() is null or not exists(select 1 from public.rooms where id=p_room_id and organizer_id=auth.uid() and status='open') then raise exception 'Room is unavailable'; end if;
 if p_expires_in_days not between 1 and 90 then raise exception 'Expiry must be 1 to 90 days'; end if;
 insert into public.invitations(room_id,token_hash,expires_at,created_by) values(p_room_id,extensions.digest(v_token,'sha256'),now()+make_interval(days=>p_expires_in_days),auth.uid());
 insert into public.audit_events(room_id,actor_id,event_type) values(p_room_id,auth.uid(),'invitation_created');
 return v_token;
end $$;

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
   update public.invitation_attempts set failed_attempts=failed_attempts+1,blocked_until=case when failed_attempts>=7 then now()+interval '15 minutes' else blocked_until end where invitation_id=v_inv.id;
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

create or replace function public.participant_update_wishlist(p_token text,p_items text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_part public.participants%rowtype;
begin
 select p.* into v_part from public.participants p where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null;
 if not found or not exists(select 1 from public.rooms where id=v_part.room_id and status='open') then return false; end if;
 update public.wishlists set items=left(p_items,5000),updated_at=now() where participant_id=v_part.id;
 return true;
end $$;

create or replace function public.participant_reveal(p_token text)
returns table(giver_nickname text,recipient_nickname text,recipient_wishlist text)
language sql security definer set search_path=pg_catalog,public,extensions as $$
 select g.nickname,p.nickname,w.items from public.participants g join public.rooms r on r.id=g.room_id and r.status in ('draw_locked','completed')
 join public.draws d on d.room_id=r.id and d.locked_at is not null
 join public.participants p on p.id=(d.mapping->>g.id::text)::uuid left join public.wishlists w on w.participant_id=p.id
 where g.token_hash=extensions.digest(p_token,'sha256') and g.removed_at is null
$$;

revoke all on function public.create_secret_santa_room(text,text,date,numeric,text,text) from public,anon;
revoke all on function public.create_secret_santa_invitation(uuid,integer) from public,anon;
grant execute on function public.create_secret_santa_room(text,text,date,numeric,text,text) to authenticated;
grant execute on function public.create_secret_santa_invitation(uuid,integer) to authenticated;
revoke all on function public.join_secret_santa_room(text,text,text),public.participant_update_wishlist(text,text),public.participant_reveal(text) from public,authenticated;
grant execute on function public.join_secret_santa_room(text,text,text),public.participant_update_wishlist(text,text),public.participant_reveal(text) to anon;
