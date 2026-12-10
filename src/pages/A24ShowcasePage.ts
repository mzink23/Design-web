import '../styles/a24-showcase.css';

export function A24ShowcasePage() {
  return `<iframe class="a24-showcase-frame" src="${import.meta.env.BASE_URL}works/a24/index.html?loading=sharing" title="A24 电影与剧集互动展厅"></iframe>`;
}
