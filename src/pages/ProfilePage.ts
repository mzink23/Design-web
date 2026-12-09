import frontImage from '../assets/profile-lanyard/front.png';
import backImage from '../assets/profile-lanyard/back.png';
import '../styles/profile.css';

export function ProfilePage() {
  return `<section class="profile-lanyard" aria-label="Mz_Ink 的吊牌">
    <img class="profile-lanyard__fallback" src="${frontImage}" width="750" height="1080" alt="Mz_Ink 的黑白人物吊牌">
    <div class="profile-lanyard__stage" data-profile-lanyard data-front-image="${frontImage}" data-back-image="${backImage}"></div>
  </section>`;
}
