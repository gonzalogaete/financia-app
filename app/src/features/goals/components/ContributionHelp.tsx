import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'

/**
 * Cómo avanza una meta (D-037). Con cuenta ligada: Depositar y Retirar son transferencias. Sin
 * cuenta: Apartar y Usar marcan dinero que sigue en tus cuentas.
 */
export function ContributionHelp({
  shared,
  accountName,
  onClose,
}: {
  shared: boolean
  /** Cuenta ligada a la meta, si tiene. */
  accountName: string | null
  onClose: () => void
}) {
  if (accountName) {
    return (
      <Dialog title="¿Cómo avanza esta meta?" onClose={onClose}>
        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-base font-extrabold">Con el saldo de {accountName}</h3>
          <p className="m-0 text-sm">
            La meta está ligada a {accountName}: lo que llevas es su saldo. Para que avance, mueve
            dinero hacia esa cuenta.
          </p>
        </section>
        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-base font-extrabold">Depositar</h3>
          <p className="m-0 text-sm">
            Registra una transferencia: eliges de qué cuenta sale y llega a {accountName}. Queda en
            Movimientos y ves cómo quedan las dos cuentas antes de confirmar.
          </p>
          <p className="m-0 text-sm text-muted">
            Ejemplo: mandas $250.000 de tu cuenta corriente a {accountName}. Tu cuenta baja $250.000
            y la meta sube $250.000.
          </p>
        </section>
        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-base font-extrabold">Retirar</h3>
          <p className="m-0 text-sm">
            Lo contrario: el dinero sale de {accountName} y llega a la cuenta que elijas.
          </p>
        </section>
        <Button className="self-start" onClick={onClose}>
          Entendido
        </Button>
      </Dialog>
    )
  }

  return (
    <Dialog title="¿Qué son Apartar y Usar?" onClose={onClose}>
      <section className="flex flex-col gap-1.5">
        <h3 className="m-0 text-base font-extrabold">Apartar: "este dinero es para la meta"</h3>
        <p className="m-0 text-sm">
          El dinero no se mueve: sigue en tu cuenta, mezclado con todo, pero queda marcado para la
          meta.
        </p>
        <p className="m-0 text-sm text-muted">
          Ejemplo: te llega el sueldo y guardas $100.000 para el viaje. La meta sube $100.000 y en
          Cuentas tu cuenta muestra "$100.000 apartado", para que sepas que esa parte ya no es plata
          libre.
          {shared && ' Cada uno aparta lo suyo y la meta muestra cuánto lleva cada uno.'}
        </p>
      </section>
      <section className="flex flex-col gap-1.5">
        <h3 className="m-0 text-base font-extrabold">Usar: "saqué dinero de la meta"</h3>
        <p className="m-0 text-sm">
          Cuando gastas lo ahorrado (o lo sacas para otra cosa), la meta baja y esa parte deja de
          estar apartada. No puedes usar más de lo que hay apartado.
        </p>
        <p className="m-0 text-sm text-muted">Ejemplo: pagas $250.000 de hotel con lo del viaje.</p>
      </section>
      <section className="flex flex-col gap-1.5">
        <h3 className="m-0 text-base font-extrabold">¿Quieres mover el dinero de verdad?</h3>
        <p className="m-0 text-sm">
          Liga la meta a una cuenta de ahorro (por ejemplo Fintual) en "Editar meta". Entonces verás
          Depositar y Retirar, que registran la transferencia desde tu cuenta.
        </p>
      </section>
      <Button className="self-start" onClick={onClose}>
        Entendido
      </Button>
    </Dialog>
  )
}
