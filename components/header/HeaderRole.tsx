import { Fragment } from "react";

import RevealLine from "@/components/ui/RevealLine";

import { HEADER_ROLE } from "./content";

/**
 * ─── HeaderRole ───
 *
 * Who and what, a line to a mask. A line in parts (content.ts
 * HeaderRoleLine) is a mask a part: side by side where the line holds, one
 * under the other on a tablet (header.css), so every part drops into its
 * own mask whichever way it is said. Spaced for a reader: one sentence.
 *
 * Server component: markup and data- hooks only.
 */
export default function HeaderRole() {
  return (
    <p data-header-role>
      {HEADER_ROLE.map((line, k) => {
        const space = k < HEADER_ROLE.length - 1 ? " " : null;
        if (typeof line === "string") {
          return (
            <RevealLine key={line}>
              {line}
              {space}
            </RevealLine>
          );
        }
        return (
          <span key={line.join(" ")} data-header-role-line>
            {line.map((part, j) => (
              <Fragment key={part}>
                {j > 0 ? " " : null}
                <RevealLine>{part}</RevealLine>
              </Fragment>
            ))}
            {space}
          </span>
        );
      })}
    </p>
  );
}
