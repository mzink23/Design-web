import { MAIN_SITE_HOME_URL, SHOW_BACK_BADGE } from '../../site-adapter.config.js';

const root = new URL(document.baseURI);
const fromMain = new URL(location.href).searchParams.get('from') === 'main';

if (SHOW_BACK_BADGE || fromMain) {
  const anchor = document.createElement('a');
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./assets/css/site-adapter.css', root).href;
  anchor.className = 'th-host-back';
  anchor.href = new URL(MAIN_SITE_HOME_URL, root).href;
  anchor.target = '_top';
  anchor.textContent = '← Back to Main Site';
  document.head.append(stylesheet);
  document.body.append(anchor);
}

// Do not mutate the server-rendered content before React takes over.
function updateWorkLabels() {
  const label = '作品待展示';
  const title = document.querySelector('.cs-hero') ? label : '我的作品';
  if (document.title !== title) document.title = title;
  for (const name of document.querySelectorAll('.wk-name')) {
    for (const node of name.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.data !== label) node.data = label;
    }
  }
  const heading = document.querySelector('.cs-title');
  if (heading && heading.textContent !== label) heading.textContent = label;
  for (const link of document.querySelectorAll('.wk-link, .cs-next, .cs-back')) {
    const text = link.matches('.cs-next') ? '下一项' : link.matches('.cs-back') ? '我的作品' : label;
    link.setAttribute('aria-label', text);
    link.dataset.cursor = text;
  }
  for (const video of document.querySelectorAll('main video:not([data-unpublished])')) {
    video.dataset.unpublished = '';
    video.pause();
    video.removeAttribute('poster');
    video.querySelectorAll('source').forEach(source => source.removeAttribute('src'));
    video.load();
  }
}
function watchGallery() {
  new MutationObserver(updateWorkLabels).observe(document.body, { childList: true, subtree: true });
  updateWorkLabels();
}
if (document.documentElement.classList.contains('loading')) {
  window.addEventListener('th:loaded', watchGallery, { once: true });
} else {
  watchGallery();
}
