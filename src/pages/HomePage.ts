import { AboutIndexSection } from './AboutIndexPage';

export function HomePage() {
  return `<section class="hands-home" aria-labelledby="hero-title">
    <canvas class="hands-canvas" aria-hidden="true"></canvas>
    <div class="hands-nav" aria-hidden="true"></div>
    <div class="hands-copy">
      <h1 id="hero-title" lang="zh-CN" data-pose-c-title="懂你意思"><span>欢迎来到</span><span>我的设计空间</span></h1>
    </div>
    <button class="hands-pose-trigger" type="button" lang="zh-CN" disabled>？！以下犯上！？</button>
  </section>
  ${AboutIndexSection()}`;
}
