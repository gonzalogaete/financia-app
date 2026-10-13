import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'

/** Explica "Apartar" y "Usar" con ejemplos (D-037). */
export function ContributionHelp({ shared, onClose }: { shared: boolean; onClose: () => void }) {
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
        <h3 className="m-0 text-base font-extrabold">¿Y si la meta tiene una cuenta?</h3>
        <p className="m-0 text-sm">
          Si la meta está ligada a una cuenta (por ejemplo Fintual), avanza sola con su saldo: basta
          con transferir a esa cuenta. Apartar solo sirve para lo que guardas fuera de ella.
        </p>
      </section>
      <Button className="self-start" onClick={onClose}>
        Entendido
      </Button>
    </Dialog>
  )
}
