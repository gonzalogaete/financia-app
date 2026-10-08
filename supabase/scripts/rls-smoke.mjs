// Prueba de humo del aislamiento entre hogares contra un proyecto Supabase real (solo dev).
// Crea 2 usuarios temporales, prueba la API como cada uno y limpia todo al final.
//
// Uso (PowerShell, sin dejar las keys en el historial; ojo: la secret key requiere --reveal):
//   $k = npx --prefix app supabase projects api-keys --project-ref <ref> --reveal -o json | ConvertFrom-Json
//   $env:SUPABASE_URL='https://<ref>.supabase.co'
//   $env:SUPABASE_PUBLISHABLE_KEY=($k | ? type -eq 'publishable')[0].api_key
//   $env:SUPABASE_SECRET_KEY=($k | ? type -eq 'secret')[0].api_key
//   node supabase/scripts/rls-smoke.mjs
// Se reemplaza por pgTAP en Finan-009; se mantiene como verificación end-to-end vía la API.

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
