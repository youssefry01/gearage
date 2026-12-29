/** The space inside a block's edge. A list that scrolls sideways reaches the edges with `--panel-pad`. */
const pad =
  "[--panel-pad:var(--spacing-gutter)] sm:[--panel-pad:1.5rem] lg:[--panel-pad:2rem] px-(--panel-pad) max-sm:-mx-gutter";

/** Straight on the page, with only space around it. */
export const openSection = "[--panel-pad:var(--spacing-gutter)]";

/** A flat, slightly different surface without an edge. On phones it runs from edge to edge and loses no width. */
export const filledSection = `${pad} bg-card py-8 sm:rounded-3xl lg:py-10`;

export type SectionLook = "open" | "filled";
export const SECTION_LOOK: Record<SectionLook, string> = {
  open: openSection,
  filled: filledSection,
};

/** Rows of products one after another take turns, so each one stands out from its neighbours without a line or a shadow. */
export const lookOf = (position: number): SectionLook => (position % 2 === 0 ? "open" : "filled");
