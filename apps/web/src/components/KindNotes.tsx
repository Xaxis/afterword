import type { Kind } from "@afterword/core";

/** What Afterword can't do here and who can, and the official pages for steps outside it. */
export function KindNotes({ kind }: { kind: Kind }) {
  if (!kind.professional && !kind.steps?.length) return null;
  return (
    <aside aria-label="Good to know" className="inset mt-14">
      <h2 className="mb-3 font-serif text-[1.375rem] font-bold">Good to know</h2>
      {kind.professional ? <p className="mb-4">{kind.professional}</p> : null}
      {kind.steps?.length ? (
        <ul className="list-none space-y-2 p-0 font-sans text-[1.125rem]">
          {kind.steps.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.label}
              </a>
              <span className="text-ink-soft"> (opens another website)</span>
            </li>
          ))}
        </ul>
      ) : null}
    </aside>
  );
}
