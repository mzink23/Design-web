import '../styles/expectations.css';

export function ExpectationsPage() {
  return `<iframe class="expectations-frame" src="${import.meta.env.BASE_URL}twohalves/" title="Two Halves 作品集" allow="fullscreen"></iframe>`;
}
