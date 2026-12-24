drop function public.create_secret_santa_room(text,text,date,numeric,text,text);
create function public.create_secret_santa_room(
  p_name text,
  p_pin text,
  p_event_date date default null,
  p_budget_amount numeric default null,
  p_currency_code text default 'USD',
  p_instructions text default '',
  p_allowed_email_domains text[] default '{}'
)
returns uuid language plpgsql security definer
set search_path=pg_catalog,public,extensions as $$
declare
  v_room_id uuid;
  v_domain text;
  v_domains text[];
begin
  if auth.uid() is null then raise exception 'Organizer authentication required'; end if;
  if p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN must contain 4 to 8 digits'; end if;
  if cardinality(coalesce(p_allowed_email_domains,'{}'))>20 then raise exception 'Choose no more than 20 email domains'; end if;
  v_domains:=array[]::text[];
  foreach v_domain in array coalesce(p_allowed_email_domains,'{}') loop
    v_domain:=lower(trim(v_domain));
    if v_domain !~ '^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$' then raise exception 'Email domains must be valid host names'; end if;
    if not (v_domain=any(v_domains)) then v_domains:=array_append(v_domains,v_domain); end if;
  end loop;
  insert into public.rooms(organizer_id,name,event_date,budget_amount,currency_code,instructions,pin_hash,allowed_email_domains)
  values(auth.uid(),trim(p_name),p_event_date,p_budget_amount,upper(p_currency_code),trim(p_instructions),extensions.crypt(p_pin,extensions.gen_salt('bf',12)),v_domains)
  returning id into v_room_id;
  insert into public.room_organizers(room_id,user_id,role) values(v_room_id,auth.uid(),'owner');
  insert into public.audit_events(room_id,actor_id,event_type) values(v_room_id,auth.uid(),'room_created');
  return v_room_id;
end $$;
revoke all on function public.create_secret_santa_room(text,text,date,numeric,text,text,text[]) from public,anon;
grant execute on function public.create_secret_santa_room(text,text,date,numeric,text,text,text[]) to authenticated;

create or replace function public.create_secret_santa_invitation(p_room_id uuid,p_expires_in_days integer default 14)
returns text language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_token text:=encode(extensions.gen_random_bytes(32),'hex');
begin
  if auth.uid() is null or not exists(select 1 from public.room_organizers m join public.rooms r on r.id=m.room_id
    where m.room_id=p_room_id and m.user_id=auth.uid() and r.status='open') then raise exception 'Room is unavailable'; end if;
  if p_expires_in_days not between 1 and 90 then raise exception 'Expiry must be 1 to 90 days'; end if;
  insert into public.invitations(room_id,token_hash,expires_at,created_by)
  values(p_room_id,extensions.digest(v_token,'sha256'),now()+make_interval(days=>p_expires_in_days),auth.uid());
  insert into public.audit_events(room_id,actor_id,event_type) values(p_room_id,auth.uid(),'invitation_created');
  return v_token;
end $$;
revoke all on function public.create_secret_santa_invitation(uuid,integer) from public,anon;
grant execute on function public.create_secret_santa_invitation(uuid,integer) to authenticated;

create or replace function public.get_invitation_requirements(p_invite_token text)
returns table(room_name text,verified_email_required boolean)
language sql security definer set search_path=pg_catalog,public,extensions as $$
  select r.name,cardinality(r.allowed_email_domains)>0
  from public.invitations i join public.rooms r on r.id=i.room_id
  where i.token_hash=extensions.digest(p_invite_token,'sha256') and i.status='active'
    and i.expires_at>now() and r.status='open'
$$;
revoke all on function public.get_invitation_requirements(text) from public,authenticated;
grant execute on function public.get_invitation_requirements(text) to anon;

create or replace function public.join_secret_santa_room(p_invite_token text,p_pin text,p_nickname text)
returns table(participant_id uuid,participant_token text,room_name text,event_date date,budget_amount numeric,currency_code text)
language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare
  v_inv public.invitations%rowtype;
  v_room public.rooms%rowtype;
  v_token text;
  v_email text;
  v_user_id uuid:=auth.uid();
