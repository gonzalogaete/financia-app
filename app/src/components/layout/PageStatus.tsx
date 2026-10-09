import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

/** Estado de carga amable (anunciado a lectores de pantalla). */
export function PageLoading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-muted">
      <span
        aria-hidden="true"
        className="size-5 animate-spin rounded-full border-2 border-accent-soft border-t-accent"
      />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  )
}

/** Estado de error con opción de reintentar. */
export function PageError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card role="alert" className="items-start">
      <p className="m-0 font-bold">Algo salió mal</p>
      <p className="m-0 text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </Card>
  )
}
