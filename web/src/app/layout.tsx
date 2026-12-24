import type { Metadata } from "next";
import "../ui/assets/styles/global.css";

export const metadata: Metadata = {
  title: "Senbet",
  description: "Senbet Timhirt Bet management system",
  icons: { icon: "/images/logo.svg" },
};

// The frame around every page.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
