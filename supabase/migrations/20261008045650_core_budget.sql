-- Finan-013 — Núcleo del presupuesto: tasas, feriados, reglas de pago, cuentas, grupos y sobres,
-- períodos, ingresos, asignaciones, movimientos y saldos entre miembros.
-- Reglas: RLS en toda tabla; FK compuestas (household_id, …) entre tablas de dominio (D-023);
-- lo privado solo para su dueño (D-024); dinero en bigint de unidad mínima (D-006).

-- ─────────────────────────────────────────────────────────────────────────────
-- Datos de referencia (globales, solo lectura para usuarios)
-- ─────────────────────────────────────────────────────────────────────────────

create table public.exchange_rates (
  date       date not null,
  currency   text not null check (currency in ('USD', 'CLF')),
  value_clp  numeric(14, 4) not null check (value_clp > 0),
  source     text not null check (source in ('cmf', 'mindicador', 'manual')),
  created_at timestamptz not null default now(),
  primary key (date, currency)
);
comment on table public.exchange_rates is 'CLP por unidad de USD y de UF (CLF), por día. La escribe la Edge Function fx-sync.';

create table public.holidays (
  date date primary key,
  name text not null,
  kind text not null default 'legal' check (kind in ('legal', 'bank'))
);
comment on table public.holidays is 'Feriados de Chile, para calcular días hábiles (último día hábil del mes).';

-- Fuente: calendario legal (leyes 19.668, 20.299 y 21.357). Verificar al configurar reglas de pago.
insert into public.holidays (date, name, kind) values
  ('2026-01-01', 'Año Nuevo', 'legal'),
  ('2026-04-03', 'Viernes Santo', 'legal'),
  ('2026-04-04', 'Sábado Santo', 'legal'),
  ('2026-05-01', 'Día del Trabajo', 'legal'),
  ('2026-05-21', 'Día de las Glorias Navales', 'legal'),
  ('2026-06-21', 'Día Nacional de los Pueblos Indígenas', 'legal'),
  ('2026-06-29', 'San Pedro y San Pablo', 'legal'),
  ('2026-07-16', 'Virgen del Carmen', 'legal'),
  ('2026-08-15', 'Asunción de la Virgen', 'legal'),
  ('2026-09-18', 'Independencia Nacional', 'legal'),
  ('2026-09-19', 'Glorias del Ejército', 'legal'),
  ('2026-10-12', 'Encuentro de Dos Mundos', 'legal'),
  ('2026-10-31', 'Día de las Iglesias Evangélicas y Protestantes', 'legal'),
  ('2026-11-01', 'Día de Todos los Santos', 'legal'),
  ('2026-12-08', 'Inmaculada Concepción', 'legal'),
  ('2026-12-25', 'Navidad', 'legal'),
  ('2026-12-31', 'Feriado bancario', 'bank'),
  ('2027-01-01', 'Año Nuevo', 'legal'),
  ('2027-03-26', 'Viernes Santo', 'legal'),
  ('2027-03-27', 'Sábado Santo', 'legal'),
  ('2027-05-01', 'Día del Trabajo', 'legal'),
  ('2027-05-21', 'Día de las Glorias Navales', 'legal'),
  ('2027-06-21', 'Día Nacional de los Pueblos Indígenas', 'legal'),
  ('2027-06-28', 'San Pedro y San Pablo', 'legal'),
  ('2027-07-16', 'Virgen del Carmen', 'legal'),
  ('2027-08-15', 'Asunción de la Virgen', 'legal'),
  ('2027-09-18', 'Independencia Nacional', 'legal'),
  ('2027-09-19', 'Glorias del Ejército', 'legal'),
  ('2027-10-11', 'Encuentro de Dos Mundos', 'legal'),
  ('2027-10-31', 'Día de las Iglesias Evangélicas y Protestantes', 'legal'),
  ('2027-11-01', 'Día de Todos los Santos', 'legal'),
  ('2027-12-08', 'Inmaculada Concepción', 'legal'),
  ('2027-12-25', 'Navidad', 'legal'),
  ('2027-12-31', 'Feriado bancario', 'bank');

