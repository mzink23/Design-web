import '../styles/about-index.css';

const email = 'hello@zujistudio.com';
const mark = '[+_+ ]';
const cross = `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 1v46M1 24h46" stroke="currentColor"/><rect x="21.5" y="21.5" width="5" height="5" fill="currentColor"/></svg>`;
const ruleIcon = `<svg class="about-rule-icon" viewBox="0 0 22 10" fill="none" aria-hidden="true"><path d="M2 3h18M2 7h18" stroke="currentColor"/></svg>`;
const ticks = '<span class="about-ticks" aria-hidden="true"></span>';

const barcode = [1, 2, 1, 4, 3, 1, 3, 2, 5, 1, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3]
  .reduce(({ x, markup }, width) => ({
    x: x + width + 2,
    markup: markup + `<rect y="${x}" width="34" height="${width}"/>`,
  }), { x: 0, markup: '' }).markup;

function mediaSlot(id: string, label: string) {
  return `<div class="media-slot" data-slot="${id}">
    <!-- Add an img, video, canvas, or iframe as a direct child. -->
    <span class="media-slot-label" lang="en">${label}</span>
    <span class="media-slot-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
  </div>`;
}

function workSlots() {
  return Array.from({ length: 6 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0');
    const caption = index === 2 ? '03 / HONDA S2000 (99—09)' : number;
    return `<figure class="about-study">
      <figcaption lang="en">${caption}</figcaption>
      ${mediaSlot(`work-${number}`, `[ SLOT ${number} — 16:10 ]`)}
    </figure>`;
  }).join('');
}

export function AboutIndexPage() {
  return `<article class="about-index" lang="zh-CN">
    <nav class="about-nav" aria-label="页面导航" lang="en">
      <a class="about-nav-mark" href="/" data-route aria-label="Home">${mark}</a>
      <div class="about-nav-links">
        <a href="#about-start">INDEX</a>
        <a href="#about-method">STUDIO</a>
        <a href="#about-feed">VISUAL FEED</a>
        <a href="#about-contact">CONTACT</a>
      </div>
    </nav>

    <section class="about-hero about-shell" id="about-start" aria-labelledby="about-title">
      <div class="about-hero-grid about-grid">
        <h1 id="about-title" lang="en">INDEX</h1>
        <div class="about-hero-rule" aria-hidden="true"></div>
      </div>
      <div class="about-datum" aria-hidden="true"><span>+</span><span>+</span><span>+</span></div>
    </section>

    <section class="about-projects about-grid about-shell" id="about-studies" aria-labelledby="about-studies-title">
      <div class="about-heading"><h2 id="about-studies-title">选择著作</h2>${ticks}</div>
      <div class="about-study-grid about-grid">${workSlots()}</div>
    </section>

    <section class="about-visuals about-grid about-shell" id="about-feed" aria-labelledby="about-feed-title">
      <div class="about-heading"><h2 id="about-feed-title">视觉饲料</h2>${ticks}</div>
      ${mediaSlot('visual-feed-01', '[ VISUAL FEED SLOT — 3D / IMAGE ]')}
    </section>

    <section class="about-method about-grid about-shell" id="about-method" aria-labelledby="about-method-title">
      <div class="about-method-copy">
        <h2 id="about-method-title">理念</h2>
        <p class="about-method-symbols">${ruleIcon}<span aria-hidden="true">+</span><span aria-hidden="true">□</span><span>日常/精密/玩乐。</span></p>
        <p class="about-statement">真正有效的设计和让人感觉鲜活的设计是有区别的。当系统中的每个元素都恰好位于它应在于的位置时，结果不仅是功能正常的。这激发了信心。这是一个信号，表明无论这个品牌打造什么，都是带着目的去打造的。这就是我们设计的目的。</p>
        <a class="about-action" href="/sharing" data-route>探索我们的方法 [+]</a>
      </div>
    </section>

    <div class="about-scan" aria-hidden="true"><canvas></canvas></div>

    <footer class="about-contact about-grid about-shell" id="about-contact" aria-labelledby="about-contact-title">
      <aside class="about-contact-index">
        <svg viewBox="0 0 360 540" preserveAspectRatio="none" fill="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" stroke="currentColor" d="M.5.5h359v480l-59 59H.5Z"/></svg>
        <span class="about-contact-cross">${cross}</span>
        <span class="about-contact-cross">${cross}</span>
        <p class="about-revision">■ V2.0 — 修订版。A</p>
        <div class="about-contact-lists">
          <nav aria-label="页脚导航">
            <p>[导航]</p>
            <a href="#about-start" lang="en">*NDEX,</a>
            <a href="#about-method" lang="en">+TUDIO,</a>
            <a href="#about-feed" lang="en">@ISUAL FEED</a>
          </nav>
          <div>
            <p>[社交活动]</p>
            <ul lang="en"><li>X/TWITTER,</li><li>INSTAGRAM,</li><li>LINKEDIN,</li><li>Awwwards</li></ul>
          </div>
        </div>
      </aside>
      <div class="about-contact-main">
        <h2 id="about-contact-title">接触;</h2>
        <button class="about-email" type="button" data-index-email="${email}" aria-label="复制邮箱 ${email}" lang="en">${email}</button>
        <span class="about-copy-status" role="status"></span>
        <div class="about-contact-icons" aria-hidden="true">${ruleIcon}<span>⊞</span><span>↗</span></div>
        <div class="about-console">
          <div class="about-console-top"><span>有目的的体验</span><span aria-hidden="true">✣</span><span>美学系统</span></div>
          <div class="about-console-barcode"><svg viewBox="0 0 34 92" fill="currentColor" aria-hidden="true">${barcode}</svg><span lang="en">Z 0826-STD-R2 S</span></div>
          <div class="about-reticle" aria-hidden="true"><i></i>${cross}</div>
          <span class="about-console-chevron" aria-hidden="true">»</span>
          <span class="about-console-axis" aria-hidden="true">+</span>
          <span class="about-console-date">© “26 <i aria-hidden="true">┐</i></span>
          <span class="about-console-mark" lang="en">${mark}©</span>
          <span class="about-console-symbols" aria-hidden="true">↗ ⊡ ● ▞ ╪ ✣</span>
        </div>
      </div>
    </footer>
  </article>`;
}
