"use client";

import { useEffect, useRef } from "react";

/**
 * "There is a problem": a framed box at the top of a form that takes focus, so a screen reader
 * says it and the page moves to it. Each problem links to its field.
 */
export function Problem({
  title = "There is a problem",
  items,
  children,
}: {
  title?: string;
  items?: { field?: string; message: string }[];
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} tabIndex={-1} role="alert" className="problem mb-8 bg-field outline-none">
      <h2 className="font-serif">{title}</h2>
      {items?.length ? (
        <ul className="list-none space-y-2 p-0">
          {items.map((i) => (
            <li key={`${i.field}-${i.message}`}>
              {i.field ? (
                <a href={`#f-${i.field}`} className="font-sans font-bold text-oxblood">
                  {i.message}
                </a>
              ) : (
                <span className="font-sans font-bold">{i.message}</span>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {children}
    </div>
  );
}