-- ─────────────────────────────────────────────────────────────────────────────
-- Reglas de pago por miembro
-- ─────────────────────────────────────────────────────────────────────────────

create table public.member_pay_rules (
  household_id    uuid not null,
  user_id         uuid not null,
  rule            text not null check (rule in ('fixed_day', 'last_business_day', 'variable')),
  day             smallint check (day between 1 and 31),
  label           text not null default 'Sueldo' check (char_length(btrim(label)) between 1 and 60),
  expected_amount bigint not null default 0 check (expected_amount >= 0),
  currency        text not null default 'CLP' check (currency = 'CLP'),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (household_id, user_id),
  foreign key (household_id, user_id)
    references public.household_members (household_id, user_id) on delete cascade,
  check (rule <> 'fixed_day' or day is not null)
);
comment on column public.member_pay_rules.day is 'Día fijo de pago; en "variable" es el día aproximado (opcional).';

-- ─────────────────────────────────────────────────────────────────────────────
-- Cuentas
-- ─────────────────────────────────────────────────────────────────────────────

create table public.accounts (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  owner_id        uuid,
  bank            text not null check (char_length(btrim(bank)) between 1 and 40),
  type            text not null check (type in ('debit', 'credit', 'cash', 'savings')),
  name            text not null check (char_length(btrim(name)) between 1 and 60),
  currency        text not null default 'CLP' check (currency in ('CLP', 'USD')),
  initial_balance bigint not null default 0,
  credit_limit    bigint check (credit_limit >= 0),
  statement_day   smallint check (statement_day between 1 and 31),
  due_day         smallint check (due_day between 1 and 31),
  visibility      text not null default 'shared' check (visibility = 'shared'),
  sort            smallint not null default 0,
  archived_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, owner_id)
    references public.household_members (household_id, user_id) on delete set null (owner_id)
);
comment on column public.accounts.owner_id is 'Titular de la cuenta (NULL = compartida). Visible para todo el hogar (D-024).';
comment on column public.accounts.visibility is 'Reservada: por ahora todas las cuentas son compartidas (D-024).';

-- ─────────────────────────────────────────────────────────────────────────────
-- Grupos y sobres
-- ─────────────────────────────────────────────────────────────────────────────

create table public.category_groups (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kind         text not null check (kind in ('fixed', 'variable', 'savings', 'personal')),
  name         text not null check (char_length(btrim(name)) between 1 and 40),
  sort         smallint not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (household_id, id),
  unique (household_id, kind)
);
comment on table public.category_groups is 'Un grupo por tipo y hogar (D-024): obligatorios, día a día, ahorro y personales.';

create table public.categories (
  id                  uuid primary key default gen_random_uuid(),
  household_id        uuid not null references public.households (id) on delete cascade,
  group_id            uuid not null,
  name                text not null check (char_length(btrim(name)) between 1 and 40),
  icon                text not null default 'wallet' check (icon ~ '^[a-z][a-z0-9-]{0,29}$'),
  color               text not null default 'violet'
                      check (color in ('orange', 'pink', 'yellow', 'blue', 'green', 'violet', 'gray')),
  visibility          text not null default 'shared' check (visibility in ('shared', 'private')),
  owner_id            uuid,
  pace_profile        text not null default 'linear'
                      check (pace_profile in ('linear', 'front_loaded', 'eventual', 'learned')),
  pace_params         jsonb,
  split_mode_override text check (split_mode_override in ('equal', 'proportional', 'custom')),
  sort                smallint not null default 0,
  archived_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, group_id)
    references public.category_groups (household_id, id) on delete cascade,
  foreign key (household_id, owner_id)
    references public.household_members (household_id, user_id) on delete cascade,
  check ((visibility = 'private') = (owner_id is not null)),
  check (
    pace_params is null
    or (
      jsonb_typeof(pace_params) = 'object'
      and (pace_params -> 'share') is not null
      and (pace_params ->> 'share')::numeric > 0 and (pace_params ->> 'share')::numeric < 1
      and (pace_params ->> 'days')::int between 1 and 27
    )
  )
);
comment on table public.categories is 'Sobres. Los privados son los sobres personales (uno por miembro, D-024).';
comment on column public.categories.pace_params is 'front_loaded: {"share": 0.4, "days": 3} (D-018). NULL = valores por defecto.';
create index categories_group_idx on public.categories (household_id, group_id);
create index categories_owner_idx on public.categories (household_id, owner_id) where owner_id is not null;

