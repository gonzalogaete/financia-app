# Finan-005 — PWA instalable (manifest, service worker, íconos)

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 2 (antes 0; movido por D-021) |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-004 |

## Descripción

Configurar `vite-plugin-pwa` para que la app sea instalable en iPhone (Safari → Compartir → Agregar a inicio), en Windows (Edge/Chrome) y en Android, con ícono provisorio y pantalla de inicio en los colores de la marca.

## Criterios de aceptación

- [ ] `manifest.webmanifest` con nombre, `short_name`, `theme_color` `#5B3FD9`, `background_color` `#F4F2FA`, `display: standalone` e íconos 192/512 + maskable
- [ ] `apple-touch-icon` y meta tags de iOS (`apple-mobile-web-app-capable`, status bar)
- [ ] Service worker con `registerType: 'prompt'` y aviso "Hay una nueva versión" en la UI
- [ ] Lighthouse: la app es instalable
- [ ] Verificado manualmente: instalada en el iPhone de Gonzalo y en un PC con Windows desde la URL de dev

## Notas técnicas

- D-001. iOS requiere que la PWA esté instalada para recibir push (se usa en Sprint 2).
- Los íconos son provisorios hasta tener la marca definitiva.

## Resultado

_Se completa al cerrar el ticket._
