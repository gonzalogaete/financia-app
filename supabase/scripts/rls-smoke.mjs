// Prueba de humo del aislamiento entre hogares contra un proyecto Supabase real (solo dev).
// Crea 2 usuarios temporales, prueba la API como cada uno y limpia todo al final.
//
// Uso (PowerShell, sin dejar las keys en el historial; ojo: la secret key requiere --reveal):
//   $k = npx --prefix app supabase projects api-keys --project-ref <ref> --reveal -o json | ConvertFrom-Json
//   $env:SUPABASE_URL='https://<ref>.supabase.co'
//   $env:SUPABASE_PUBLISHABLE_KEY=($k | ? type -eq 'publishable')[0].api_key
//   $env:SUPABASE_SECRET_KEY=($k | ? type -eq 'secret')[0].api_key
//   node supabase/scripts/rls-smoke.mjs
// Se complementa con pgTAP en Finan-009; se mantiene como verificación end-to-end vía la API.
// Cubre: hogares y miembros (Finan-008) y el núcleo del presupuesto (Finan-013).

const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: pub, SUPABASE_SECRET_KEY: secret } = process.env
if (!url || !pub || !secret) {
  console.error('Faltan SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY o SUPABASE_SECRET_KEY')
  process.exit(2)
}
if (url.includes('lityigwgckenirueblao')) {
  console.error('Este script no se corre contra producción.')
  process.exit(2)
}

let failures = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  → ${detail}`}`)
  if (!ok) failures++
}

async function api(path, { method = 'GET', key = pub, token, body, prefer } = {}) {
  const headers = { apikey: key, 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (prefer) headers.Prefer = prefer
  const res = await fetch(`${url}${path}`, { method, headers, body: body && JSON.stringify(body) })
  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  return { status: res.status, data }
}

const rand = () => crypto.randomUUID().replaceAll('-', '')
const users = []
const households = []

async function createUser(label) {
  const email = `rls-smoke-${label}-${rand().slice(0, 8)}@example.com`
  const password = rand()
  const created = await api('/auth/v1/admin/users', {
    method: 'POST',
    key: secret,
    body: { email, password, email_confirm: true, user_metadata: { full_name: `Smoke ${label}` } },
  })
  if (created.status >= 300) throw new Error(`No se pudo crear usuario ${label}: ${created.status}`)
  users.push(created.data.id)
  const session = await api('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: { email, password },
  })
  if (session.status >= 300) throw new Error(`No se pudo iniciar sesión ${label}: ${session.status}`)
  return { id: created.data.id, token: session.data.access_token }
}