begin
  select i.* into v_inv from public.invitations i
  where i.token_hash=extensions.digest(p_invite_token,'sha256') and i.status='active' and i.expires_at>now();
  if not found then return; end if;
  insert into public.invitation_attempts(invitation_id) values(v_inv.id) on conflict do nothing;
  perform 1 from public.invitation_attempts where invitation_id=v_inv.id for update;
  if (select blocked_until from public.invitation_attempts where invitation_id=v_inv.id)>now() then return; end if;
  select r.* into v_room from public.rooms r where r.id=v_inv.room_id and r.status='open';
  if not found then return; end if;
  if extensions.crypt(p_pin,v_room.pin_hash)<>v_room.pin_hash then
    update public.invitation_attempts set failed_attempts=failed_attempts+1,
      blocked_until=case when failed_attempts>=7 then now()+interval '15 minutes' else blocked_until end
      where invitation_id=v_inv.id;
    return;
  end if;
  if trim(p_nickname)='' or char_length(trim(p_nickname))>50 then return; end if;
  if v_inv.expected_nickname is not null and trim(p_nickname)<>v_inv.expected_nickname then return; end if;
  if v_user_id is not null then
    select lower(u.email) into v_email from auth.users u
      where u.id=v_user_id and u.email_confirmed_at is not null;
  end if;
  if cardinality(v_room.allowed_email_domains)>0 then
    if v_email is null or not (lower(split_part(v_email,'@',2))=any(v_room.allowed_email_domains)) then return; end if;
  end if;
  v_token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into public.participants(room_id,nickname,token_hash,auth_user_id,verified_email)
  values(v_room.id,trim(p_nickname),extensions.digest(v_token,'sha256'),case when v_email is null then null else v_user_id end,v_email)
  returning id into participant_id;
  insert into public.wishlists(participant_id) values(participant_id);
  insert into public.participant_gift_status(participant_id) values(participant_id);
  update public.invitation_attempts set failed_attempts=0,blocked_until=null where invitation_id=v_inv.id;
  insert into public.audit_events(room_id,event_type,details)
  values(v_room.id,'participant_joined',jsonb_build_object('participant_id',participant_id));
  participant_token:=v_token; room_name:=v_room.name; event_date:=v_room.event_date;
  budget_amount:=v_room.budget_amount; currency_code:=v_room.currency_code;
  return next;
exception when unique_violation then return;
end $$;
revoke all on function public.join_secret_santa_room(text,text,text) from public,authenticated;
grant execute on function public.join_secret_santa_room(text,text,text) to anon;
grant execute on function public.join_secret_santa_room(text,text,text) to authenticated;

