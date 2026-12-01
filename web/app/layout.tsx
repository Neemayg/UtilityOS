import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CSP } from "@/csp";
import "./globals.css";
import "@/ui/tokens.css";
import "@/ui/app.css";
import { AppHeader } from "@/ui/AppHeader";
import { SearchOverlay } from "@/ui/SearchOverlay";

export const metadata: Metadata = {
  title: { default: "UtilityOS", template: "%s · UtilityOS" },
  description: "Private file tools that run in your browser. Nothing is uploaded.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        {/* Unlisted until public release (design §8.4). */}
        <meta name="robots" content="noindex" />
      </head>
      <body>
        <AppHeader />
        {children}
        <footer className="footer-links"><a href="/privacy/">Privacy</a></footer>
        <SearchOverlay />
      </body>
    </html>
  );
}