try {
  const a = await createUser('a')
  const b = await createUser('b')

  const profA = await api(`/rest/v1/profiles?select=id,display_name&id=eq.${a.id}`, { token: a.token })
  check('trigger crea el perfil al registrarse', profA.data?.[0]?.display_name === 'Smoke a')

  const ha = await api('/rest/v1/rpc/create_household', {
    method: 'POST',
    token: a.token,
    body: { p_name: 'Hogar A' },
  })
  const hb = await api('/rest/v1/rpc/create_household', {
    method: 'POST',
    token: b.token,
    body: { p_name: 'Hogar B' },
  })
  check('create_household funciona para A y B', ha.status === 200 && hb.status === 200)
  households.push(ha.data?.id, hb.data?.id)

  const listA = await api('/rest/v1/households?select=id,name', { token: a.token })
  check(
    'A ve solo su hogar',
    listA.data?.length === 1 && listA.data[0].id === ha.data.id,
    JSON.stringify(listA.data),
  )

  const readB = await api(`/rest/v1/households?select=id&id=eq.${hb.data.id}`, { token: a.token })
  check('A no puede leer el hogar de B', Array.isArray(readB.data) && readB.data.length === 0)

  const patchB = await api(`/rest/v1/households?id=eq.${hb.data.id}`, {
    method: 'PATCH',
    token: a.token,
    body: { name: 'hackeado' },
    prefer: 'return=representation',
  })
  check('A no puede modificar el hogar de B', Array.isArray(patchB.data) && patchB.data.length === 0)

  const insertDirect = await api('/rest/v1/households', {
    method: 'POST',
    token: a.token,
    body: { name: 'directo' },
  })
  check('insert directo en households está prohibido', insertDirect.status >= 400)

  const membersA = await api('/rest/v1/household_members?select=household_id,user_id,role', {
    token: a.token,
  })
  check(
    'A ve solo los miembros de su hogar (como owner)',
    membersA.data?.length === 1 && membersA.data[0].role === 'owner' && membersA.data[0].user_id === a.id,
    JSON.stringify(membersA.data),
  )

  const joinB = await api('/rest/v1/household_members', {
    method: 'POST',
    token: a.token,
    body: { household_id: hb.data.id, user_id: a.id, role: 'owner' },
  })
  check('A no puede meterse como miembro del hogar de B', joinB.status >= 400)

  const profilesA = await api('/rest/v1/profiles?select=id', { token: a.token })
  check(
    'A no ve el perfil de B (no comparten hogar)',
    profilesA.data?.length === 1 && profilesA.data[0].id === a.id,
  )

  const anonList = await api('/rest/v1/households?select=id')
  check(
    'anónimo no lee hogares',
    anonList.status >= 400 || (Array.isArray(anonList.data) && anonList.data.length === 0),
  )

  const anonRpc = await api('/rest/v1/rpc/create_household', {
    method: 'POST',
    body: { p_name: 'anon' },
  })
  check('anónimo no puede crear hogares', anonRpc.status >= 400)

  const renameOwn = await api(`/rest/v1/households?id=eq.${ha.data.id}`, {
    method: 'PATCH',
    token: a.token,
    body: { name: 'Hogar A renombrado' },
    prefer: 'return=representation',
  })
  check('el owner sí puede renombrar su hogar', renameOwn.data?.[0]?.name === 'Hogar A renombrado')

  // ── Núcleo del presupuesto (Finan-013) ──────────────────────────────────────
  const hA = ha.data.id
  const hB = hb.data.id

  const groupsA = await api(`/rest/v1/category_groups?select=id,kind&household_id=eq.${hA}`, {
    token: a.token,
  })
  check('el hogar nace con sus 4 grupos', groupsA.data?.length === 4, JSON.stringify(groupsA.data))
  const gVar = groupsA.data.find((g) => g.kind === 'variable').id
  const gPersonal = groupsA.data.find((g) => g.kind === 'personal').id

  const personalA = await api(
    `/rest/v1/categories?select=id,owner_id,visibility&group_id=eq.${gPersonal}`,
    { token: a.token },
  )
  check(
    'A tiene su sobre personal privado',
    personalA.data?.length === 1 && personalA.data[0].owner_id === a.id,
    JSON.stringify(personalA.data),
  )

  const accA = await api('/rest/v1/accounts', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, bank: 'Banco de Chile', type: 'debit', name: 'Cuenta corriente' },
    prefer: 'return=representation',
  })
  check('A crea una cuenta en su hogar', accA.status === 201, JSON.stringify(accA.data))
  const accountA = accA.data[0].id

  const catA = await api('/rest/v1/categories', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, group_id: gVar, name: 'Supermercado', pace_profile: 'front_loaded' },
    prefer: 'return=representation',
  })
  check('A crea un sobre compartido', catA.status === 201, JSON.stringify(catA.data))
  const superA = catA.data[0].id

  const catPrivDirect = await api('/rest/v1/categories', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, group_id: gPersonal, name: 'Otro personal' },
  })
  check('no se crean sobres personales por la API', catPrivDirect.status >= 400)

  const periodA = await api('/rest/v1/rpc/ensure_period', {
    method: 'POST',
    token: a.token,
    body: { p_household_id: hA, p_date: '2026-10-07' },
  })
  check(
    'ensure_period crea el período de octubre',
    periodA.data?.starts_on === '2026-10-01' && periodA.data?.ends_on === '2026-10-31',
    JSON.stringify(periodA.data),
  )
  const periodIdA = periodA.data.id

  const periodAgain = await api('/rest/v1/rpc/ensure_period', {
    method: 'POST',
    token: a.token,
    body: { p_household_id: hA, p_date: '2026-10-20' },
  })
  check('ensure_period es idempotente dentro del período', periodAgain.data?.id === periodIdA)

  const periodByB = await api('/rest/v1/rpc/ensure_period', {
    method: 'POST',
    token: b.token,
    body: { p_household_id: hA, p_date: '2026-10-07' },
  })
  check('B no puede crear períodos en el hogar de A', periodByB.status >= 400)

  const periodDirect = await api('/rest/v1/budget_periods', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, starts_on: '2027-01-01', ends_on: '2027-01-31' },
  })
  check('insert directo en budget_periods está prohibido', periodDirect.status >= 400)

  const alloc = await api('/rest/v1/budget_allocations', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, period_id: periodIdA, category_id: superA, amount: 420000 },
  })
  check('A asigna monto a su sobre', alloc.status === 201, JSON.stringify(alloc.data))

  const allocPersonal = await api('/rest/v1/budget_allocations', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, period_id: periodIdA, category_id: personalA.data[0].id, amount: 1 },
  })
  check('los sobres personales no llevan asignación', allocPersonal.status >= 400)

  const txShared = await api('/rest/v1/transactions', {
    method: 'POST',
    token: a.token,
    body: {
      household_id: hA,
      kind: 'expense',
      account_id: accountA,
      category_id: superA,
      amount: 18490,
      occurred_on: '2026-10-07',
      merchant: 'Líder',
    },
    prefer: 'return=representation',
  })
  check(
    'A registra un gasto compartido (amount_clp = amount, created_by = A)',
    txShared.status === 201 &&
      txShared.data[0].amount_clp === 18490 &&
      txShared.data[0].created_by === a.id &&
      txShared.data[0].paid_by === a.id,
    JSON.stringify(txShared.data),
  )
  const txSharedId = txShared.data[0].id

  const txPrivate = await api('/rest/v1/transactions', {
    method: 'POST',
    token: a.token,
    body: {
      household_id: hA,
      kind: 'expense',
      category_id: personalA.data[0].id,
      amount: 15990,
      visibility: 'private',
      occurred_on: '2026-10-06',
    },
    prefer: 'return=representation',
  })
  check('A registra un gasto privado en su sobre personal', txPrivate.status === 201)

  const privInShared = await api('/rest/v1/transactions', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, kind: 'expense', category_id: superA, amount: 1, visibility: 'private' },
  })
  check('un gasto privado no puede ir a un sobre compartido', privInShared.status >= 400)

  const sharedInPersonal = await api('/rest/v1/transactions', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, kind: 'expense', category_id: personalA.data[0].id, amount: 1 },
  })
  check('un gasto compartido no puede ir al sobre personal', sharedInPersonal.status >= 400)

  const usdNoRate = await api('/rest/v1/transactions', {
    method: 'POST',
    token: a.token,
    body: {
      household_id: hA,
      kind: 'expense',
      category_id: superA,
      amount: 1000,
      currency: 'USD',
      occurred_on: '1990-01-01',
    },
  })
  check('un gasto en USD sin tasa disponible se rechaza', usdNoRate.status >= 400)

  const usdWithRate = await api('/rest/v1/transactions', {
    method: 'POST',
    token: a.token,
    body: {
      household_id: hA,
      kind: 'expense',
      category_id: superA,
      amount: 1050,
      currency: 'USD',
      fx_rate: 967.79,
      occurred_on: '2026-10-07',
    },
    prefer: 'return=representation',
  })
  check(
    'US$10,50 a $967,79 → amount_clp = 10.162',
    usdWithRate.data?.[0]?.amount_clp === 10162,
    JSON.stringify(usdWithRate.data),
  )

  const spoofAuthor = await api('/rest/v1/transactions', {
    method: 'POST',
    token: a.token,
    body: { household_id: hA, kind: 'expense', category_id: superA, amount: 1, created_by: b.id },
  })
  check('el cliente no puede fijar created_by', spoofAuthor.status >= 400)

  // B contra los datos de A
  for (const table of ['accounts', 'categories', 'category_groups', 'budget_periods', 'budget_allocations', 'transactions']) {
    const r = await api(`/rest/v1/${table}?select=household_id&household_id=eq.${hA}`, {
      token: b.token,
    })
    check(`B no lee ${table} del hogar de A`, Array.isArray(r.data) && r.data.length === 0)
  }

  const bIntoA = await api('/rest/v1/transactions', {
    method: 'POST',
    token: b.token,
    body: { household_id: hA, kind: 'expense', category_id: superA, amount: 1 },
  })
  check('B no puede registrar gastos en el hogar de A', bIntoA.status >= 400)

  const groupsB = await api(`/rest/v1/category_groups?select=id,kind&household_id=eq.${hB}`, {
    token: b.token,
  })
  const gVarB = groupsB.data.find((g) => g.kind === 'variable').id
  const catB = await api('/rest/v1/categories', {
    method: 'POST',
    token: b.token,
    body: { household_id: hB, group_id: gVarB, name: 'Ocio' },
    prefer: 'return=representation',
  })
  const crossAccount = await api('/rest/v1/transactions', {
    method: 'POST',
    token: b.token,
    body: {
      household_id: hB,
      kind: 'expense',
      account_id: accountA,
      category_id: catB.data[0].id,
      amount: 1,
    },
  })
  check('B no puede usar la cuenta de A en su hogar (FK compuesta)', crossAccount.status >= 400)

  const crossCategory = await api('/rest/v1/categories', {
    method: 'POST',
    token: b.token,
    body: { household_id: hB, group_id: gVar, name: 'Colado' },
  })
  check('B no puede crear un sobre en un grupo de A (FK compuesta)', crossCategory.status >= 400)

  const patchTxB = await api(`/rest/v1/transactions?id=eq.${txSharedId}`, {
    method: 'PATCH',
    token: b.token,
    body: { amount: 1 },
    prefer: 'return=representation',
  })
  check('B no puede modificar gastos de A', Array.isArray(patchTxB.data) && patchTxB.data.length === 0)

  // Un segundo miembro en el hogar de A (se agrega con la secret key: las invitaciones son de Finan-027)
  const c = await createUser('c')
  const joinC = await api('/rest/v1/household_members', {
    method: 'POST',
    key: secret,
    body: { household_id: hA, user_id: c.id, role: 'member' },
  })
  check('(setup) C se une al hogar de A', joinC.status === 201, JSON.stringify(joinC.data))

  const txSeenByC = await api(`/rest/v1/transactions?select=id,visibility&household_id=eq.${hA}`, {
    token: c.token,
  })
  check(
    'C ve los gastos compartidos de A, pero no los privados',
    txSeenByC.data?.length === 2 && txSeenByC.data.every((t) => t.visibility === 'shared'),
    JSON.stringify(txSeenByC.data),
  )

  const catsSeenByC = await api(`/rest/v1/categories?select=id,owner_id&group_id=eq.${gPersonal}`, {
    token: c.token,
  })
  check(
    'C ve solo su propio sobre personal (creado al unirse)',
    catsSeenByC.data?.length === 1 && catsSeenByC.data[0].owner_id === c.id,
    JSON.stringify(catsSeenByC.data),
  )

  const hideTx = await api(`/rest/v1/transactions?id=eq.${txSharedId}`, {
    method: 'PATCH',
    token: c.token,
    body: { visibility: 'private', category_id: null },
  })
  check('C no puede volver privado un gasto de A', hideTx.status >= 400)

  const editTx = await api(`/rest/v1/transactions?id=eq.${txSharedId}`, {
    method: 'PATCH',
    token: c.token,
    body: { amount: 18500, paid_by: c.id },
    prefer: 'return=representation',
  })
  check(
    'C sí puede corregir un gasto compartido del hogar',
    editTx.data?.[0]?.amount_clp === 18500 && editTx.data[0].created_by === a.id,
    JSON.stringify(editTx.data),
  )

  const payRuleC = await api('/rest/v1/member_pay_rules', {
    method: 'POST',
    token: c.token,
    body: { household_id: hA, user_id: a.id, rule: 'last_business_day', expected_amount: 1 },
  })
  check('un miembro no edita la regla de pago de otro (si no es owner)', payRuleC.status >= 400)

  const ratesAnon = await api('/rest/v1/exchange_rates?select=date')
  check(
    'anónimo no lee tasas',
    ratesAnon.status >= 400 || (Array.isArray(ratesAnon.data) && ratesAnon.data.length === 0),
  )
} catch (err) {
  check('ejecución sin errores', false, err.message)
} finally {
  const ids = households.filter(Boolean)
  if (ids.length > 0) {
    await api(`/rest/v1/households?id=in.(${ids.join(',')})`, { method: 'DELETE', key: secret })
  }
  for (const id of users) await api(`/auth/v1/admin/users/${id}`, { method: 'DELETE', key: secret })
  console.log(`Limpieza: ${ids.length} hogares y ${users.length} usuarios temporales eliminados.`)
}

console.log(failures === 0 ? '\nOK: aislamiento verificado.' : `\n${failures} verificación(es) fallaron.`)
// exitCode en vez de process.exit(): en Windows, salir con sockets aún cerrándose aborta Node.
process.exitCode = failures === 0 ? 0 : 1
