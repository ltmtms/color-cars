import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import { SiteNav } from "@/components/SiteNav";

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  weight: ["500", "600", "700"],
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Colour-a-Car — Print, Scan & Road Parade Showcase",
  description:
    "Kids colour a printed paper car, scan it with a browser camera, and watch their artwork drive along an animated cartoon road showcase.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased">
        <header className="no-print sticky top-0 z-50 backdrop-blur-md bg-white/75 border-b border-amber-200/70">
          <SiteNav />
        </header>
        <main className="flex-1">{children}</main>
        <footer className="no-print text-center text-xs font-semibold text-slate-500 py-6">
          Colour-a-Car · Print on paper, colour with crayons, scan &amp; roll!
        </footer>
      </body>
    </html>
  );
}
