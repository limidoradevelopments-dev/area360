import type { CSSProperties } from "react";

import type { WorkImage } from "./content";

/**
 * A work's picture's soft copy (npm run work-images: ~32 px, blurred) as its
 * img's ground: works.css and work-detail.css lay `--work-placeholder` under
 * the picture, covering its box as the picture will, so the box holds the
 * picture's own light while the file comes and is decoded.
 *
 * A MODULE OF ITS OWN, importing nothing but a type: the work's page draws
 * its pictures from a client section, and a value from content.ts would
 * carry every work and every picture's manifest into that page's script.
 */
export function placeholderStyle(image: WorkImage): CSSProperties | undefined {
  return image.placeholder ? ({ "--work-placeholder": `url("${image.placeholder}")` } as CSSProperties) : undefined;
}
