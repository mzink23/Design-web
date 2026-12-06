export const profileMark = `<svg viewBox="0 0 280 150" fill="currentColor" aria-hidden="true">
  <path d="M0 0h48L103 71 158 0h48v150h-38V53l-65 78L38 53v97H0z"/>
  <path d="M239 0h41v31h-41zm0 43h41v107h-41z"/>
</svg>`;

const art = (contents: string) => `<svg viewBox="0 0 640 430" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${contents}</svg>`;
const line = 'stroke="#afafbb" stroke-opacity=".35" fill="none"';

export const studies = [
  { title: '空间识别', type: 'IDENTITY', image: art(`
    <defs><pattern id="study-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 22V0H22" ${line}/></pattern>
    <linearGradient id="study-metal" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f7f7ff"/><stop offset=".48" stop-color="#9f9fac"/><stop offset=".56" stop-color="#474751"/><stop offset="1" stop-color="#c4c5d7"/></linearGradient></defs>
    <rect width="640" height="430" fill="#141419"/><rect x="28" y="24" width="584" height="382" fill="url(#study-grid)" opacity=".36"/>
    <ellipse cx="324" cy="223" rx="249" ry="131" transform="rotate(-16 324 223)" ${line}/>
    <g transform="translate(141 144) skewY(-13)" fill="url(#study-metal)"><path d="M0 0h55l74 72 71-72h58v143h-46V59l-83 79L46 59v84H0z"/><path d="M284 0h46v31h-46zm0 43h46v100h-46z"/></g>
    <path d="M28 62V24h38M574 406h38v-38" stroke="#d4fa61" fill="none"/><circle cx="540" cy="326" r="4" fill="#d4fa61"/> `) },
  { title: '静物三联', type: 'ART DIRECTION', image: art(`
    <defs><clipPath id="study-triptych"><path d="M30 66h179v296H30zm200 0h180v296H230zm200 0h180v296H430z"/></clipPath></defs>
    <rect width="640" height="430" fill="#ada8a2"/>
    <g stroke="#1c1b21" stroke-width="7"><rect x="29" y="65" width="181" height="298"/><rect x="229" y="65" width="182" height="298"/><rect x="429" y="65" width="181" height="298"/></g>
    <g clip-path="url(#study-triptych)">
      <image href="/assets/fault-line.webp" x="30" y="66" width="179" height="296" preserveAspectRatio="xMidYMid slice"/>
      <image href="/assets/heliostat.webp" x="230" y="66" width="180" height="296" preserveAspectRatio="xMidYMid slice"/>
      <image href="/assets/afterimage.webp" x="430" y="66" width="180" height="296" preserveAspectRatio="xMidYMid slice"/>
    </g><path d="M30 385h580" stroke="#5d5858"/>`) },
  { title: '转速研究 · S2000', type: 'INSTRUMENT UI', image: art(`
    <defs><radialGradient id="study-red"><stop stop-color="#421014"/><stop offset="1" stop-color="#0f0a0e"/></radialGradient></defs>
    <rect width="640" height="430" fill="url(#study-red)"/>
    <g transform="translate(320 260)" fill="none" stroke="#f34e58">
      <path d="M-226 0a226 226 0 0 1 452 0" stroke-width="1" opacity=".6"/>
      <path d="M-190 0a190 190 0 0 1 380 0" stroke-width="2" opacity=".6"/>
      ${Array.from({ length: 27 }, (_, i) => `<path d="M-212 0h${i % 3 === 0 ? 28 : 12}" transform="rotate(${i * 180 / 26})" stroke-width="${i % 3 === 0 ? 3 : 1}" opacity="${i > 20 ? 1 : .55}"/>`).join('')}
      <path d="M0 0 100-139" stroke-width="4"/><circle r="9" fill="#f34e58"/>
    </g><g fill="#ff7f83" text-anchor="middle" font-family="monospace"><text x="320" y="345" font-size="62">082</text><text x="320" y="375" font-size="13" letter-spacing="4">SHIFT STUDY / 1999–2009</text></g>`) },
  { title: '色散场', type: 'MOTION STUDY', image: art(`
    <defs><filter id="study-glow"><feGaussianBlur stdDeviation="27"/></filter><linearGradient id="study-spectrum"><stop stop-color="#ee5069"/><stop offset=".24" stop-color="#efb150"/><stop offset=".48" stop-color="#e9f59a"/><stop offset=".72" stop-color="#62dbc9"/><stop offset="1" stop-color="#906afa"/></linearGradient></defs>
    <rect width="640" height="430" fill="#21152d"/>
    <g fill="none" stroke="url(#study-spectrum)"><path d="M-60 299C101 95 188 422 351 212S441 88 711 115" filter="url(#study-glow)" stroke-width="124" opacity=".88"/>
    <path d="M-60 299C101 95 188 422 351 212S441 88 711 115" stroke-width="28" opacity=".8"/>
    <path d="M-60 280C101 69 188 417 351 190S441 60 711 97" stroke-width="1" opacity=".75"/></g>
    <g stroke="#f2e8ff" opacity=".5"><path d="M40 54h30m-15-15v30M568 376h30m-15-15v30" stroke-width="1"/></g>`) },
  { title: '口袋排版', type: 'TYPE SYSTEM', image: art(`
    <rect width="640" height="430" fill="#c6c9bb"/><ellipse cx="330" cy="382" rx="183" ry="24" fill="#1b221d" opacity=".19"/>
    <g transform="translate(211 35) rotate(-10 109 183)"><rect width="218" height="365" rx="28" fill="#171b18"/><rect x="7" y="7" width="204" height="351" rx="23" fill="#f1efe4"/>
    <path d="M84 17h50" stroke="#171b18" stroke-width="5" stroke-linecap="round"/><g fill="#1f211e" font-family="Arial, sans-serif">
    <text x="21" y="68" font-size="10" letter-spacing="2">FIELD NOTES / 05</text><text x="19" y="156" font-size="55" font-weight="700">Type</text><text x="19" y="207" font-size="55" font-weight="700">takes</text><text x="19" y="258" font-size="55" font-weight="700">space.</text></g>
    <path d="M22 279h174M22 303h174M22 327h87" stroke="#5d6256" stroke-width="1"/></g>`) },
  { title: '双态界面', type: 'INTERFACE SYSTEM', image: art(`
    <rect width="640" height="430" fill="#6e6e77"/><path d="M320 0v430" stroke="#a7a7b1"/>
    ${[0, 1].map(i => {
      const paper = i ? '#17191c' : '#e8e8f2';
      const ink = i ? '#e8e8f2' : '#141418';
      return `<g transform="translate(${i ? 332 : 127} ${i ? 56 : 26}) rotate(${i ? 8 : -8} 92 170)">
        <rect width="182" height="343" rx="24" fill="#101014"/><rect x="6" y="6" width="170" height="331" rx="19" fill="${paper}"/>
        <g stroke="${ink}" fill="none"><path d="M21 59h140M21 281h140M21 296h89"/><circle cx="91" cy="161" r="57"/><circle cx="91" cy="161" r="37"/><path d="M24 161h134M91 94v134"/></g>
        <circle cx="91" cy="161" r="8" fill="#d4fa61"/><text x="21" y="49" fill="${ink}" font-family="monospace" font-size="12">MODE / 0${i + 1}</text></g>`;
    }).join('')}`) },
];

