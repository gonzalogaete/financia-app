-- Finan-008 — Base del multitenancy: perfiles, hogares, miembros y RLS (D-004).
-- Reglas: RLS en toda tabla; autorización solo vía auth.uid(); funciones security definer con
-- search_path vacío; altas de hogar/miembros solo por RPC.

-- ─────────────────────────────────────────────────────────────────────────────
-- Utilidades
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Tablas
-- ─────────────────────────────────────────────────────────────────────────────

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  avatar_url   text check (avatar_url is null or char_length(avatar_url) <= 500),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
comment on table public.profiles is 'Perfil público mínimo de cada usuario (1:1 con auth.users).';

create table public.households (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null check (char_length(btrim(name)) between 1 and 80),
  base_currency         text not null default 'CLP' check (base_currency in ('CLP')),
  cycle_start_day       smallint not null default 1 check (cycle_start_day between 1 and 28),
  income_lookahead_days smallint not null default 5 check (income_lookahead_days between 0 and 15),
  split_mode            text not null default 'proportional'
                        check (split_mode in ('equal', 'proportional', 'custom')),
  custom_split          jsonb,
  created_by            uuid references auth.users (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz
);
comment on table public.households is 'Hogar = tenant. Todo dato de dominio cuelga de un household_id (D-004).';

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null default 'member' check (role in ('owner', 'member')),
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_id_idx on public.household_members (user_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger households_set_updated_at
  before update on public.households
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- Helpers de autorización (security definer: leen household_members sin pasar por RLS,
-- evitando recursión en las políticas).
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.is_household_member(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members m
    where m.household_id = p_household_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_household_owner(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members m
    where m.household_id = p_household_id
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  );
$$;

create or replace function public.shares_household_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members mine
    join public.household_members theirs on theirs.household_id = mine.household_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = p_user_id
  );
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- RPC: crear hogar (atómico: hogar + quien llama como owner)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.create_household(p_name text)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_household public.households;
begin
  if v_uid is null then
    raise exception 'Se requiere una sesión autenticada' using errcode = '28000';
  end if;

  insert into public.households (name, created_by)
  values (btrim(p_name), v_uid)
  returning * into v_household;

  insert into public.household_members (household_id, user_id, role)
  values (v_household.id, v_uid, 'owner');

  return v_household;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Perfil automático al registrarse
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1),
      ''
    ), 80),
    left(new.raw_user_meta_data ->> 'avatar_url', 500)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────────
-- Permisos: nada para anon; lo mínimo para authenticated. RLS decide las filas.
-- ─────────────────────────────────────────────────────────────────────────────

revoke all on public.profiles, public.households, public.household_members from anon, authenticated;
grant select, update (display_name, avatar_url) on public.profiles to authenticated;
grant select, update (name, cycle_start_day, income_lookahead_days, split_mode, custom_split)
  on public.households to authenticated;
grant select on public.household_members to authenticated;

revoke execute on function public.is_household_member(uuid) from public, anon;
revoke execute on function public.is_household_owner(uuid) from public, anon;
revoke execute on function public.shares_household_with(uuid) from public, anon;
revoke execute on function public.create_household(text) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.is_household_owner(uuid) to authenticated;
grant execute on function public.shares_household_with(uuid) to authenticated;
grant execute on function public.create_household(text) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;

-- profiles: el propio y los de quienes comparten hogar; solo se edita el propio.
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.shares_household_with(id));

create policy profiles_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- households: solo miembros leen; solo el owner edita. Altas vía create_household().
create policy households_select on public.households
  for select to authenticated
  using (deleted_at is null and public.is_household_member(id));

create policy households_update on public.households
  for update to authenticated
  using (public.is_household_owner(id))
  with check (public.is_household_owner(id));

-- household_members: los miembros ven a los miembros de su hogar. Altas/bajas vía RPC.
create policy household_members_select on public.household_members
  for select to authenticated
  using (public.is_household_member(household_id));
