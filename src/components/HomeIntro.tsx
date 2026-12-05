import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { animate } from 'motion/react';
import ThoughtLine from './ThoughtLine';
import './HomeIntro.css';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
const SCRAMBLE = '·:+=*#%/\\<>!?01';
const label = '正在构思网页…';
const doneLabel = '构思完成！';
const settleDuration = 320;
const completionHold = 1000;

type LoadStep = { label: string; ready: Promise<unknown> };

type ExitGlyph = {
  el: HTMLElement;
  text: string;
  x: number;
  opacity: number;
  icon: boolean;
};

function captureLine(layer: HTMLElement, thought: HTMLElement) {
  const bounds = layer.getBoundingClientRect();
  const glyphs: ExitGlyph[] = [];
  const range = document.createRange();
  const fragment = document.createDocumentFragment();

  function add(original: HTMLElement, rect: DOMRect, text: string, icon?: Node) {
    const el = document.createElement('span');
    const css = getComputedStyle(original);
    const opacity = Number(css.opacity);
    const x = rect.left - bounds.left + rect.width / 2;
    el.className = 'home-intro__glyph';
    el.style.left = `${x}px`;
    el.style.top = `${rect.top - bounds.top + rect.height / 2}px`;
    el.style.font = css.font;
    el.style.fontVariantNumeric = css.fontVariantNumeric;
    el.style.color = css.color;
    el.style.opacity = String(opacity);
    if (icon) el.append(icon);
    else el.textContent = text;
    glyphs.push({ el, text, x, opacity, icon: Boolean(icon) });
    fragment.append(el);
  }

  const icon = thought.querySelector<HTMLElement>('.thought-line__glyph');
  if (icon?.firstChild) add(icon, icon.getBoundingClientRect(), '', icon.firstChild.cloneNode(true));
  const active = thought.querySelector<HTMLElement>('.thought-line__text[data-active]');
  const sources = [active?.querySelector<HTMLElement>('.thought-line__breath') ?? active,
    thought.querySelector<HTMLElement>('.thought-line__timer')];
  for (const original of sources) {
    if (!original) continue;
    const node = original.firstChild;
    if (!(node instanceof Text)) continue;
    for (let index = 0; index < node.length; index++) {
      if (/\s/.test(node.data[index])) continue;
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      add(original, range.getBoundingClientRect(), node.data[index]);
    }
  }
  layer.append(fragment);
  return glyphs;
}

