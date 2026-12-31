import './styles/tokens.css';
import './styles/reset.css';
import './core/Selection';
import './styles/layout.css';
import './styles/hands-home.css';
import { preload } from './core/AssetLoader';
import { StudioAudio } from './core/Audio';
import { Router } from './core/Router';
import { appPath, stripBase } from './core/paths';
import { SmoothScroll } from './core/SmoothScroll';
import { Ticker } from './core/Ticker';
import { Cursor } from './components/Cursor';
import { mountDotHands } from './components/DotHands';
import { mountFlowerReading } from './components/FlowerReading';
import { headerMarkup, setupHeader } from './components/Header';
import { homeNavMarkup, setupHomeNav } from './components/HomeNav';
import { Preloader, preloaderMarkup } from './components/Preloader';
import { revealText } from './components/SplitText';
import { A24ShowcasePage } from './pages/A24ShowcasePage';
import { CaseStudyPage } from './pages/CaseStudyPage';
import { ContactPage } from './pages/ContactPage';
import { ExpectationsPage } from './pages/ExpectationsPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage, showProfileFallback } from './pages/ProfilePage';
import { RecordWallPage } from './pages/RecordWallPage';
import { StoriesPage } from './pages/StoriesPage';
import { projects } from './pages/projects';
import type { Stage } from './webgl/Stage';

const sharingPath = '/sharing';
const expectationsPath = '/expectations';
const recordWallPath = '/about';
const startupPath = stripBase(location.pathname).replace(/\/+$/, '');
const showStartupLoader = ![sharingPath, expectationsPath, recordWallPath].includes(startupPath);
const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `<a href="#main" class="skip">Skip to content</a>
  ${homeNavMarkup}
  ${headerMarkup}
  <div id="gl-stage" aria-hidden="true" hidden></div>
  <main id="main" tabindex="-1"></main>
  <footer class="site-footer shell">
    <a class="wordmark" href="${appPath('/')}" data-route><span class="mark" aria-hidden="true">✳</span> FIELDWORK</a>
    <span class="meta muted">Independent digital studio</span>
    <a class="text-link meta" href="${appPath('/contact')}" data-route>Contact <span aria-hidden="true">↗</span></a>
  </footer>
  <div class="cursor" aria-hidden="true"><span class="cursor-ring meta"></span></div>
  ${showStartupLoader ? preloaderMarkup : ''}`;

const page = app.querySelector<HTMLElement>('#main')!;
const canvasRoot = app.querySelector<HTMLElement>('#gl-stage')!;
const footer = app.querySelector<HTMLElement>('.site-footer')!;
const sharedHeader = app.querySelector<HTMLElement>('.home-nav_component')!;
const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scroll = new SmoothScroll(reduced);
const cursor = new Cursor(app.querySelector('.cursor')!);
const audio = new StudioAudio();
const updateHeader = setupHeader(app, audio);
const updateHomeNav = setupHomeNav(app);
const loaderElement = app.querySelector<HTMLElement>('.loader');
const loader = loaderElement ? new Preloader(loaderElement) : undefined;
let stage: Stage | undefined;
let pendingStage: Promise<void> | undefined;
let hands: ReturnType<typeof mountDotHands>;
let handsVisible = true;
let cleanPage = () => {};

function readyStage() {
  if (reduced.matches || pendingStage || !page.querySelector('[data-webgl-media]')) return;
  pendingStage = import('./webgl/Stage').then(({ Stage }) => {
    if (!reduced.matches) {
      stage = new Stage(canvasRoot);
      stage.attach(page);
    }
  }).catch(() => {
    canvasRoot.hidden = true;
  }).finally(() => {
    if (!stage && reduced.matches) pendingStage = undefined;
  });
}

const pages: Record<string, { title: string; template: () => string }> = {
  '/': { title: 'Digital studio', template: HomePage },
  '/work': { title: '关于我', template: ProfilePage },
  '/stories': { title: '一些故事', template: StoriesPage },
  [sharingPath]: { title: '我的分享', template: A24ShowcasePage },
  [expectationsPath]: { title: '期望', template: ExpectationsPage },
  [recordWallPath]: { title: '饮冰室', template: RecordWallPage },
  '/contact': { title: '与我合作！', template: ContactPage },
};
for (const project of projects) {
  pages[`/work/${project.slug}`] = { title: project.name, template: () => CaseStudyPage(project) };
}

function readPageSurface() {
  const root = document.documentElement;
  return root.hasAttribute('data-shared-nav')
    ? getComputedStyle(sharedHeader).getPropertyValue('--home-nav-paper').trim()
    : getComputedStyle(root).getPropertyValue('--ink').trim();
}

