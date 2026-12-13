import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
 title:"VS Grand | Menu",description:"Order at your table at VS Grand",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
