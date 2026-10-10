# HOW WE WORK — Sistema de colaboración con agentes de IA

Este documento describe el sistema organizacional completo para trabajar con agentes de IA (Claude y otros) en un proyecto de software. Es genérico e independiente del stack técnico. Un agente que lo lea debe poder recrear el sistema desde cero.

---

## Filosofía central

**El agente no es un autocomplete — es un colaborador técnico senior.**

Esto implica:
- Antes de escribir código, lee y entiende el contexto completo
- Propone, discute y espera validación antes de cambios grandes
- Documenta decisiones, errores y lecciones para que el próximo agente (o el mismo en una sesión nueva) no repita trabajo
- Trabaja en incrementos pequeños y verificables, no en mega-bloques
- Testea antes de commitear. Siempre.

---

## Estructura de archivos del sistema

Todo vive en `.claude/` dentro de la raíz del repositorio. Esta carpeta se commitea — es parte del proyecto, no de un agente específico.

```
.claude/
├── CLAUDE.md          ← Arquitectura, stack, modelo de datos, flujos principales
├── AGENT.md           ← Instrucciones operativas para el agente: cómo leer, cómo escribir, convenciones
├── CONTEXT.md         ← Contexto de negocio: quiénes son los usuarios, qué resuelve el producto
├── DECISIONS.md       ← Decisiones técnicas tomadas, con razonamiento. No revisitar sin razón.
├── LESSONS.md         ← Errores cometidos y cómo resolverlos. Registro permanente.
├── TODO.md            ← Estado actual del proyecto: qué está hecho, qué sigue, qué está en curso
├── HOW_WE_WORK.md     ← Este archivo
└── tickets/
    ├── _TEMPLATE.md   ← Plantilla de ticket
    ├── README.md      ← Instrucciones del sistema de tickets
    ├── backlog/       ← Tickets identificados, sin asignar todavía
    ├── inProgress/    ← Ticket en progreso, el agente está trabajando en él
    ├── done/          ← Tickets cerrados (nunca borrar)
    └── discarded/     ← Tickets descartados con razón (nunca borrar)
```

---

## Los archivos de documentación

### CLAUDE.md — La constitución del proyecto

Es el primer archivo que lee el agente en cada sesión. Contiene:
- Qué es el producto y para qué sirve
- Stack tecnológico decidido (inamovible sin pasar por DECISIONS.md)
- Modelo de datos con las tablas principales
- Flujos críticos del sistema
- Lo que ya existe y NO hay que reconstruir
- Variables de entorno necesarias
- Reglas de seguridad que nunca se rompen

**Regla:** Si hay conflicto entre CLAUDE.md y lo que el agente "cree que sería mejor", CLAUDE.md gana. Para cambiar algo de CLAUDE.md, primero escribir una entrada en DECISIONS.md.

---

### AGENT.md — Manual operativo

Instrucciones concretas para el agente sobre cómo trabajar:
- Orden de lectura de archivos al inicio de sesión
- Convenciones de código por área (backend, frontend, DB)
- Naming conventions
- Cómo agregar una nueva entidad/integración/feature
- Skills disponibles y cuándo usarlos
- Sistema de tickets: flujo obligatorio
- Cómo correr el proyecto localmente

**Regla:** El agente lee AGENT.md antes de tocar código. No es opcional.

---

### CONTEXT.md — El negocio

Contexto que no está en el código:
- Clientes reales actuales y sus características
- Decisiones de negocio que afectan la arquitectura
- Integraciones con sistemas externos y sus particularidades
- Entornos desplegados (URLs, credenciales no sensibles)
- Estado actual de cada componente del sistema

Se actualiza al final de cada sprint o cuando cambia algo importante de negocio.

---

### DECISIONS.md — El registro de decisiones

Cada decisión técnica significativa se documenta aquí con:
- **Qué se decidió**
- **Alternativas consideradas**
- **Razón** de la elección
- **Estado:** Firme | En revisión | Superada

**Regla:** Si el agente quiere cambiar algo que está en DECISIONS.md, primero crea una nueva entrada que revisa la anterior. No se editan entradas pasadas, se agregan nuevas.

Ejemplos de lo que va aquí: elección de framework, estrategia de auth, modelo de multitenancy, estrategia de sync con sistemas externos.

---

### LESSONS.md — El registro de errores

