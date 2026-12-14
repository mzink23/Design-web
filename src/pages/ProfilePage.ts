import frontImage from '../assets/profile-lanyard/front.png';
import backImage from '../assets/profile-lanyard/back.png';
import '../styles/profile.css';

export function ProfilePage() {
  return `<section class="profile-lanyard" aria-label="Mz_Ink 的吊牌">
    <link rel="preload" as="image" crossorigin="anonymous" href="${frontImage}">
    <link rel="preload" as="image" crossorigin="anonymous" href="${backImage}">
    <div class="profile-lanyard__placement" aria-hidden="true"></div>
    <div class="profile-lanyard__stage" data-profile-lanyard data-front-image="${frontImage}" data-back-image="${backImage}"></div>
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
