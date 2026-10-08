import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SegmentedControl } from './SegmentedControl'

describe('SegmentedControl', () => {
  it('marca la opción activa y notifica el cambio', async () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl
        label="Modo de reparto"
        value="proportional"
        onChange={onChange}
        options={[
          { value: 'equal', label: 'Igual' },
          { value: 'proportional', label: 'Proporcional' },
        ]}
      />,
    )

    expect(screen.getByRole('group', { name: 'Modo de reparto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Proporcional' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Igual' }))
    expect(onChange).toHaveBeenCalledWith('equal')
  })
})