-- ─────────────────────────────────────────────────────────────────────────────
-- Períodos, asignaciones y movimientos
-- ─────────────────────────────────────────────────────────────────────────────

create table public.budget_periods (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  starts_on    date not null,
  ends_on      date not null,
  created_at   timestamptz not null default now(),
  unique (household_id, id),
  unique (household_id, starts_on),
  check (ends_on > starts_on)
);

create table public.budget_allocations (
  household_id  uuid not null,
  period_id     uuid not null,
  category_id   uuid not null,
  amount        bigint not null check (amount >= 0),
  rollover_mode text not null default 'none' check (rollover_mode in ('none', 'carry', 'to_goal')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (period_id, category_id),
  foreign key (household_id, period_id)
    references public.budget_periods (household_id, id) on delete cascade,
  foreign key (household_id, category_id)
    references public.categories (household_id, id) on delete cascade
);
create index budget_allocations_category_idx on public.budget_allocations (household_id, category_id);

create table public.transactions (
  id                  uuid primary key default gen_random_uuid(),
  household_id        uuid not null references public.households (id) on delete cascade,
  kind                text not null check (kind in ('expense', 'income', 'transfer')),
  account_id          uuid,
  transfer_account_id uuid,
  category_id         uuid,
  created_by          uuid default auth.uid() references auth.users (id) on delete set null,
  paid_by             uuid,
  amount              bigint not null check (amount > 0),
  currency            text not null default 'CLP' check (currency in ('CLP', 'USD')),
  amount_clp          bigint not null check (amount_clp > 0),
  fx_rate             numeric(14, 4) check (fx_rate > 0),
  occurred_on         date not null default (now() at time zone 'America/Santiago')::date,
  description         text check (char_length(description) <= 140),
  merchant            text check (char_length(merchant) <= 80),
  visibility          text not null default 'shared' check (visibility in ('shared', 'private')),
  split_mode_override text check (split_mode_override in ('equal', 'proportional', 'custom')),
  funds_period_id     uuid,
  source              text not null default 'manual'
                      check (source in ('manual', 'email', 'import', 'recurring')),
  fingerprint         text check (char_length(fingerprint) <= 128),
  status              text not null default 'confirmed' check (status in ('pending', 'confirmed')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  deleted_at          timestamptz,
  unique (household_id, id),
  foreign key (household_id, account_id) references public.accounts (household_id, id),
  foreign key (household_id, transfer_account_id) references public.accounts (household_id, id),
  foreign key (household_id, category_id) references public.categories (household_id, id),
  foreign key (household_id, paid_by) references public.household_members (household_id, user_id),
  foreign key (household_id, funds_period_id)
    references public.budget_periods (household_id, id) on delete set null (funds_period_id),
  check (kind <> 'transfer' or (
    account_id is not null and transfer_account_id is not null
    and account_id <> transfer_account_id and category_id is null
  )),
  check (kind = 'transfer' or transfer_account_id is null),
  check (kind = 'expense' or category_id is null),
  check (kind = 'income' or funds_period_id is null)
);
comment on column public.transactions.amount_clp is 'Equivalente en CLP congelado al registrar (lo calcula el trigger).';
comment on column public.transactions.funds_period_id is 'Ingresos: período que financian (D-008, income_lookahead_days).';
create index transactions_household_date_idx
  on public.transactions (household_id, occurred_on desc) where deleted_at is null;
create index transactions_category_idx on public.transactions (household_id, category_id, occurred_on);
create index transactions_account_idx on public.transactions (household_id, account_id);
create index transactions_paid_by_idx on public.transactions (household_id, paid_by);
create index transactions_created_by_idx on public.transactions (created_by);
create unique index transactions_fingerprint_key
  on public.transactions (household_id, fingerprint) where fingerprint is not null and deleted_at is null;

create table public.period_incomes (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null,
  period_id       uuid not null,
  user_id         uuid not null,
  label           text not null default 'Sueldo' check (char_length(btrim(label)) between 1 and 60),
  expected_amount bigint not null default 0 check (expected_amount >= 0),
  received_amount bigint check (received_amount >= 0),
  received_on     date,
  transaction_id  uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (household_id, id),
  unique (period_id, user_id, label),
  foreign key (household_id, period_id)
    references public.budget_periods (household_id, id) on delete cascade,
  foreign key (household_id, user_id)
    references public.household_members (household_id, user_id) on delete cascade,
  foreign key (household_id, transaction_id)
    references public.transactions (household_id, id) on delete set null (transaction_id),
  check ((received_amount is null) = (received_on is null))
);
comment on table public.period_incomes is 'Ingresos que financian un período: esperado (regla de pago) vs. confirmado.';
create index period_incomes_user_idx on public.period_incomes (household_id, user_id);
create index period_incomes_tx_idx on public.period_incomes (household_id, transaction_id)
  where transaction_id is not null;

create table public.settlements (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  period_id    uuid not null,
  from_user    uuid not null,
  to_user      uuid not null,
  amount       bigint not null check (amount > 0),
  settled_on   date not null default (now() at time zone 'America/Santiago')::date,
  created_by   uuid default auth.uid() references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  foreign key (household_id, period_id)
    references public.budget_periods (household_id, id) on delete cascade,
  foreign key (household_id, from_user) references public.household_members (household_id, user_id),
  foreign key (household_id, to_user) references public.household_members (household_id, user_id),
  check (from_user <> to_user)
);
comment on table public.settlements is 'Pagos entre miembros para saldar el balance de un período.';
create index settlements_period_idx on public.settlements (household_id, period_id);
create index settlements_from_idx on public.settlements (household_id, from_user);
create index settlements_to_idx on public.settlements (household_id, to_user);
create index settlements_created_by_idx on public.settlements (created_by);

-- ─────────────────────────────────────────────────────────────────────────────
-- updated_at
-- ─────────────────────────────────────────────────────────────────────────────

create trigger member_pay_rules_set_updated_at before update on public.member_pay_rules
  for each row execute function public.set_updated_at();
create trigger accounts_set_updated_at before update on public.accounts
  for each row execute function public.set_updated_at();
create trigger category_groups_set_updated_at before update on public.category_groups
  for each row execute function public.set_updated_at();
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger budget_allocations_set_updated_at before update on public.budget_allocations
  for each row execute function public.set_updated_at();
create trigger transactions_set_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();
create trigger period_incomes_set_updated_at before update on public.period_incomes
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- Estructura automática: grupos al crear el hogar, sobre personal al unirse (D-024)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.create_default_groups()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.category_groups (household_id, kind, name, sort) values
    (new.id, 'fixed', 'Obligatorios', 1),
    (new.id, 'variable', 'Día a día', 2),
    (new.id, 'savings', 'Ahorro y metas', 3),
    (new.id, 'personal', 'Personales', 4)
  on conflict (household_id, kind) do nothing;
  return new;
end;
$$;

create trigger households_create_default_groups
  after insert on public.households
  for each row execute function public.create_default_groups();

create or replace function public.create_personal_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group uuid;
begin
  select g.id into v_group
  from public.category_groups g
  where g.household_id = new.household_id and g.kind = 'personal';

  if v_group is not null and not exists (
    select 1 from public.categories c
    where c.household_id = new.household_id and c.group_id = v_group and c.owner_id = new.user_id
  ) then
    insert into public.categories
      (household_id, group_id, name, icon, color, visibility, owner_id, pace_profile)
    values
      (new.household_id, v_group, 'Mi sobre personal', 'lock', 'orange', 'private', new.user_id, 'eventual');
  end if;
  return new;
end;
$$;

create trigger household_members_create_personal_category
  after insert on public.household_members
  for each row execute function public.create_personal_category();

-- Hogares y miembros que ya existían antes de esta migración.
insert into public.category_groups (household_id, kind, name, sort)
select h.id, g.kind, g.name, g.sort
from public.households h
cross join (values
  ('fixed', 'Obligatorios', 1),
  ('variable', 'Día a día', 2),
  ('savings', 'Ahorro y metas', 3),
  ('personal', 'Personales', 4)
) as g (kind, name, sort)
on conflict (household_id, kind) do nothing;

insert into public.categories (household_id, group_id, name, icon, color, visibility, owner_id, pace_profile)
select m.household_id, g.id, 'Mi sobre personal', 'lock', 'orange', 'private', m.user_id, 'eventual'
from public.household_members m
join public.category_groups g on g.household_id = m.household_id and g.kind = 'personal'
where not exists (
  select 1 from public.categories c
  where c.household_id = m.household_id and c.group_id = g.id and c.owner_id = m.user_id
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Reglas de negocio en la DB
-- ─────────────────────────────────────────────────────────────────────────────

-- Sobres: personal ⇔ privado (D-024). Los usuarios no crean sobres personales por la API.
create or replace function public.categories_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text;
begin
  select g.kind into v_kind
  from public.category_groups g
  where g.household_id = new.household_id and g.id = new.group_id;

  if (v_kind = 'personal') <> (new.visibility = 'private') then
    raise exception 'Solo los sobres personales son privados' using errcode = '23514';
  end if;

  if tg_op = 'UPDATE' then
    new.household_id := old.household_id;
    new.owner_id := old.owner_id;
    new.visibility := old.visibility;
    if v_kind = 'personal' then
      new.group_id := old.group_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger categories_validate
  before insert or update on public.categories
  for each row execute function public.categories_validate();

-- Asignaciones: los sobres personales no se asignan, se calculan (D-024).
create or replace function public.budget_allocations_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.categories c
    where c.household_id = new.household_id and c.id = new.category_id and c.visibility = 'private'
  ) then
    raise exception 'Los sobres personales no llevan asignación' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' then
    new.household_id := old.household_id;
    new.period_id := old.period_id;
    new.category_id := old.category_id;
  end if;
  return new;
end;
$$;

create trigger budget_allocations_validate
  before insert or update on public.budget_allocations
  for each row execute function public.budget_allocations_validate();

-- Movimientos: autoría, conversión a CLP y privacidad.
create or replace function public.transactions_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_rate numeric(14, 4);
  v_cat_kind text;
  v_cat_owner uuid;
begin
  if tg_op = 'INSERT' then
    if v_uid is not null then
      new.created_by := v_uid;
    end if;
    new.paid_by := coalesce(new.paid_by, new.created_by);
  else
    if new.visibility is distinct from old.visibility and v_uid is distinct from old.created_by then
      raise exception 'Solo quien registró el movimiento puede cambiar su visibilidad' using errcode = '42501';
    end if;
    new.id := old.id;
    new.household_id := old.household_id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;

  -- Equivalente en CLP congelado (D-006). USD: tasa del día del movimiento o la última anterior.
  if new.currency = 'CLP' then
    new.fx_rate := null;
    new.amount_clp := new.amount;
  elsif tg_op = 'INSERT'
     or new.amount is distinct from old.amount
     or new.currency is distinct from old.currency
     or new.occurred_on is distinct from old.occurred_on
     or new.fx_rate is distinct from old.fx_rate then
    v_rate := new.fx_rate;
    if v_rate is null then
      select r.value_clp into v_rate
      from public.exchange_rates r
      where r.currency = new.currency and r.date <= new.occurred_on
      order by r.date desc
      limit 1;
    end if;
    if v_rate is null then
      raise exception 'No hay tasa % para el %', new.currency, new.occurred_on using errcode = '22023';
    end if;
    new.fx_rate := v_rate;
    new.amount_clp := greatest(1, round(new.amount * v_rate / 100)::bigint);
  end if;

  -- Privacidad (D-024): lo privado solo va al sobre personal de su autor; ese sobre solo recibe lo privado.
  if new.category_id is not null then
    select g.kind, c.owner_id into v_cat_kind, v_cat_owner
    from public.categories c
    join public.category_groups g on g.household_id = c.household_id and g.id = c.group_id
    where c.household_id = new.household_id and c.id = new.category_id;

    if v_cat_kind = 'personal' and (new.visibility <> 'private' or v_cat_owner is distinct from new.created_by) then
      raise exception 'El sobre personal solo admite movimientos privados de su dueño' using errcode = '23514';
    end if;
    if v_cat_kind <> 'personal' and new.visibility = 'private' then
      raise exception 'Un movimiento privado solo puede ir a tu sobre personal' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger transactions_before_write
  before insert or update on public.transactions
  for each row execute function public.transactions_before_write();

-- ─────────────────────────────────────────────────────────────────────────────
-- RPC: período que contiene una fecha (lo crea si no existe)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.ensure_period(
  p_household_id uuid,
  p_date date default (now() at time zone 'America/Santiago')::date
)
returns public.budget_periods
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_period public.budget_periods;
  v_prev public.budget_periods;
  v_day smallint;
  v_start date;
  v_end date;
begin
  if not public.is_household_member(p_household_id) then
    raise exception 'No perteneces a este hogar' using errcode = '42501';
  end if;

  select * into v_period
  from public.budget_periods p
  where p.household_id = p_household_id and p_date between p.starts_on and p.ends_on;
  if found then
    return v_period;
  end if;

  select h.cycle_start_day into v_day from public.households h where h.id = p_household_id;
  v_start := make_date(extract(year from p_date)::int, extract(month from p_date)::int, v_day);
  if v_start > p_date then
    v_start := (v_start - interval '1 month')::date;
  end if;
  v_end := (v_start + interval '1 month')::date - 1;

  -- Si cambió el día de inicio del ciclo, no se pisa con el período anterior ni con el siguiente.
  select * into v_prev
  from public.budget_periods p
  where p.household_id = p_household_id and p.starts_on < p_date
  order by p.starts_on desc
  limit 1;
  if found and v_prev.ends_on >= v_start then
    v_start := v_prev.ends_on + 1;
  end if;
  select least(v_end, min(p.starts_on) - 1) into v_end
  from public.budget_periods p
  where p.household_id = p_household_id and p.starts_on > p_date;
  v_end := coalesce(v_end, (v_start + interval '1 month')::date - 1);

  insert into public.budget_periods (household_id, starts_on, ends_on)
  values (p_household_id, v_start, v_end)
  on conflict (household_id, starts_on) do nothing
  returning * into v_period;

  if v_period.id is null then
    select * into v_period
    from public.budget_periods p
    where p.household_id = p_household_id and p.starts_on = v_start;
    return v_period;
  end if;

  -- Arrastre: mismas asignaciones que el período anterior (sobres no archivados).
  if v_prev.id is not null then
    insert into public.budget_allocations (household_id, period_id, category_id, amount, rollover_mode)
    select a.household_id, v_period.id, a.category_id, a.amount, a.rollover_mode
    from public.budget_allocations a
    join public.categories c on c.household_id = a.household_id and c.id = a.category_id
    where a.period_id = v_prev.id and c.archived_at is null;
  end if;

  -- Ingresos esperados según las reglas de pago.
  insert into public.period_incomes (household_id, period_id, user_id, label, expected_amount)
  select r.household_id, v_period.id, r.user_id, r.label, r.expected_amount
  from public.member_pay_rules r
  where r.household_id = p_household_id and r.expected_amount > 0;

  return v_period;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Permisos: nada para anon; lo mínimo para authenticated. RLS decide las filas.
-- ─────────────────────────────────────────────────────────────────────────────

revoke all on public.exchange_rates, public.holidays, public.member_pay_rules, public.accounts,
  public.category_groups, public.categories, public.budget_periods, public.budget_allocations,
  public.transactions, public.period_incomes, public.settlements
  from anon, authenticated;

grant select on public.exchange_rates, public.holidays to authenticated;

grant select, delete on public.member_pay_rules to authenticated;
grant insert (household_id, user_id, rule, day, label, expected_amount, currency)
  on public.member_pay_rules to authenticated;
grant update (rule, day, label, expected_amount) on public.member_pay_rules to authenticated;

grant select on public.accounts to authenticated;
grant insert (id, household_id, owner_id, bank, type, name, currency, initial_balance, credit_limit,
  statement_day, due_day, sort) on public.accounts to authenticated;
grant update (owner_id, bank, type, name, initial_balance, credit_limit, statement_day, due_day, sort,
  archived_at) on public.accounts to authenticated;

grant select on public.category_groups to authenticated;
grant update (name, sort) on public.category_groups to authenticated;

grant select on public.categories to authenticated;
grant insert (id, household_id, group_id, name, icon, color, pace_profile, pace_params,
  split_mode_override, sort) on public.categories to authenticated;
grant update (group_id, name, icon, color, pace_profile, pace_params, split_mode_override, sort,
  archived_at) on public.categories to authenticated;

grant select on public.budget_periods to authenticated;

grant select, delete on public.budget_allocations to authenticated;
grant insert (household_id, period_id, category_id, amount, rollover_mode)
  on public.budget_allocations to authenticated;
grant update (amount, rollover_mode) on public.budget_allocations to authenticated;

grant select on public.transactions to authenticated;
grant insert (id, household_id, kind, account_id, transfer_account_id, category_id, paid_by, amount,
  currency, fx_rate, occurred_on, description, merchant, visibility, split_mode_override,
  funds_period_id) on public.transactions to authenticated;
grant update (account_id, transfer_account_id, category_id, paid_by, amount, currency, fx_rate,
  occurred_on, description, merchant, visibility, split_mode_override, funds_period_id, status,
  deleted_at) on public.transactions to authenticated;

grant select, delete on public.period_incomes to authenticated;
grant insert (id, household_id, period_id, user_id, label, expected_amount, received_amount,
  received_on, transaction_id) on public.period_incomes to authenticated;
grant update (label, expected_amount, received_amount, received_on, transaction_id)
  on public.period_incomes to authenticated;

grant select, delete on public.settlements to authenticated;
grant insert (id, household_id, period_id, from_user, to_user, amount, settled_on)
  on public.settlements to authenticated;

revoke execute on function public.create_default_groups() from public, anon, authenticated;
revoke execute on function public.create_personal_category() from public, anon, authenticated;
revoke execute on function public.categories_validate() from public, anon, authenticated;
revoke execute on function public.budget_allocations_validate() from public, anon, authenticated;
revoke execute on function public.transactions_before_write() from public, anon, authenticated;
revoke execute on function public.ensure_period(uuid, date) from public, anon;
grant execute on function public.ensure_period(uuid, date) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.exchange_rates enable row level security;
alter table public.holidays enable row level security;
alter table public.member_pay_rules enable row level security;
alter table public.accounts enable row level security;
alter table public.category_groups enable row level security;
alter table public.categories enable row level security;
alter table public.budget_periods enable row level security;
alter table public.budget_allocations enable row level security;
alter table public.transactions enable row level security;
alter table public.period_incomes enable row level security;
alter table public.settlements enable row level security;

create policy exchange_rates_select on public.exchange_rates
  for select to authenticated using (true);

create policy holidays_select on public.holidays
  for select to authenticated using (true);

-- Reglas de pago: todo el hogar las ve; cada miembro edita la suya (o el owner las de todos).
create policy member_pay_rules_select on public.member_pay_rules
  for select to authenticated using (public.is_household_member(household_id));
create policy member_pay_rules_insert on public.member_pay_rules
  for insert to authenticated
  with check (user_id = (select auth.uid()) or public.is_household_owner(household_id));
create policy member_pay_rules_update on public.member_pay_rules
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_household_owner(household_id))
  with check (user_id = (select auth.uid()) or public.is_household_owner(household_id));
create policy member_pay_rules_delete on public.member_pay_rules
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_household_owner(household_id));

