import RevealLine from "@/components/ui/RevealLine";

import { HEADER_ROLE } from "./content";

/**
 * ─── HeaderRole ───
 *
 * What the studio is, a line to a mask, as the frame breaks it.
 *
 * Server component: markup and data- hooks only.
 */
export default function HeaderRole() {
  return (
    <p data-header-role>
      {HEADER_ROLE.map((line, k) => (
        <RevealLine key={line}>
          {line}
          {k < HEADER_ROLE.length - 1 ? " " : null}
        </RevealLine>
      ))}
    </p>
  );
}
