-- Dungeons and Helpers: from the 0.0.4 or 0.0.5 database to 0.0.6 (players can link each other with @name).
-- Only for an existing project; a new project runs setup.sql instead.
-- It adds one function and changes no data, so older pages keep working.
begin;

-- what players see of the others in their campaign: name, class, species and level, nothing else;
-- only an approved player of that campaign gets an answer
create function public.campaign_party(campaign uuid)
returns table (owner_id uuid, id text, name text, cls text, species text, level text)
language sql stable security definer set search_path = '' as $$
  select c.owner_id, c.id, left(btrim(c.sheet ->> 'name'), 80), left(c.sheet ->> 'cls', 40), left(c.sheet ->> 'race', 40), left(c.sheet ->> 'level', 3)
  from public.characters c
  join public.members m on m.campaign_id = c.campaign_id and m.user_id = c.owner_id and m.status = 'approved'
  where c.campaign_id = campaign and btrim(c.sheet ->> 'name') <> ''
    and exists (select 1 from public.members me
      where me.campaign_id = campaign and me.user_id = (select auth.uid()) and me.status = 'approved')
  order by c.created_at, c.id
$$;
revoke execute on function public.campaign_party(uuid) from public, anon, authenticated;
grant execute on function public.campaign_party(uuid) to authenticated;

commit;