create policy accounts_select on public.accounts
  for select to authenticated using (public.is_household_member(household_id));
create policy accounts_insert on public.accounts
  for insert to authenticated with check (public.is_household_member(household_id));
create policy accounts_update on public.accounts
  for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy category_groups_select on public.category_groups
  for select to authenticated using (public.is_household_member(household_id));
create policy category_groups_update on public.category_groups
  for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy categories_select on public.categories
  for select to authenticated
  using (
    public.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );
create policy categories_insert on public.categories
  for insert to authenticated
  with check (public.is_household_member(household_id) and visibility = 'shared');
create policy categories_update on public.categories
  for update to authenticated
  using (
    public.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  )
  with check (
    public.is_household_member(household_id)
    and (visibility = 'shared' or owner_id = (select auth.uid()))
  );

create policy budget_periods_select on public.budget_periods
  for select to authenticated using (public.is_household_member(household_id));

create policy budget_allocations_select on public.budget_allocations
  for select to authenticated using (public.is_household_member(household_id));
create policy budget_allocations_insert on public.budget_allocations
  for insert to authenticated with check (public.is_household_member(household_id));
create policy budget_allocations_update on public.budget_allocations
  for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));
create policy budget_allocations_delete on public.budget_allocations
  for delete to authenticated using (public.is_household_member(household_id));

