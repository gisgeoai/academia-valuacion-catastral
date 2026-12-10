/*
 * Theme button (DESIGN.md section 11, D-01). A blocking file in <head>, not a module: it applies the
 * saved theme before the first paint, so the page never flashes. Served from 'self' (ADR-10).
 * Only the choice is kept, in this browser; choosing the theme of the system forgets it.
 */
(function () {
  var CLAVE = 'tema';
  var raiz = document.documentElement;
  var sistema = window.matchMedia('(prefers-color-scheme: dark)');

  function guardado() {
    try {
      return localStorage.getItem(CLAVE);
    } catch (e) {
      return null; // storage blocked: the button still works on this page
    }
  }

  function actual() {
    return raiz.dataset.tema || (sistema.matches ? 'oscuro' : 'claro');
  }

  function aplicar(tema) {
    if (tema === 'claro' || tema === 'oscuro') raiz.dataset.tema = tema;
    else delete raiz.dataset.tema;
  }

  function rotular() {
    document.querySelectorAll('[data-boton-tema]').forEach(function (boton) {
      var oscuro = actual() === 'oscuro';
      boton.querySelector('[data-a-oscuro]').hidden = oscuro;
      boton.querySelector('[data-a-claro]').hidden = !oscuro;
      boton.hidden = false;
    });
  }

  aplicar(guardado());

  document.addEventListener('DOMContentLoaded', function () {
    rotular();
    sistema.addEventListener('change', rotular);
    document.querySelectorAll('[data-boton-tema]').forEach(function (boton) {
      boton.addEventListener('click', function () {
        var nuevo = actual() === 'oscuro' ? 'claro' : 'oscuro';
        var esDelSistema = nuevo === (sistema.matches ? 'oscuro' : 'claro');
        aplicar(esDelSistema ? null : nuevo);
        try {
          if (esDelSistema) localStorage.removeItem(CLAVE);
          else localStorage.setItem(CLAVE, nuevo);
        } catch (e) {
          // storage blocked: the choice lasts until the page is left
        }
        rotular();
      });
    });
  });
})();
