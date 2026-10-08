# Sistema de tickets — Financia

## Reglas

1. **Un ticket = una funcionalidad vertical y verificable** (D-026): **tabla → consumo desde el backend → interfaz de usuario**. No hay tickets solo de base de datos ni solo de pantalla, salvo infraestructura (CI, PWA, tests). Si parece grande, se divide antes de empezar.
2. Nombre del archivo: `Finan-NNN-slug-corto.md` (por ejemplo `Finan-012-rls-accounts.md`).
3. Numeración correlativa. El próximo número es el más alto entre **todas** las carpetas + 1.
4. Se crea a partir de `_TEMPLATE.md`.
5. **Nunca se borra un ticket.** Los descartados van a `discarded/` con la razón escrita.

## Carpetas

| Carpeta | Significado |
|---|---|
| `backlog/` | Identificado, todavía sin empezar |
| `inProgress/` | El agente está trabajando en él (idealmente uno a la vez) |
| `done/` | Terminado, con la sección **Resultado** completa |
| `discarded/` | Descartado, con la razón explícita |

## Flujo

```
backlog/ → inProgress/ → done/
                       ↘ discarded/
```

1. Mover a `inProgress/` y anotar la fecha de inicio.
2. Implementar las tres capas en orden (tabla → backend → interfaz), siguiendo AGENT.md.
3. El agente verifica **todos** los criterios de aceptación con sus propias pruebas.
4. El ticket queda **en validación (Gonzalo)** con los pasos de "Cómo probarlo". Gonzalo lo prueba; si encuentra problemas, se corrigen en el mismo ticket.
5. Con el visto bueno de Gonzalo: **un solo commit** con el formato `tipo(Finan-NNN): descripción en imperativo`.
6. Completar **Resultado**, mover a `done/` y actualizar `TODO.md`. Recién entonces se empieza el siguiente ticket.
