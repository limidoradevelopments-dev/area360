/**
 * ─── The current · a picture's pixels ───
 *
 * READ IN A WORKER, so the page never waits on one: the file's bytes (the page
 * has them already: its cache answers), decoded, and resized to the size the
 * picture is drawn at. Measured (production, a 2000 px WebP): asked of the
 * page's own <img> it held the main thread 145–200 ms, on the hand's first
 * move; from the bytes but on the page, the decode left it and the resize
 * still held it 66–85; here 3, and 4 to put it on the GPU. Not resized, the
 * upload itself took 32.
 *
 * ITS SOURCE IS A STRING: a dozen lines that import nothing, where a file of
 * its own would be another request, through the bundler's worker runtime.
 */

const SOURCE = `onmessage = async ({ data: { id, src, options } }) => {
  try {
    const file = await fetch(src, { cache: "force-cache" });
    if (!file.ok) throw new Error();
    const bitmap = await createImageBitmap(await file.blob(), options);
    postMessage({ id, bitmap }, [bitmap]);
  } catch {
    postMessage({ id });
  }
};`;

export interface PictureDecoder {
  /** `img`'s pixels, `width` × `height`; its caller closes it. */
  read(img: HTMLImageElement, width: number, height: number): Promise<ImageBitmap>;
  dispose(): void;
}

export function createDecoder(): PictureDecoder {
  const waiting = new Map<number, (bitmap: ImageBitmap | undefined) => void>();
  let worker: Worker | null = null;
  let asked = 0;
  /* Never waited for again: what was asked of it is answered with nothing. */
  const drop = () => {
    worker?.terminate();
    worker = null;
    for (const answer of waiting.values()) answer(undefined);
    waiting.clear();
  };
  try {
    const url = URL.createObjectURL(new Blob([SOURCE], { type: "text/javascript" }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onerror = drop;
    worker.onmessage = ({ data }: MessageEvent<{ id: number; bitmap?: ImageBitmap }>) => {
      waiting.get(data.id)?.(data.bitmap);
      waiting.delete(data.id);
    };
  } catch {
    worker = null;
  }

  return {
    async read(img, width, height) {
      const options: ImageBitmapOptions = { resizeWidth: width, resizeHeight: height, resizeQuality: "high" };
      const bitmap = await new Promise<ImageBitmap | undefined>((answer) => {
        if (!worker) return answer(undefined);
        asked += 1;
        waiting.set(asked, answer);
        worker.postMessage({ id: asked, src: img.currentSrc || img.src, options });
      });
      /* No worker, another origin, an SVG: from the element, as the page has
         it. */
      return bitmap ?? createImageBitmap(img, options);
    },
    dispose: drop,
  };
}
