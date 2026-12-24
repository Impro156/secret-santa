create or replace function public.organizer_save_draw(p_room_id uuid,p_mapping jsonb,p_lock boolean default false)
returns integer
language plpgsql
security definer
set search_path=pg_catalog,public
as $$
declare
  v_room public.rooms%rowtype;
  v_count integer;
  v_mapping_count integer;
  v_version integer;
begin
  if auth.uid() is null then raise exception 'Organizer authentication required'; end if;

  select r.* into v_room
  from public.rooms r
  join public.room_organizers m on m.room_id=r.id
  where r.id=p_room_id and m.user_id=auth.uid()
  for update of r;

  if not found or v_room.status<>'open' then
    raise exception 'Room is unavailable or already locked';
  end if;
  if jsonb_typeof(p_mapping)<>'object' then
    raise exception 'Draw mapping must be an object';
  end if;

  select count(*) into v_count
  from public.participants
  where room_id=p_room_id and removed_at is null;
  select count(*) into v_mapping_count
  from jsonb_object_keys(p_mapping);

  if v_count<2 or v_mapping_count<>v_count then
    raise exception 'Draw must contain every active participant';
  end if;

  if exists(
    select 1
    from jsonb_each_text(p_mapping) m
    join public.participants g on g.id=m.key::uuid and g.room_id=p_room_id
    join public.participants p on p.id=m.value::uuid and p.room_id=p_room_id
    where m.key::uuid=m.value::uuid
      or g.removed_at is not null
      or p.removed_at is not null
      or exists(
        select 1 from public.exclusions e
        where e.room_id=p_room_id
          and e.giver_id=m.key::uuid
          and e.recipient_id=m.value::uuid
      )
      or (
        v_room.avoid_same_group
        and g.group_label is not null
        and g.group_label=p.group_label
      )
  ) then
    raise exception 'Draw violates participant, group, or exclusion constraints';
  end if;

  if exists(
    select 1
    from jsonb_each_text(p_mapping) m
    where not exists(
      select 1 from public.participants p
      where p.id=m.key::uuid and p.room_id=p_room_id and p.removed_at is null
    )
    or not exists(
      select 1 from public.participants p
      where p.id=m.value::uuid and p.room_id=p_room_id and p.removed_at is null
    )
  ) then
    raise exception 'Draw contains a participant outside this room';
  end if;

  if (select count(distinct value) from jsonb_each_text(p_mapping))<>v_count then
    raise exception 'Each recipient must be assigned once';
  end if;

  v_version:=v_room.draw_version+1;
  insert into public.draws(room_id,version,mapping,locked_at)
  values(p_room_id,v_version,p_mapping,case when p_lock then now() else null end)
  on conflict(room_id) do update
    set version=excluded.version,
        mapping=excluded.mapping,
        created_at=now(),
        locked_at=excluded.locked_at;

  update public.rooms
  set draw_version=v_version,
      status=case when p_lock then 'draw_locked'::public.room_status else status end,
      locked_at=case when p_lock then now() else null end,
      updated_at=now()
  where id=p_room_id;

  insert into public.audit_events(room_id,actor_id,event_type,details)
  values(
    p_room_id,
    auth.uid(),
    case when p_lock then 'draw_locked' else 'draw_drafted' end,
    jsonb_build_object('version',v_version)
  );
  return v_version;
end
$$;

revoke all on function public.organizer_save_draw(uuid,jsonb,boolean) from public,anon;
grant execute on function public.organizer_save_draw(uuid,jsonb,boolean) to authenticated;
