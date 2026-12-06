import gsap from 'gsap';

export function revealText(root: HTMLElement, reduced: MediaQueryList, keepVisible = false) {
  if (reduced.matches) return () => {};
  const active: gsap.core.Tween[] = [];
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      active.push(gsap.to(entry.target.querySelectorAll('.split-inner'), {
        yPercent: 0, opacity: 1, duration: 0.75, stagger: 0.055, ease: 'power3.out',
      }));
    }
  }, { threshold: 0.16 });

  for (const title of root.querySelectorAll<HTMLElement>('[data-split]')) {
    if (keepVisible) {
      const { top, bottom } = title.getBoundingClientRect();
      if (bottom > 0 && top < innerHeight) continue;
    }
    title.setAttribute('aria-label', title.textContent!.replace(/\s+/g, ' ').trim());
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const word of node.data.split(/(\s+)/)) {
        if (!word.trim()) {
          fragment.append(word);
          continue;
        }
        const mask = document.createElement('span');
        const inner = document.createElement('span');
        mask.className = 'split-word';
        inner.className = 'split-inner';
        mask.setAttribute('aria-hidden', 'true');
        inner.textContent = word;
        mask.append(inner);
        fragment.append(mask);
      }
      node.replaceWith(fragment);
    }
    gsap.set(title.querySelectorAll('.split-inner'), { yPercent: 105, opacity: 0 });
    observer.observe(title);
  }

  const stop = () => {
    observer.disconnect();
    active.forEach((animation) => animation.kill());
    gsap.set(root.querySelectorAll('.split-inner'), { clearProps: 'transform,opacity' });
    reduced.removeEventListener('change', stop);
  };
  reduced.addEventListener('change', stop, { once: true });
  return stop;
}
