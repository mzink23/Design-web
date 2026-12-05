import '../styles/home-nav.css';
import wordmark from './home-wordmark.svg?raw';

const brand = `<a class="home-nav-brand" href="/" data-route aria-label="Mz_Ink's Space.">${wordmark}</a>`;
const links = [
  ['/work', 'Work'],
  ['/about', 'Studio'],
  ['/contact', 'Contact'],
].map(([href, label]) => `<a class="home-nav-link" href="${href}" data-route>${label}</a>`).join('');
const cta = `<a class="home-nav-cta" href="/contact" data-route>
  <span>Join the circle</span>
  <span class="home-nav-divider" aria-hidden="true"></span>
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
    <path d="M4 12 12 4M5 4h7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
</a>`;

export const homeNavMarkup = `
  <header class="home-nav_component">
    ${brand}
    <nav class="home-nav-links" aria-label="Main navigation">${links}</nav>
    ${cta}
    <button class="home-nav-toggle" type="button" aria-controls="home-nav-drawer" aria-expanded="false" aria-label="Open menu">
      <span aria-hidden="true"></span><span aria-hidden="true"></span>
    </button>
  </header>
  <dialog id="home-nav-drawer" class="home-nav-drawer" aria-label="Main navigation">
    <div class="home-nav-drawer-bar">
      ${brand}
      <button class="home-nav-toggle home-nav-close" type="button" aria-label="Close menu" autofocus>
        <span aria-hidden="true"></span><span aria-hidden="true"></span>
      </button>
    </div>
    <nav class="home-nav-drawer-links" aria-label="Main navigation">
      ${links}
      ${cta}
    </nav>
  </dialog>`;

export function mountHomeNav(page: HTMLElement) {
  const header = page.querySelector<HTMLElement>('.home-nav_component');
  const drawer = page.querySelector<HTMLDialogElement>('#home-nav-drawer');
  if (!header || !drawer) return;

  const toggle = header.querySelector<HTMLButtonElement>('.home-nav-toggle')!;
  const mobile = matchMedia('(max-width: 991px)');
  const life = new AbortController();
  const { signal } = life;
  const updateScroll = () => header.toggleAttribute('data-scrolled', window.scrollY > 32);
  const close = () => {
    drawer.close();
    toggle.setAttribute('aria-expanded', 'false');
  };

  updateScroll();
  window.addEventListener('scroll', updateScroll, { passive: true, signal });
  toggle.addEventListener('click', () => {
    drawer.showModal();
    toggle.setAttribute('aria-expanded', 'true');
  }, { signal });
  drawer.addEventListener('click', (event) => {
    if ((event.target as Element).closest('button, a[data-route]')) close();
  }, { signal });
  drawer.addEventListener('wheel', (event) => event.stopPropagation(), { passive: true, signal });
  drawer.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded', String(drawer.open));
  }, { signal });
  mobile.addEventListener('change', () => {
    if (!mobile.matches) close();
  }, { signal });

  return () => {
    life.abort();
    if (drawer.open) close();
  };
}
