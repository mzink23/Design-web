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
  </section>
  ${flowerReadingMarkup}`;
}
