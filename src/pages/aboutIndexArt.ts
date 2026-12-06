export const monogram = (className = '') => `<svg class="${className}" viewBox="0 0 456 190" fill="none" aria-hidden="true">
  <path fill="currentColor" d="M0 174V16h35l53 69 52-69h36v158h-37V72l-51 64-51-64v102H0Zm200-158h162v31L250 140h112v34H193v-31L305 50H200V16Z"/>
  <path fill="currentColor" d="M394 108h22v22h-22zm40 0h22v22h-22zm-40 44h22v22h-22zm40 0h22v22h-22z"/>
  <path stroke="currentColor" stroke-width="2" d="M388 41h61m-8-8 8 8-8 8M388 50V32"/>
</svg>`;

const text = (x: number, y: number, content: string, size: number, fill = '#E8E8F2', mono = false) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="${mono ? 'monospace' : 'Arial, sans-serif'}">${content}</text>`;

const art = (content: string, background: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 430" aria-hidden="true" focusable="false"><rect width="640" height="430" fill="${background}"/>${content}</svg>`;

const ticks = Array.from({ length: 33 }, (_, i) => {
  const angle = (i / 32) * 278 - 224;
  return `<path d="M484 236h${i % 4 === 0 ? 19 : 9}" transform="rotate(${angle} 320 236)" stroke="${i > 23 ? '#ff5b42' : '#84818d'}" stroke-width="${i % 4 === 0 ? 3 : 1.5}"/>`;
}).join('');

const identity = art(`
  <defs><pattern id="identity-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#27282c" stroke-width=".7"/></pattern></defs>
  <rect width="640" height="430" fill="url(#identity-grid)"/>
  <path d="M48 60h544v310H48zM43 84h10m-5-5v10m539 254h10m-5-5v10" stroke="#696b70" fill="none"/>
  <g transform="translate(118 86) scale(.9)" color="#e8e8f2">${monogram().replace('<svg class=""', '<svg width="456" height="190"')}</g>
  ${text(60, 337, 'MZ / VISUAL IDENTITY', 14, '#d7fa70', true)}
  ${text(455, 337, '01—04 / 2026', 13, '#a8a8b6', true)}
`, '#161719');

const triptych = art(`
  <defs>
    <linearGradient id="print-blue" x2="1" y2="1"><stop stop-color="#cdd6f4"/><stop offset="1" stop-color="#585885"/></linearGradient>
    <linearGradient id="print-green" x2="1" y2="1"><stop stop-color="#c4d3b3"/><stop offset="1" stop-color="#789183"/></linearGradient>
    <pattern id="print-paper" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1h4M1 0v4" stroke="#2f2831" stroke-opacity=".11" stroke-width=".4"/></pattern>
  </defs>
  <path d="M0 268 640 185v245H0Z" fill="#2c2c30"/>
  <g transform="translate(42 78)">
    <path d="M8 9h170v267H8zM198 9h170v267H198zM388 9h170v267H388z" fill="#131314" opacity=".65"/>
    <path d="M0 0h170v267H0z" fill="url(#print-blue)"/><path d="M190 0h170v267H190z" fill="url(#print-green)"/><path d="M380 0h170v267H380z" fill="#eacdb6"/>
    <path d="M36 217c-58-63 66-66 49-110S80 53 138 13M28 232c-57-79 62-79 45-126S66 36 135 4M198 175l153-97-121 149 70-191-102 104 140 12-86 89M401 199l121-151-19 181m-84-4 75-171 44 180" fill="none" stroke="#262432" stroke-width="2.5"/>
    <path d="M0 0h170v267H0zM190 0h170v267H190zM380 0h170v267H380z" fill="url(#print-paper)"/>
    ${text(14, 247, '01 / DRIFT', 12, '#242336', true)}${text(204, 247, '02 / TRACE', 12, '#242336', true)}${text(394, 247, '03 / RETURN', 12, '#242336', true)}
  </g>
`, '#3c3b42');

const tachometer = art(`
  <defs><radialGradient id="dash-light"><stop stop-color="#4c1516"/><stop offset="1" stop-color="#120c13"/></radialGradient></defs>
  <rect width="640" height="430" fill="url(#dash-light)"/>
  <path d="M143 320a194 194 0 1 1 354 0" fill="none" stroke="#3d303a" stroke-width="3"/>
  <path d="M445 112a179 179 0 0 1 44 151" fill="none" stroke="#e94636" stroke-width="9"/>
  <circle cx="320" cy="236" r="153" fill="#1f151d" stroke="#62414a"/>
  ${ticks}
  ${text(320, 218, '43', 105, '#ff5940', true).replace('<text ', '<text text-anchor="middle" ')}
  ${text(320, 257, 'KM/H', 19, '#ef9a84', true).replace('<text ', '<text text-anchor="middle" ')}
  <path d="m320 287 119-112-110 122Z" fill="#ff583d"/><circle cx="320" cy="290" r="10" fill="#ee9b88"/>
  ${text(35, 379, 'HONDA S2000', 32)}${text(479, 379, '1999—2009', 18, '#ef9a84', true)}
`, '#180f12');

