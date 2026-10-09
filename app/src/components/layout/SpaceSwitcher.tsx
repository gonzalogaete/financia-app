import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useActiveSpace } from '@/features/space/active-space'

/** Selector Personal | Hogar (D-030). Solo existe si el usuario pertenece a un hogar. */
export function SpaceSwitcher({ className }: { className?: string }) {
  const { space, spaces, setSpace } = useActiveSpace()
  const personal = spaces.find((s) => s.kind === 'personal')
  const shared = spaces.find((s) => s.kind === 'shared')
  if (!personal || !shared) return null

  return (
    <SegmentedControl
      label="Espacio"
      value={space.id}
      onChange={setSpace}
      options={[
        { value: personal.id, label: 'Personal' },
        { value: shared.id, label: 'Hogar' },
      ]}
      className={className}
    />
  )
}
