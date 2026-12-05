import flowerReadingMarkup from '../components/flower-reading.html?raw';
import { homeNavMarkup } from '../components/HomeNav';

export function HomePage() {
  return `${homeNavMarkup}
  <section class="hands-home" aria-labelledby="hero-title">
    <canvas class="hands-canvas" aria-hidden="true"></canvas>
    <div class="hands-nav" aria-hidden="true"></div>
    <div class="hands-copy">
      <h1 id="hero-title" lang="zh-CN"><span>欢迎来到</span> <span>我的设计空间</span></h1>
    </div>
  </section>
  ${flowerReadingMarkup}`;
}
