import { animate } from 'motion/react';

const columns = [25, 50, 75];
const rows = [22, 78];
const edges = ['top', 'bottom', 'left', 'right'] as const;
const openEase = [0.76, 0, 0.24, 1] as const;
const exitEase = [0.65, 0, 0.35, 1] as const;

export function HomeIntroGrid() {
  return (
    <>
      <div className="home-intro__grid" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => {
          const column = index % 4;
          const outer = column === 0 || column === 3;
          return (
            <div className="home-intro__cell" data-outer={outer ? '' : undefined} key={index}>
              <div className="home-intro__mask-box">
                {edges.map(edge => (
                  <span className={`home-intro__shutter home-intro__shutter--${edge}`} key={edge} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="home-intro__rules" aria-hidden="true">
        {columns.map(x => (
          <span className="home-intro__rule home-intro__rule--vertical" style={{ left: `${x}%` }}
            data-direction={x === 50 ? 1 : -1} data-desktop={x === 50 ? undefined : ''} key={x} />
        ))}
        {rows.map((y, i) => (
          <span className="home-intro__rule home-intro__rule--horizontal" style={{ top: `${y}%` }}
            data-direction={i === 0 ? -1 : 1} key={y} />
        ))}
        {rows.flatMap(y => [0, ...columns, 100].map(x => (
          <span className="home-intro__crosshair" style={{ left: `${x}%`, top: `${y}%` }}
            data-desktop={x === 25 || x === 75 ? '' : undefined} key={`${x}-${y}`} />
        )))}
      </div>
    </>
  );
}

export function openIntroGrid(scene: HTMLElement) {
  return [false, true].flatMap(outer => {
    const cells = outer ? '.home-intro__cell[data-outer]' : '.home-intro__cell:not([data-outer])';
    const masks = Array.from(scene.querySelectorAll<HTMLElement>(`${cells} .home-intro__shutter`));
    return (['X', 'Y'] as const).map(axis => {
      const targets = masks.filter(mask => {
        const horizontal = mask.matches('.home-intro__shutter--left, .home-intro__shutter--right');
        return axis === (horizontal ? 'X' : 'Y');
      });
      return animate(targets, { transform: [`scale${axis}(1)`, `scale${axis}(0)`] }, {
        duration: .75, delay: outer ? .09 : 0, ease: openEase,
      });
    });
  });
}

export function exitIntroGrid(scene: HTMLElement) {
  const timing = { duration: .55, ease: exitEase };
  const rules = Array.from(scene.querySelectorAll<HTMLElement>('.home-intro__rule')).map(rule => {
    const axis = rule.classList.contains('home-intro__rule--vertical') ? 'Y' : 'X';
    const end = 102 * Number(rule.dataset.direction);
    return animate(rule, { transform: [`translate${axis}(0)`, `translate${axis}(${end}%)`] }, timing);
  });
  const crosshairs = scene.querySelectorAll<HTMLElement>('.home-intro__crosshair');
  return [...rules, animate(crosshairs, { transform: ['scale(1)', 'scale(0)'], opacity: [1, 0] }, timing)];
}
