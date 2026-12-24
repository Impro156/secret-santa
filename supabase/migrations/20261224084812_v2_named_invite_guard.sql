create or replace function public.create_named_invitations(p_room_id uuid,p_nicknames text[])
returns table(nickname text,token text)
language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_name text; v_token text;
begin
  if auth.uid() is null or not exists(select 1 from public.room_organizers m join public.rooms r on r.id=m.room_id
    where m.room_id=p_room_id and m.user_id=auth.uid() and r.status='open') then raise exception 'Room is unavailable'; end if;
  if coalesce(cardinality(p_nicknames),0)<1 or cardinality(p_nicknames)>100 then raise exception 'Import between 1 and 100 names'; end if;
  if (select count(distinct lower(trim(n.nickname))) from unnest(p_nicknames) as n(nickname))<>cardinality(p_nicknames) then raise exception 'Imported names must be unique'; end if;
  foreach v_name in array p_nicknames loop
    v_name:=trim(v_name);
    if char_length(v_name)<1 or char_length(v_name)>50 then raise exception 'Each name must contain 1 to 50 characters'; end if;
    if exists(select 1 from public.participants p where p.room_id=p_room_id and lower(p.nickname)=lower(v_name) and p.removed_at is null) then raise exception 'A participant with this name already exists'; end if;
    if exists(select 1 from public.invitations i where i.room_id=p_room_id and i.status='active' and i.expires_at>now()
      and lower(i.expected_nickname)=lower(v_name)) then raise exception 'An active invite already exists for this name'; end if;
  end loop;
  for v_name in select trim(n.nickname) from unnest(p_nicknames) as n(nickname) loop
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
