import '../styles/contact.css';

const wechat = { id: 'mzink233', qrUrl: `${import.meta.env.BASE_URL}wechat-contact.png` };
// Frame the 600px code with a four-module quiet zone on the original 912px card.
const qr = `<svg class="collab-code" viewBox="90 356 732 732" aria-hidden="true">
  <image href="${wechat.qrUrl}" width="912" height="1354" filter="url(#wechat-ink)"/>
</svg>`;

const arrow = `<svg class="collab-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 20 20 4M5 4h15v15"/></svg>`;

const channels = [
  {
    name: '哔哩哔哩', note: 'Bilibili · UID 205288756',
    url: 'https://space.bilibili.com/205288756?spm_id_from=333.1007.0.0',
    icon: '<rect x="2" y="6" width="20" height="16" rx="4"/><path d="M6 2l4 4m8-4-4 4M8 12v3m8-3v3"/>',
  },
  {
    name: '抖音', note: 'Douyin · 48453530623',
    url: 'https://www.douyin.com/user/MS4wLjABAAAAGUAj_OwHjc55follNAI4tHtTCVqqdDJfSViGJaf39k4?from_tab_name=main',
    icon: '<path fill="currentColor" stroke="none" d="M13 2h4a5 5 0 0 0 5 5v4a9 9 0 0 1-5-1.5V16a7 7 0 1 1-8-7v4a3 3 0 1 0 4 3Z"/>',
  },
];

const rosette = Array.from({ length: 36 }, (_, i) =>
  `<ellipse cx="70" cy="70" rx="28" ry="65" transform="rotate(${i * 5} 70 70)"/>`
).join('');

export function ContactPage() {
  return `<section class="collab" lang="zh-CN">
    <div>
      <svg class="collab-mark" viewBox="0 0 140 140" fill="none" stroke="currentColor" stroke-width=".8" aria-hidden="true">${rosette}</svg>
      <h1>与我合作！</h1>
      <p>能找到志同道合的伙伴，对我来说是莫大的幸运。创意合作请在抖音、哔哩哔哩联系，商务合作请加微信，务必备注来意。</p>
    </div>
    <div class="collab-list">
      ${channels.map(({name, note, url, icon}) => `
        <a href="${url}" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true">${icon}</svg>
          <span>${name}<small>${note}</small></span>
          ${arrow}
        </a>`).join('')}
      <div>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M2 18l1-4C-3 6 8-2 16 4Q18 5 19 8Q9 6 8 17L6 16Z"/>
          <path d="M22 22l-4-1C8 23 6 10 16 10C23 10 25 16 21 19Z"/>
          <g fill="var(--light-paper)"><circle cx="7" cy="8" r="1"/><circle cx="13" cy="8" r="1"/><circle cx="14" cy="14" r=".9"/><circle cx="19" cy="14" r=".9"/></g>
        </svg>
        <span>微信<small>Wechat · ${wechat.id}</small></span>
        <button class="collab-qr" type="button" popovertarget="wechat-large" aria-label="放大微信二维码">${arrow}</button>
      </div>
    </div>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <filter id="wechat-ink" color-interpolation-filters="sRGB">
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 1 0"/>
      </filter>
    </svg>
    <div id="wechat-large" popover>
      <button type="button" popovertarget="wechat-large" popovertargetaction="hide" aria-label="关闭微信二维码">${qr}</button>
    </div>
  </section>`;
}
