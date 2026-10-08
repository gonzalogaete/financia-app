# Finan-006 — Design tokens y componentes base desde la maqueta v1

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-002; **aprobación de la maqueta v1** (D-016) |

## Descripción

Llevar a código el lenguaje visual de la maqueta: Tailwind instalado, tokens (colores, radios, tipografías, sombras) y los componentes base que se repiten en todas las pantallas.

## Criterios de aceptación

- [ ] Tailwind configurado con tokens: `bg #F4F2FA`, `surface #FFFFFF`, `ink #1B1530`, `muted #5E5873`, `accent #5B3FD9`, `warn #E8890C`, `over #B42318` + paleta de sobres
- [ ] Fuentes Bricolage Grotesque y Manrope (auto-hospedadas o vía Google Fonts) con `tabular-nums` en los montos
- [ ] Componentes: `Button`, `Card`, `Amount`, `SegmentedControl`, `Chip`, `CategoryIcon`, `ProgressBar` con marcador de ritmo y estados `ok | warn | over`
- [ ] `ProgressBar` calcula su estado a partir de `(gastado, asignado, ritmo)` con tests unitarios para los 3 estados y para el borde `gastado > asignado`
- [ ] Página `/dev/ui` (solo en desarrollo) que muestra los componentes
- [ ] Contraste de texto AA verificado en los tokens

## Notas técnicas

- Referencia: https://claude.ai/artifact/PtrLeHY6ebYxPrsBNETGRF
- Umbral de "sobre el ritmo": avance > ritmo + 3 puntos (configurable).

## Resultado

_Se completa al cerrar el ticket._
