create or replace function public.participant_update_nickname(p_token text,p_nickname text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare v_part public.participants%rowtype;
begin
 if trim(p_nickname)='' or char_length(trim(p_nickname))>50 then return false; end if;
 select p.* into v_part from public.participants p where p.token_hash=extensions.digest(p_token,'sha256') and p.removed_at is null and p.token_expires_at>now();
 if not found or not exists(select 1 from public.rooms where id=v_part.room_id and status='open') then return false; end if;
 update public.participants set nickname=trim(p_nickname) where id=v_part.id;
 return true;
exception when unique_violation then return false;
end $$;
revoke all on function public.participant_update_nickname(text,text) from public,authenticated;
grant execute on function public.participant_update_nickname(text,text) to anon;
