import frontImage from '../assets/profile-lanyard/front.png';
import backImage from '../assets/profile-lanyard/back.png';
import '../styles/profile.css';

export function ProfilePage() {
  return `<section class="profile-lanyard" lang="zh-CN" aria-label="关于我">
    <link rel="preload" as="image" crossorigin="anonymous" href="${frontImage}">
    <link rel="preload" as="image" crossorigin="anonymous" href="${backImage}">
    <div class="profile-lanyard__placement" aria-hidden="true"></div>
    <div class="profile-lanyard__stage" data-profile-lanyard data-front-image="${frontImage}" data-back-image="${backImage}"></div>
    <article class="profile-intro">
      <h1><span>你好！我是<strong>Mz_Ink墨者</strong>，</span><br>一名兴趣使然的创作者。</h1>
      <p>我的创作方向很广，平面设计、三维设计、动画、音乐、游戏等等，都有所涉猎。</p>
      <p>这个网站，我希望能作为一个记录和展示我的个人设计风格的载体，既是我的学习过程，也是我的思维呈现。</p>
      <p>初次实践，难免会有很多不足之处。但我认为想要做出一个好的作品，最需要的正是沉淀和打磨。</p>
      <p>那么，欢迎来到我的创作空间。希望这能为彼此的思维，碰撞出新的灵感。</p>
      <p class="profile-signoff">共勉。</p>
    </article>
  </section>`;
}

// Keep the sizing guide empty unless the 3D renderer is unavailable.
export function showProfileFallback(host: HTMLElement) {
  const guide = host.parentElement?.querySelector<HTMLElement>('.profile-lanyard__placement');
  if (!guide || !host.isConnected) return;
  const face = new Image();
  face.crossOrigin = 'anonymous';
  face.alt = '';
  face.onload = () => {
    if (guide.isConnected) guide.replaceChildren(face);
  };
  face.src = frontImage;
}
