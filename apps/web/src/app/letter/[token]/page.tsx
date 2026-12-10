import type { Metadata } from "next";
import { PrintButton } from "@/components/PrintButton";
import { Wordmark } from "@/components/Wordmark";
import { readLetter } from "@/server/plan/letters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "A letter for you",
  robots: { index: false, follow: false },
};

/**
 * A letter for someone outside the circle, opened from the link Afterword emailed them after the
 * planner died (server/plan/letters.ts). Only this letter and its photos: no navigation into the
 * plan, no sign-in, nothing else of the plan's.
 */
export default async function LetterForYou({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const l = await readLetter(token);
  return (
    <>
      <header className="no-print border-b border-rule bg-card">
        <div className="mx-auto max-w-[76rem] px-5 py-3 sm:px-10">
          <Wordmark />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[46rem] px-5 pt-10 pb-20 sm:pt-14">
        {l ? (
          <>
            <p className="running mb-1">A letter from {l.from}</p>
            <h1 className="text-h1 mb-8">{l.to ? `For ${l.to}` : "For you"}</h1>
            <article className="card px-6 py-8 sm:px-12 sm:py-12">
              <div className="writing text-[1.3125rem]">{l.body}</div>
              {l.when && l.when !== "After I'm gone" ? (
                <p className="note mt-8 border-t border-rule pt-5">
                  {l.from.split(/\s+/)[0]} asked that you read it{" "}
                  {l.when === "On a special day" ? "on a special day" : "whenever you need it"}.
                </p>
              ) : null}
            </article>
            {l.files.length ? (
              <section aria-labelledby="h-kept" className="mt-8">
                <h2 id="h-kept" className="text-h3 mb-4">
                  Kept with the letter
                </h2>
                <ul className="grid list-none gap-4 p-0 sm:grid-cols-2">
                  {l.files.map((f) => {
                    const url = `/letter/${token}/file/${f.id}`;
                    return (
                      <li key={f.id} className="card p-4">
                        {f.mime.startsWith("image/") ? (
                          <a href={url} className="mb-3 block w-fit">
                            {/* biome-ignore lint/performance/noImgElement: a private, decrypted photo; next/image would cache it */}
                            <img src={url} alt={f.name} className="entry-photo" />
                          </a>
                        ) : null}
                        <p className="mb-3 font-sans text-[1.125rem] font-bold [overflow-wrap:anywhere]">
                          {f.name}
                        </p>
                        <a href={`${url}?download=1`} className="link-button">
                          Save a copy<span className="sr-only"> of {f.name}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
            <div className="no-print mt-10 flex flex-wrap items-center gap-4">
              <PrintButton secondary>Print it, or save it as a PDF</PrintButton>
            </div>
            <p className="note no-print mt-8">
              {l.from} wrote this in Afterword, where people gather what their family will need, and
              asked us to send it to you. This page shows only this letter. Keep the email to find
              it again, or print it or save it as a PDF to keep a copy of your own.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-h1 mb-6">This link doesn't open a letter</h1>
            <p className="text-lead mb-4 font-serif">
              It may have been copied only in part, or the letter is no longer here.
            </p>
            <p>
              If you were expecting a letter, check that the whole link from the email was used. If
              it still doesn't open, the family may be able to help.
            </p>
          </>
        )}
      </main>
    </>
  );
}
