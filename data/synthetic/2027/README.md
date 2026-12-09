# Predios sintéticos 2027

Predios **ficticios** para los ejercicios de la Academia. No son inmuebles reales, no vienen de
ningún padrón ni sistema institucional y no son avalúos. Cada clave empieza con `SYN-` para que nunca
se confunda con una clave catastral real (migración `0002_synthetic`).

| Archivo | Qué contiene | Quién lo escribe |
| --- | --- | --- |
| `parcels.json` | Los **insumos** de cada ejercicio: dónde está el predio, qué se midió y qué declaró el valuador | `data-pipeline/generate_synthetic_parcels.py` |
| `expected_results.json` | El **resultado esperado** de cada predio, paso por paso, o el error con el que el motor se niega | `packages/motor-valuacion` (`npm run casos`) |

Ninguno se edita a mano. Una cifra de `expected_results.json` la calculó el motor y nadie más
(regla 2 de `CLAUDE.md`).

## Cómo se generan

Cada predio sale de una **receta** que dice qué enseña: una posición en la manzana, un factor, una
regla del acceso principal, un caso borde o un error. El generador, con semilla fija (`2027`), solo
elige **dónde** cae la receta —municipio, zona, manzana y calle entre los registros publicados que
le sirven— y las medidas dentro de los rangos que la receta fija. Misma semilla y mismas tablas, mismo
archivo byte por byte.

```bash
python3 -I data-pipeline/generate_synthetic_parcels.py           # insumos
cd packages/motor-valuacion && npm run casos                      # resultados esperados
```

Los dos tienen modo `--check`, y las pruebas fallan si el archivo versionado no es el que se generaría
hoy: `data-pipeline/tests/test_generate_synthetic_parcels.py` para los insumos y
`packages/motor-valuacion/test/casos-sinteticos.test.ts` para los resultados. Así, un cambio en el
motor que mueva una cifra no entra a `main` sin regenerar los resultados.

## Qué cubren (33 predios)

| Dificultad | Recetas |
| --- | --- |
| 1 | Lote tipo (todos los factores en 1.00000), casa intermedia, fondo excedente, frente angosto, superficie excedente |
| 2 | Esquinero, cabecero con fondo doble, manzanero, frentes no contiguos, interior; banda de valor; comercial, industrial, rústico |
| 3 | Irregular, pendiente, restricción parcial y total, piso del terreno; banda repetida, acceso no declarado, calle sin banda; unidades en m², ml y m³, edad mayor a la vida útil, edificio de niveles, conservación mala |
| 4 | Banda ambigua (error) y la misma resuelta con el código de banda; manzana nueva; manzana fuera de tabla (error); ruinosa; tipología cuya vida útil solo trae el Manual (EQ1) |
| 5 | Integrador: banda, esquina, forma irregular, desnivel y dos construcciones |

Están las seis posiciones de la manzana, las dos formas y los cinco grados de conservación. Las etiquetas `teaches` de cada predio dicen qué debe verse en su
resultado y la prueba del motor lo comprueba.

## Decisiones

- **Manzanas publicadas, predios inventados.** Para practicar con las tablas reales, cada predio se
  ubica en una manzana, área y banda del Decreto 386 tal como se publicaron. Los nombres de calle van
  **tal como están impresos**. La única calle inventada es `CALLE SINTETICA SIN BANDA`, la del
  ejercicio cuyo acceso da a una calle sin banda, y ninguna banda publicada la lleva.
- **Sin geometría.** No hay cartografía pública de manzanas, y un polígono sobre coordenadas reales
  haría parecer real el predio. La cartografía sintética llega con los módulos 2 y 3 (`gisela-gis`,
  criterio D-04 de `DESIGN.md`).
- **Modo de práctica.** La edición 2027 está en `validated`, así que los resultados se calculan en
  modo de práctica y el archivo lo declara una vez (`practice_mode`). El 1-ene-2027, al pasar la
  edición a `in_force`, se regeneran.
- **Insumos de criterio declarados.** Posición, forma, área inscrita, altura, conservación, edad y
  tipología se declaran en el predio, porque el motor nunca los infiere
  (`docs/reglas-valuacion.md` §3.5).
- **Fuera por ahora:** condominios (siguiente tanda), construcciones no manifestadas (pendiente núm.
  16) y la carga a la base de datos, que necesita la migración 0011 para guardar manzana, posición,
  forma y acceso principal.
