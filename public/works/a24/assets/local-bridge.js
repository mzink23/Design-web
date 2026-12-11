(() => {
  'use strict';
  const base = new URL('../', document.currentScript.src);
  const config = window.A24_LOCAL_CONFIG || {};
  const catalog = window.A24_LOCAL_CATALOG || [];
  const byId = new Map(catalog.map(work => [work.id, work]));
  const local = file => new URL(file, base);
  const initial = new URL(location.href);
  if (initial.pathname === base.pathname) history.replaceState(history.state, '', local('index.html').pathname + initial.search + initial.hash);
  const embeddedFrom = initial.searchParams.get('from');
  const preserveContext = (link, value) => {
    const url = new URL(value, base);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
    if (embeddedFrom) url.searchParams.set('from', embeddedFrom);
    link.setAttribute('href', './' + url.pathname.slice(base.pathname.length) + url.search + url.hash);
  };

  // The unchanged Vite helper still emits root-relative module preload URLs.
  const append = document.head.appendChild.bind(document.head);
  document.head.appendChild = function (node) {
    if (node instanceof HTMLLinkElement && /^(?:modulepreload|preload|stylesheet)$/.test(node.rel)) {
      const url = new URL(node.href, location.href);
      if (url.origin === base.origin && url.pathname.startsWith('/_astro/')) {
        node.href = local(url.pathname.slice(1) + url.search).href;
        if (node.rel !== 'stylesheet' && [...document.head.querySelectorAll('link')].some(link => link.href === node.href)) return node;
      }
    }
    return append(node);
  };

  // Keep the original player lifecycle and render a local placeholder inside its existing iframe.
  const iframeSrc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src');
  Object.defineProperty(HTMLIFrameElement.prototype, 'src', {
    ...iframeSrc,
    set(value) {
      if (this.id.startsWith('trailer-lightbox-frame-') && /^https:\/\/www\.youtube-nocookie\.com\/embed\//.test(value)) {
        iframeSrc.set.call(this, local('assets/trailer-placeholder.html').href);
      } else iframeSrc.set.call(this, value);
    },
  });
  const states = { PLAYING: 1, PAUSED: 2, ENDED: 0, BUFFERING: 3 };
  class PlaceholderPlayer {
    constructor(frame, { events }) {
      this.frame = frame;
      this.events = events;
      this.state = states.PAUSED;
      this.muted = true;
      this.volume = 0;
      queueMicrotask(() => { if (!this.destroyed) events.onReady?.({ target: this }); });
    }
    playVideo() { this.setState(states.PLAYING); }
    pauseVideo() { this.setState(states.PAUSED); }
    getPlayerState() { return this.state; }
    getDuration() { return 0; }
    getCurrentTime() { return 0; }
    getVideoLoadedFraction() { return 0; }
    getVolume() { return this.volume; }
    isMuted() { return this.muted; }
    getIframe() { return this.frame; }
    seekTo() {}
    mute() { this.muted = true; }
    unMute() { this.muted = false; }
    setVolume(value) { this.volume = value; }
    destroy() { this.destroyed = true; }
    setState(state) {
      if (this.destroyed) return;
      this.state = state;
      this.events.onStateChange?.({ target: this, data: state });
    }
  }
  window.YT = { Player: PlaceholderPlayer, PlayerState: states };
  document.documentElement.setAttribute('data-a24-placeholder', '');

  function detail(container, url) {
    if (!container?.matches('[data-barba-namespace="production"]')) return;
    const work = byId.get(url.searchParams.get('work')) || catalog[0];
    if (!work) return;
    document.title = 'A24 — ' + work.title;
    if (container.dataset.localWork === work.id) return;
    const headline = container.querySelector('[data-production-hero] h1');
    if (headline) {
      headline.textContent = work.title;
      headline.setAttribute('data-balance-source', work.title);
      headline.setAttribute('aria-label', work.title);
    }
    const credits = container.querySelectorAll('[data-local-year]');
    credits.forEach(node => { node.textContent = work.year; });
    const formatLabel = container.querySelector('[data-local-format-label]');
    const formatValue = container.querySelector('[data-local-format-value]');
    if (formatLabel) formatLabel.textContent = work.type === 'television' ? 'EPISODES' : 'RUNTIME';
    if (formatValue) formatValue.textContent = work.type === 'television' ? '6' : '90 min';
    const quote = container.querySelector('[data-trailer-quote-text]');
    if (quote) {
      quote.textContent = work.quote;
      quote.setAttribute('data-trailer-quote-source', work.quote);
    }
    const art = container.querySelector('[data-local-trailer-poster]');
    if (art) {
      art.src = local(work.art).href;
      art.alt = work.title;
    }
    // The original scroll-next resolver identifies the current record by pathname.
    for (const row of container.querySelectorAll('[data-scroll-next-item]')) {
      const slug = row.querySelector('[data-scroll-next-field="slug"]');
      if (slug) slug.textContent = row.dataset.localWork === work.id ? 'production.html' : row.dataset.localWork;
    }
    container.dataset.localWork = work.id;
  }
  function page(container, url) {
    if (!container) return;
    detail(container, url);
    if (container.matches('[data-barba-namespace="films"]')) document.title = 'A24 — Films';
    if (container.matches('[data-barba-namespace="television"]')) document.title = 'A24 — Television';
  }
  function beforeEntry(data) {
    const { container, url } = data.next;
    page(container, new URL(url?.href || location.href, base));
    if (embeddedFrom) container?.querySelectorAll('a[href^="./"]').forEach(anchor => preserveContext(anchor, anchor.getAttribute('href')));
  }

  Object.defineProperty(window, 'barba', {
    configurable: true,
    set(instance) {
      Object.defineProperty(window, 'barba', { configurable: true, writable: true, value: instance });
      instance.hooks.before(beforeEntry);
      instance.hooks.beforeEnter(beforeEntry);
      instance.hooks.after(beforeEntry);
    },
  });

  function mountSharingReel(count, gsap) {
    const drums = count.querySelectorAll('.preloader__drum');
    if (drums.length !== 3) return;
    const labels = ['加载', '等会', '别急', '快了', '完成'];
    const symbols = '!@#%&*+=?<>~^ABCXYZ';
    const fillerRows = 3;
    const rowsPerBeat = fillerRows + 1;
    const mask = document.createElement('span');
    const shell = document.createElement('span');
    const reel = document.createElement('span');
    mask.className = 'preloader__local-mask';
    shell.className = 'preloader__shell';
    reel.className = 'preloader__local-reel';

    const addRow = (text, lang) => {
      const row = document.createElement('span');
      row.className = 'preloader__local-row';
      row.textContent = text;
      if (lang) row.lang = lang;
      reel.appendChild(row);
    };
    labels.forEach((label, index) => {
      if (index) {
        for (let row = 0; row < fillerRows; row++) {
          const first = Math.floor(Math.random() * symbols.length);
          const second = Math.floor(Math.random() * symbols.length);
          addRow(symbols[first] + symbols[second]);
        }
      }
      addRow(label, 'zh-CN');
    });
    shell.appendChild(reel);
    mask.appendChild(shell);
    count.appendChild(mask);
    count.dataset.localLabels = '';

    const exitShell = drums[1].parentElement;
    const clockDrum = drums[2];
    let roll;
    let beat = -1;
    let ease;
    function sync() {
      if (!count.isConnected) {
        gsap.ticker.remove(sync);
        return;
      }
      // This drum rolls on all five native beats. Read its tweens without changing their timing.
      const next = gsap.getTweensOf(clockDrum).find(tween => tween.duration() && 'yPercent' in tween.vars);
      if (next && next !== roll && beat < labels.length - 1) {
        roll = next;
        beat++;
        ease = gsap.parseEase(roll.vars.ease);
      }
      if (roll) {
        // Settle a little before the numeric roll to give each word a readable pause.
        const progress = ease(Math.min(1, roll.progress() / (beat ? .72 : 1)));
        const distance = beat ? rowsPerBeat : 1;
        const offset = -beat * rowsPerBeat + (1 - progress) * distance;
        reel.style.transform = `translateY(${offset}em)`;
      }
      shell.style.transform = exitShell.style.transform;
    }
    gsap.ticker.add(sync);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;
    const isSharing = initial.searchParams.get('loading') === 'sharing';
    const navList = isSharing && document.querySelector('.nav-center__list');
    if (navList) {
      const translateStatus = () => {
        const label = navList.querySelector('.nav-loading .nav-link__label');
        if (label?.textContent === 'Projecting') {
          label.textContent = '稍安勿躁';
          label.lang = 'zh-CN';
        } else if (label?.lang === 'zh-CN' && label.textContent !== '稍安勿躁') {
          label.removeAttribute('lang');
        }
      };
      new MutationObserver(translateStatus).observe(navList, { childList: true, subtree: true });
      translateStatus();
    }
    if (isSharing && root.hasAttribute('data-preload')) {
      const attachReel = () => {
        const count = document.querySelector('[data-preloader] .preloader__count');
        if (count && window.gsap) mountSharingReel(count, window.gsap);
        if (count || !root.hasAttribute('data-preload')) observer.disconnect();
      };
      const observer = new MutationObserver(attachReel);
      observer.observe(document.body, { childList: true });
      observer.observe(root, { attributeFilter: ['data-preload'] });
      attachReel();
    }
    const leftLabel = root.dataset.preloaderLeftLabel;
    if (leftLabel && root.hasAttribute('data-preload')) {
      // The engine inserts this label once the preloader's disc scene is ready.
      const translateLabel = () => {
        const label = document.querySelector('[data-preloader] .preloader__side--left .preloader__side-inner');
        if (label) {
          label.textContent = leftLabel;
          label.lang = 'zh-CN';
        }
        if (label || !root.hasAttribute('data-preload')) observer.disconnect();
      };
      const observer = new MutationObserver(translateLabel);
      observer.observe(root, { childList: true, subtree: true, attributeFilter: ['data-preload'] });
      translateLabel();
    }
    // The module may already have mounted; the inline body callback handles its first render.
    if (embeddedFrom) document.querySelectorAll('a[href^="./"]').forEach(anchor => preserveContext(anchor, anchor.getAttribute('href')));
    if (config.backToSiteUrl && (config.backWhen === 'always' || config.backWhen && embeddedFrom === config.backWhen)) {
      const anchor = document.createElement('a');
      anchor.className = 'a24-back-link';
      anchor.textContent = '返回主站 ↗';
      anchor.href = new URL(config.backToSiteUrl, base).href;
      anchor.target = '_top';
      anchor.dataset.barbaPrevent = 'all';
      document.body.appendChild(anchor);
    }
  });
  window.a24LocalPage = () => page(document.querySelector('[data-barba="container"]'), new URL(location.href));

  window.addEventListener('pagehide', () => {
    window.siteScrollLock?.reset?.();
    document.documentElement.style.removeProperty('overflow');
    document.body?.style.removeProperty('overflow');
  });
})();
