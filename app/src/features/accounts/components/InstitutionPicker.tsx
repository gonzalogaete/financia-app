import { useId, useState } from 'react'
import { cn } from '@/lib/cn'
import { groupInstitutions, type Institution } from '../model'
import { OTHER_INSTITUTION } from '../schema'

export interface InstitutionPickerProps {
  institutions: Institution[]
  value: string
  onChange: (institutionId: string) => void
  error?: string
}

/**
 * Selector de institución con búsqueda (sin tildes ni mayúsculas), agrupado en Bancos,
 * Cooperativas y Prepago y billeteras, más "Otra" con nombre libre. Son radios nativos: funcionan
 * con teclado y lector de pantalla sin trucos.
 */
export function InstitutionPicker({
  institutions,
  value,
  onChange,
  error,
}: InstitutionPickerProps) {
  const [query, setQuery] = useState('')
  const id = useId()
  const groups = groupInstitutions(institutions, query)
  const selected = institutions.find((institution) => institution.id === value)
  const errorId = `${id}-error`

  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-1.5 p-0 text-sm font-bold">Institución</legend>
      <input
        type="search"
        aria-label="Buscar institución"
        placeholder="Buscar: Coopeuch, MACH, Itaú…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="min-h-11 rounded-tile border border-line bg-surface px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
      />
      {selected && (
        <p className="m-0 text-sm text-muted">
          Elegida: <span className="font-bold text-ink">{selected.name}</span>
        </p>
      )}
      <div
        className={cn(
          'flex max-h-64 flex-col gap-3 overflow-y-auto rounded-tile border p-2',
          error ? 'border-over' : 'border-line',
        )}
      >
        {groups.map((group) => (
          <div key={group.kind} role="group" aria-labelledby={`${id}-${group.kind}`}>
            <p
              id={`${id}-${group.kind}`}
              className="m-0 px-2 pb-1 text-xs font-extrabold tracking-wide text-muted uppercase"
            >
              {group.label}
            </p>
            {group.institutions.map((institution) => (
              <Option
                key={institution.id}
                name={id}
                value={institution.id}
                label={institution.name}
                checked={value === institution.id}
                onChange={onChange}
              />
            ))}
          </div>
        ))}
        {groups.length === 0 && (
          <p className="m-0 px-2 py-1 text-sm text-muted">
            No encontramos “{query.trim()}”. Puedes elegir “Otra” y escribir el nombre.
          </p>
        )}
        <div role="group" aria-label="Otra institución" className="border-t border-line pt-2">
          <Option
            name={id}
            value={OTHER_INSTITUTION}
            label="Otra (escribir el nombre)"
            checked={value === OTHER_INSTITUTION}
            onChange={onChange}
          />
        </div>
      </div>
      {error && (
        <p id={errorId} className="m-0 text-sm font-semibold text-over">
          {error}
        </p>
      )}
    </fieldset>
  )
}

function Option(props: {
  name: string
  value: string
  label: string
  checked: boolean
  onChange: (value: string) => void
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 text-sm font-semibold',
        props.checked ? 'bg-accent-soft text-accent-strong' : 'hover:bg-bg',
      )}
    >
      <input
        type="radio"
        name={props.name}
        value={props.value}
        checked={props.checked}
        onChange={() => props.onChange(props.value)}
        className="size-4 accent-accent"
      />
      {props.label}
    </label>
  )
}
