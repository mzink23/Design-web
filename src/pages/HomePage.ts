import flowerReadingMarkup from '../components/flower-reading.html?raw';

export function HomePage() {
  return `<section class="hands-home" aria-labelledby="hero-title">
    <canvas class="hands-canvas" aria-hidden="true"></canvas>
    <nav class="hands-nav" aria-label="Main navigation">
      <a class="hands-brand" href="/" data-route aria-label="Fieldwork home"><span aria-hidden="true">✳</span> FIELDWORK</a>
      <div class="hands-nav-links">
        <a class="hands-nav-link" href="/work" data-route>Work</a>
        <a class="hands-nav-link" href="/about" data-route>Studio</a>
        <a class="hands-pill" href="/contact" data-route>Contact</a>
      </div>
      <div class="hands-cta"><a class="hands-pill" href="/contact" data-route>Join the circle</a></div>
    </nav>
    <div class="hands-copy">
      <h1 id="hero-title" lang="zh-CN"><span>欢迎来到</span> <span>我的设计空间</span></h1>
    </div>
    <ul class="hands-logos" aria-label="Illustrative partner logos">
      <li><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15c0-7 5-12 14-12-1 9-6 14-13 13l-1 2-2-1z"/></svg>Lumenix</li>
      <li><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="M10 1l8 4.5v9L10 19l-8-4.5v-9zM10 6l-4 2.3v4.4L10 15l4-2.3V8.3z"/></svg>Velora</li>
      <li><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M1 5q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0zm0 7q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0z"/></svg>Nimbus</li>
      <li><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="M10 1a9 9 0 110 18 9 9 0 010-18zm0 3a6 6 0 100 12 6 6 0 000-12zm0 3a3 3 0 110 6 3 3 0 010-6z"/></svg>Quanta</li>
      <li><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M1 17L7 6l3 5 3-7 6 13z"/></svg>Solstice</li>
      <li><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l9 4-9 4-9-4zm-9 8l9 4 9-4v3l-9 4-9-4zm0 5l9 4 9-4v2l-9 4-9-4z"/></svg>Parallax</li>
    </ul>
  </section>
  ${flowerReadingMarkup}`;
}
