import type { StudioAudio } from '../core/Audio';

export const headerMarkup = `<header class="site-header shell">
  <a class="wordmark" href="/" data-route aria-label="Fieldwork home"><span class="mark" aria-hidden="true">✳</span> FIELDWORK</a>
  <nav class="site-nav" id="site-nav" aria-label="Main navigation">
    <a href="/work" data-route lang="zh-CN">关于我</a><a href="/stories" data-route lang="zh-CN">一些故事</a><a href="/sharing" data-route lang="zh-CN">我的分享</a><a href="/expectations" data-route lang="zh-CN">我的作品</a><a href="/about" data-route lang="zh-CN">饮冰室</a><a href="/contact" data-route>Contact</a>
  </nav>
  <button class="sound meta" type="button" aria-pressed="false" aria-label="Interface sound" data-sound>
    <span class="sound-wave" aria-hidden="true"><i></i><i></i><i></i></span><span data-sound-label>Sound off</span>
  </button>
  <button class="menu-toggle meta" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
</header>`;

export function setupHeader(root: HTMLElement, audio: StudioAudio) {
  const button = root.querySelector<HTMLButtonElement>('.menu-toggle')!;
  const nav = root.querySelector<HTMLElement>('.site-nav')!;
  const sound = root.querySelector<HTMLButtonElement>('[data-sound]')!;
  const soundLabel = sound.querySelector<HTMLElement>('[data-sound-label]')!;
  const setMenu = (open: boolean) => {
    button.setAttribute('aria-expanded', String(open));
    nav.dataset.open = String(open);
    button.textContent = open ? 'Close' : 'Menu';
  };
  button.addEventListener('click', () => setMenu(nav.dataset.open !== 'true'));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || nav.dataset.open !== 'true') return;
    setMenu(false);
    button.focus();
  });
  sound.addEventListener('click', async () => {
    sound.disabled = true;
    await audio.toggle();
    sound.setAttribute('aria-pressed', String(audio.active));
    soundLabel.textContent = audio.active ? 'Sound on' : 'Sound off';
    sound.disabled = false;
  });
  return (path: string) => {
    setMenu(false);
    for (const link of nav.querySelectorAll<HTMLAnchorElement>('a')) {
      const active = path === link.pathname || (link.pathname === '/expectations' && path.startsWith('/work/'));
      if (active) link.setAttribute('aria-current', path === link.pathname ? 'page' : 'true');
      else link.removeAttribute('aria-current');
    }
  };
}
