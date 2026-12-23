import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UndeadRelics | Authorized Goldback Seller • Coins & Silver",
  description:
    "Official storefront of UndeadRelics — Authorized Goldback Seller featuring 24k Goldbacks, historic U.S. coins, and fine silver. Catch live drops on Whatnot & TikTok.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased text-relic-parchment selection:bg-relic-gold/30 selection:text-relic-goldLight">
        {children}
      </body>
    </html>
  );
}