create policy transactions_select on public.transactions
  for select to authenticated
  using (
    public.is_household_member(household_id)
    and (visibility = 'shared' or created_by = (select auth.uid()))
  );
create policy transactions_insert on public.transactions
  for insert to authenticated
  with check (
    public.is_household_member(household_id)
    and created_by = (select auth.uid())
    and source = 'manual'
  );
create policy transactions_update on public.transactions
  for update to authenticated
  using (
    public.is_household_member(household_id)
    and (visibility = 'shared' or created_by = (select auth.uid()))
  )
  with check (
    public.is_household_member(household_id)
    and (visibility = 'shared' or created_by = (select auth.uid()))
  );

create policy period_incomes_select on public.period_incomes
  for select to authenticated using (public.is_household_member(household_id));
create policy period_incomes_insert on public.period_incomes
  for insert to authenticated with check (public.is_household_member(household_id));
create policy period_incomes_update on public.period_incomes
  for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));
create policy period_incomes_delete on public.period_incomes
  for delete to authenticated using (public.is_household_member(household_id));

create policy settlements_select on public.settlements
  for select to authenticated using (public.is_household_member(household_id));
create policy settlements_insert on public.settlements
  for insert to authenticated
  with check (public.is_household_member(household_id) and created_by = (select auth.uid()));
create policy settlements_delete on public.settlements
  for delete to authenticated
  using (public.is_household_member(household_id) and created_by = (select auth.uid()));
