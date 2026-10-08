# Finan-001 — Repositorio git y publicación en GitHub

| Campo | Valor |
|---|---|
| **Estado** | done |
| **Tipo** | chore |
| **Sprint** | 0 |
| **Creado** | 2026-10-07 |
| **Iniciado** | 2026-10-08 |
| **Cerrado** | 2026-10-08 |
| **Depende de** | Que Gonzalo ejecute `gh auth login` (ver L-001) |

## Descripción

Inicializar git en `financia/`, crear el repo **privado** `financia` en la cuenta personal de Gonzalo y publicar el sistema de trabajo (`.claude/`) junto con `.gitignore` y `.env.example`. Crear las ramas `main` y `develop`.

## Criterios de aceptación

- [x] `git init` en `financia/`, con rama por defecto `main`
- [x] Repo privado creado con `gh repo create` y remoto `origin` configurado
- [x] `.env` **no** está en el índice (`git ls-files` no lo lista) y `.env.example` sí
- [x] Decisión tomada sobre `.claude/` en `.gitignore` (ver Notas) y aplicada
- [x] Rama `develop` creada y publicada
- [x] Commit único `chore(Finan-001): inicializar repositorio y sistema de trabajo`

## Notas técnicas

- **Conflicto por resolver:** el `.gitignore` original de Gonzalo ignoraba `.claude`, pero HOW_WE_WORK indica que `.claude/` se commitea (es parte del proyecto). Opción sugerida: commitear `.claude/` e ignorar solo `.claude/settings.local.json` (configuración local de Claude Code).
- Activar 2FA en la cuenta de GitHub si no está activo (SEC-001).
- Protección de rama en `main` (requiere PR desde `develop`): evaluar, ya que en un repo privado de plan Free no está disponible para todas las reglas.

## Resultado

- **Qué se hizo:** repo privado https://github.com/gonzalogaete/financia con `main` y `develop`. Decisión de Gonzalo (2026-10-08): `.claude/` se commitea, porque el repo es privado y así puede avanzar desde distintos dispositivos; se ignora solo `.claude/settings.local.json`. Se agregó `.gitattributes` (LF normalizado) y el código fuente de la maqueta aprobada en `design/maqueta-v1/` (D-017).
- **Archivos tocados:** `.gitignore`, `.gitattributes`, `.env.example`, `design/**`, `.claude/**` (sistema de trabajo completo, tickets Finan-001 a 010, D-017).
- **Commit:** `chore(Finan-001): inicializar repositorio y sistema de trabajo`.
- **Cómo se verificó:** `git ls-files` no incluye `.env`; `git check-ignore -v .env` lo confirma; `gh repo view` muestra `visibility: PRIVATE`; `git ls-remote` lista `main` y `develop`.
- **Nota:** el SSH de GitHub no está configurado en este PC (`Permission denied (publickey)`), así que el remoto usa HTTPS con las credenciales de `gh` (`gh auth setup-git`).
