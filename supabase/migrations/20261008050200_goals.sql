-- Finan-014 — Metas de ahorro (CLP, USD o UF) y sus aportes.
-- El avance se calcula convirtiendo lo ahorrado (CLP) con la tasa del día (D-006, D-007).
-- Un gasto confirmado en el sobre de ahorro ligado a una meta crea su aporte (trigger).

create table public.goals (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  name            text not null check (char_length(btrim(name)) between 1 and 60),
  icon            text not null default 'target' check (icon ~ '^[a-z][a-z0-9-]{0,29}$'),
  color           text not null default 'violet'
                  check (color in ('orange', 'pink', 'yellow', 'blue', 'green', 'violet', 'gray')),
  target_amount   bigint not null check (target_amount > 0),
  target_currency text not null check (target_currency in ('CLP', 'USD', 'CLF')),
  target_date     date,
  account_id      uuid,
  category_id     uuid,
  visibility      text not null default 'shared' check (visibility in ('shared', 'private')),
  owner_id        uuid,
  sort            smallint not null default 0,
  archived_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, account_id) references public.accounts (household_id, id),
  foreign key (household_id, category_id) references public.categories (household_id, id),
  foreign key (household_id, owner_id)
    references public.household_members (household_id, user_id) on delete cascade,
  check ((visibility = 'private') = (owner_id is not null)),
  check (visibility = 'shared' or category_id is null)
);
comment on column public.goals.target_amount is 'En unidad mínima de target_currency (CLF: 4 decimales; 1.200 UF = 12000000).';
comment on column public.goals.category_id is 'Sobre de ahorro ligado: sus gastos confirmados se vuelven aportes.';
create unique index goals_category_key on public.goals (household_id, category_id)
  where category_id is not null;
create index goals_account_idx on public.goals (household_id, account_id) where account_id is not null;
create index goals_owner_idx on public.goals (household_id, owner_id) where owner_id is not null;

create table public.goal_contributions (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null,
  goal_id        uuid not null,
  amount         bigint not null check (amount <> 0),
  currency       text not null default 'CLP' check (currency in ('CLP', 'USD')),
  amount_clp     bigint not null,
  fx_rate        numeric(14, 4) check (fx_rate > 0),
  occurred_on    date not null default (now() at time zone 'America/Santiago')::date,
  note           text check (char_length(note) <= 140),
  transaction_id uuid,
  created_by     uuid default auth.uid() references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  foreign key (household_id, goal_id) references public.goals (household_id, id) on delete cascade,
  foreign key (household_id, transaction_id)
    references public.transactions (household_id, id) on delete cascade
);
comment on column public.goal_contributions.amount is 'Positivo = aporte; negativo = retiro. Unidad mínima de currency.';
create index goal_contributions_goal_idx on public.goal_contributions (household_id, goal_id, occurred_on);
create unique index goal_contributions_tx_key on public.goal_contributions (transaction_id)
  where transaction_id is not null;
create index goal_contributions_tx_idx on public.goal_contributions (household_id, transaction_id)
  where transaction_id is not null;
create index goal_contributions_created_by_idx on public.goal_contributions (created_by);

create trigger goals_set_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- Conversión a CLP
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.fx_rate_on(p_currency text, p_date date)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select r.value_clp
  from public.exchange_rates r
  where r.currency = p_currency and r.date <= p_date
  order by r.date desc
  limit 1;
$$;
comment on function public.fx_rate_on(text, date) is 'Tasa vigente (CLP por unidad) en una fecha: la del día o la última anterior.';

create or replace function public.goal_contributions_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rate numeric(14, 4);
begin
  if tg_op = 'INSERT' and auth.uid() is not null then
    new.created_by := auth.uid();
  end if;
  if tg_op = 'UPDATE' then
    new.household_id := old.household_id;
    new.goal_id := old.goal_id;
    new.created_by := old.created_by;
    new.transaction_id := old.transaction_id;
  end if;

  if new.currency = 'CLP' then
    new.fx_rate := null;
    new.amount_clp := new.amount;
  else
    v_rate := coalesce(new.fx_rate, public.fx_rate_on(new.currency, new.occurred_on));
    if v_rate is null then
      raise exception 'No hay tasa % para el %', new.currency, new.occurred_on using errcode = '22023';
    end if;
    new.fx_rate := v_rate;
    new.amount_clp := round(new.amount * v_rate / 100)::bigint;
  end if;
  return new;
