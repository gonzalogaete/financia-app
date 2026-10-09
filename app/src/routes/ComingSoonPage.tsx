import { Card } from '@/components/ui/Card'

/** Marcador para las secciones que aún no se construyen. */
export function ComingSoonPage({ title }: { title: string }) {
  return (
    <>
      <h1 className="m-0 font-display text-3xl font-bold tracking-tight">{title}</h1>
      <Card as="section" aria-label={title}>
        <p className="m-0 font-extrabold">Próximamente</p>
        <p className="m-0 text-sm text-muted">Estamos construyendo esta sección.</p>
      </Card>
    </>
  )
}
