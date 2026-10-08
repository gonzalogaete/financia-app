import { formatMoney } from '@/lib/money'

export function HomePage() {
  return (
    <main style={{ padding: 24 }}>
      <h1>Financia</h1>
      <p>Base de la app lista (Sprint 0).</p>
      <p>Ejemplo de formato: {formatMoney(573410, 'CLP')}</p>
    </main>
  )
}
