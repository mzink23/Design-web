import { media, projects } from './projects';

export function AboutPage() {
  return `<section class="inner-head shell"><p class="meta">Fieldwork studio</p>
    <h1 class="inner-title" data-split>About the studio.</h1>
    <p class="lead">Fieldwork is a speculative design studio for interactive experiences and moving images.</p>
  </section>
  <section class="studio-grid section shell grid" aria-labelledby="studio-method">
    ${media(projects[2], '', true)}
    <div><h2 id="studio-method" data-split>Making the work move.</h2>
      <p>We start with a gesture, a material or a frame. Then we build it at full scale in the browser, where the timing, texture and response can be felt together.</p>
      <p>Our concept work combines art direction, motion design and creative development.</p>
      <a class="text-link meta" href="/contact" data-route>Contact Fieldwork <span aria-hidden="true">↗</span></a>
    </div>
  </section>`;
}
