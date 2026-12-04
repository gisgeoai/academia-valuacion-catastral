# ADR-08 · Desarrollo en Ubuntu (WSL2), no en Windows
**Estado:** aceptado · **Fecha:** 4 dic 2026 · **Responsable:** arturo-arquitecto (revisa sebas-seguridad)

## Contexto
El equipo de trabajo es Windows 11 con WSL2 (Ubuntu 24.04). El sitio se compila en GitHub Actions (`ubuntu-latest`) y en Cloudflare Pages, ambos Linux. Las herramientas del plan (`scripts/setup_claude_code.sh`, el CLI `skills`, `claude plugin`, el MCP de Playwright) están documentadas para bash. En la sesión del 3 dic 2026 se trabajó desde Claude Code en Windows controlando WSL, y aparecieron fallas de comillas al pasar comandos de PowerShell 5.1 a bash.

## Decisión
Todo el desarrollo, las pruebas y los comandos de despliegue se hacen **dentro de Ubuntu (WSL2)**, con el repo en el sistema de archivos de Linux (`~/dev/proyectos/academia-valuacion-catastral`), no en `/mnt/c`. Claude Code se instala en Ubuntu.

El mismo Ubuntu es el **laboratorio de desarrollo de todos los proyectos** del mantenedor, con esta convención en `~/dev/`: `proyectos/` (un repo por carpeta), `practica/`, `sandbox/` (desechable), `plantillas/`, `infra/` (servicios locales como archivos versionables), `datos/` (solo públicos o sintéticos), `privado/` (nunca a repos, nube ni agentes), `bin/` y `_archivo/`.

## Motivos
1. **Igualdad con CI y producción:** mismas rutas con distinción de mayúsculas, fines de línea LF y binarios nativos de npm que GitHub Actions y Pages.
2. **Las herramientas del proyecto son para Linux** (bash, CLI de skills, plugins y MCP).
3. **Evita fallas de Windows PowerShell 5.1:** codificación sin BOM, comillas y rutas con `\`.
4. **Rendimiento:** npm y Astro son mucho más rápidos en ext4 que sobre `/mnt/c` (9p).
5. **Continuidad:** `gh`, `wrangler` y Jupyter ya estaban en WSL.

## Consecuencias
- Hay que instalar en Ubuntu Claude Code, Node 22 y las skills del plan. (4 dic 2026: Claude Code 2.1.336 y Node 22.23.5 instalados; Node 18, sin soporte, retirado.)
- `/etc/wsl.conf` deja de heredar el PATH de Windows (`appendWindowsPath=false`) para que herramientas de Windows no reemplacen a las de Linux.
- Servicios locales compartidos (por ejemplo PostgreSQL 18 + PostGIS en el puerto 5433, solo `localhost`) se documentan fuera del repo, en `~/dev/infra/`; la base sigue la decisión ADR-04 y el diseño de [ADR-09](ADR-09-database-design.md).
- Los archivos locales de sesión (bitácora, insumos) siguen en `C:\0_ia_projects\project_1` y se leen desde `/mnt/c/...`; nunca se copian al repo.
- WSL comparte red con Windows: los servicios que escuchan en `0.0.0.0` dentro de WSL pueden quedar expuestos. Ver la línea base del entorno en `docs/seguridad.md`.

## Alternativas descartadas
- **Windows nativo:** diferencias con CI, scripts bash no portables, PowerShell 5.1.
- **Contenedor de desarrollo (Dev Container):** más aislamiento, pero más complejidad para un mantenedor que está aprendiendo; se puede revisar si entra un segundo colaborador.

## Disparadores de revisión
Un segundo colaborador con otro sistema operativo, o que el CI deje de correr en Linux.