create or replace function public.organizer_save_draw(p_room_id uuid,p_mapping jsonb,p_lock boolean default false)
returns integer language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_room public.rooms%rowtype; v_count integer; v_version integer;
begin
  if auth.uid() is null then raise exception 'Organizer authentication required'; end if;
  select r.* into v_room from public.rooms r join public.room_organizers m on m.room_id=r.id
  where r.id=p_room_id and m.user_id=auth.uid() for update of r;
  if not found or v_room.status<>'open' then raise exception 'Room is unavailable or already locked'; end if;
  if jsonb_typeof(p_mapping)<>'object' then raise exception 'Draw mapping must be an object'; end if;
  select count(*) into v_count from public.participants where room_id=p_room_id and removed_at is null;
  if v_count<2 or jsonb_object_length(p_mapping)<>v_count then raise exception 'Draw must contain every active participant'; end if;
  if exists(select 1 from jsonb_each_text(p_mapping) m
    join public.participants g on g.id=m.key::uuid and g.room_id=p_room_id
    join public.participants p on p.id=m.value::uuid and p.room_id=p_room_id
    where m.key::uuid=m.value::uuid or g.removed_at is not null or p.removed_at is not null
      or exists(select 1 from public.exclusions e where e.room_id=p_room_id and e.giver_id=m.key::uuid and e.recipient_id=m.value::uuid)
      or (v_room.avoid_same_group and g.group_label is not null and g.group_label=p.group_label))
    then raise exception 'Draw violates participant, group, or exclusion constraints'; end if;
  if exists(select 1 from jsonb_each_text(p_mapping) m
    where not exists(select 1 from public.participants p where p.id=m.key::uuid and p.room_id=p_room_id and p.removed_at is null)
      or not exists(select 1 from public.participants p where p.id=m.value::uuid and p.room_id=p_room_id and p.removed_at is null))
    then raise exception 'Draw contains a participant outside this room'; end if;
  if (select count(distinct value) from jsonb_each_text(p_mapping))<>v_count then raise exception 'Each recipient must be assigned once'; end if;
  v_version:=v_room.draw_version+1;
  insert into public.draws(room_id,version,mapping,locked_at) values(p_room_id,v_version,p_mapping,case when p_lock then now() else null end)
  on conflict(room_id) do update set version=excluded.version,mapping=excluded.mapping,created_at=now(),locked_at=excluded.locked_at;
  update public.rooms set draw_version=v_version,status=case when p_lock then 'draw_locked'::public.room_status else status end,
    locked_at=case when p_lock then now() else null end,updated_at=now() where id=p_room_id;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),case when p_lock then 'draw_locked' else 'draw_drafted' end,jsonb_build_object('version',v_version));
  return v_version;
end $$;
revoke all on function public.organizer_save_draw(uuid,jsonb,boolean) from public,anon;
grant execute on function public.organizer_save_draw(uuid,jsonb,boolean) to authenticated;

create or replace function public.organizer_remove_participant(p_room_id uuid,p_participant_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if auth.uid() is null or not exists(select 1 from public.room_organizers m join public.rooms r on r.id=m.room_id
    where m.room_id=p_room_id and m.user_id=auth.uid() and r.status='open') then return false; end if;
  update public.participants set removed_at=now() where id=p_participant_id and room_id=p_room_id and removed_at is null;
  if not found then return false; end if;
  delete from public.draws where room_id=p_room_id and locked_at is null;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),'participant_removed',jsonb_build_object('participant_id',p_participant_id));
  return true;
end $$;

