import { OPENING_KEY, settleOpening } from "./opening";

/* Its source, once, at the build. */
const SCRIPT = `(${settleOpening.toString()})(${JSON.stringify(OPENING_KEY)})`;

/**
 * ─── PreloaderOpening ───
 *
 * Where the home page opens (opening.ts): at its top, nothing restored, a
 * #section kept for the curtain to lift onto. FIRST IN THE BODY (the root
 * layout: drawn once a document), so it runs as the document is parsed,
 * before the browser has laid out enough of it to scroll anywhere; on any
 * other page it does nothing.
 *
 * Server component: one inline script, no client code.
 */
export default function PreloaderOpening() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
