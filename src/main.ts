import './styles/tokens.css';
import './styles/reset.css';
import './styles/layout.css';
import { preload } from './core/AssetLoader';
import { StudioAudio } from './core/Audio';
import { Router } from './core/Router';
import { SmoothScroll } from './core/SmoothScroll';
import { Ticker } from './core/Ticker';
import { Cursor } from './components/Cursor';
import { headerMarkup, setupHeader } from './components/Header';
import { Preloader, preloaderMarkup } from './components/Preloader';
import { revealText } from './components/SplitText';
import { AboutPage } from './pages/AboutPage';
import { CaseStudyPage } from './pages/CaseStudyPage';
import { ContactPage, mountContact } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { mountWorkTrack, WorkPage } from './pages/WorkPage';
import { projects } from './pages/projects';
import type { Stage } from './webgl/Stage';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `<a href="#main" class="skip">Skip to content</a>
  ${headerMarkup}
  <div id="gl-stage" aria-hidden="true" hidden></div>
  <main id="main" tabindex="-1"></main>
  <footer class="site-footer shell">
    <a class="wordmark" href="/" data-route><span class="mark" aria-hidden="true">✳</span> FIELDWORK</a>
    <span class="meta muted">Independent digital studio</span>
    <a class="text-link meta" href="/contact" data-route>Contact <span aria-hidden="true">↗</span></a>
  </footer>
  <div class="cursor" aria-hidden="true"><span class="cursor-ring meta"></span></div>
  <div class="curtain" aria-hidden="true"></div>
  ${preloaderMarkup}`;

const page = app.querySelector<HTMLElement>('#main')!;
const canvasRoot = app.querySelector<HTMLElement>('#gl-stage')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scroll = new SmoothScroll(reduced);
const cursor = new Cursor(app.querySelector('.cursor')!);
const audio = new StudioAudio();
const updateHeader = setupHeader(app, audio);
const loader = new Preloader(app.querySelector('.loader')!);
let stage: Stage | undefined;
let pendingStage: Promise<void> | undefined;
let cleanPage = () => {};

function readyStage() {
  if (reduced.matches || pendingStage) return;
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
  '/work': { title: 'Work', template: WorkPage },
  '/about': { title: 'Studio', template: AboutPage },
  '/contact': { title: 'Contact', template: ContactPage },
};
for (const project of projects) {
  pages[`/work/${project.slug}`] = { title: project.name, template: () => CaseStudyPage(project) };
}

new Router(app.querySelector('.curtain')!, reduced, (path, y, focus) => {
  const normalized = path.replace(/\/+$/, '') || '/';
  const view = Object.hasOwn(pages, normalized) ? pages[normalized] : {
    title: 'Page unavailable',
    template: () => `<section class="inner-head shell"><h1 class="inner-title">Page unavailable.</h1>
      <p class="lead"><a class="text-link" data-route href="/work">Browse the work ↗</a></p></section>`,
  };
  cleanPage();
  page.innerHTML = view.template();
  document.title = `${view.title} — FIELDWORK`;
  updateHeader(normalized);
  window.scrollTo(0, y);
  scroll.reset();
  if (focus) {
    page.focus({ preventScroll: true });
    audio.tap();
  }
  stage?.attach(page);
  const stopReveal = revealText(page, reduced);
  const stopTrack = mountWorkTrack(page, reduced);
  mountContact(page);
  page.querySelector('[data-scroll-work]')?.addEventListener('click', () => {
    const work = page.querySelector<HTMLElement>('#selected-work')!;
    const header = app.querySelector('header')!.getBoundingClientRect().height;
    work.focus({ preventScroll: true });
    scroll.to(work.getBoundingClientRect().top + window.scrollY - header);
    audio.tap(455);
  });
  cleanPage = () => {
    stopReveal();
    stopTrack();
  };
});

new Ticker((dt, time) => {
  scroll.update(dt);
  cursor.update(dt);
  if (!reduced.matches) stage?.update(dt, time, scroll.velocity, cursor.pointer);
});
reduced.addEventListener('change', () => {
  if (reduced.matches) stage?.disable();
  else readyStage();
});
readyStage();
void preload(Array.from(page.querySelectorAll('img[data-preload]')), (done, total) => {
  loader.showProgress(done, total);
}).then(() => loader.dismiss(reduced.matches));