create or replace function public.organizer_revoke_invitation(p_invitation_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_room_id uuid;
begin
  update public.invitations i set status='revoked',revoked_at=now()
  where i.id=p_invitation_id and i.status='active' and exists(
    select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
    where r.id=i.room_id and m.user_id=auth.uid() and r.status='open')
  returning i.room_id into v_room_id;
  if not found then return false; end if;
  insert into public.audit_events(room_id,actor_id,event_type) values(v_room_id,auth.uid(),'invitation_revoked');
  return true;
end $$;

create or replace function public.organizer_complete_room(p_room_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  update public.rooms r set status='completed',completed_at=now(),updated_at=now()
  where r.id=p_room_id and r.status='draw_locked' and exists(
    select 1 from public.room_organizers m where m.room_id=r.id and m.user_id=auth.uid());
  if not found then return false; end if;
  insert into public.audit_events(room_id,actor_id,event_type) values(p_room_id,auth.uid(),'room_completed');
  return true;
end $$;

create or replace function public.organizer_reset_room(p_room_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  update public.rooms r set status='reset',updated_at=now()
  where r.id=p_room_id and r.status<>'reset' and exists(
    select 1 from public.room_organizers m where m.room_id=r.id and m.user_id=auth.uid());
  if not found then return false; end if;
  update public.invitations set status='revoked',revoked_at=now() where room_id=p_room_id and status='active';
  update public.participants set removed_at=coalesce(removed_at,now()) where room_id=p_room_id;
  delete from public.draws where room_id=p_room_id;
  insert into public.audit_events(room_id,actor_id,event_type) values(p_room_id,auth.uid(),'room_reset');
  return true;
end $$;

revoke all on function public.organizer_remove_participant(uuid,uuid),public.organizer_revoke_invitation(uuid),
  public.organizer_complete_room(uuid),public.organizer_reset_room(uuid) from public,anon;
grant execute on function public.organizer_remove_participant(uuid,uuid),public.organizer_revoke_invitation(uuid),
  public.organizer_complete_room(uuid),public.organizer_reset_room(uuid) to authenticated;

create or replace function public.organizer_update_participant_group(p_room_id uuid,p_participant_id uuid,p_group_label text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if auth.uid() is null or char_length(trim(coalesce(p_group_label,'')))>80 then return false; end if;
  update public.participants p set group_label=nullif(trim(p_group_label),'')
  where p.id=p_participant_id and p.room_id=p_room_id and p.removed_at is null
    and exists(select 1 from public.rooms r join public.room_organizers m on m.room_id=r.id
      where r.id=p_room_id and r.status='open' and m.user_id=auth.uid());
  if not found then return false; end if;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),'participant_group_updated',jsonb_build_object('participant_id',p_participant_id));
  return true;
end $$;
revoke all on function public.organizer_update_participant_group(uuid,uuid,text) from public,anon;
grant execute on function public.organizer_update_participant_group(uuid,uuid,text) to authenticated;

create or replace function public.organizer_set_reveal_time(p_room_id uuid,p_reveal_at timestamptz,p_party_mode boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if p_reveal_at is not null and p_reveal_at<now()-interval '1 minute' then return false; end if;
  update public.rooms r set reveal_at=p_reveal_at,party_mode_enabled=coalesce(p_party_mode,false),updated_at=now()
  where r.id=p_room_id and r.status='draw_locked' and exists(
    select 1 from public.room_organizers m where m.room_id=r.id and m.user_id=auth.uid());
  if not found then return false; end if;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),'reveal_schedule_updated',jsonb_build_object('party_mode',coalesce(p_party_mode,false)));
  return true;
end $$;
revoke all on function public.organizer_set_reveal_time(uuid,timestamptz,boolean) from public,anon;
grant execute on function public.organizer_set_reveal_time(uuid,timestamptz,boolean) to authenticated;

create or replace function public.organizer_create_member_invitation(p_room_id uuid,p_email text)
returns text language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_token text:=encode(extensions.gen_random_bytes(32),'hex'); v_email text:=lower(trim(p_email));
begin
  if auth.uid() is null or not exists(select 1 from public.rooms r where r.id=p_room_id and r.organizer_id=auth.uid()) then raise exception 'Room owner required'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid organizer email'; end if;
  update public.organizer_invitations set revoked_at=now()
  where room_id=p_room_id and email=v_email and accepted_at is null and revoked_at is null;
  insert into public.organizer_invitations(room_id,email,token_hash,created_by,expires_at)
  values(p_room_id,v_email,extensions.digest(v_token,'sha256'),auth.uid(),now()+interval '7 days');
  insert into public.audit_events(room_id,actor_id,event_type)
  values(p_room_id,auth.uid(),'organizer_invitation_created');
  return v_token;
end $$;
revoke all on function public.organizer_create_member_invitation(uuid,text) from public,anon;
grant execute on function public.organizer_create_member_invitation(uuid,text) to authenticated;

create or replace function public.organizer_accept_member_invitation(p_token text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_inv public.organizer_invitations%rowtype; v_email text;
begin
  if auth.uid() is null then return null; end if;
  select lower(u.email) into v_email from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null;
  if v_email is null then return null; end if;
  select i.* into v_inv from public.organizer_invitations i
  where i.token_hash=extensions.digest(p_token,'sha256') and i.email=v_email and i.accepted_at is null
    and i.revoked_at is null and i.expires_at>now() for update;
  if not found then return null; end if;
  insert into public.room_organizers(room_id,user_id,role,invited_by)
  values(v_inv.room_id,auth.uid(),'organizer',v_inv.created_by)
  on conflict(room_id,user_id) do nothing;
  update public.organizer_invitations set accepted_at=now() where id=v_inv.id;
  insert into public.audit_events(room_id,actor_id,event_type)
  values(v_inv.room_id,auth.uid(),'organizer_invitation_accepted');
  return v_inv.room_id;
end $$;
revoke all on function public.organizer_accept_member_invitation(text) from public,anon;
grant execute on function public.organizer_accept_member_invitation(text) to authenticated;

create or replace function public.organizer_revoke_member(p_room_id uuid,p_user_id uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
  if auth.uid() is null or not exists(select 1 from public.rooms r where r.id=p_room_id and r.organizer_id=auth.uid()) then return false; end if;
  delete from public.room_organizers where room_id=p_room_id and user_id=p_user_id and role='organizer';
  if not found then return false; end if;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),'organizer_removed',jsonb_build_object('user_id',p_user_id));
  return true;
end $$;
revoke all on function public.organizer_revoke_member(uuid,uuid) from public,anon;
grant execute on function public.organizer_revoke_member(uuid,uuid) to authenticated;

create or replace function public.organizer_list_members(p_room_id uuid)
returns table(user_id uuid,role text,email text,created_at timestamptz)
language sql security definer set search_path=pg_catalog,public,auth as $$
  select m.user_id,m.role,u.email,m.created_at
  from public.room_organizers m join auth.users u on u.id=m.user_id
  where m.room_id=p_room_id and exists(select 1 from public.room_organizers own
    where own.room_id=p_room_id and own.user_id=auth.uid() and own.role='owner')
  order by m.created_at
$$;
revoke all on function public.organizer_list_members(uuid) from public,anon;
grant execute on function public.organizer_list_members(uuid) to authenticated;

create or replace function public.organizer_issue_recovery_link(p_room_id uuid,p_participant_id uuid)
returns text language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_token text:=encode(extensions.gen_random_bytes(32),'hex');
begin
  if auth.uid() is null or not exists(select 1 from public.room_organizers m join public.rooms r on r.id=m.room_id
    where m.room_id=p_room_id and m.user_id=auth.uid() and r.status in ('open','draw_locked')) then return null; end if;
  update public.participants set token_hash=extensions.digest(v_token,'sha256'),token_expires_at=now()+interval '90 days'
  where id=p_participant_id and room_id=p_room_id and removed_at is null;
  if not found then return null; end if;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),'participant_access_rotated',jsonb_build_object('participant_id',p_participant_id));
  return v_token;
