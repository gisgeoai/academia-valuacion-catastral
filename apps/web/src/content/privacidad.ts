/**
 * Wording of the privacy page (tere-textos). Checked against the sources on 16 Dec 2026:
 * - Cloudflare Web Analytics: no cookies or localStorage, no fingerprinting by IP or User Agent
 *   (https://www.cloudflare.com/web-analytics/); metrics and dimensions from
 *   developers.cloudflare.com/web-analytics/data-metrics/; query strings are not logged (its FAQ).
 * - The only thing the site keeps in the browser is the theme (public/tema.js, key «tema»).
 * - LFPDPPP (DOF 20-mar-2025, last reform 14-nov-2025), art. 2 fr. I: the privacy notice is due from
 *   the moment personal data is collected. The site collects none, so this page is a statement and
 *   not that notice (priscila-privacidad).
 */

export const PRIVACIDAD = {
  titulo: 'Privacidad',
  descripcion: 'Qué sabe de ti este sitio: no pide datos, no usa cookies y cuenta las visitas sin identificarte.',
  h1: 'Lo que el sitio sabe de ti',
  resumen: 'Casi nada: no te pide datos, no usa cookies y no te sigue a otros sitios.',
  actualizado: 'Actualizado el 16 de diciembre de 2026.',
  secciones: {
    datos: {
      titulo: 'No te pedimos datos',
      texto: 'No hay formularios, cuentas ni registro. Puedes usar todo el sitio sin decir quién eres.',
    },
    visitas: {
      titulo: 'Cómo contamos las visitas',
      antesDelEnlace: 'Usamos ',
      enlace: 'Cloudflare Web Analytics',
      href: 'https://www.cloudflare.com/web-analytics/',
      despuesDelEnlace:
        ' para saber cuántas personas llegan y qué páginas leen. No usa cookies ni guarda nada en tu navegador, y no te identifica por tu dirección IP ni por tu navegador.',
      cuenta:
        'Cuenta las visitas, las páginas vistas y el tiempo de carga, con el país, el sitio desde el que llegas, el tipo de dispositivo, el navegador y el sistema operativo.',
      servidor:
        'Como en cualquier sitio web, el servidor que te envía las páginas (Cloudflare) recibe tu dirección IP para poder enviártelas.',
    },
    navegador: {
      titulo: 'Lo que se guarda en tu navegador',
      texto:
        'Solo el tema claro u oscuro, si lo eliges con el botón de tema. Se queda en este navegador y no sale de él. Si eliges el mismo tema que usa tu sistema, se borra.',
    },
    cambios: {
      titulo: 'Si esto cambia',
      antesDelEnlace:
        'Si algún día el sitio pide datos, por ejemplo un correo para avisarte de lo nuevo, antes publicará aquí su aviso de privacidad, como pide la ',
      enlace: 'Ley Federal de Protección de Datos Personales en Posesión de los Particulares',
      href: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf',
      despuesDelEnlace: '.',
    },
    dudas: {
      titulo: 'Dudas',
      antesDelCorreo: 'Escribe a ',
      correo: 'contacto@catastroabierto.org',
    },
  },
  enlacePie: 'Privacidad',
} as const;
