(() => {
  const base = new URL(document.baseURI);
  const prefix = base.pathname.replace(/\/$/, '');
  const manifest = window.__twoHalvesManifest;
  // Next reads and removes this attribute during bootstrap.
  const deploymentId = document.documentElement.dataset.dplId;
  const originalFetch = window.fetch.bind(window);

  // The original loader keys its chunk registry by the literal script src attribute.
  window.TURBOPACK_CHUNK_BASE_PATH = './assets/js/_next/';
  window.__twoHalvesBasePath = prefix;
  window.__twoHalvesLogicalPath = pathname => {
    if (!prefix) return pathname;
    if (pathname === prefix) return '/';
    return pathname.startsWith(`${prefix}/`) ? pathname.slice(prefix.length) : pathname;
  };
  window.__twoHalvesAddPrefix = pathname => {
    return prefix && (pathname === prefix || pathname.startsWith(`${prefix}/`)) ? '' : prefix;
  };
  window.__twoHalvesPrepareLinks = () => {
    if (!prefix) return;
    for (const link of document.querySelectorAll('a[href^="/"]:not([href^="//"])')) {
      const href = link.getAttribute('href');
      if (!href.startsWith(`${prefix}/`)) link.setAttribute('href', `${prefix}${href}`);
    }
  };
  window.__twoHalvesImage = (source, width, quality) => {
    const rootPath = source.replace(/^\.\/assets\/media(?=\/)/, '');
    if (!rootPath.startsWith('/') || rootPath.startsWith('//')) return source;
    const optimized = `./assets/media/optimized${rootPath}/w${width}-q${quality}.webp`;
    return manifest.imageFallbacks[optimized] ?? optimized;
  };

  window.fetch = async (input, options) => {
    const requested = new URL(input instanceof Request ? input.url : input, base);
    const headers = new Headers(options?.headers ?? (input instanceof Request ? input.headers : undefined));
    if (requested.origin !== base.origin || headers.get('rsc') !== '1') return originalFetch(input, options);

    // A static Flight cache serves full transitions. Next's segment prefetch also expects an origin server.
    if (headers.has('next-router-segment-prefetch')) return new Response(null, { status: 204 });
    const logical = window.__twoHalvesLogicalPath(requested.pathname).replace(/\/$/, '') || '/';
    const route = manifest.flightCache[logical];
    if (!route) return new Response(null, { status: 404 });

    const signal = options?.signal ?? (input instanceof Request ? input.signal : undefined);
    const cached = await originalFetch(new URL(route, base), { signal });
    if (!cached.ok) return cached;
    const response = new Response(cached.body, { headers: {
      'Content-Type': 'text/x-component;charset=utf-8',
      'X-Nextjs-Deployment-Id': deploymentId,
    } });
    Object.defineProperty(response, 'url', { value: requested.href });
    return response;
  };
})();