end;
$$;

create trigger goal_contributions_before_write
  before insert or update on public.goal_contributions
  for each row execute function public.goal_contributions_before_write();

-- ─────────────────────────────────────────────────────────────────────────────
-- Gasto en el sobre de una meta → aporte (se mantiene sincronizado al editar o borrar)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.transactions_sync_goal_contribution()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_goal uuid;
begin
  delete from public.goal_contributions gc where gc.transaction_id = new.id;

  if new.kind = 'expense' and new.status = 'confirmed' and new.deleted_at is null
     and new.category_id is not null then
    select g.id into v_goal
    from public.goals g
    where g.household_id = new.household_id and g.category_id = new.category_id
      and g.archived_at is null;

    if v_goal is not null then
      insert into public.goal_contributions
        (household_id, goal_id, amount, currency, fx_rate, occurred_on, note, transaction_id, created_by)
      values
        (new.household_id, v_goal, new.amount, new.currency, new.fx_rate, new.occurred_on,
         coalesce(new.merchant, new.description), new.id, new.created_by);
    end if;
  end if;
  return null;
end;
$$;

create trigger transactions_sync_goal_contribution
  after insert or update on public.transactions
  for each row execute function public.transactions_sync_goal_contribution();

-- ─────────────────────────────────────────────────────────────────────────────
-- Permisos y RLS
-- ─────────────────────────────────────────────────────────────────────────────

revoke all on public.goals, public.goal_contributions from anon, authenticated;

grant select on public.goals to authenticated;
grant insert (id, household_id, name, icon, color, target_amount, target_currency, target_date,
  account_id, category_id, visibility, owner_id, sort) on public.goals to authenticated;
grant update (name, icon, color, target_amount, target_currency, target_date, account_id,
  category_id, sort, archived_at) on public.goals to authenticated;

grant select, delete on public.goal_contributions to authenticated;
grant insert (id, household_id, goal_id, amount, currency, fx_rate, occurred_on, note)
  on public.goal_contributions to authenticated;
grant update (amount, currency, fx_rate, occurred_on, note) on public.goal_contributions to authenticated;

revoke execute on function public.fx_rate_on(text, date) from public, anon;
grant execute on function public.fx_rate_on(text, date) to authenticated;
revoke execute on function public.goal_contributions_before_write() from public, anon, authenticated;
revoke execute on function public.transactions_sync_goal_contribution() from public, anon, authenticated;

alter table public.goals enable row level security;
alter table public.goal_contributions enable row level security;

create policy goals_select on public.goals
  for select to authenticated
  using (
    public.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );
create policy goals_insert on public.goals
  for insert to authenticated
  with check (
    public.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );
create policy goals_update on public.goals
  for update to authenticated
  using (
    public.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  )
  with check (
    public.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );

-- Los aportes heredan la visibilidad de su meta (el subselect pasa por la RLS de goals).
create policy goal_contributions_select on public.goal_contributions
  for select to authenticated
  using (
    public.is_household_member(household_id)
    and exists (select 1 from public.goals g where g.household_id = goal_contributions.household_id and g.id = goal_id)
  );
create policy goal_contributions_insert on public.goal_contributions
  for insert to authenticated
  with check (
    public.is_household_member(household_id)
    and created_by = (select auth.uid())
    and exists (select 1 from public.goals g where g.household_id = goal_contributions.household_id and g.id = goal_id)
  );
create policy goal_contributions_update on public.goal_contributions
  for update to authenticated
  using (
    public.is_household_member(household_id)
    and transaction_id is null
    and exists (select 1 from public.goals g where g.household_id = goal_contributions.household_id and g.id = goal_id)
  )
  with check (public.is_household_member(household_id));
create policy goal_contributions_delete on public.goal_contributions
  for delete to authenticated
  using (
    public.is_household_member(household_id)
    and transaction_id is null
    and exists (select 1 from public.goals g where g.household_id = goal_contributions.household_id and g.id = goal_id)
  );
