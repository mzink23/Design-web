import '../styles/home-nav.css';
import wordmark from './home-wordmark.svg?raw';

const brand = `<a class="home-nav-brand" href="/" data-route aria-label="Mz_Ink's Space.">${wordmark}</a>`;
const links = [
  ['/work', '关于我', 'zh-CN'],
  ['/stories', '一些故事', 'zh-CN'],
  ['/sharing', '我的分享', 'zh-CN'],
  ['/expectations', '我的作品', 'zh-CN'],
  ['/about', '饮冰室', 'zh-CN'],
  ['/contact', 'Contact'],
].map(([href, label, lang]) => `<a class="home-nav-link" href="${href}" data-route${lang ? ` lang="${lang}"` : ''}>${label}</a>`).join('');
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

export function setupHomeNav(root: HTMLElement) {
  const header = root.querySelector<HTMLElement>('.home-nav_component')!;
  const drawer = root.querySelector<HTMLDialogElement>('#home-nav-drawer')!;
  const toggle = header.querySelector<HTMLButtonElement>('.home-nav-toggle')!;
  const links = root.querySelectorAll<HTMLAnchorElement>('.home-nav-brand, .home-nav-link');
  const mobile = matchMedia('(max-width: 991px)');
  let darkStart: HTMLElement | null = null;
  let paperStart: HTMLElement | null = null;
  let showcaseScrollY: number | undefined;
  let showcaseListeners: AbortController | undefined;
  const updateScroll = () => {
    header.toggleAttribute('data-scrolled', (showcaseScrollY ?? window.scrollY) > 32);
    const middle = header.offsetHeight / 2;
    const entry = darkStart?.getBoundingClientRect();
    // A single tone for the whole header as it passes the interleaved section edge.
    const darkBoundary = entry && entry.top + entry.height * (darkStart?.hasAttribute('data-webgl') ? 0.36 : 0.5);
    if (darkBoundary === undefined || middle < darkBoundary) {
      root.removeAttribute('data-nav-surface');
      return;
    }

    let boundary = Infinity;
    if (paperStart) {
      const { top, bottom } = paperStart.getBoundingClientRect();
      // Match the whole bar to one surface while the scan lines are interleaved.
      boundary = !paperStart.hasAttribute('data-webgl') ? (top + bottom) / 2
        : paperStart.hasAttribute('data-nav-revealed') ? top : bottom;
    }
    root.dataset.navSurface = middle >= boundary ? 'index-paper' : 'index-dark';
  };
  const observeScan = new MutationObserver(updateScroll);
  const close = () => {
    drawer.close();
    toggle.setAttribute('aria-expanded', 'false');
  };

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  toggle.addEventListener('click', () => {
    drawer.showModal();
    toggle.setAttribute('aria-expanded', 'true');
  });
  drawer.addEventListener('click', (event) => {
    if ((event.target as Element).closest('button, a[data-route]')) close();
  });
  drawer.addEventListener('wheel', (event) => event.stopPropagation(), { passive: true });
  drawer.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded', String(drawer.open));
  });
  mobile.addEventListener('change', () => {
    if (!mobile.matches) close();
  });

  return (path: string) => {
    if (drawer.open) close();
    observeScan.disconnect();
    showcaseListeners?.abort();
    showcaseScrollY = undefined;
    const showcase = root.querySelector<HTMLIFrameElement>('.a24-showcase-frame, .expectations-frame');
    if (showcase) {
      showcaseListeners = new AbortController();
      const { signal } = showcaseListeners;
      showcase.addEventListener('load', () => {
        const document = showcase.contentDocument;
        const updateShowcaseScroll = () => {
          showcaseScrollY = document?.scrollingElement?.scrollTop;
          updateScroll();
        };
        document?.addEventListener('scroll', updateShowcaseScroll, { passive: true, signal });
        updateShowcaseScroll();
      }, { signal });
    }
    darkStart = root.querySelector('[data-nav-dark-start]');
    paperStart = root.querySelector('[data-nav-paper-start]');
    if (darkStart) observeScan.observe(darkStart, { attributeFilter: ['data-webgl'] });
    if (paperStart) {
      observeScan.observe(paperStart, { attributeFilter: ['data-webgl', 'data-nav-revealed'] });
    }
    updateScroll();
    for (const link of links) {
      if (link.pathname === path) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  };
}
