import { render, screen } from '@testing-library/react'
import { ProgressBar } from './ProgressBar'

const LINEAR_DAY_7 = 7 / 31

describe('ProgressBar', () => {
  it('en ritmo: estado ok, ancho proporcional y marcador de ritmo', () => {
    render(<ProgressBar label="Transporte" spent={29800} budget={140000} expected={LINEAR_DAY_7} />)
    const bar = screen.getByRole('progressbar', { name: 'Transporte' })
    expect(bar).toHaveAttribute('data-state', 'ok')
    expect(bar).toHaveAttribute('aria-valuetext', '$29.800 de $140.000')
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ width: '21.3%' })
    expect(screen.getByTestId('pace-marker')).toHaveStyle({ left: '22.6%' })
  })

  it('sobre el ritmo: estado warn', () => {
    render(
      <ProgressBar label="Comida fuera" spent={41500} budget={120000} expected={LINEAR_DAY_7} />,
    )
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'warn')
  })

  it('excedido: estado over y la barra no pasa de 100%', () => {
    render(<ProgressBar label="Suscripciones" spent={38990} budget={35000} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'over')
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ width: '100.0%' })
  })

  it('sin ritmo (eventual): no dibuja marcador', () => {
    render(<ProgressBar label="Salud" spent={12000} budget={90000} expected={null} />)
    expect(screen.queryByTestId('pace-marker')).not.toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'ok')
  })
})
