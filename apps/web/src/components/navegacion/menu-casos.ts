/**
 * Closing of the case menu (MenuCasos.astro): Escape closes it and gives the focus back to its
 * summary; a click outside closes it. Opening stays native to <details>. External module (ADR-10).
 */

const menus = [...document.querySelectorAll<HTMLDetailsElement>('[data-menu-casos]')];

for (const menu of menus) {
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary')?.focus();
    e.preventDefault();
  });
}

document.addEventListener('click', (e) => {
  for (const menu of menus) if (menu.open && !menu.contains(e.target as Node)) menu.open = false;
});