export const packageArt = art(`
  <defs><pattern id="package-guides" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#8b8b94" opacity=".55"/></pattern>
  <linearGradient id="package-top" x2="0.65" y2="1"><stop stop-color="#f3f1f6"/><stop offset="1" stop-color="#bfbfc8"/></linearGradient></defs>
  <rect width="640" height="430" fill="#27272d"/><rect x="18" y="18" width="604" height="394" fill="url(#package-guides)"/>
  <ellipse cx="362" cy="346" rx="225" ry="39" fill="#141419" opacity=".65"/>
  <path d="M79 190 309 88 563 168 340 277Z" fill="url(#package-top)"/>
  <path d="M79 190 340 277v99L79 282Z" fill="#a4a4ae"/>
  <path d="M340 277 563 168v108L340 376Z" fill="#dad9e1"/>
  <path d="m79 190 261 87 223-109M340 277v99" stroke="#ededfa" fill="none"/>
  <g fill="#222229" font-family="monospace"><text x="212" y="199" font-size="45" transform="rotate(16 212 199)">08.24</text><text x="390" y="303" font-size="15" transform="skewY(-25) translate(0 181)">VISUAL SAMPLE</text></g>
  <g transform="translate(113 223) skewY(18)" fill="#313138">
  ${Array.from({ length: 23 }, (_, i) => `<rect x="${i * 5}" width="${i % 3 ? 2 : 4}" height="27"/>`).join('')}</g>
  <path d="M38 67V38h29M574 392h28v-28" stroke="#d4fa61" fill="none"/>`);
