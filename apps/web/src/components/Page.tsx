/**
 * The frame of every signed-in page. By default a centered column, about 70 characters of
 * Literata, for forms and reading; `wide` gives the whole frame to pages laid out in columns, like
 * the contents, a chapter and an entry.
 */
export function Page({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <main id="main" className="mx-auto max-w-[76rem] px-5 pt-8 pb-20 sm:px-10 sm:pt-12">
      <div className={wide ? "" : "mx-auto max-w-[46rem]"}>{children}</div>
    </main>
  );
}