const spectral = art(`
  <defs>
    <linearGradient id="spectral-color"><stop stop-color="#523bf1"/><stop offset=".25" stop-color="#24a7e8"/><stop offset=".48" stop-color="#e3f17b"/><stop offset=".66" stop-color="#fa784d"/><stop offset=".84" stop-color="#da3b93"/><stop offset="1" stop-color="#4c49bd"/></linearGradient>
    <filter id="spectral-blur" x="-.5" y="-.8" width="2" height="2.6"><feGaussianBlur stdDeviation="30"/></filter>
  </defs>
  <path d="M-68 342C153 251 68 55 273 105s177 162 439-39M-10 445c174-4 155-244 348-244s159 133 358 21" fill="none" stroke="url(#spectral-color)" stroke-width="68" filter="url(#spectral-blur)"/>
  <path d="M-68 342C153 251 68 55 273 105s177 162 439-39M-10 445c174-4 155-244 348-244s159 133 358 21" fill="none" stroke="#f1d9fc" stroke-opacity=".35"/>
  <path d="M290 232l30-36 30 36m-30-36v64" stroke="#fff" stroke-width="4" fill="none"/>
  ${text(35, 391, 'VISIBLE FREQUENCIES', 16, '#e8e8f2', true)}
`, '#141224');

const phone = (theme: 'paper' | 'ink' | 'type') => {
  const dark = theme === 'ink';
  const background = dark ? '#222329' : '#ede9dd';
  const ink = dark ? '#eeedfa' : '#222329';
  const picture = dark ? '#8376da' : '#9eb5a2';
  return `<rect x="7" y="9" width="168" height="303" rx="24" fill="#0b0b0e" opacity=".3"/>
    <rect width="168" height="303" rx="24" fill="#111216"/><rect x="6" y="6" width="156" height="291" rx="19" fill="${background}"/>
    <rect x="59" y="13" width="50" height="10" rx="5" fill="#111216"/>
    ${text(20, 55, theme === 'type' ? 'TYPE STUDIES / 05' : 'FORM / INDEX', 9, ink, true)}
    ${theme === 'type' ? `${text(20, 133, 'Aa', 78, ink)}${text(20, 173, 'A study in', 18, ink)}${text(20, 195, 'quiet contrast.', 18, ink)}<path d="M20 211h128m-128 15h112m-112 14h76" stroke="${ink}" opacity=".5"/>` : `<rect x="20" y="77" width="128" height="101" fill="${picture}"/><path d="m20 155 69-66 35 56 24-26v59H20z" fill="${background}" opacity=".65"/><path d="m20 158 38-25 22 15 39-30 29 42" fill="none" stroke="${ink}" stroke-width="1.3"/>${text(20, 210, dark ? 'Night view' : 'Day view', 22, ink)}<path d="M20 224h85m-85 14h109" stroke="${ink}" opacity=".5"/>`}
    <path d="M65 284h38" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
};

const typography = art(`
  <path d="M0 316 640 262v168H0z" fill="#adb0b9"/>
  <g transform="translate(248 56) rotate(-10 84 151)">${phone('type')}</g>
  <path d="M32 50v41m-21-21h42" stroke="#585b65"/>
  ${text(31, 389, 'TYPE / IN USE', 16, '#262832', true)}
`, '#ccccd4');

const contrast = art(`<path d="M0 0h320v430H0z" fill="#dcdce3"/><path d="M320 0h320v430H320z" fill="#3b3c47"/>
  <g transform="translate(116 58) rotate(-6 84 151)">${phone('paper')}</g>
  <g transform="translate(354 70) rotate(5 84 151)">${phone('ink')}</g>
  ${text(36, 387, '01 / PAPER', 15, '#2c2c2f', true)}${text(474, 387, '02 / INK', 15, '#e8e8f2', true)}
`, '#dcdce3');

export const aboutStudies = [
  { name: '墨迹识别系统', category: 'VISUAL IDENTITY', art: identity },
  { name: '漂移、刻痕与往返', category: 'PRINT / TRIPTYCH', art: triptych },
  { name: 'Honda S2000 仪表研究', category: 'INTERFACE STUDY', art: tachometer },
  { name: '可见频率', category: 'COLOR / MOTION', art: spectral },
  { name: '安静的反差', category: 'MOBILE TYPOGRAPHY', art: typography },
  { name: '纸与墨', category: 'LIGHT / DARK UI', art: contrast },
];

export const boxIllustration = `<svg viewBox="0 0 550 390" fill="none" aria-hidden="true">
  <path d="m103 184 136-117 199 38-114 125z" fill="#eeedf0" stroke="#a2a1aa"/>
  <path d="m103 184 221 46 114-125v87L324 317l-221-46z" fill="#aeadb5" stroke="#8c8a94"/>
  <path d="M324 230v87l114-125v-87z" fill="#c9c8d0" stroke="#92909a"/>
  <g transform="matrix(1 .2 -.88 .8 244 92)" fill="#18181b" font-family="monospace">
    <text y="36" font-size="36">08.24</text><text y="55" font-size="12">MZ / PAPER OBJECT</text>
    <rect y="72" width="122" height="40"/><path d="M8 80v24m6-24v24m7-24v24m9-24v24m4-24v24m9-24v24m13-24v24m4-24v24m9-24v24m5-24v24m10-24v24m5-24v24m6-24v24m9-24v24m7-24v24" stroke="#eeedf0" stroke-width="2"/>
  </g>
</svg>`;
