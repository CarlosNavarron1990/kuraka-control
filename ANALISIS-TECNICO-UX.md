# Análisis técnico y UX de Kuraka Control

**Fecha:** 2026-08-12  
**Alcance:** estado actual de `kuraka-control`, arquitectura, seguridad, experiencia de usuario y oportunidades de evolución.

## Resumen ejecutivo

`kuraka-control` tiene una arquitectura conceptual sólida, pero actualmente es un *scaffold* técnico y una vitrina de componentes, no un producto operativo. La base técnica se estima en **7/10**, mientras que la preparación funcional para usuarios finales está cerca de **2/10**. La evaluación UX actual obtiene **8/40** en las heurísticas de Nielsen.

La dirección confirmada es una aplicación web local, de un solo usuario por instalación, con posible empaquetado futuro en Electron. Debe atender tanto a personas con conocimientos básicos de programación como a usuarios avanzados. La interfaz será bilingüe, con español como idioma inicial, y seguirá un modelo híbrido: recorrido guiado para tareas principales y controles avanzados disponibles progresivamente.

## Estado actual

- Monorepo TypeScript estricto con `backend/`, `frontend/` y `packages/contracts/`.
- Backend Express con un único endpoint de salud.
- Frontend React/Vite con una portada técnica y `/showcase` para demostrar componentes.
- Sin registro funcional de proyectos, montaje, validación, catálogo, triage, telemetría ni onboarding.
- El filesystem es la fuente de verdad; no existe base de datos.
- Los ADR documentan `WriteFirewall`, `ScriptRunner`, confirmaciones y SSE, pero estas capacidades todavía no están implementadas.

## Fortalezas

- Separación clara entre presentación, API, dominio, repositorios y contratos Zod compartidos.
- El vault y los proyectos permanecen como fuente de verdad, evitando sincronización duplicada.
- Buen diseño preventivo para operaciones peligrosas: rutas permitidas, `spawn` con argumentos, confirmación humana, timeout y cancelación.
- La distinción visual oro = framework y jade = proyecto representa una regla real de gobernanza.
- `npm run build`, `npm run typecheck` y las tres pruebas actuales pasan.
- La frontera HTTP permite añadir Electron después sin reemplazar la lógica de dominio.

## Riesgos técnicos

1. `KURAKA_VAULT` usa una ruta personal como valor predeterminado en `backend/src/config/env.ts`; esto impide una instalación portable.
2. Express no se vincula explícitamente a `127.0.0.1`. Una API sin autenticación y con acceso al filesystem no debe quedar expuesta en la red local.
3. El modelo de producto y la documentación todavía asumen un operador concreto, Claude Code y `.claude/project/`.
4. Los contratos y tokens contienen 16 agentes codificados, mientras el vault tiene actualmente 23 definiciones.
5. `npm run lint` falla porque el backend no dispone de configuración flat para ESLint 9.
6. `npm audit` detectó 15 vulnerabilidades; cuatro afectan dependencias de producción: una alta, dos moderadas y una baja.
7. Las pruebas no cubren filesystem, contención de rutas, subprocess, cancelación, seguridad HTTP, accesibilidad ni operaciones destructivas.
8. Los scripts POSIX limitan la compatibilidad directa con Windows.

## Evaluación UX/UI

| Heurística | Puntuación | Hallazgo principal |
|---|---:|---|
| Visibilidad del estado | 1/4 | Solo se comunica la salud del backend. |
| Relación con el mundo real | 1/4 | Predomina lenguaje interno y técnico en inglés. |
| Control y libertad | 0/4 | No hay cancelación, reversa ni acciones de producto. |
| Consistencia | 2/4 | Componentes coherentes, pero estado y gobernanza comparten colores. |
| Prevención de errores | 1/4 | Está documentada, pero no existe en la UI. |
| Reconocimiento sobre memoria | 1/4 | El usuario debe conocer previamente Kuraka. |
| Flexibilidad y eficiencia | 0/4 | No existe todavía modo guiado/avanzado. |
| Diseño minimalista | 2/4 | Base sobria, aunque parece un dashboard genérico. |
| Recuperación de errores | 0/4 | Los errores no explican causa ni recuperación. |
| Ayuda y documentación | 0/4 | No hay onboarding ni ayuda contextual. |
| **Total** | **8/40** | **No apto todavía para uso final.** |

### Problemas prioritarios

