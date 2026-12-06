export const email = 'hello@fieldwork.example';

export function ContactPage() {
  return `<section class="inner-head shell"><p class="meta">Contact</p>
    <h1 class="inner-title" data-split>Get in touch.</h1>
  </section>
  <section class="contact-body shell" aria-label="Email contact">
    <p class="muted">Demonstration address</p>
    <a class="mail" href="mailto:${email}">${email} <span aria-hidden="true">↗</span></a>
    <button class="copy meta" type="button" data-copy-email>Copy email</button>
    <p class="copy-status muted" role="status"></p>
  </section>`;
}

export function mountContact(root: HTMLElement) {
  const button = root.querySelector<HTMLButtonElement>('[data-copy-email]');
  const status = root.querySelector<HTMLElement>('.copy-status');
  if (!button || !status) return;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = button.dataset.copySuccess || 'Email copied.';
    } catch {
      status.textContent = button.dataset.copyError || 'Select and copy the address above.';
    }
  });
}
