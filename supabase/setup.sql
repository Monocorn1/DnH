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

-- private data: the DM's campaign, a player's notes
create table public.user_data (
  user_id uuid primary key references public.profiles on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- players' characters: the owner edits them, the DM can read them
create table public.characters (
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null check (length(id) between 1 and 60),
  sheet jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

-- registration only with a private, single-use invite from the DM
create table public.invites (
  code text primary key default replace(gen_random_uuid()::text, '-', ''),
  note text not null default '' check (length(note) <= 60),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  used_by uuid references public.profiles on delete set null
);
create index invites_used_by on public.invites (used_by);

create function public.touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at = now(); return new; end $$;
create trigger touch before update on public.user_data for each row execute function public.touch();
create trigger touch before update on public.characters for each row execute function public.touch();

-- every new account gets a profile that waits for the DM's approval;
-- the first account (the DM's) needs no invite, every later one must bring a valid code
create function public.new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'name', ''), 60));
  if exists (select 1 from public.profiles where is_admin) then
    update public.invites set used_at = now(), used_by = new.id
    where code = new.raw_user_meta_data ->> 'invite' and used_at is null and expires_at > now();
    if not found then raise exception 'A valid invite is required'; end if;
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
revoke execute on function public.touch(), public.new_profile(), public.is_dm(), public.is_in() from public, anon, authenticated;
grant execute on function public.is_dm(), public.is_in() to authenticated;

-- nothing is open to people who aren't logged in
alter table public.profiles enable row level security;
alter table public.user_data enable row level security;
alter table public.characters enable row level security;
alter table public.invites enable row level security;
revoke all on public.profiles, public.user_data, public.characters, public.invites from anon, authenticated;
grant select, update (approved, denied) on public.profiles to authenticated;       -- nobody can make themselves DM from the app
grant select, insert, update on public.user_data to authenticated;
grant select, insert, update, delete on public.characters to authenticated;
grant select, insert (note), delete on public.invites to authenticated;

create policy "see own profile, DM sees all" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_dm()));
create policy "DM approves players" on public.profiles for update to authenticated
  using ((select public.is_dm())) with check ((select public.is_dm()));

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

commit;
