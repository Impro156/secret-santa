create or replace function public.participant_list_recoverable_rooms()
returns table(room_id uuid,room_name text,event_date date)
language sql security definer set search_path=pg_catalog,public,auth as $$
  select r.id,r.name,r.event_date
  from public.participants p join public.rooms r on r.id=p.room_id
  join auth.users u on u.id=auth.uid()
  where auth.uid() is not null and u.email_confirmed_at is not null
    and p.auth_user_id=auth.uid() and p.verified_email is not null
    and p.removed_at is null and r.status<>'reset'
  order by r.event_date nulls last,r.created_at desc
$$;
revoke all on function public.participant_list_recoverable_rooms() from public,anon;
grant execute on function public.participant_list_recoverable_rooms() to authenticated;
