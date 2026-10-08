import { render, screen } from '@testing-library/react'
import { DistributionDonut } from './DistributionDonut'

describe('DistributionDonut', () => {
  it('expone un resumen accesible con total, montos y porcentajes', () => {
    render(
      <DistributionDonut
        centerLabel="Libre"
        centerValue="64%"
        segments={[
          { label: 'Gastado', amount: 36000, color: 'red' },
          { label: 'Libre', amount: 64000, color: 'green' },
        ]}
      />,
    )
    expect(
      screen.getByRole('img', {
        name: 'Distribución de $100.000: Gastado $36.000 (36,0%), Libre $64.000 (64,0%)',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('64%')).toBeInTheDocument()
  })
})
