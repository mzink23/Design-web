import { appPath } from '../core/paths';
import { media, projects, type Project } from './projects';

export function CaseStudyPage(project: Project) {
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  return `<section class="inner-head shell"><p class="meta">${project.type} / ${project.year}</p>
    <h1 class="inner-title" data-split>${project.name}</h1>
    <p class="lead">${project.introduction}</p>
  </section>
  <div class="shell">${media(project, 'case-hero', true)}</div>
  <section class="case-body section shell grid" aria-labelledby="case-title">
    <p class="meta">Concept study</p>
    <div><h2 class="display" id="case-title" data-split>${project.title}</h2><p>${project.detail}</p></div>
  </section>
  <a class="next-case section shell" href="${appPath(`/work/${next.slug}`)}" data-route>
    <span class="meta">Next project</span><span class="display">${next.name} <span aria-hidden="true">↗</span></span>
  </a>`;
}
