export async function preload(images: HTMLImageElement[], progress: (done: number, total: number) => void) {
  let done = 0;
  const total = images.length + 1;
  const track = async (job: Promise<unknown>) => {
    try {
      await job;
    } catch {
      // An unavailable optional image leaves its alt text and background visible.
    } finally {
      progress(++done, total);
    }
  };
  progress(0, total);
  await Promise.all([track(document.fonts.ready), ...images.map((image) => track(image.decode()))]);
}
