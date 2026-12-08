import type { Metadata } from "next";
import { AuthProvider } from "@/contexts/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "FIPP21 — Puxa uma cadeira",
  description: "Blackjack com amigos, em clima de boteco.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body><AuthProvider>{children}</AuthProvider></body></html>;
}
