# ADR-09 · Diseño de la base de datos del proyecto

**Estado:** Aceptado (2026-12-04). Decisión delegada por el mantenedor al arquitecto; se revisa en la fase 3.
**Relacionado:** ADR-04 (datos estáticos en fases 1–2), ADR-08 (entorno Ubuntu WSL), ADR-03 (motor de cálculo).

## Contexto

ADR-04 fija datos estáticos versionados (JSON/CSV) y backend solo en la fase 3. El laboratorio ya tiene PostgreSQL 18 + PostGIS 3.7 + pgvector 0.8.7 (`localhost:5433`), con la base `academia` vacía de objetos propios (los esquemas existen sin tablas) y los roles `academia_owner`, `academia_rw`, `academia_ro`, `academia_app`.

## Decisión

1. **Fase 1–2: la base es una copia derivada y desechable de `data/`**, reconstruible con un comando. La fuente de verdad sigue siendo el repositorio (ADR-04 no cambia). Sirve para validar las Tablas 2027 (V1–V5) y revisar la geometría sintética.
2. **Esquemas e identificadores en inglés** (`snake_case`, tablas en singular): `extensions`, `catalog`, `synthetic`, `app`. Los esquemas del laboratorio `catalogo` y `sintetico` se renombran a `catalog` y `synthetic` (estaban vacíos).
   **Regla de idioma de los datos:** los identificadores y los códigos de control (`kind`, `status`, `error_code`, pasos) van en inglés; los datos oficiales (nombres de municipios, títulos de decretos, tipologías del Manual) se guardan en español tal como los publica la fuente, cada uno con un código estable en inglés o numérico que usan el motor y las relaciones; el texto que ve el alumno (lecciones, retroalimentación, avisos) vive en `content/` en español es-MX y la base solo guarda códigos, como `error_code`, que la interfaz convierte en mensaje con su cita.
3. **Ningún valor catastral, superficie ni factor se calcula en SQL.** Los números salen de `packages/motor-valuacion`. La base guarda entradas, resultados, la versión del motor y la edición de tablas usada.
4. **Procedencia y vigencia en cada fila de `catalog`:** `source_document_id`, página o apartado, `effective_from`/`effective_to`; lo que depende del criterio del valuador lleva `is_judgment = true`.
5. **Predios sintéticos** con `synthetic_key` único y `CHECK` de prefijo `SYN-`, para que nunca se confundan con una clave catastral real.
6. **Esquema `app` solo en la fase 3**, detrás de una API (la app web nunca habla con la base): cuenta mínima con identificador opaco (sin nombre ni correo), consentimiento con versión del aviso, grupos, avance e intentos, con seguridad por fila (RLS). El panel del instructor muestra solo agregados de al menos **5** alumnos; el umbral es un parámetro de configuración, no una constante en el código, y lo valida el abogado de datos personales.
7. **Motor de producción (fase 3): PostgreSQL con PostGIS, de forma provisional.** Motivo: el panel del instructor necesita aislamiento por fila y consultas espaciales; D1 (SQLite) obligaría a resolverlo en la API. Se mantiene el modelo portable y **se confirma con precios y límites verificados en la fuente de cada proveedor** antes de contratar (hoy no verificados).
8. Migraciones: SQL numerado en `db/migrations/`, aplicado por script; la herramienta se elige al escribir la primera migración. Nada se crea a mano.

## Consecuencias

- Costo de operarla hoy: ninguno; cabe en el laboratorio y en el respaldo semestral.
- Riesgo de no hacerla: validar tablas grandes a mano y descubrir tarde errores de modelo.
- El renombrado temprano evita arrastrar nombres en español a migraciones, permisos y consultas.
- Si el costo de PostgreSQL gestionado resulta inviable en la fase 3, se reconsidera D1 con RLS en la API y sin PostGIS (nueva revisión de este ADR).

## Disparadores de revisión

Inicio de la fase 3; datos personales reales en cualquier entorno; cambio de precios o límites de los proveedores; necesidad de cubrir otro estado (modelar la normatividad como paquetes de configuración versionados, no en el código).
