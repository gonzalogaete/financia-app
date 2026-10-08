# Finan-026 — UF y dólar del día (CMF) y gastos en USD

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-031 |

## Descripción

La app conoce la UF y el dólar de cada día, desde la CMF, y los muestra. Además permite anotar gastos en dólares, que se convierten a pesos con la tasa del día.

## 1. Tabla

Ya existe en dev (Finan-013): `exchange_rates` (fecha, moneda, valor en CLP, fuente). **Nuevo:** Edge Function `fx-sync` (Deno) que consulta la CMF (`/uf`, `/dolar`), con mindicador.cl de respaldo, y hace upsert en `exchange_rates`; se ejecuta a diario (pg_cron + pg_net, o un workflow programado; costo USD 0). `CMF_API_KEY` solo como secret de Supabase.

## 2. Consumo desde el backend

- `useRates()`: última UF y último dólar, con su fecha y fuente.
- `useCreateTransaction` acepta moneda USD (la DB calcula `amount_clp`, Finan-013).
- Parser del formato chileno ("41.114,54") compartido, con tests.

## 3. Interfaz de usuario

- Chips "UF $41.114,54 · USD $967,79 · CMF 07 oct 2026" en Inicio (y después en Metas).
- Agregar: selector de moneda CLP / USD; en USD muestra "≈ $X CLP".
- Movimientos: los gastos en USD muestran ambos montos.

## Criterios de aceptación

- [ ] `fx-sync` guarda la UF y el dólar del día; si la CMF falla, usa mindicador.cl
- [ ] Ejecución diaria configurada y verificada (un día después hay un registro nuevo)
- [ ] Un gasto de US$10,50 se guarda con su equivalente en pesos según la tasa del día
- [ ] Tests del parser y de la función (respuestas simuladas)

## Cómo probarlo (Gonzalo)

1. Abrir Inicio → ver los chips de UF y USD con la fecha de hoy.
2. "+" → USD → 10,50 → ver "≈ $10.162" → guardar → en Movimientos aparecen ambos montos.
3. Al día siguiente, los chips muestran la fecha nueva.

## Notas técnicas

- D-007. L-005: la CMF responde 421 cuando la key es inválida.

## Resultado

_Se completa al cerrar el ticket._
