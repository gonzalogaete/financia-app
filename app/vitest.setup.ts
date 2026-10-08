import '@testing-library/jest-dom/vitest'

// jsdom no implementa scrollTo; el router lo usa para restaurar el scroll.
// Algunos tests corren en entorno `node` (sin window).
if (typeof window !== 'undefined') window.scrollTo = () => {}
