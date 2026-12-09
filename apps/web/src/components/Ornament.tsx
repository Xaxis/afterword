import { Leaf } from "./Wordmark";

/** A printer's leaf between parts, the way an old book closes a chapter. */
export function Ornament() {
  return (
    <div className="my-16 flex justify-center" aria-hidden="true">
      <Leaf className="h-6 w-6" />
    </div>
  );
}
