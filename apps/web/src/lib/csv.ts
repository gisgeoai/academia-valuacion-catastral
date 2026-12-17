/**
 * Rows of a CSV file as the pipeline writes them (RFC 4180: a field with a comma, quote or line break
 * is quoted, and a quote inside it is doubled). The first row names the columns.
 */
export function leerCsv(texto: string): Record<string, string>[] {
  const registros: string[][] = [];
  let campo = '';
  let registro: string[] = [];
  let entreComillas = false;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i]!;
    if (entreComillas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (c === '"') entreComillas = false;
      else campo += c;
    } else if (c === '"') entreComillas = true;
    else if (c === ',') {
      registro.push(campo);
      campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i += 1;
      registro.push(campo);
      registros.push(registro);
      registro = [];
      campo = '';
    } else campo += c;
  }
  if (campo !== '' || registro.length > 0) {
    registro.push(campo);
    registros.push(registro);
  }
  const [columnas, ...filas] = registros.filter((r) => !(r.length === 1 && r[0] === ''));
  if (columnas === undefined) return [];
  return filas.map((r) => Object.fromEntries(columnas.map((k, i) => [k, r[i] ?? ''])));
}
