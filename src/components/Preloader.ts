import gsap from 'gsap';

export const preloaderMarkup = `<div class="loader" role="status" aria-label="Loading Fieldwork">
  <div class="loader-inner">
    <div class="loader-top"><span class="wordmark"><img class="mark" style="width:24px;height:24px;flex:none" src="${import.meta.env.BASE_URL}ink-mark.svg" alt=""> FIELDWORK</span><span class="meta" data-load-percent>0%</span></div>
    <progress value="0" max="1" aria-label="Asset progress"></progress>
  </div>
</div>`;

export class Preloader {
  private readonly bar: HTMLProgressElement;
  private readonly label: HTMLElement;

  constructor(private readonly element: HTMLElement) {
    this.bar = element.querySelector('progress')!;
    this.label = element.querySelector('[data-load-percent]')!;
  }

  showProgress(done: number, total: number) {
    this.bar.max = total;
    this.bar.value = done;
    this.label.textContent = Math.round(done / total * 100) + '%';
  }

  dismiss(reduced: boolean) {
    if (reduced) this.element.remove();
    else gsap.to(this.element, { opacity: 0, duration: 0.45, ease: 'power2.out', onComplete: () => this.element.remove() });
  }
}
