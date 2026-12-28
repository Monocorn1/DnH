-- Dungeons and Helpers: database setup for a NEW Supabase project.
-- Paste all of it into the SQL Editor and press Run, once.
-- If the tables already exist it stops with an error and changes nothing.
begin;

-- one row per account
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null default '',
  name text not null default '',
  approved boolean not null default false,
  denied boolean not null default false check (not (approved and denied)),
  is_admin boolean not null default false,          -- the DM
  created_at timestamptz not null default now()
);
create unique index one_dm on public.profiles (is_admin) where is_admin;   -- only one DM per server

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

-- the DM's private side of a campaign: sessions, notes, NPCs, monsters, battle
create table public.campaign_data (
  campaign_id uuid primary key references public.campaigns on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- who plays where; every campaign approves its own players
create table public.members (
  campaign_id uuid not null references public.campaigns on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'denied')),
  created_at timestamptz not null default now(),
  primary key (campaign_id, user_id)
);
create index members_user on public.members (user_id);

-- the DM's custom items and spells; approved players of that campaign can read them
create table public.homebrew (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns on delete cascade,
  kind text not null check (kind in ('item', 'spell')),
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index homebrew_campaign on public.homebrew (campaign_id);

-- private data of an account: a player's notes
create table public.user_data (
  user_id uuid primary key references public.profiles on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- players' characters: the owner edits them, the DM can read them;
-- each plays in one campaign, only where its owner is a member, and outlives the campaign
create table public.characters (
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null check (length(id) between 1 and 60),
  sheet jsonb not null default '{}',
  campaign_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, id),
  constraint characters_campaign foreign key (campaign_id, owner_id)
    references public.members (campaign_id, user_id) on delete set null (campaign_id)
);
create index characters_campaign on public.characters (campaign_id, owner_id);

-- registration only with a private, single-use invite from the DM
create table public.invites (
  code text primary key default replace(gen_random_uuid()::text, '-', ''),
  campaign_id uuid references public.campaigns on delete cascade,
  note text not null default '' check (length(note) <= 60),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  used_by uuid references public.profiles on delete set null
);
create index invites_used_by on public.invites (used_by);
create index invites_campaign on public.invites (campaign_id);

create function public.touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at = now(); return new; end $$;
create trigger touch before update on public.user_data for each row execute function public.touch();
create trigger touch before update on public.campaign_data for each row execute function public.touch();
create trigger touch before update on public.characters for each row execute function public.touch();

-- an account is open while at least one campaign approves it;
-- deleting a campaign never locks a player out of their own characters
create function public.member_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  ok := exists (select 1 from public.members where user_id = new.user_id and status = 'approved');
  update public.profiles set approved = ok, denied = not ok and new.status = 'denied'
  where id = new.user_id and not is_admin;
  return new;
end $$;
create trigger member_status after update of status on public.members
  for each row execute function public.member_status();

-- uses up an invite and puts the player on that campaign's waiting list
create function public.use_invite(invite_code text, player uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  update public.invites set used_at = now(), used_by = player
  where code = invite_code and used_at is null and expires_at > now()
  returning coalesce(campaign_id, (select id from public.campaigns order by created_at limit 1)) into target;
  if not found then raise exception 'A valid invite is required'; end if;
  if target is not null then
    insert into public.members (campaign_id, user_id) values (target, player)
    on conflict (campaign_id, user_id) do update set status = 'waiting' where members.status = 'denied';
  end if;
  return target;
end $$;

-- every new account gets a profile that waits for the DM's approval;
-- the first account (the DM's) needs no invite, every later one must bring a valid code
create function public.new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'name', ''), 60));
  if exists (select 1 from public.profiles where is_admin) then
    perform public.use_invite(new.raw_user_meta_data ->> 'invite', new.id);
  end if;
  return new;
end $$;
create trigger new_profile after insert on auth.users
  for each row execute function public.new_profile();
insert into public.profiles (id, email) select id, coalesce(email, '') from auth.users;

-- these only answer about the account that is asking
create function public.is_dm() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and is_admin) $$;
create function public.is_in() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and (approved or is_admin)) $$;
-- a player who already has an account joins another campaign with an invite
create function public.join_campaign(invite_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); target uuid; already text;
begin
  if me is null or not exists (select 1 from public.profiles where id = me and not is_admin) then
    raise exception 'Only a player can join a campaign';
  end if;
  -- someone already in the campaign doesn't use up the link
  select m.status, m.campaign_id into already, target from public.invites i
    join public.members m on m.campaign_id = i.campaign_id and m.user_id = me
    where i.code = invite_code and i.used_at is null and i.expires_at > now();
  if already is null or already = 'denied' then target := public.use_invite(invite_code, me); end if;
  return (select json_build_object('name', c.name, 'status', m.status)
    from public.members m join public.campaigns c on c.id = m.campaign_id
    where m.campaign_id = target and m.user_id = me);
