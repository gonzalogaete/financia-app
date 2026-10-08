# Finan-025 — Sincronización en tiempo real entre dispositivos

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-017 |

## Descripción

Si Ayleen registra un gasto en su iPhone, el PC de Gonzalo lo ve al instante: una suscripción Realtime filtrada por hogar invalida las queries afectadas.

## Criterios de aceptación

- [ ] Canal por `household_id` con `postgres_changes` (respeta RLS)
- [ ] Invalida solo las queries del dominio tocado
- [ ] Verificado con dos sesiones abiertas (Gonzalo dev y Ayleen dev)

## Resultado

_Se completa al cerrar el ticket._
