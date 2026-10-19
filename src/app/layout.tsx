import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { EvalIcon } from "@/components/EvalIcon";
import { GlobalHotkeys } from "@/components/GlobalHotkeys";
import { GavelIcon, SettingsIcon } from "@/components/icons";
import "./globals.css";

export const dynamic = "force-dynamic";

// Self-hosted at build time; globals.css reads these through --sans and --mono.
const sans = Geist({ subsets: ["latin"], variable: "--font-geist" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = { title: "Eval Block", description: "Judge states against evals built from decision model primitives." };
export const viewport: Viewport = { themeColor: "#08090a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <GlobalHotkeys />
        <div className="shell">
          {/* ponytail: one tool, so it is always the active one; add usePathname when a second arrives. */}
          <div className="rail">
            <nav aria-label="Tools" className="raised rail-pill">
              {/* The brand mark, not a second link to the same page. */}
              <span className="rail-item rail-logo" role="img" aria-label="Eval Block" title="Eval Block">
                <EvalIcon size={26} />
              </span>
              <Link href="/" className="rail-item" data-active="true" aria-label="Evaluations" title="Evaluations">
                <GavelIcon size={18} />
              </Link>
              {/* ponytail: no settings page yet, so this goes nowhere; make it a Link once one exists. */}
              <button type="button" className="rail-item rail-bottom" aria-label="Settings" title="Settings">
                <SettingsIcon size={18} />
              </button>
            </nav>
          </div>
          <main className="shell-main">{children}</main>
        </div>
      </body>
    </html>
  );
}
