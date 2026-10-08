import { Link } from '@tanstack/react-router'
import { formatMoney } from '@/lib/money'

export function HomePage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-2 px-5 py-6">
      <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Financia</h1>
      <p className="m-0 text-muted">Base de la app lista (Sprint 0).</p>
      <p className="m-0">Ejemplo de formato: {formatMoney(573410, 'CLP')}</p>
      {import.meta.env.DEV && (
        <Link to="/dev/ui" className="font-bold text-accent">
          Ver catálogo de componentes
        </Link>
      )}
    </main>
  )
}
