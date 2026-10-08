# Finan-028 — Cuentas del hogar

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | feat |
| **Sprint** | 1 |
| **Creado** | 2026-10-08 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-010, Finan-013 |

## Descripción

Registrar las cuentas reales del hogar en **cualquier institución financiera de Chile** (bancos, cooperativas, cuentas y tarjetas de prepago, y efectivo), con su titular, para usarlas después al anotar gastos.

## 1. Tabla

- Ya existe en dev (Finan-013): `accounts` (tipo débito/crédito/efectivo/ahorro, nombre, moneda, titular, saldo inicial, orden, archivado), con RLS y FK compuesta al titular.
- **Nueva migración:** catálogo global `institutions` (código, nombre, tipo `bank` | `cooperative` | `prepaid` | `other`, activo), de solo lectura para los usuarios y cargado con las instituciones vigentes en Chile:
  - los bancos del registro de la CMF (BancoEstado, Banco de Chile, Santander, BCI, Scotiabank, Itaú, Security, BICE, Falabella, Ripley, Consorcio, Internacional y el resto de la lista vigente);
  - cooperativas como Coopeuch;
  - prepago como MACH, Tenpo, Mercado Pago y Prex.
  
  La lista se verifica contra la fuente oficial al implementar.
- `accounts` pasa a referenciar el catálogo (`institution_code`), con la opción "Otra" y nombre libre para lo que no esté en la lista.

## 2. Consumo desde el backend

- `features/accounts/api.ts`: `useInstitutions()` (con caché larga), `useAccounts(householdId)`, `useCreateAccount`, `useUpdateAccount` y `useArchiveAccount` (archivar en vez de borrar).
- Validación del formulario con zod (mismas reglas que los `check` de la tabla).

## 3. Interfaz de usuario

- Ajustes → **Cuentas**: lista agrupada por titular (Gonzalo, Ayleen, compartida) con institución, tipo y nombre.
- Formulario de alta y edición: institución (selector con búsqueda, agrupado por bancos, cooperativas y prepago, más "Otra"), tipo, nombre ("CuentaRUT", "Cuenta corriente"…), titular y moneda.
- Archivar con confirmación; las archivadas se ocultan, con la opción "Ver archivadas".

## Criterios de aceptación

- [ ] El catálogo trae las instituciones vigentes en Chile y el usuario no lo puede modificar (RLS + prueba de aislamiento)
- [ ] Crear, editar y archivar cuentas de cualquier institución del catálogo, o de una "Otra" con nombre libre
- [ ] Los campos de crédito (cupo, día de facturación y día de pago) aparecen solo para tipo crédito
- [ ] Un error de la DB se muestra como mensaje amable, no como texto técnico
- [ ] Tests del formulario y de los hooks (cliente simulado); typecheck, lint y build en verde

## Cómo probarlo (Gonzalo)

1. Entrar → Ajustes → Cuentas.
2. Buscar en el selector distintas instituciones (por ejemplo "Coopeuch", "MACH" o "Itaú") para confirmar que están. Después crear tus cuentas reales, como "BancoEstado · CuentaRUT · débito".
3. Editar una y cambiarle el nombre; archivar otra y ver que desaparece (y que vuelve con "Ver archivadas").
4. Recargar: todo sigue ahí.

## Notas técnicas

- D-023, D-024 (las cuentas son visibles para todo el hogar; el titular es informativo).
- Las tarjetas de crédito llegan en el Sprint 5, pero el tipo ya queda disponible.

## Resultado

_Se completa al cerrar el ticket._
