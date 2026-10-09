import { Outlet, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useAuthListener } from '@/features/auth/api'
import { errorMessage } from '@/lib/api-error'
import { PageError } from './PageStatus'

/** Raíz de la app: escucha los cambios de sesión de Supabase. */
export function RootLayout() {
  useAuthListener()
  return <Outlet />
}

/** Error al cargar una ruta (por ejemplo, sin conexión al consultar los hogares). */
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="mx-auto max-w-md px-5 py-10">
      <PageError message={errorMessage(error)} onRetry={() => void router.invalidate()} />
    </div>
  )
}
