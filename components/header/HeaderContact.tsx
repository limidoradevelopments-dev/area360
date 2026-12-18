import { CONTACT } from "@/components/site/content";
import Brackets from "@/components/ui/Brackets";
import RevealLine from "@/components/ui/RevealLine";

/**
 * ─── HeaderContact ───
 *
 * The contact on a phone, in brackets beside the menu (the phone frame);
 * a desktop sets it on the hero's row instead (hero/copy/HeroContact).
 *
 * Server component: markup and data- hooks only.
 */
export default function HeaderContact() {
  return (
    <a href={CONTACT.href} data-header-contact>
      <RevealLine>
        <Brackets>{CONTACT.label}</Brackets>
        <span className="sr-only"> {CONTACT.note}</span>
      </RevealLine>
    </a>
  );
}
