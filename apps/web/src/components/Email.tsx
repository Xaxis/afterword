/**
 * An email address that, when the line is too short for it, breaks at the @ and never in the
 * middle of a word ("exampl / e.com" reads as a typo).
 */
export function Email({ address }: { address: string }) {
  const at = address.lastIndexOf("@");
  if (at <= 0) return <span className="[overflow-wrap:break-word]">{address}</span>;
  return (
    <span className="[overflow-wrap:break-word]">
      {address.slice(0, at)}
      <wbr />@{address.slice(at + 1)}
    </span>
  );
}
