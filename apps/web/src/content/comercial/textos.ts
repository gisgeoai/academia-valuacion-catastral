/**
 * «Valor comercial · Próximamente» (owner: tere-textos; rules: vale-valuadora, regina-registral).
 * Hook for the next tool: what the commercial value is for, from verified citations only (session 18,
 * PUERTA0_Y_USOS_DEL_VALOR.md B.2 and B.3). It computes nothing and collects no data. Uses still not
 * verified (mortgage credit, expropriation) are left out until they are.
 */

export const COMERCIAL = {
  etiqueta: 'Próximamente',
  titulo: 'Valor comercial',
  descripcion: 'Qué es el valor comercial de un inmueble, en qué se distingue del valor catastral y cuándo te lo piden.',
  resumen:
    'Estamos preparando una herramienta para que entiendas el valor comercial de un inmueble y lo compares con su valor catastral. Mientras tanto, esto es lo que conviene saber.',
  diferenciaTitulo: 'Dos valores, dos usos',
  catastral:
    'El valor catastral lo fija el catastro con las tablas que aprueba la Legislatura cada año. Sirve para el predial y para el impuesto que se paga al adquirir un inmueble, también en una herencia.',
  comercial:
    'El valor comercial es lo que vale el inmueble en el mercado. Lo determina un avalúo hecho por una persona autorizada, como un corredor público o una institución de crédito.',
  usosTitulo: 'Cuándo te piden un avalúo comercial',
  usos: [
    ['Cuando vendes', 'Si el avalúo de un corredor público o de una institución de crédito supera en más de 10 % el precio, la diferencia se considera ingreso del comprador.', 'Ley del ISR, art. 125'],
    ['Cuando vendes lo que heredaste', 'Tu costo de adquisición es el que pagó quien te heredó; recibir la herencia no causa ISR.', 'Ley del ISR, arts. 93 fr. XXII y 124'],
    ['Cuando donas o te donan', 'Se toma el avalúo de una persona autorizada por las autoridades fiscales.', 'Ley del ISR, art. 130'],
    ['En una hipoteca inversa', 'Se toma un avalúo que considere el valor comercial de mercado del inmueble.', 'Código Civil del Estado de México, art. 7.1144 Quinquies'],
  ] as const,
  herenciaTitulo: 'En una herencia, los dos importan',
  herencia:
    'El valor catastral sirve al recibirla: para el impuesto estatal, la escritura y la inscripción. El valor comercial importa después, cuando vendes y calculas tu ganancia.',
  proximoTitulo: 'Lo que viene',
  proximo: [
    'Comparar el valor catastral de tu terreno con el comercial y entender por qué difieren.',
    'Los métodos de un avalúo comercial, explicados paso a paso con casos ficticios.',
    'Cuándo te conviene pedir un avalúo y a quién.',
  ] as const,
  mientras: 'Mientras tanto, estima el valor del suelo de tu terreno con las tablas 2027.',
  irAEstima: 'Estima tu terreno',
  aviso: 'Información educativa: no es asesoría fiscal ni un avalúo. Para tu caso, consulta a un notario, un corredor público o un valuador.',
} as const;
