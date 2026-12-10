import type { Kind } from "@afterword/core";
import { ExternalLink, Info } from "lucide-react";

/** What Afterword can't do here and who can, and the official pages for steps outside it. */
export function KindNotes({ kind }: { kind: Kind }) {
  if (!kind.professional && !kind.steps?.length) return null;
  return (
    <aside aria-labelledby={`notes-${kind.key}`} className="inset">
      <h2
        id={`notes-${kind.key}`}
        className="mb-3 flex items-center gap-2 font-serif text-[1.375rem] font-bold"
      >
        <Info aria-hidden="true" className="size-5 shrink-0 text-press" strokeWidth={2.25} />
        Good to know
      </h2>
      {kind.professional ? <p className="mb-4 text-[1.125rem]">{kind.professional}</p> : null}
      {kind.steps?.length ? (
        <ul className="list-none space-y-3 p-0 font-sans text-[1.125rem]">
          {kind.steps.map((s) => (
            <li key={s.url}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-2 font-semibold"
              >
                <span>
                  {s.label}
                  <span className="sr-only"> (opens another website)</span>
                </span>
                <ExternalLink aria-hidden="true" className="mt-1 size-4 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </aside>
  );
}
