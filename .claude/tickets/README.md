# Sistema de tickets — Financia

## Reglas

1. **Un ticket = una cosa verificable.** Si parece grande, se divide antes de empezar.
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
2. Implementar, siguiendo AGENT.md.
3. Verificar **todos** los criterios de aceptación. Si no toca la DB de producción, el agente se auto-testea.
4. Hacer **un solo commit** con el formato `tipo(Finan-NNN): descripción en imperativo`.
5. Completar **Resultado**, mover a `done/` y actualizar `TODO.md`.
