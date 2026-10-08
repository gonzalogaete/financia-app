# Finan-004 — Deploy en Cloudflare Pages (dev y prod)

| Campo | Valor |
|---|---|
| **Estado** | backlog |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | — |
| **Cerrado** | — |
| **Depende de** | Finan-002; cuenta de Cloudflare de Gonzalo |

## Descripción

Conectar el repo a Cloudflare Pages: `main` → producción y `develop` → preview estable (dev). Así la app queda accesible por HTTPS, requisito para instalar la PWA en iPhone.

## Criterios de aceptación

- [ ] Proyecto Pages `financia` con build `npm run build` en `app/` y salida `app/dist`
- [ ] Push a `develop` despliega a la URL de dev
- [ ] El deploy de `main` existe, pero **no se promueve nada a prod sin confirmación de Gonzalo**
- [ ] Fallback de SPA configurado (`_redirects` o equivalente) para que las rutas profundas no den 404
- [ ] URLs anotadas en CONTEXT.md (Entornos)

## Notas técnicas

- D-013. La integración Git nativa de Cloudflare no requiere API token en GitHub.
- Si se quiere que el agente opere Cloudflare, Gonzalo debe autorizar el conector en claude.ai.
- Headers de seguridad básicos (`_headers`): CSP, `X-Content-Type-Options` y `Referrer-Policy`.

## Resultado

_Se completa al cerrar el ticket._
