import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rivernova",
  description: "Turn scattered student exports into weekly transfer action. Transfer Watch runs in your browser; student data never leaves it.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