end $$;
revoke all on function public.organizer_issue_recovery_link(uuid,uuid) from public,anon;
grant execute on function public.organizer_issue_recovery_link(uuid,uuid) to authenticated;

create or replace function public.participant_recover_session(p_room_id uuid)
returns text language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_token text:=encode(extensions.gen_random_bytes(32),'hex'); v_participant_id uuid;
begin
  if auth.uid() is null then return null; end if;
  update public.participants p set token_hash=extensions.digest(v_token,'sha256'),token_expires_at=now()+interval '90 days'
  where p.room_id=p_room_id and p.auth_user_id=auth.uid() and p.verified_email is not null and p.removed_at is null
  returning p.id into v_participant_id;
  if not found then return null; end if;
  insert into public.audit_events(room_id,event_type,details)
  values(p_room_id,'participant_self_recovered',jsonb_build_object('participant_id',v_participant_id));
  return v_token;
end $$;
revoke all on function public.participant_recover_session(uuid) from public,anon;
grant execute on function public.participant_recover_session(uuid) to authenticated;

create or replace function public.create_named_invitations(p_room_id uuid,p_nicknames text[])
returns table(nickname text,token text)
language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_name text; v_token text;
begin
  if auth.uid() is null or not exists(select 1 from public.room_organizers m join public.rooms r on r.id=m.room_id
    where m.room_id=p_room_id and m.user_id=auth.uid() and r.status='open') then raise exception 'Room is unavailable'; end if;
  if cardinality(p_nicknames)<1 or cardinality(p_nicknames)>100 then raise exception 'Import between 1 and 100 names'; end if;
  if (select count(distinct lower(trim(x))) from unnest(p_nicknames) x)<>cardinality(p_nicknames) then raise exception 'Imported names must be unique'; end if;
  foreach v_name in array p_nicknames loop
    v_name:=trim(v_name);
    if char_length(v_name)<1 or char_length(v_name)>50 then raise exception 'Each name must contain 1 to 50 characters'; end if;
    if exists(select 1 from public.participants p where p.room_id=p_room_id and lower(p.nickname)=lower(v_name) and p.removed_at is null) then raise exception 'A participant with this name already exists'; end if;
  end loop;
  for v_name in select trim(x) from unnest(p_nicknames) x loop
    v_token:=encode(extensions.gen_random_bytes(32),'hex');
    insert into public.invitations(room_id,token_hash,expires_at,created_by,expected_nickname)
    values(p_room_id,extensions.digest(v_token,'sha256'),now()+interval '14 days',auth.uid(),v_name);
    nickname:=v_name; token:=v_token; return next;
  end loop;
  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(p_room_id,auth.uid(),'named_invitations_created',jsonb_build_object('count',cardinality(p_nicknames)));
