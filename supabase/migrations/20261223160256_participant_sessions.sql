alter table public.participants add column token_expires_at timestamptz not null default (now() + interval '90 days');
create or replace function public.participant_get_status(p_token text)
returns table(room_name text,event_date date,budget_amount numeric,currency_code text,room_status public.room_status,nickname text,editable boolean)
language sql security definer set search_path=pg_catalog,public,extensions as $$
 select r.name,r.event_date,r.budget_amount,r.currency_code,r.status,p.nickname,(r.status='open')
 from public.participants p join public.rooms r on r.id=p.room_id
 where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now()
$$;
create or replace function public.participant_update_wishlist(p_token text,p_items text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_part public.participants%rowtype;
begin
 select p.* into v_part from public.participants p where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now();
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
 where g.token_hash=extensions.digest(p_token,'sha256') and g.removed_at is null and g.token_expires_at>now()
$$;
revoke all on function public.participant_get_status(text) from public,authenticated;
grant execute on function public.participant_get_status(text) to anon;
