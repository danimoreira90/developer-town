import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Star Wars Starships",
  description: "Authenticated starships table with manufacturer filter.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
