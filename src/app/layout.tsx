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
  title: "Colour-a-Car — Print, Colour, Scan & Road Parade Studio",
  description:
    "Step-by-step kids' creative studio: print a car sheet or paint a Demo Car, scan it in the browser, and watch it cruise along a vibrant 3-lane cartoon highway.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased">
        <header className="no-print sticky top-0 z-50 backdrop-blur-md bg-[#fff8ea]/88 border-b-2 border-amber-300/70 shadow-sm">
          <SiteNav />
        </header>
        <main className="flex-1">{children}</main>
        <footer className="no-print text-center text-xs font-bold text-[#6c5b96] py-6 px-4">
          Colour-a-Car Studio · Pick &amp; Print · Colour or Try a Demo Car · Scan · Road Parade!
        </footer>
      </body>
    </html>
  );
}
