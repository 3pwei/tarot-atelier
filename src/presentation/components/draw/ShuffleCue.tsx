interface ShuffleCueProps {
  /** True while a press would start the shuffle and none has yet. */
  readonly showing: boolean;
}

/**
 * A gold star breathing where the cards will gather, sending out rings of
 * light: the blank page's only sign that it can be pressed. It fades the
 * moment the page is pressed. It is decoration for the eye; the pack's own
 * description and the line under the table say the same in words.
 */
export function ShuffleCue({ showing }: ShuffleCueProps) {
  return (
    <span
      className="shuffle-cue"
      data-showing={showing || undefined}
      aria-hidden="true"
    >
      <span className="shuffle-cue__glow" />
      <span className="shuffle-cue__ring" />
      <span className="shuffle-cue__ring shuffle-cue__ring--late" />
      <span className="shuffle-cue__star" />
    </span>
  );
}
