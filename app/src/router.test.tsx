import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { createAppRouter } from '@/router'

describe('router', () => {
  it('renderiza la ruta /', async () => {
    const router = createAppRouter({
      history: createMemoryHistory({ initialEntries: ['/'] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { name: 'Financia' })).toBeInTheDocument()
    expect(screen.getByText(/\$573\.410/)).toBeInTheDocument()
  })
})
