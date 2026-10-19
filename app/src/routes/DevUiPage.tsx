import { useState } from 'react'
import { Amount } from '@/components/ui/Amount'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { CategoryIcon, type EnvelopeTone } from '@/components/ui/CategoryIcon'
import { Chip } from '@/components/ui/Chip'
import { DistributionDonut } from '@/components/ui/DistributionDonut'
import { Icon, type IconName } from '@/components/ui/Icon'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { formatMoney } from '@/lib/money'
import { DEFAULT_FRONT_LOADED, envelopeState, expectedFraction, type PaceProfile } from '@/lib/pace'

const LONG_SEGMENTS = [
  {
    label: 'Supermercado, farmacia y cosas de la casa del mes',
    amount: 4815000,
    color: 'var(--chart-violet)',
  },
  { label: 'Comidafueradelivery', amount: 2130450, color: 'var(--chart-orange)' },
  {
    label: 'Transporte (bencina, TAG y estacionamientos)',
    amount: 1980220,
    color: 'var(--chart-teal)',
  },
  { label: 'Otros sobres', amount: 1420000, color: 'var(--color-muted)' },
  { label: 'Sin sobre', amount: 2000000, color: 'var(--chart-gray)' },
]

/** Catálogo de componentes (solo en desarrollo). Datos de ejemplo de la maqueta v1. */

const DAY = 7
const DAYS = 31

interface DemoEnvelope {
  name: string
  icon: IconName
  tone: EnvelopeTone
  spent: number
  budget: number
  profile: PaceProfile
  profileLabel: string
}

const ENVELOPES: DemoEnvelope[] = [
  {
    name: 'Supermercado',
    icon: 'cart',
    tone: 'orange',
    spent: 178300,
    budget: 420000,
    profile: DEFAULT_FRONT_LOADED,
    profileLabel: 'fuerte al inicio',
  },
  {
    name: 'Comida fuera',
    icon: 'utensils',
    tone: 'pink',
    spent: 41500,
    budget: 120000,
    profile: { kind: 'linear' },
    profileLabel: 'parejo',
  },
  {
    name: 'Ocio',
    icon: 'star',
    tone: 'yellow',
    spent: 31000,
    budget: 100000,
    profile: { kind: 'linear' },
    profileLabel: 'parejo',
  },
  {
    name: 'Transporte',
    icon: 'car',
    tone: 'blue',
    spent: 29800,
    budget: 140000,
    profile: { kind: 'linear' },
    profileLabel: 'parejo',
  },
  {
    name: 'Salud',
    icon: 'heart',
    tone: 'green',
    spent: 12000,
    budget: 90000,
    profile: { kind: 'eventual' },
    profileLabel: 'eventual',
  },
  {
    name: 'Suscripciones',
    icon: 'play',
    tone: 'violet',
    spent: 38990,
    budget: 35000,
    profile: { kind: 'eventual' },
    profileLabel: 'obligatorio',
  },
]

const STATUS_TEXT = {
  ok: 'text-muted',
  warn: 'text-warn-ink font-bold',
  over: 'text-over font-bold',
}

const SEGMENTS = [
  { label: 'Obligatorio pagado', amount: 749200, color: 'var(--color-seg-fixed-paid)' },
  { label: 'Obligatorio por pagar', amount: 115800, color: 'var(--color-seg-fixed-pending)' },
  { label: 'Ahorro y metas', amount: 1350000, color: 'var(--color-seg-savings)' },
  { label: 'Personales', amount: 165000, color: 'var(--color-seg-personal)' },
  { label: 'Gastado día a día', amount: 296590, color: 'var(--color-seg-spent)' },
  { label: 'Libre', amount: 573410, color: 'var(--color-seg-free)' },
]

export function DevUiPage() {
  const [mode, setMode] = useState<'equal' | 'proportional' | 'custom'>('proportional')
  const [category, setCategory] = useState('Supermercado')

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-5 py-6">
      <header className="flex flex-col gap-0.5">
        <span className="text-[13px] font-semibold text-muted">
          Catálogo de componentes · solo dev
        </span>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight">Componentes base</h1>
      </header>

      <Card tone="accent">
        <span className="text-[13px] font-semibold opacity-85">Libre para el día a día</span>
        <Amount
          value={573410}
          className="font-display text-[44px] leading-none font-bold tracking-tight"
        />
        <span className="text-[13px] opacity-85">
          de $870.000 que quedan después de lo obligatorio y el ahorro
        </span>
        <ProgressBar
          label="Libre usado"
          spent={296590}
          budget={870000}
          expected={0.328}
          tone="onAccent"
        />
      </Card>

      <Card as="section" aria-labelledby="donut-title">
        <div className="flex items-baseline justify-between">
          <h2 id="donut-title" className="m-0 text-[15px] font-extrabold">
            ¿Dónde está el sueldo?
          </h2>
          <Amount value={3250000} className="text-[13px] font-bold text-muted" />
        </div>
        <DistributionDonut segments={SEGMENTS} centerLabel="Libre" centerValue="18%" />
      </Card>

      {/* Caso borde (Finan-035): nombres largos y montos grandes en el celular. */}
      <Card as="section" aria-label="Dona con nombres largos">
        <DistributionDonut
          segments={LONG_SEGMENTS}
          centerLabel="Gastado"
          centerValue={formatMoney(12345670, 'CLP')}
          centerTone="muted"
          showPercent
          size={150}
        />
      </Card>

      <Card as="section" className="gap-0 py-1.5" aria-label="Sobres del día a día">
        {ENVELOPES.map((e, i) => {
          const expected = expectedFraction(e.profile, DAY, DAYS)
          const state = envelopeState(e.spent, e.budget, expected)
          const status =
            state === 'over'
              ? `Excedido en ${formatMoney(e.spent - e.budget, 'CLP')}`
              : `Quedan ${formatMoney(e.budget - e.spent, 'CLP')}${state === 'warn' ? ' · sobre su ritmo' : ''}`
          return (
            <div
              key={e.name}
              className={`flex flex-col gap-2.5 py-3.5 ${i < ENVELOPES.length - 1 ? 'border-b border-line' : ''}`}
            >
              <div className="flex items-center gap-3">
                <CategoryIcon icon={e.icon} tone={e.tone} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-bold">{e.name}</span>
                  <span className={`text-xs ${STATUS_TEXT[state]}`}>{status}</span>
                </div>
                <div className="text-right text-[13px] font-bold">
                  <Amount value={e.spent} />
                  <div className="font-medium text-muted">
                    de <Amount value={e.budget} />
                  </div>
                </div>
              </div>
              <ProgressBar label={e.name} spent={e.spent} budget={e.budget} expected={expected} />
              <span className="text-[11px] text-muted">Ritmo: {e.profileLabel}</span>
            </div>
          )
        })}
      </Card>

      <Card as="section" aria-label="Controles">
        <SegmentedControl
          label="Modo de reparto"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'equal', label: 'Igual' },
            { value: 'proportional', label: 'Proporcional' },
            { value: 'custom', label: 'Personalizado' },
          ]}
        />
        <div className="flex flex-wrap gap-1.5">
          {ENVELOPES.slice(0, 4).map((e) => (
            <Chip
              key={e.name}
              selected={category === e.name}
              dotColor={`var(--color-env-${e.tone}-ink)`}
              onClick={() => setCategory(e.name)}
            >
              {e.name}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button>
            <Icon name="plus" size={18} strokeWidth={2.6} />
            Agregar gasto
          </Button>
          <Button variant="secondary">Saldar</Button>
          <Button variant="ghost">Editar</Button>
        </div>
      </Card>
    </main>
  )
}
