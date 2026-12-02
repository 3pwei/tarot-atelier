/** The red dot that says something here is new. Its words are given beside it. */
export function NewDot({ className }: { readonly className?: string }) {
  return (
    <span
      className={className ? `new-dot ${className}` : "new-dot"}
      aria-hidden="true"
    />
  );
}
