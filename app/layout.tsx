import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { DarkModeProvider } from "@/components/DarkModeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "EasySplit - Receipt Splitting Made Simple",
  description: "Automated receipt splitting with OpenAI GPT-4o Vision parsing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className="antialiased">
          <DarkModeProvider>{children}</DarkModeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
