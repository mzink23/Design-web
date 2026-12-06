import '../styles/about-index.css';
import { aboutStudies, boxIllustration, monogram } from './aboutIndexArt';
import { email } from './ContactPage';

const cross = `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 1v46M1 24h46" stroke="currentColor"/><rect x="21.5" y="21.5" width="5" height="5" fill="currentColor"/></svg>`;

const barcode = [1, 2, 1, 4, 3, 1, 3, 2, 5, 1, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3]
  .reduce(({ x, markup }, width, index) => ({
    x: x + width + 2,
    markup: markup + `<rect x="${x}" y="0" width="${width}" height="${index % 6 === 0 ? 42 : 36}"/>`,
  }), { x: 0, markup: '' }).markup;

function studyCards() {
  return aboutStudies.map((study, index) => `<figure class="about-study">
    <figcaption><span>${String(index + 1).padStart(2, '0')} / ${study.name}</span><span lang="en">${study.category}</span></figcaption>
    <button class="about-study-media" type="button" data-study data-cursor="查看图像" aria-label="查看图像：${study.name}">
      ${study.art}
    </button>
  </figure>`).join('');
}

export function AboutIndexPage() {
  return `<article class="about-index" lang="zh-CN">
    <canvas class="about-crosshair" aria-hidden="true"></canvas>
    <section class="about-hero about-shell" id="about-start" aria-labelledby="about-title">
      <div class="about-identity">
        <div class="about-index-label"><span aria-hidden="true"></span><span lang="en">MZ_INK / INDEX</span></div>
        <h1 id="about-title">关于我<span aria-hidden="true">.</span></h1>
        <p>这里记录我在视觉、界面与交互上的设计实验。</p>
      </div>
      ${monogram('about-hero-mark')}
      <div class="about-meta about-grid">
        <div><span lang="en">01 / IDENTITY</span>独立设计与创意编程</div>
        <div><span lang="en">02 / PRACTICE</span>视觉系统、界面与动态影像</div>
        <div><span lang="en">03 / STATUS</span>持续迭代 <i aria-hidden="true"></i></div>
      </div>
    </section>

    <section class="about-projects about-shell" id="about-studies" aria-labelledby="about-studies-title">
      <div class="about-heading"><span aria-hidden="true">+</span><div><p class="about-micro" lang="en">01 / SELECTED STUDIES</p><h2 id="about-studies-title">设计实验</h2></div></div>
      <div class="about-study-grid about-grid">${studyCards()}</div>
    </section>

    <section class="about-visuals about-grid about-shell" id="about-feed" aria-labelledby="about-feed-title">
      <div class="about-visual-copy">
        <p class="about-micro" lang="en">02 / VISUAL FEED</p>
        <h2 id="about-feed-title">视觉饲料</h2>
        <p>纸盒实验 08.24</p>
      </div>
      <figure class="about-box">
        <div class="about-box-scene" data-box>
          ${boxIllustration}
          <canvas data-three-scene aria-hidden="true"></canvas>
        </div>
        <figcaption class="about-micro" lang="en">08.24 / FOLDED PAPER STUDY</figcaption>
      </figure>
    </section>

    <section class="about-method about-grid about-shell" id="about-method" aria-labelledby="about-method-title">
      <div class="about-method-copy">
        <p class="about-micro" lang="en">03 / APPROACH</p>
        <h2 id="about-method-title">理念</h2>
        <div class="about-method-symbols"><span aria-hidden="true">◇ + ▤</span> 日常 / 精密 / 玩乐</div>
        <p>我喜欢把熟悉的东西拆开重看。先理清信息，建立能经得起变化的结构，再给光线、材质和动效留一点余地。界面应该让人清楚下一步怎么走，也值得停下来多看一眼。</p>
        <a class="about-action" href="/sharing" data-route><span data-scramble>探索我的方法</span><span aria-hidden="true">[+]</span></a>
      </div>
    </section>

    <div class="about-scan" aria-hidden="true"><canvas></canvas></div>

    <footer class="about-contact about-grid about-shell" id="about-contact">
      <aside class="about-contact-index">
        <svg viewBox="0 0 500 600" preserveAspectRatio="none" fill="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" stroke="currentColor" d="M.5.5h499v444l-117 117H146l-39 38H.5Z"/></svg>
        <span class="about-contact-cross">${cross}</span>
        <span class="about-contact-cross">${cross}</span>
        <p class="about-micro" lang="en">■ V2.0 / REV. A</p>
        <nav aria-label="页脚导航"><div><p>[ 导航 ]</p><a href="/" data-route>首页 ↗</a><a href="/sharing" data-route>我的分享 ↗</a><a href="/about" data-route>Studio ↗</a></div>
          <div><p>[ 本页 ]</p><a href="#about-studies">设计实验 ↓</a><a href="#about-feed">视觉饲料 ↓</a><a href="#about-method">理念 ↓</a></div></nav>
      </aside>
      <div class="about-contact-main">
        <h2>联系<span aria-hidden="true">;</span></h2>
        <button class="about-contact-link" type="button" data-copy-email data-copy-success="已复制邮箱地址。" data-copy-error="复制未成功，可长按或选中邮箱地址手动复制。" aria-label="复制示例邮箱 ${email}">${email} <span aria-hidden="true">↗</span></button>
        <div class="about-contact-detail"><a href="/contact" data-route>联系页面 ↗</a><span>示例邮箱</span><span class="copy-status" role="status"></span></div>
        <div class="about-console" aria-hidden="true">
          <div class="about-console-top"><span>有目的的体验<br>美学系统</span><span class="about-console-system">MZ<br>08.24 / R2</span></div>
          <svg class="about-console-barcode" viewBox="0 0 96 42" fill="currentColor">${barcode}</svg>
          <div class="about-reticle"><i></i>${cross}</div>
          <span class="about-console-ticks">»  +</span>
          <span class="about-console-date">© ’26</span>
          ${monogram('about-console-mark')}
          <span class="about-console-symbols">↗ ⊡ ● ▞ ╪ ✣</span>
        </div>
      </div>
    </footer>
    <span class="about-cursor" aria-hidden="true"></span>
    <dialog class="about-gallery" aria-labelledby="about-gallery-title">
      <div class="about-gallery-bar"><p id="about-gallery-title"></p><form method="dialog"><button type="submit" aria-label="关闭图像">×</button></form></div>
      <div class="about-gallery-art"></div>
    </dialog>
  </article>`;
}