new Router(page, [canvasRoot, footer], reduced, readPageSurface, (path, y, focus, revealed) => {
  const normalized = path.replace(/\/+$/, '') || '/';
  const view = Object.hasOwn(pages, normalized) ? pages[normalized] : {
    title: 'Page unavailable',
    template: () => `<section class="inner-head shell"><h1 class="inner-title">Page unavailable.</h1>
      <p class="lead"><a class="text-link" data-route href="${appPath('/expectations')}">Browse the work ↗</a></p></section>`,
  };
  cleanPage();
  const home = normalized === '/';
  const profile = normalized === '/work';
  const stories = normalized === '/stories';
  const showcase = normalized === sharingPath;
  const expectations = normalized === expectationsPath;
  const recordWall = normalized === recordWallPath;
  const lightSubpage = profile || stories || showcase || expectations || recordWall || normalized === '/contact';
  document.documentElement.toggleAttribute('data-hands-home', home);
  document.documentElement.toggleAttribute('data-shared-nav', home || lightSubpage);
  document.documentElement.toggleAttribute('data-light-inner', lightSubpage);
  document.documentElement.toggleAttribute('data-profile', profile);
  document.documentElement.toggleAttribute('data-stories', stories);
  document.documentElement.toggleAttribute('data-a24-showcase', showcase);
  document.documentElement.toggleAttribute('data-expectations', expectations);
  document.documentElement.toggleAttribute('data-record-wall', recordWall);
  document.documentElement.toggleAttribute('data-contact', normalized === '/contact');
  theme.content = stories ? '#f8f8f6' : home || lightSubpage ? '#f7f7f5' : '#101211';
  page.innerHTML = view.template();
  document.title = `${view.title} — FIELDWORK`;
  updateHeader(normalized);
  window.scrollTo(0, y);
  scroll.reset();
  updateHomeNav(normalized);
  if (focus) {
    page.focus({ preventScroll: true });
    audio.tap();
  }
  stage?.attach(page);
  readyStage();
  const handsCanvas = page.querySelector<HTMLCanvasElement>('.hands-canvas');
  hands = handsCanvas ? mountDotHands(handsCanvas, reduced) : undefined;
  handsVisible = true;
  const handsVisibility = handsCanvas && new IntersectionObserver(([entry]) => {
    handsVisible = entry.isIntersecting;
  });
  if (handsCanvas) handsVisibility?.observe(handsCanvas);
  const flowerReading = page.querySelector<HTMLElement>('#flower-reading');
  const stopFlowers = flowerReading ? mountFlowerReading(flowerReading, reduced) : undefined;
  const stopReveal = revealText(page, reduced, focus);

  const aboutRoot = page.querySelector<HTMLElement>('.about-index');
  let stopAbout = () => {};
  if (aboutRoot) {
    void import('./components/AboutIndexEffects').then(({ mountAboutIndex }) => {
      if (aboutRoot.isConnected) stopAbout = mountAboutIndex(aboutRoot, reduced);
    }).catch(console.error);
  }
  const lanyard = page.querySelector<HTMLElement>('[data-profile-lanyard]');
  let stopLanyard: (() => void) | undefined;
  if (lanyard) {
    // Fetch code and textures during navigation, but start the drop only on the revealed page.
    const ready = revealed ?? (document.readyState === 'complete' ? undefined :
      new Promise<void>(resolve => window.addEventListener('load', () => resolve(), { once: true })));
    const fallback = () => showProfileFallback(lanyard);
    void Promise.all([import('./components/ProfileLanyard'), ready]).then(([{ mountProfileLanyard }]) => {
      if (lanyard.isConnected) stopLanyard = mountProfileLanyard(lanyard, fallback);
    }).catch(async error => {
      console.error(error);
      await ready;
      fallback();
    });
  }
  cleanPage = () => {
    handsVisibility?.disconnect();
    hands?.dispose();
    stopFlowers?.();
    stopReveal();
    stopAbout();
    stopLanyard?.();
  };
});

new Ticker((dt, time) => {
  scroll.update(dt);
  cursor.update(dt);
  if (handsVisible) hands?.update();
  if (!reduced.matches) stage?.update(dt, time, scroll.velocity, cursor.pointer);
});
reduced.addEventListener('change', () => {
  if (reduced.matches) stage?.disable();
  else readyStage();
});
const initialAssets = preload(Array.from(page.querySelectorAll('img[data-preload]')), (done, total) => {
  loader?.showProgress(done, total);
}).then(() => loader?.dismiss(reduced.matches));

const introHost = document.getElementById('home-preloader');
if (introHost) {
  const introSteps = [
    { label: '检查一下这个用户的成分', ready: Promise.resolve() },
    { label: '嗯...什么都没检测到呢', ready: document.fonts.ready },
    { label: '靠，好像来不及构思了', ready: hands?.artworkReady ?? Promise.resolve() },
    { label: '算了，就这样吧！', ready: Promise.all([initialAssets, hands?.ready]) },
  ];
  void import('./components/HomeIntro').then(({ mountHomeIntro }) => {
    if (introHost.isConnected) mountHomeIntro(introHost, introSteps);
  }).catch(() => introHost.dispatchEvent(new Event('home-intro:done')));
}
