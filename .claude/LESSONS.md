# LESSONS.md — Registro de errores y lecciones

Este archivo solo crece; las entradas existentes no se editan. Antes de trabajar en un área, se leen sus entradas.

Formato:
```
### L-NNN — Título
- Fecha:
- Área:
- Síntoma:
- Causa:
- Solución:
- Regla going forward:
```

---

### L-001 — Herramientas recién instaladas "no se reconocen" en la terminal de VS Code
- **Fecha:** 2026-10-07
- **Área:** entorno local (Windows)
- **Síntoma:** después de `winget install GitHub.cli OpenJS.NodeJS.LTS`, PowerShell responde que `gh` no se reconoce como comando.
- **Causa:** las terminales de VS Code heredan el `PATH` del proceso de VS Code, que se leyó al abrirlo. Los binarios sí estaban instalados (`C:\Program Files\GitHub CLI\gh.exe`, `C:\Program Files\nodejs\node.exe`) y el PATH del registro ya los incluía.
- **Solución:** cerrar VS Code por completo (todas sus ventanas) y volver a abrirlo. Alternativa temporal en la terminal actual:
  `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
- **Regla going forward:** tras instalar cualquier CLI en Windows, refrescar el PATH o reiniciar VS Code antes de diagnosticar "comando no encontrado". Verificar primero con `Test-Path` si el binario existe.

### L-002 — El agente sobrescribió un `.gitignore` existente que no había visto
- **Fecha:** 2026-10-07
- **Área:** archivos del repo / proceso del agente
- **Síntoma:** al crear `financia/.gitignore`, se reemplazó uno existente que contenía `.env` y `.claude`.
- **Causa:** el listado inicial (glob `**/*`) no mostraba los archivos ocultos (dotfiles), así que el agente asumió que el `.gitignore` no existía.
- **Solución:** se recuperó el contenido original desde el historial local de VS Code (`%APPDATA%\Code\User\History`) y se fusionó con el nuevo.
- **Regla going forward:** antes de crear archivos en la raíz o en carpetas con dotfiles, listar con `Get-ChildItem -Force` (o `ls -la`). Si el archivo existe, leerlo y fusionar, nunca reemplazar.

---

## Observaciones de seguridad (SEC)

### SEC-001 — El administrador tiene acceso técnico a los datos de todos los hogares
- **Estado:** Aceptado (etapa familiar). Revisar antes de cualquier apertura pública (D-014).
- **Detalle:** con acceso al panel de Supabase o a la secret key se leen todas las filas, porque la RLS no aplica al rol de servicio.
- **Mitigación actual:** transparencia con los usuarios; la secret key solo en Edge Functions y secrets de CI; 2FA obligatorio en GitHub, Supabase, GCP y Cloudflare.
- **Mitigación futura:** cumplimiento de la Ley 21.719, cifrado en el cliente de los campos de texto libre (descripciones, notas) y registro de accesos administrativos.
