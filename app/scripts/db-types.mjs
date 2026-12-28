// Genera src/lib/database.types.ts desde Supabase dev. El ref del proyecto sale de VITE_SUPABASE_URL
// en el .env de la raíz del repo, así no queda escrito en el código.
import { execSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'

const envFile = new URL('../../.env', import.meta.url)
if (existsSync(envFile)) process.loadEnvFile(envFile)

const ref = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(
  process.env.VITE_SUPABASE_URL ?? '',
)?.[1]
if (!ref) {
  console.error('Falta VITE_SUPABASE_URL (https://<ref>.supabase.co) en el .env de la raíz')
  process.exitCode = 2
} else {
  const types = execSync(
    `npx supabase gen types typescript --project-id ${ref} --schema public,api`,
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  writeFileSync(new URL('../src/lib/database.types.ts', import.meta.url), types)
}
