import { defineConfig } from 'vite';

function redirectTwoHalvesDirectories(server) {
  // Vite's SPA fallback would otherwise serve the portfolio shell on these detail URLs.
  server.middlewares.use((request, response, next) => {
    const { pathname, search } = new URL(request.url, 'http://localhost');
    if (!/^\/twohalves(?:\/work\/[a-z0-9-]+)?\/?$/.test(pathname)) return next();
    // Vite dev serves public files by exact name. Keep the iframe's directory URL intact.
    if (pathname.endsWith('/')) {
      request.url = `${pathname}index.html${search}`;
      return next();
    }
    response.writeHead(308, { Location: `${pathname}/${search}` }).end();
  });
}

export default defineConfig({
  // GitHub Pages serves this repo from /Design-web/; the deploy workflow
  // sets BASE_PATH accordingly. Local dev/preview stay at the root.
  base: process.env.BASE_PATH || '/',
  plugins: [{
    name: 'twohalves-directories',
    configureServer: redirectTwoHalvesDirectories,
    configurePreviewServer: redirectTwoHalvesDirectories,
  }],
});
