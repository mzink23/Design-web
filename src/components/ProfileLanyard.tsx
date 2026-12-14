import { createRoot } from 'react-dom/client';
import Lanyard from './Lanyard';

export function mountProfileLanyard(host: HTMLElement, onUnavailable: () => void) {
  const { frontImage, backImage } = host.dataset;
  const card = host.parentElement?.querySelector<HTMLElement>('.profile-lanyard__placement');
  if (!frontImage || !backImage || !card) return;
  const measureCard = () => {
    const frame = host.getBoundingClientRect();
    const bounds = card.getBoundingClientRect();
    return { height: bounds.height, centerX: bounds.left - frame.left + bounds.width / 2, top: bounds.top - frame.top };
  };
  const root = createRoot(host);
  root.render(<Lanyard frontImage={frontImage} backImage={backImage} measureCard={measureCard}
    intro="drop" onUnavailable={onUnavailable} />);
  return () => root.unmount();
}
