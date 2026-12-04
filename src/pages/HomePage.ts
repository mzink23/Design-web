import { projectCard, projects } from './projects';

export function HomePage() {
  return `<section class="hero shell" aria-labelledby="hero-title">
    <div class="hero-visual" aria-hidden="true"><img src="/assets/field.webp" alt="" width="1060" height="860" decoding="async" data-preload></div>
    <div class="hero-content">
      <div class="meta">Independent digital studio</div>
      <h1 id="hero-title" class="hero-title" data-split>Digital work<br> <span class="accent">with a pulse.</span></h1>
      <p>Art direction, creative code and interactive experiences.</p>
    </div>
    <div class="hero-bottom">
      <button class="meta" type="button" data-scroll-work><span class="round-arrow" aria-hidden="true">↓</span> Explore selected work</button>
      <span class="meta muted">Interaction · Motion · Image</span>
    </div>
  </section>
  <section class="section shell" id="selected-work" aria-labelledby="selected-title" tabindex="-1">
    <div class="section-head">
      <div><p class="meta">Portfolio</p><h2 class="display" id="selected-title" data-split>Selected work</h2></div>
      <a class="text-link meta" data-route href="/work">All projects <span aria-hidden="true">↗</span></a>
    </div>
    <div class="work-grid">${projects.slice(0, 2).map(projectCard).join('')}</div>
  </section>
  <section class="home-note section shell grid" aria-label="About Fieldwork">
    <p class="meta">The studio</p>
    <div><p>We build places to explore, from images that react to worlds that unfold.</p>
      <a class="text-link meta" data-route href="/about">Meet Fieldwork <span aria-hidden="true">↗</span></a>
    </div>
  </section>`;
}