end $$;
revoke all on function public.create_named_invitations(uuid,text[]) from public,anon;
grant execute on function public.create_named_invitations(uuid,text[]) to authenticated;

create or replace function public.organizer_create_announcement(p_room_id uuid,p_body text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_id uuid;
begin
  if auth.uid() is null or char_length(trim(coalesce(p_body,''))) not between 1 and 2000 then return null; end if;
  insert into public.room_announcements(room_id,body,created_by)
  select r.id,trim(p_body),auth.uid() from public.rooms r join public.room_organizers m on m.room_id=r.id
  where r.id=p_room_id and r.status in ('open','draw_locked') and m.user_id=auth.uid()
  returning id into v_id;
  if v_id is null then return null; end if;
  insert into public.audit_events(room_id,actor_id,event_type) values(p_room_id,auth.uid(),'announcement_created');
  return v_id;
end $$;
revoke all on function public.organizer_create_announcement(uuid,text) from public,anon;
grant execute on function public.organizer_create_announcement(uuid,text) to authenticated;

create or replace function public.participant_list_announcements(p_token text)
returns table(body text,created_at timestamptz)
language sql security definer set search_path=pg_catalog,public,extensions as $$
  select a.body,a.created_at from public.room_announcements a join public.participants p on p.room_id=a.room_id
  where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
  order by a.created_at desc limit 100
$$;
revoke all on function public.participant_list_announcements(text) from public,authenticated;
grant execute on function public.participant_list_announcements(text) to anon;

create or replace function public.participant_send_hint(p_token text,p_body text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_part public.participants%rowtype; v_giver uuid; v_recipient uuid; v_count integer;
begin
  if char_length(trim(coalesce(p_body,''))) not between 1 and 1000 then return false; end if;
  select p.* into v_part from public.participants p
    where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now();
  if not found then return false; end if;
  select (d.mapping->>v_part.id::text)::uuid into v_recipient from public.draws d
    join public.rooms r on r.id=d.room_id
    where d.room_id=v_part.room_id and d.locked_at is not null and r.status in ('draw_locked','completed')
      and (r.reveal_at is null or r.reveal_at>now()) and d.mapping ? v_part.id::text;
  if v_recipient is not null then v_giver:=v_part.id;
  else
    select m.key::uuid into v_giver from public.draws d cross join lateral jsonb_each_text(d.mapping) m
      join public.rooms r on r.id=d.room_id
      where d.room_id=v_part.room_id and d.locked_at is not null and r.status in ('draw_locked','completed')
        and (r.reveal_at is null or r.reveal_at>now()) and m.value=v_part.id::text limit 1;
    v_recipient:=v_part.id;
  end if;
  if v_giver is null or v_recipient is null then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_part.id::text,0));
  select count(*) into v_count from public.participant_hints h
    where h.room_id=v_part.room_id and h.sender_id=v_part.id and h.created_at>now()-interval '1 hour';
  if v_count>=30 then return false; end if;
  insert into public.participant_hints(room_id,giver_id,recipient_id,sender_id,body)
  values(v_part.room_id,v_giver,v_recipient,v_part.id,trim(p_body));
  return true;
