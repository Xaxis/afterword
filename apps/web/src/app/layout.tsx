import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Literata } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
  axes: ["opsz"],
  style: ["normal", "italic"],
});

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-atkinson",
  display: "swap",
  style: ["normal", "italic"],
});

const mono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  variable: "--font-atkinson-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Afterword", template: "%s · Afterword" },
  description:
    "Gather what your family will need one day: your wishes, papers, accounts and letters, kept safe and passed on to the right people at the right time.",
  metadataBase: new URL(process.env.PUBLIC_ORIGIN ?? "https://afterword.diy"),
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6ee" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1a17" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** "Light pages" or "Dark pages", chosen in Settings; otherwise the device decides. */
async function pages(): Promise<"light" | "dark" | undefined> {
  const v = (await cookies()).get("aw_pages")?.value;
  return v === "light" || v === "dark" ? v : undefined;
}

/** "Larger" or "Largest" writing, chosen in Settings; every size on the site is in rem. */
async function writing(): Promise<"larger" | "largest" | undefined> {
  const v = (await cookies()).get("aw_text")?.value;
  return v === "larger" || v === "largest" ? v : undefined;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-pages={await pages()}
      data-text={await writing()}
      className={`${literata.variable} ${atkinson.variable} ${mono.variable}`}
    >
      <body>
        <a href="#main" className="skip-link">
          Skip to the page
        </a>
        {children}
      </body>
    </html>
  );
}
