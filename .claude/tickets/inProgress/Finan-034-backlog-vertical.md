# Finan-034 — Backlog reorganizado en tickets verticales

| Campo | Valor |
|---|---|
| **Estado** | en validación (Gonzalo) |
| **Tipo** | docs |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | — |
| **Depende de** | — |

## Descripción

Gonzalo pidió ligar cada desarrollo de backend con su contraparte en la interfaz, para probar paso a paso en vez de recibir "un mega monstruo" al final: **tabla → consumo desde el backend → interfaz de usuario**. Se reorganiza el backlog con ese criterio, reutilizando lo ya construido.

## Criterios de aceptación

- [x] D-026 (tickets verticales, login primero, validación de Gonzalo antes del commit); D-021 marcada como superada
- [x] Plantilla de tickets con las secciones "1. Tabla", "2. Consumo desde el backend", "3. Interfaz de usuario" y "Cómo probarlo"
- [x] README de tickets y AGENT.md con el flujo nuevo (validación antes del commit)
- [x] Tickets verticales: Finan-010, 028, 029, 030, 031, 032, 027, 033, 026, 014, 025 y 023, en ese orden
- [x] Tickets horizontales descartados con su razón: Finan-015 a 022 y 024
- [x] TODO.md con el orden nuevo
- [ ] Gonzalo revisa el backlog y lo aprueba

## Cómo probarlo (Gonzalo)

1. Leer el orden en `.claude/TODO.md` (Sprint 1).
2. Abrir cualquier ticket de `tickets/backlog/` y revisar que tenga sus tres capas y una sección "Cómo probarlo" que tenga sentido para ti.
3. Ajustar lo que quieras (orden, alcance, nombres) antes de que empiece Finan-010.

## Resultado

_Se completa al cerrar el ticket._
