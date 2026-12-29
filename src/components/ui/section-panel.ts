/** The space inside a block's edge. A list that scrolls sideways reaches the edges with `--panel-pad`. */
const pad =
  "[--panel-pad:var(--spacing-gutter)] sm:[--panel-pad:1.5rem] lg:[--panel-pad:2rem] px-(--panel-pad) max-sm:-mx-gutter";

/** Straight on the page, with only space around it. */
export const openSection = "[--panel-pad:var(--spacing-gutter)]";

/** A flat, slightly different surface without an edge. On phones it runs from edge to edge and loses no width. */
export const filledSection = `${pad} bg-card py-8 sm:rounded-3xl lg:py-10`;

/**
 * One block of a long page of details (the specifications, the reviews): its own surface with an edge and a soft shadow, so
 * it is clear where one ends and the next begins.
 */
export const sectionPanel = `${pad} bg-card border-border border-y py-7 shadow-sm sm:rounded-3xl sm:border lg:py-8`;

export type SectionLook = "open" | "filled" | "panel";
export const SECTION_LOOK: Record<SectionLook, string> = {
  open: openSection,
  filled: filledSection,
  panel: sectionPanel,
};
