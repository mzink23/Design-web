import { appPath } from '../core/paths';
export const projects = [
  {
    slug: 'fault-line', name: 'Fault Line', type: 'Immersive experience', year: '2026', image: 'fault-line',
    alt: 'A split basalt monolith stands on a wet black plain, a sharp yellow-green light spilling from the fracture.',
    title: 'A landscape that responds to movement.',
    introduction: 'A speculative digital experience about the forces held inside seemingly still landscapes.',
    detail: 'A line of light acts as the visitor’s guide. As it opens, the terrain changes scale, from a hairline fracture to a landscape. Slow movement brings the material into focus, while sharper gestures briefly disturb the image.',
  },
  {
    slug: 'heliostat', name: 'Heliostat', type: 'Art direction', year: '2025', image: 'heliostat',
    alt: 'A monumental rust-orange ring is tilted above desert dunes in warm, hazy backlight.',
    title: 'An instrument for following the sun.',
    introduction: 'A visual study of solar tracking, desert scale and the instruments we build to measure time.',
    detail: 'A single ring frames the passing light. The visual system draws on survey photography and architectural models, with shadow and colour doing most of the storytelling.',
  },
  {
    slug: 'afterimage', name: 'Afterimage', type: 'Generative identity', year: '2025', image: 'afterimage',
    alt: 'A close view of folded violet metal, with a narrow streak of cyan crossing the centre.',
    title: 'An identity that leaves a trace.',
    introduction: 'An experiment in turning the optical memory of a moving image into a visual identity.',
    detail: 'The system rebuilds a single surface from overlapping colour and direction. In motion the edges drift apart, then return to a sharply defined form as the interaction settles.',
  },
];

export type Project = (typeof projects)[number];

export function media(project: Project, className = '', eager = false) {
  return `<figure class="project-media ${className}" data-webgl-media>
    <img src="${import.meta.env.BASE_URL}assets/${project.image}.webp" width="1440" height="960" alt="${project.alt}"
      loading="${eager ? 'eager' : 'lazy'}" decoding="async" ${eager ? 'data-preload' : ''}>
  </figure>`;
}

export function projectCard(project: Project) {
  return `<a class="project-card" href="${appPath(`/work/${project.slug}`)}" data-route>
    ${media(project)}
    <div class="card-meta"><div><span class="meta muted card-kind">${project.type}</span><h3>${project.name}</h3></div>
      <span class="round-arrow" aria-hidden="true">↗</span>
    </div>
  </a>`;
}