- **P0 — No existe un flujo útil:** la persona no puede detectar Kuraka, agregar un proyecto, elegir plataforma, montar y validar.
- **P1 — Onboarding tardío:** el plan actual deja la incorporación de proyectos después de varias pantallas que dependen de ella.
- **P1 — Responsive defectuoso:** a 390 px se cortan títulos, badges y tarjetas por desbordamiento horizontal.
- **P1 — Accesibilidad incompleta:** `--text-3` alcanza solo 3.73:1 sobre tarjetas; faltan foco global, enlace de salto, regiones `aria-live` y objetivos táctiles de 44 px.
- **P2 — Tono demasiado técnico:** la portada expone `/showcase`, rutas locales y lenguaje de implementación.
- **P2 — Semántica de color:** oro y jade identifican gobernanza, pero también se reutilizan para estados, creando ambigüedad.

## Arquitectura propuesta

### Adaptadores por plataforma

Introducir una interfaz `PlatformAdapter` con implementaciones para `claude`, `codex` y `antigravity`. Cada adaptador debe definir detección, capacidades, destino de agentes/skills/workflows, montaje, validación e instrucciones posteriores. El dominio y la UI no deben asumir `.claude/`.

### Ejecución segura

- Vincular la API exclusivamente a loopback.
- Validar `Host` y `Origin` en operaciones de escritura.
- Usar un token local de sesión para acciones destructivas.
- Resolver rutas con `realpath` y comprobar contención y symlinks.
- Mostrar preflight, dry run, diff, alcance, backup y rollback antes de escribir.
- Representar cada ejecución como un trabajo con estado, logs, progreso, cancelación, reintento y resultado.

### Catálogo dinámico

Derivar agentes, skills, comandos y capacidades desde el vault y los adaptadores. La UI debe aceptar definiciones nuevas sin exigir cambios en enums cerrados ni tokens CSS individuales; los elementos desconocidos necesitan un estilo de respaldo estable.

## Flujo de producto recomendado

El primer recorrido completo debería ser:

1. Detectar o seleccionar el directorio de Kuraka.
2. Ejecutar diagnóstico de dependencias y permisos.
3. Agregar o seleccionar un proyecto.
4. Detectar stack y plataformas compatibles.
5. Elegir Claude, Codex, Antigravity o una combinación soportada.
6. Previsualizar archivos, acciones y riesgos.
7. Ejecutar montaje mostrando progreso y logs comprensibles.
8. Validar la instalación y presentar recuperación ante fallos.
9. Registrar el proyecto y abrir su resumen.

Los comandos exactos, stdout completo y opciones especiales deben permanecer disponibles en un panel avanzado, sin bloquear el recorrido básico.

## Orden de implementación

1. **Fundación portable y segura:** configuración inicial, loopback, contratos de error, `PlatformAdapter`, `ScriptRunner` y `WriteFirewall`.
2. **Primer montaje completo:** registro, onboarding, preflight, dry run, ejecución y validación.
3. **Operación cotidiana:** lista y detalle de proyectos, drift, re-mount, historial y recuperación.
4. **Gobernanza:** catálogo dinámico, overrides, diff, triage, propagación parcial y rollback.
5. **Observabilidad:** telemetría y estado en vivo mediante SSE con fallback por polling.
6. **Distribución:** instalador reproducible y, solo cuando la web local esté estabilizada, evaluación de Electron.

## Calidad y pruebas requeridas

- Pruebas unitarias para parsers, resolución de rutas, adaptadores y estado de trabajos.
- Pruebas de integración con vault y proyectos temporales.
- Pruebas de seguridad para traversal, symlinks, origen HTTP y allowlists.
- Pruebas end-to-end del primer montaje, cancelación, error parcial y reintento.
- Auditoría WCAG 2.2 AA y navegación completa por teclado.
- Capturas visuales automatizadas en 320, 390, 768 y 1440 px.
- Matriz contractual de montaje y validación para Claude, Codex y Antigravity.

## Próximas decisiones

- Definir el contrato estable de `PlatformAdapter` antes de crear más pantallas.
- Actualizar discovery y requisitos para el nuevo público, español inicial y soporte multiplataforma.
- Reordenar el roadmap para que onboarding y montaje formen el primer vertical funcional.
- Crear `DESIGN.md` con tokens semánticos, componentes, responsive, accesibilidad e internacionalización.
- Resolver lint y vulnerabilidades antes de distribuir el panel.

## Conclusión

La solución no necesita cambiar de stack. Necesita convertir sus buenas reglas arquitectónicas en un recorrido ejecutable y seguro. El mayor retorno provendrá de completar primero una instalación guiada de extremo a extremo, neutral respecto de la plataforma, y después construir monitor, triage y telemetría sobre esa base.
