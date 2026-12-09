import { createRoot } from 'react-dom/client';
import Lanyard from './Lanyard';

export function mountProfileLanyard(host: HTMLElement) {
  const { frontImage, backImage } = host.dataset;
  if (!frontImage || !backImage) return;
  const root = createRoot(host);
  root.render(<Lanyard frontImage={frontImage} backImage={backImage} anchor="left" size={0.825} strapLength={0.06} />);
  return () => root.unmount();
}