end $$;

-- the DM's first login: whatever the server already holds becomes the first campaign
create function public.dm_start() returns void
language plpgsql security definer set search_path = '' as $$
declare first uuid; had boolean;
begin
  if not public.is_dm() then raise exception 'Only the DM can do this'; end if;
  perform pg_advisory_xact_lock(4004);
  -- only once, so deleted campaigns never come back
  if exists (select 1 from public.user_data where user_id = auth.uid() and data ? 'moved') then return; end if;
  had := exists (select 1 from public.user_data where user_id = auth.uid())
    or exists (select 1 from public.profiles where not is_admin);
  insert into public.user_data (user_id, data) values (auth.uid(), '{"moved": true}')
    on conflict (user_id) do update set data = user_data.data || excluded.data;
  if not had or exists (select 1 from public.campaigns) then return; end if;
  insert into public.campaigns (name) values ('My campaign') returning id into first;
  insert into public.campaign_data (campaign_id, data)
    select first, data - 'moved' from public.user_data where user_id = auth.uid() and data <> '{"moved": true}';
  insert into public.members (campaign_id, user_id, status, created_at)
    select first, id, case when approved then 'approved' when denied then 'denied' else 'waiting' end, created_at
    from public.profiles where not is_admin;
  update public.characters set campaign_id = first
    where campaign_id is null and owner_id in (select user_id from public.members where campaign_id = first);
  update public.invites set campaign_id = first where campaign_id is null;
end $$;

revoke execute on function public.member_status(), public.use_invite(text, uuid), public.join_campaign(text), public.dm_start() from public, anon, authenticated;
grant execute on function public.join_campaign(text), public.dm_start() to authenticated;

revoke execute on function public.touch(), public.new_profile(), public.is_dm(), public.is_in() from public, anon, authenticated;
grant execute on function public.is_dm(), public.is_in() to authenticated;

-- nothing is open to people who aren't logged in
alter table public.profiles enable row level security;
alter table public.user_data enable row level security;
alter table public.characters enable row level security;
alter table public.invites enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_data enable row level security;
alter table public.members enable row level security;
alter table public.homebrew enable row level security;
revoke all on public.profiles, public.user_data, public.characters, public.invites, public.campaigns, public.campaign_data, public.members, public.homebrew from anon, authenticated;
grant select on public.profiles to authenticated;       -- nobody can make themselves DM from the app
grant select, insert, update on public.user_data to authenticated;
grant select, insert, update, delete on public.characters to authenticated;
grant select, insert (note, campaign_id), delete on public.invites to authenticated;
grant select, insert (name), update (name), delete on public.campaigns to authenticated;
grant select, insert, update on public.campaign_data to authenticated;
grant select, update (status) on public.members to authenticated;
grant select, insert (campaign_id, kind, data), update (data), delete on public.homebrew to authenticated;

create policy "see own profile, DM sees all" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_dm()));

create policy "own data, once approved" on public.user_data for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_in()))
  with check (user_id = (select auth.uid()) and (select public.is_in()));

create policy "own characters, once approved" on public.characters for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_in()))
  with check (owner_id = (select auth.uid()) and (select public.is_in()));
create policy "DM reads all characters" on public.characters for select to authenticated
  using ((select public.is_dm()));

create policy "only the DM handles invites" on public.invites for all to authenticated
  using ((select public.is_dm())) with check ((select public.is_dm()));

create policy "DM runs the campaigns" on public.campaigns for all to authenticated
  using ((select public.is_dm())) with check ((select public.is_dm()));
create policy "players see the names of their campaigns" on public.campaigns for select to authenticated
  using (exists (select 1 from public.members m where m.campaign_id = id and m.user_id = (select auth.uid())));

create policy "only the DM sees campaign data" on public.campaign_data for all to authenticated
  using ((select public.is_dm())) with check ((select public.is_dm()));

create policy "own membership, DM sees all" on public.members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_dm()));
create policy "DM approves per campaign" on public.members for update to authenticated
  using ((select public.is_dm())) with check ((select public.is_dm()));

create policy "DM writes custom items and spells" on public.homebrew for all to authenticated
  using ((select public.is_dm())) with check ((select public.is_dm()));
create policy "approved players read their campaign's" on public.homebrew for select to authenticated
  using (exists (select 1 from public.members m where m.campaign_id = homebrew.campaign_id
    and m.user_id = (select auth.uid()) and m.status = 'approved'));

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
