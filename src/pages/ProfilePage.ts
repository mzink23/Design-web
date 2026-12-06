import '../styles/profile.css';
import { email } from './ContactPage';
import { packageArt, profileMark, studies } from './profileArt';

const markers = `<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" aria-hidden="true">
  <circle cx="30" cy="30" r="17"/><circle cx="30" cy="30" r="6"/>
  <path d="M0 30h23m14 0h23M30 0v23m0 14v23M7 7h8M7 7v8m46 38h-8m8 0v-8"/>
</svg>`;
const barcode = `<svg viewBox="0 0 108 112" fill="currentColor" aria-hidden="true">${Array.from({ length: 29 }, (_, i) =>
  `<rect x="${4 + i * 3.5}" y="2" width="${i % 4 === 0 ? 2.7 : i % 3 === 0 ? 1.9 : .8}" height="108"/>`,
).join('')}</svg>`;

const profileLinks = [
  ['#profile-index', 'INDEX'], ['#profile-method', 'STUDIO'], ['#profile-feed', 'VISUAL FEED'], ['#profile-contact', 'CONTACT'],
];
const platforms = [
  ['https://x.com/', 'X / TWITTER'], ['https://www.instagram.com/', 'INSTAGRAM'],
  ['https://www.linkedin.com/', 'LINKEDIN'], ['https://www.awwwards.com/', 'AWWWARDS'],
];

const workCards = studies.map(({ title, type, image }, index) => `
  <figure class="profile-card">
    <figcaption><span><small>0${index + 1} /</small> ${title}</span><small>${type}</small></figcaption>
    <div class="profile-card__image" data-profile-hover>${image}</div>
  </figure>`).join('');

export function ProfilePage() {
  return `<div class="profile" lang="zh-CN">
    <div class="profile-dark">
      <section class="profile-shell profile-hero" id="profile-index" aria-labelledby="profile-title">
        <nav class="profile-jumps profile-mono" aria-label="关于我页面导航">
          ${profileLinks.map(([href, name]) => `<a href="${href}" data-profile-scramble><span aria-hidden="true">+</span> <span>${name}</span></a>`).join('')}
        </nav>
        <div class="profile-hero__grid profile-grid">
          <div class="profile-hero__copy">
            <p class="profile-mono profile-accent">[ MZ / INDEX ]</p>
            <h1 id="profile-title">关于我<span>.</span></h1>
            <p>在设计、代码与图像之间工作，<br>做一些可以被触摸的数字体验。</p>
          </div>
          <div class="profile-hero__graphic">
            ${profileMark}
            <span class="profile-mono">FIG. 01 / PERSONAL MARK</span>
          </div>
        </div>
        <div class="profile-meta profile-mono">
          <span>01 / MZ_INK’S SPACE</span><span>WEB · MOTION · IMAGE</span><span><i></i> INDEX / ACTIVE</span>
        </div>
      </section>
      <section class="profile-shell profile-works" aria-labelledby="profile-works-title">
        <header class="profile-section-title">
          <div><p class="profile-mono profile-accent">01 / SELECTED STUDIES</p><h2 id="profile-works-title">作品选集</h2></div>
          <a class="profile-text-link profile-mono" href="/sharing" data-route>我的分享 ↗</a>
        </header>
        <div class="profile-grid profile-gallery">${workCards}</div>
      </section>
      <section id="profile-feed" class="profile-shell profile-feed profile-grid" aria-labelledby="profile-feed-title">
        <div class="profile-feed__copy">
          <p class="profile-mono profile-accent">02 / VISUAL FEED</p>
          <h2 id="profile-feed-title">视觉饲料</h2>
          <p>从包装结构、印刷标记和日常物件中，收集可以带回屏幕的视觉线索。</p>
        </div>
        <figure class="profile-feed__image" aria-label="等轴测的浅色工业包装盒">${packageArt}</figure>
      </section>
      <section id="profile-method" class="profile-shell profile-method profile-grid" aria-labelledby="profile-method-title">
        <div class="profile-method__marks">${markers}<span class="profile-mono">日常 / 精密 / 玩乐</span></div>
        <div class="profile-method__copy">
          <p class="profile-mono profile-accent">03 / APPROACH</p>
          <h2 id="profile-method-title">理念</h2>
          <p>有效的设计让事情顺利发生。鲜活的设计，让人感觉到每个细节背后的用意。我在意画面的秩序，也在意那个让人愿意再停留一秒的小动作。</p>
          <a class="profile-text-link profile-mono" href="/about" data-route>探索我的方法 [+]</a>
        </div>
      </section>
      <div class="profile-scan" data-profile-scan aria-hidden="true"><canvas></canvas></div>
    </div>
    <footer class="profile-contact" id="profile-contact" aria-labelledby="profile-contact-title">
      <div class="profile-shell profile-grid profile-contact__grid">
        <aside class="profile-directory">
          <div class="profile-directory__corner" aria-hidden="true">+</div>
          <p class="profile-mono">■ V2.0 / REV.A</p>
          <div class="profile-directory__links profile-mono">
            <nav aria-label="页脚导航"><p>[导航]</p>${profileLinks.map(([href, name]) => `<a href="${href}">${name} ↗</a>`).join('')}</nav>
            <nav aria-label="社交平台入口"><p>[社交平台]</p>${platforms.map(([href, name]) => `<a href="${href}">${name} ↗</a>`).join('')}</nav>
          </div>
          <div class="profile-directory__corner" aria-hidden="true">+</div>
        </aside>
        <div class="profile-contact__main">
          <p class="profile-mono">04 / GET IN TOUCH</p>
          <h2 id="profile-contact-title">接触<span>;</span></h2>
          <button class="profile-email" type="button" data-profile-email="${email}" aria-label="复制演示邮箱 ${email}">${email}</button>
          <div class="profile-contact__status profile-mono"><span aria-hidden="true">↗　⊕　▣</span><output aria-live="polite" data-profile-copy></output></div>
          <div class="profile-console" aria-hidden="true">
            <div class="profile-console__note profile-mono">有目的的体验<br>美学系统 <span>✳</span></div>
            <div class="profile-console__barcode">${barcode}<span class="profile-mono">MZ 0824 / REV.A</span></div>
            <div class="profile-console__target">${markers}<span>»</span></div>
            <span class="profile-console__copyright profile-mono">© 26 ┐</span>
            <div class="profile-console__brand">${profileMark}</div>
            <div class="profile-console__symbols profile-mono">→ ◫ ● ⌞ ┆ ✳</div>
          </div>
        </div>
      </div>
    </footer>
    <span class="profile-cursor profile-mono" aria-hidden="true">VIEW ↗</span>
  </div>`;
}