end $$;
revoke all on function public.participant_send_hint(text,text) from public,authenticated;
grant execute on function public.participant_send_hint(text,text) to anon;

create or replace function public.participant_list_hints(p_token text)
returns table(body text,created_at timestamptz,sender_is_you boolean)
language sql security definer set search_path=pg_catalog,public,extensions as $$
  select h.body,h.created_at,(h.sender_id=p.id)
  from public.participant_hints h join public.participants p on p.id=h.giver_id or p.id=h.recipient_id
  join public.rooms r on r.id=h.room_id
  where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
    and (r.reveal_at is null or r.reveal_at>now())
    and (h.giver_id=p.id or h.recipient_id=p.id)
  order by h.created_at limit 200
$$;
revoke all on function public.participant_list_hints(text) from public,authenticated;
grant execute on function public.participant_list_hints(text) to anon;

create or replace function public.participant_update_gift_status(p_token text,p_status text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_id uuid; v_room_id uuid;
begin
  if p_status not in ('planned','purchased','wrapped','delivered') then return false; end if;
  select p.id,p.room_id into v_id,v_room_id from public.participants p join public.rooms r on r.id=p.room_id
  where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
    and r.status in ('draw_locked','completed') and (r.reveal_at is null or r.reveal_at<=now());
  if not found then return false; end if;
  insert into public.participant_gift_status(participant_id,status,updated_at) values(v_id,p_status,now())
  on conflict(participant_id) do update set status=excluded.status,updated_at=excluded.updated_at;
  return true;
end $$;
revoke all on function public.participant_update_gift_status(text,text) from public,authenticated;
grant execute on function public.participant_update_gift_status(text,text) to anon;

create or replace function public.participant_get_gift_status(p_token text)
returns text language sql security definer set search_path=pg_catalog,public,extensions as $$
  select coalesce(s.status,'planned') from public.participants p
  left join public.participant_gift_status s on s.participant_id=p.id
  where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
$$;
revoke all on function public.participant_get_gift_status(text) from public,authenticated;
grant execute on function public.participant_get_gift_status(text) to anon;

create or replace function public.organizer_get_gift_progress(p_room_id uuid)
returns table(status text,participant_count bigint)
language sql security definer set search_path=pg_catalog,public as $$
  select coalesce(s.status,'planned'),count(*)
  from public.participants p left join public.participant_gift_status s on s.participant_id=p.id
  where p.room_id=p_room_id and p.removed_at is null and exists(
    select 1 from public.room_organizers m where m.room_id=p_room_id and m.user_id=auth.uid())
  group by coalesce(s.status,'planned') order by coalesce(s.status,'planned')
$$;
revoke all on function public.organizer_get_gift_progress(uuid) from public,anon;
grant execute on function public.organizer_get_gift_progress(uuid) to authenticated;

create or replace function public.organizer_get_participant_export(p_room_id uuid)
returns table(nickname text,group_label text,wishlist text,gift_status text,joined_at timestamptz)
language sql security definer set search_path=pg_catalog,public as $$
  select p.nickname,p.group_label,w.items,coalesce(s.status,'planned'),p.joined_at
  from public.participants p left join public.wishlists w on w.participant_id=p.id
  left join public.participant_gift_status s on s.participant_id=p.id
  where p.room_id=p_room_id and p.removed_at is null and exists(
    select 1 from public.room_organizers m where m.room_id=p_room_id and m.user_id=auth.uid())
  order by p.joined_at
$$;
revoke all on function public.organizer_get_participant_export(uuid) from public,anon;
grant execute on function public.organizer_get_participant_export(uuid) to authenticated;

drop function public.participant_get_status(text);
create function public.participant_get_status(p_token text)
returns table(room_name text,event_date date,budget_amount numeric,currency_code text,room_status public.room_status,nickname text,
  editable boolean,wishlist text,theme_key text,reveal_at timestamptz,party_mode_enabled boolean,gift_status text)
language sql security definer set search_path=pg_catalog,public,extensions as $$
  select r.name,r.event_date,r.budget_amount,r.currency_code,r.status,p.nickname,(r.status='open'),w.items,
    r.theme_key,r.reveal_at,r.party_mode_enabled,coalesce(s.status,'planned')
  from public.participants p join public.rooms r on r.id=p.room_id
  left join public.wishlists w on w.participant_id=p.id
  left join public.participant_gift_status s on s.participant_id=p.id
  where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
$$;
revoke all on function public.participant_get_status(text) from public,authenticated;
grant execute on function public.participant_get_status(text) to anon;

create or replace function public.participant_reveal(p_token text)
returns table(giver_nickname text,recipient_nickname text,recipient_wishlist text)
language sql security definer set search_path=pg_catalog,public,extensions as $$
  select g.nickname,p.nickname,w.items
  from public.participants g join public.rooms r on r.id=g.room_id and r.status in ('draw_locked','completed')
  join public.draws d on d.room_id=r.id and d.locked_at is not null
  join public.participants p on p.id=(d.mapping->>g.id::text)::uuid
  left join public.wishlists w on w.participant_id=p.id
  where g.token_hash=extensions.digest(p_token,'sha256') and g.removed_at is null and g.token_expires_at>now()
    and (r.reveal_at is null or r.reveal_at<=now())
$$;
revoke all on function public.participant_reveal(text) from public,authenticated;
grant execute on function public.participant_reveal(text) to anon;

create or replace function public.participant_party_checkin(p_token text)
returns integer language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_part public.participants%rowtype; v_count integer;
begin
  select p.* into v_part from public.participants p join public.rooms r on r.id=p.room_id
  where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
    and r.status in ('draw_locked','completed') and r.party_mode_enabled and (r.reveal_at is null or r.reveal_at<=now());
  if not found then return null; end if;
  insert into public.room_party_presence(participant_id,room_id) values(v_part.id,v_part.room_id)
    on conflict(participant_id) do update set checked_in_at=now();
  select count(*) into v_count from public.room_party_presence where room_id=v_part.room_id;
  return v_count;
end $$;
revoke all on function public.participant_party_checkin(text) from public,authenticated;
grant execute on function public.participant_party_checkin(text) to anon;

create or replace function public.participant_get_party_count(p_token text)
returns integer language sql security definer set search_path=pg_catalog,public,extensions as $$
  select count(*)::integer from public.room_party_presence q join public.participants p on p.id=q.participant_id
  join public.rooms r on r.id=p.room_id
  where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
    and r.party_mode_enabled and (r.reveal_at is null or r.reveal_at<=now())
$$;
revoke all on function public.participant_get_party_count(text) from public,authenticated;
grant execute on function public.participant_get_party_count(text) to anon;

create or replace function public.organizer_update_room_settings(
  p_room_id uuid,p_avoid_same_group boolean,p_theme_key text,p_allowed_email_domains text[]
)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_domains text[]:=array[]::text[]; v_domain text;
begin
  if p_theme_key not in ('classic','pine','berry','candle') or cardinality(coalesce(p_allowed_email_domains,'{}'))>20 then return false; end if;
  foreach v_domain in array coalesce(p_allowed_email_domains,'{}') loop
    v_domain:=lower(trim(v_domain));
    if v_domain !~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$' then return false; end if;
    if not (v_domain=any(v_domains)) then v_domains:=array_append(v_domains,v_domain); end if;
  end loop;
  update public.rooms r set avoid_same_group=coalesce(p_avoid_same_group,false),theme_key=p_theme_key,
    allowed_email_domains=v_domains,updated_at=now()
  where r.id=p_room_id and r.status='open' and exists(
    select 1 from public.room_organizers m where m.room_id=r.id and m.user_id=auth.uid());
  if not found then return false; end if;
  insert into public.audit_events(room_id,actor_id,event_type)
  values(p_room_id,auth.uid(),'room_settings_updated');
  return true;
end $$;
revoke all on function public.organizer_update_room_settings(uuid,boolean,text,text[]) from public,anon;
grant execute on function public.organizer_update_room_settings(uuid,boolean,text,text[]) to authenticated;
