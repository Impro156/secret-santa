drop function if exists public.participant_get_status(text);
create function public.participant_get_status(p_token text)
returns table(room_name text,event_date date,budget_amount numeric,currency_code text,room_status public.room_status,nickname text,editable boolean,wishlist text)
language sql security definer set search_path=pg_catalog,public,extensions as $$
 select r.name,r.event_date,r.budget_amount,r.currency_code,r.status,p.nickname,(r.status='open'),w.items
 from public.participants p join public.rooms r on r.id=p.room_id
 left join public.wishlists w on w.participant_id=p.id
 where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
$$;
revoke all on function public.participant_get_status(text) from public,authenticated;
grant execute on function public.participant_get_status(text) to anon;
