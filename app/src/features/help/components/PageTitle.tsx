import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { HELP, type HelpTopic } from '../content'

/** Título de un módulo con su botón ⓘ, que abre las instrucciones de uso. */
export function PageTitle({ topic, children }: { topic: HelpTopic; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex min-w-0 items-center gap-1">
      <h1 className="m-0 font-display text-3xl font-bold tracking-tight">{children}</h1>
      <Button
        variant="ghost"
        className="shrink-0 px-2 text-muted"
        aria-label={`¿Cómo funciona ${HELP[topic].name}?`}
        onClick={() => setOpen(true)}
      >
        <Icon name="info" size={20} />
      </Button>
      {open && <ModuleHelp topic={topic} onClose={() => setOpen(false)} />}
    </div>
  )
}

function ModuleHelp({ topic, onClose }: { topic: HelpTopic; onClose: () => void }) {
  const help = HELP[topic]
  return (
    <Dialog title={`¿Cómo funciona ${help.name}?`} onClose={onClose}>
      {help.sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-1.5">
          <h3 className="m-0 text-base font-extrabold">{section.title}</h3>
          <p className="m-0 text-sm">{section.body}</p>
          {section.example && <p className="m-0 text-sm text-muted">{section.example}</p>}
        </section>
      ))}
      <Button className="self-start" onClick={onClose}>
        Entendido
      </Button>
    </Dialog>
  )
}