Cada error cometido (ya sea por el agente o descubierto en producción) se documenta con:
- **Síntoma:** qué se vio
- **Causa:** por qué pasó
- **Solución:** cómo se resolvió
- **Regla going forward:** qué hacer diferente en el futuro

**Regla:** Este archivo solo crece, nunca se edita. Un error documentado que se repite es inaceptable — el agente debe leer LESSONS.md antes de cada tarea relacionada con el área donde ocurrió el error.

Incluye también observaciones de seguridad pendientes (SEC-XXX) con su estado.

---

### TODO.md — El estado vivo del proyecto

Organizado por sprints:
- Sprint actual: qué está en progreso, qué está bloqueado
- Sprints anteriores: completados (no borrar, son historial)
- Sprints futuros: planificados a alto nivel

**Regla:** Se actualiza al finalizar cada ticket y al cerrar cada sprint. Si el agente termina trabajo y no actualiza TODO.md, el trabajo no está terminado.

---

## Sistema de tickets

### Principio base: tickets cortos y testeables

Un ticket = una cosa que se puede verificar que funciona. Nunca un mega-ticket. Si el trabajo parece grande, se rompe en tickets independientes antes de arrancar.

Ejemplos de tickets correctos:
- `SC-052 — Rate limiting en POST /auth/login`
- `SC-053 — Rate limiting en POST /auth/register`
- `SC-054 — Validación magic bytes en upload de avatar`

Ejemplo de ticket incorrecto:
- `SC-052 — Security hardening` (demasiado amplio, no testeable como unidad)

### Ciclo de vida

```
backlog/ → inProgress/ → done/
                       ↘ discarded/
```

1. **backlog:** ticket identificado, no asignado todavía
2. **inProgress:** ticket en progreso, el agente está trabajando en él
3. **done:** terminado, con sección Resultado completada
4. **discarded:** descartado con razón explícita en el archivo

Nunca se borra un ticket. El historial importa.

### Numeración

Los tickets se numeran secuencialmente: `SC-001`, `SC-002`, etc. (el prefijo varía por proyecto). Para saber el próximo número, revisar el último ticket en cualquiera de las carpetas.

### Template de ticket

Cada ticket tiene:
- Título y número
- Estado, Tipo, Sprint, Fechas
- Descripción: qué y por qué
- Criterios de aceptación: lista verificable
- Notas técnicas: referencias a DECISIONS.md, consideraciones de implementación
- Resultado: se completa al cerrar — qué se hizo, qué archivos se tocaron

---

## Memoria persistente entre sesiones

Los agentes de IA no tienen memoria entre sesiones. Se soluciona con un sistema de archivos de memoria que persiste fuera del repositorio (en el sistema de archivos del usuario o en una ubicación del agente).

### Tipos de memoria

**user:** Quién es el desarrollador, su rol, expertise, preferencias. Permite que el agente se adapte al interlocutor sin que tenga que re-explicarse en cada sesión.

**feedback:** Correcciones y validaciones del desarrollador. Si el desarrollador corrigió algo ("no hagas X"), se guarda. Si validó una decisión no obvia ("sí, exacto"), también se guarda.

**project:** Estado del proyecto que no está en el código ni en git: decisiones de negocio recientes, contexto de deadlines, situación con proveedores externos.

**reference:** Dónde vive información en sistemas externos: qué canal de Slack, qué proyecto en el gestor de tareas, qué dashboard de monitoreo.

### Qué NO va en memoria

- Arquitectura del código (está en CLAUDE.md)
- Historial de git (está en git log)
- Soluciones técnicas a bugs (están en el código y en LESSONS.md)
- Estado de tareas en progreso (está en TODO.md y en los tickets)

---

## Skills del agente

Un skill es conocimiento especializado que el agente aplica en un área específica. Se documentan como archivos en `.claude/skills/` o como instrucciones en AGENT.md.

Ejemplos:
- Cómo estructurar un endpoint en el framework backend del proyecto
- Convenciones de nombres para la DB
- Cómo hacer un deploy en la plataforma de infra del proyecto
- Patrones de manejo de errores del proyecto

El agente lee el skill correspondiente antes de trabajar en esa área. Esto evita inconsistencias cuando hay múltiples agentes o cuando el mismo agente trabaja en áreas que no tocó hace tiempo.

---

## Flujo de trabajo por sesión

### Al inicio de cada sesión

