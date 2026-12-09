/** The reading column, a little left of centre on wide screens, with room to breathe. */
export function Page({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <main id="main" className="mx-auto max-w-[64rem] px-6 pt-10 pb-16 sm:px-12 sm:pt-16">
      <div className={wide ? "" : "max-w-[42rem]"}>{children}</div>
    </main>
  );
}
