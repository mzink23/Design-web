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
