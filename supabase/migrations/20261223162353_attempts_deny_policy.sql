create policy "No direct participant access attempts" on public.invitation_attempts
for all to anon,authenticated using(false) with check(false);
