let frame;

export function mount(target, { src = new URL('./', import.meta.url), title = 'Two Halves — Selected work' } = {}) {
  if (!(target instanceof Element)) throw new TypeError('Pass a mount element for the Two Halves iframe.');
  destroy();
  frame = document.createElement('iframe');
  frame.title = title;
  frame.src = new URL(src, document.baseURI).href;
  frame.allow = 'fullscreen';
  frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
  target.append(frame);
  return frame;
}

export function destroy() {
  frame?.remove();
  frame = undefined;
}

export const TwoHalvesPage = { mount, destroy };
if (typeof window !== 'undefined') window.TwoHalvesPage = TwoHalvesPage;