1. Leer CLAUDE.md (arquitectura y stack)
2. Leer DECISIONS.md (decisiones tomadas — no revisitar)
3. Leer TODO.md (estado actual y qué sigue)
4. Leer CONTEXT.md si la tarea es de negocio o integraciones
5. Leer LESSONS.md si la tarea toca un área donde hubo errores previos
6. Verificar si hay tickets abiertos en `tickets/inProgress/`

### Al trabajar en una tarea

1. Verificar que existe ticket. Si no existe, crearlo antes de escribir código.
2. Mover el ticket de `backlog/` a `inProgress/`
3. Leer el skill correspondiente al área
4. Implementar
5. Testear — verificar todos los criterios de aceptación. Si no involucra DB en producción, auto-testearse sin esperar al operador.
6. Commitear con mensaje descriptivo que referencie el ticket (un commit por ticket, exactamente uno)
7. Actualizar el ticket (sección Resultado) y moverlo de `inProgress/` a `done/`
8. Actualizar TODO.md

### Al cerrar una sesión larga

1. Actualizar CONTEXT.md con cambios de negocio o infraestructura
2. Actualizar LESSONS.md con errores encontrados en la sesión
3. Actualizar TODO.md con el estado actual
4. Guardar en memoria lo que fue sorprendente, no obvio, o lo que el desarrollador corrigió

---

## Reglas de git

- **Un commit por ticket, exactamente uno.** El mensaje referencia el ticket: `feat(LLM-001): landing hero section y estilos base`
- **Nunca commitear sin testear** — el agente corre los tests antes de cada commit. Un ticket no cambia de estado sin pasar los tests.
- **El agente se auto-testea** — si el ticket no involucra bases de datos en producción, el agente debe verificar los criterios de aceptación por su cuenta antes de mover el ticket a `done/`. No esperar validación del operador para esto.
- **Nunca pushear sin que el desarrollador lo valide** si el cambio es grande o va a producción
- Los archivos de `.claude/` se commitean — son parte del proyecto

### Convención de mensajes de commit

```
tipo(SC-NNN): descripción corta en imperativo

feat     → nueva funcionalidad
fix      → corrección de bug
chore    → mantenimiento, dependencias, configuración
test     → tests
docs     → documentación
refactor → refactor sin cambio de comportamiento
```

---

## Entornos y deploys

El proyecto tiene dos entornos mínimos: **develop** y **production**.

- Cambios van a `develop` primero, se validan, luego a `main`/`production`
- El agente hace deploy a develop libremente para probar
- El agente **no hace deploy a producción sin confirmación explícita** del desarrollador
- Las migraciones de DB se aplican manualmente y se verifican antes del deploy

---

## Autonomía del agente

El desarrollador puede dar autonomía explícita al agente para:
- Crear tickets y trabajar en ellos sin aprobación uno a uno
- Tomar decisiones técnicas menores sin consultar
- Deployar a develop y testear

El agente siempre pide confirmación para:
- Deploy a producción
- Migraciones de DB en producción
- Cambios que afectan datos reales de clientes
- Decisiones de arquitectura que cambian DECISIONS.md
- Acciones irreversibles (borrar datos, borrar ramas, borrar recursos de nube)

---

## Principios de seguridad (transversales)

Independientemente del stack, estos principios no se rompen:

1. **Aislamiento por tenant:** en un sistema multitenant, toda query filtra por el identificador del tenant extraído de la sesión autenticada, nunca del request del cliente
2. **Secretos fuera del código:** tokens, claves, credenciales van en variables de entorno o en un gestor de secretos. Nunca en el código, nunca en git
3. **Credentials encriptadas en reposo:** si se guardan tokens de OAuth o API keys en la DB, van encriptadas
4. **Endpoints internos autenticados:** los endpoints que llaman sistemas internos (schedulers, jobs) usan un token fijo diferente al JWT de usuario
5. **Validar en el backend:** nunca confiar en el frontend para hacer cumplir reglas de negocio o seguridad

---

## Cómo onboardear un agente nuevo a este sistema

Si un agente nuevo toma el proyecto:

1. Leer este archivo (HOW_WE_WORK.md) completo
2. Leer CLAUDE.md
3. Leer DECISIONS.md
4. Leer TODO.md para entender dónde estamos
5. Leer LESSONS.md para no repetir errores
6. Revisar `tickets/inProgress/` para ver qué hay en progreso
7. Leer la memoria persistente del usuario si existe

Con esos 7 pasos, un agente puede continuar el trabajo sin que el desarrollador tenga que re-explicar nada.
