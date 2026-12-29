/**
 * One block of a long page (a home shelf, the specifications, the reviews): its own surface with an edge and a soft shadow, so
 * it is clear where one ends and the next begins. On phones it runs from edge to edge and loses no width. A list that
 * scrolls sideways inside it reaches the edges with `--panel-pad`.
 */
export const sectionPanel =
  "[--panel-pad:var(--spacing-gutter)] sm:[--panel-pad:1.5rem] lg:[--panel-pad:2rem] " +
  "bg-card border-border max-sm:-mx-gutter border-y px-(--panel-pad) py-7 shadow-sm sm:rounded-3xl sm:border sm:py-7 lg:py-8";
