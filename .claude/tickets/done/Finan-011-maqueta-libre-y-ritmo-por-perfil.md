# Finan-011 — Maqueta: "libre después de lo obligatorio", ritmo por perfil y dona de distribución

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | docs |
| **Sprint** | 0 |
| **Creado** | 2026-10-08 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | — |

## Descripción

Gonzalo planteó dos cosas: (1) el ritmo diario lineal no sirve, porque a principio de mes se paga casi todo y uno se mueve con lo que queda después de lo obligatorio; (2) falta un gráfico del total distribuido, con lo ocupado y lo disponible, que se lea más rápido que las barras. Se rediseñan las pantallas y se registra la decisión.

## Criterios de aceptación

- [x] D-018 registrada; CLAUDE.md actualizado (`pace_profile` en `categories` y flujo 4)
- [x] Inicio: héroe "Libre para el día a día", dona "¿Dónde está el sueldo?", sobres con su perfil de ritmo y marcador según ese perfil, sección "Obligatorios" sin ritmo
- [x] Escritorio: KPIs del libre, dona con porcentajes y gráfico acumulado con la curva esperada no lineal
- [x] Presupuesto: secciones "Obligatorios" y "Día a día (libre)", con el perfil de cada sobre
- [x] Los números de la maqueta cuadran: la suma de la dona da $3.250.000; esperado al día 7 = 33%; proyección = $914.400

## Notas técnicas

- Fórmulas en CLAUDE.md, flujo 4. Los `renderVals()` de `design/maqueta-v1/Main.dc.html` y `Escritorio.dc.html` sirven como casos de prueba para la RPC de proyección del Sprint 2.

## Resultado

- **Qué se hizo:** rediseño de Inicio, Escritorio y Presupuesto en el canvas y copia de las fuentes a `design/maqueta-v1/`. Se agregó D-018 y se actualizaron CLAUDE.md y CONTEXT.md (estado de cuentas Supabase, Cloudflare y GCP).
- **Archivos tocados:** `design/maqueta-v1/{Main,Escritorio,Presupuesto}.dc.html`, `design/maqueta-v1/canvas.json`, `.claude/{DECISIONS,CLAUDE,CONTEXT,TODO}.md`.
- **Commit:** `docs(Finan-011): libre tras obligatorios, ritmo por perfil y dona de distribución`.
- **Cómo se verificó:** la cuadratura de los montos se revisó a mano (ver criterios) y las pantallas se publicaron en https://claude.ai/artifact/PtrLeHY6ebYxPrsBNETGRF.
