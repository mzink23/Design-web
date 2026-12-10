import { defineConfig } from 'vite';

function redirectTwoHalvesDirectories(server) {
  // Vite's SPA fallback would otherwise serve the portfolio shell on these detail URLs.
  server.middlewares.use((request, response, next) => {
    const { pathname, search } = new URL(request.url, 'http://localhost');
    if (!/^\/twohalves(?:\/work\/[a-z0-9-]+)?$/.test(pathname)) return next();
    response.writeHead(308, { Location: `${pathname}/${search}` }).end();
  });
}

export default defineConfig({
  plugins: [{
    name: 'twohalves-directories',
    configureServer: redirectTwoHalvesDirectories,
    configurePreviewServer: redirectTwoHalvesDirectories,
  }],
});
