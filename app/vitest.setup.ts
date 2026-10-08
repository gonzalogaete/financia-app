import '@testing-library/jest-dom/vitest'

// jsdom no implementa scrollTo; el router lo usa para restaurar el scroll.
window.scrollTo = () => {}
