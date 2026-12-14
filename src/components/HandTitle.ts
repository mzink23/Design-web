// Full-width glyphs keep the columns aligned even as individual characters change.
const symbols = '＃％＆＊＋／＝＠Ｘ？※×井爻巛彡';
const seam = .07;

export function createHandTitle(heading: HTMLHeadingElement) {
  const [top, bottom] = heading.querySelectorAll('span');
  const first = top.textContent!;
  const second = bottom.textContent!;
  const reply = heading.dataset.poseCTitle!;
  const greeting = first + ' ' + second;
  heading.setAttribute('aria-label', greeting);
  top.setAttribute('aria-hidden', 'true');
  bottom.setAttribute('aria-hidden', 'true');

  let progress = 0;
  let beat = -1;
  let noise = '';

  function paint(p: number, measuring = false) {
    if (p === progress) return;
    progress = p;
    const answering = p >= .5;
    const amount = 2 * (answering ? 1 - p : p);
    const fold = amount * amount * (3 - 2 * amount);
    const nextBeat = Math.floor(p * 13);
    if (amount && nextBeat !== beat) {
      beat = nextBeat;
      noise = Array.from(first + second, () => symbols[Math.floor(Math.random() * symbols.length)]).join('');
    }

    // A zero threshold guarantees a substitution on the very first moving frame
    // and keeps the last glyph scrambled until the exact landing frame.
    const scramble = (text: string, thresholds: number[], offset = 0) =>
      Array.from(text, (char, i) => amount > thresholds[i] ? noise[offset + i] : char).join('');
    const line1 = answering ? scramble(reply, [.6, .39, .18, 0]) : scramble(first, [.17, 0, .42, .25]);
    const line2 = answering ? '' : scramble(second, [0, .34, .13, .47, .22, .08], first.length);
    if (top.textContent !== line1) top.textContent = line1;
    if (bottom.textContent !== line2) bottom.textContent = line2;

    heading.toggleAttribute('data-reply', answering);
    if (!measuring && !amount) heading.setAttribute('aria-label', answering ? reply : greeting);
    // The two rows meet at their shared edge. One row reopens from that same axis.
    const height = 1 - fold * (1 - seam);
    top.style.scale = !amount ? '' : `1 ${answering ? 1 - fold * (1 - 2 * seam) : height}`;
    bottom.style.scale = !p || answering ? '' : `${1 - fold * (1 - reply.length / second.length)} ${height}`;
    const gray = Math.round(154 * (1 - fold));
    top.style.color = !p || answering ? '' : `rgb(${gray} ${gray} ${gray})`;
  }

  return {
    paint,
    get progress() { return progress; },
    // Resize and font loading can happen halfway through a fold. Always measure
    // the original two rows, restoring the visible state before the browser paints.
    measure() {
      const saved = progress;
      paint(0, true);
      const range = document.createRange();
      const rects = [top, bottom].flatMap(line => {
        range.selectNodeContents(line);
        return Array.from(range.getClientRects());
      });
      paint(saved, true);
      return rects;
    },
  };
}