function HomeIntro({ steps, done }: { steps: readonly LoadStep[]; done: () => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const thought = useRef<HTMLDivElement>(null);
  const scramble = useRef<HTMLDivElement>(null);
  const divider = useRef<HTMLDivElement>(null);
  const [showThought, setShowThought] = useState(true);
  const [stepCount, setStepCount] = useState(1);
  const [elapsed, setElapsed] = useState<number>();

  useEffect(() => {
    const scene = frame.current;
    const original = thought.current;
    const letters = scramble.current;
    const line = divider.current;
    if (!scene || !original || !letters || !line) return;
    const panels = Array.from(scene.querySelectorAll<HTMLElement>('.home-intro__panel'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const startReduced = reduced.matches;
    const animations: Array<{ stop: () => void }> = [];
    let disposed = false;
    let timer = 0;
    let deadline = 0;

    const finishForReducedMotion = () => { if (reduced.matches) done(); };
    reduced.addEventListener('change', finishForReducedMotion);

    const wait = (ms: number) => new Promise<void>(resolve => { timer = window.setTimeout(resolve, ms); });

    async function present(scene: HTMLDivElement, original: HTMLDivElement, letters: HTMLDivElement, line: HTMLDivElement) {
      const readinessDeadline = new Promise<false>(resolve => { deadline = window.setTimeout(() => resolve(false), 5200); });
      for (const [index, step] of steps.entries()) {
        setStepCount(index + 1);
        // Cached milestones still get a readable beat. An outstanding milestone holds the current row.
        const [available] = await Promise.all([
          Promise.race([step.ready.then(() => true, () => false), readinessDeadline]),
          wait(startReduced ? 140 : 220),
        ]);
        if (disposed) return;
        if (!available) break;
      }
      window.clearTimeout(deadline);

      scene.dataset.phase = 'settled';
      flushSync(() => setElapsed(performance.now() / 1000));
      await wait(completionHold + (startReduced ? 0 : settleDuration));
      if (disposed) return;

      if (startReduced) {
        scene.dataset.phase = 'reduced';
        const fade = animate(scene, { opacity: 0 }, { duration: .16, ease: EASE_OUT });
        animations.push(fade);
        await fade;
        if (!disposed) done();
        return;
      }

      const chars = captureLine(letters, original);
      const center = letters.clientWidth / 2;
      const reach = Math.max(1, ...chars.map(char => Math.abs(char.x - center)));
      scene.dataset.phase = 'scramble';
      setShowThought(false);
      const retreat = animate(0, 1, {
        duration: .84,
        ease: 'linear',
        onUpdate(time) {
          for (const [index, char] of chars.entries()) {
            const delay = .52 * (1 - Math.abs(char.x - center) / reach);
            const progress = Math.max(0, (time - delay) / (1 - delay));
            const gather = progress * progress * (3 - 2 * progress);
            const opacity = char.opacity * (1 - Math.max(0, (progress - .34) / .66));
            if (!char.icon) {
              const beat = Math.floor((time - delay) * 23);
              const next = progress > .025 ? SCRAMBLE[(index * 5 + beat * 3) % SCRAMBLE.length] : char.text;
              if (char.el.textContent !== next) char.el.textContent = next;
            }
            char.el.style.translate = `${(center - char.x) * gather}px 0`;
            char.el.style.opacity = String(opacity);
          }
        },
      });
      animations.push(retreat);
      await retreat;
      if (disposed) return;
      letters.replaceChildren();

      scene.dataset.phase = 'panels';
      const split = animate(line, { opacity: [0, .85] }, { duration: .2, ease: EASE_OUT });
      const shrink = panels.map((panel, index) => animate(panel, {
        transform: ['translateX(0) scale(1)', `translateX(${index === 0 ? -12 : 12}px) scale(.045, .026)`],
        opacity: [1, 1, 0],
      }, { duration: .78, ease: EASE_IN_OUT, opacity: { times: [0, .82, 1] } }));
      animations.push(split, ...shrink);
      await Promise.all([split, ...shrink]);
      if (disposed) return;

      scene.dataset.phase = 'divider';
      const out = animate(line, { transform: ['translateY(0)', 'translateY(-105%)'] }, { duration: .44, ease: EASE_IN_OUT });
      animations.push(out);
      await out;
      if (!disposed) done();
    }

    void present(scene, original, letters, line).catch(() => { if (!disposed) done(); });
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
      reduced.removeEventListener('change', finishForReducedMotion);
      animations.forEach(animation => animation.stop());
    };
  }, [steps, done]);

  return (
    <div className="home-intro" data-phase="loading" ref={frame}>
      <div className="home-intro__panel home-intro__panel--left" aria-hidden="true" />
      <div className="home-intro__panel home-intro__panel--right" aria-hidden="true" />
      <div className="home-intro__thought" ref={thought}>
        {showThought && (
          <ThoughtLine
            label={label}
            doneLabel={doneLabel}
            steps={steps.slice(0, stepCount).map(step => step.label)}
            collapsible={false}
            shimmer={false}
            working={elapsed === undefined}
            elapsed={elapsed}
            timerStart={0}
            settleDuration={settleDuration}
            fontSize={16}
          />
        )}
      </div>
      <div className="home-intro__scramble" ref={scramble} aria-hidden="true" />
      <div className="home-intro__divider" ref={divider} aria-hidden="true" />
    </div>
  );
}

export function mountHomeIntro(host: HTMLElement, steps: readonly LoadStep[]) {
  const root = createRoot(host);
  const done = () => host.dispatchEvent(new Event('home-intro:done'));
  host.addEventListener('home-intro:done', () => queueMicrotask(() => root.unmount()), { once: true });
  root.render(<HomeIntro steps={steps} done={done} />);
}
