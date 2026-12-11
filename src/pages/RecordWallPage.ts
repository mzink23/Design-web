import '../styles/record-wall.css';

export function RecordWallPage() {
  return `<iframe class="record-wall-frame" src="${import.meta.env.BASE_URL}record-wall/index.html" title="饮冰室 · 唱片墙"></iframe>`;
}
