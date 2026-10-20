import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cn } from '@/lib/cn'
import { useTheme, type ThemeChoice } from '@/lib/theme'

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Teléfono' },
]

/** Elegir el tema: claro, oscuro o como el teléfono (menú del perfil y Ajustes). */
export function ThemeToggle({ className }: { className?: string }) {
  const [choice, setChoice] = useTheme()
  return (
    <div className={cn('flex flex-col gap-1.5 px-3 py-2', className)}>
      <span className="text-sm font-bold text-ink">Tema</span>
      <SegmentedControl label="Tema" options={OPTIONS} value={choice} onChange={setChoice} />
    </div>
  )
}
