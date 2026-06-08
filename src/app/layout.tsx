import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { LanguageProvider } from "@/context/LanguageContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Yogakshema Sabha — Kerala Namboodiri Community",
    template: "%s | Yogakshema Sabha",
  },
  description:
    "The statewide platform of the Yogakshema Sabha — connecting Namboodiri families across all 14 districts of Kerala through their local upasabhas.",
  keywords: ["Yogakshema Sabha", "Namboodiri", "Kerala", "Brahmin community", "upasabha"],
  openGraph: {
    title: "Yogakshema Sabha",
    description: "The statewide platform connecting Namboodiri families across Kerala.",
    url: appUrl,
    siteName: "Yogakshema Sabha",
    locale: "en_IN",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Read ml_enabled from settings — drives the LanguageProvider
  let mlEnabled = false;
  try {
    const admin = supabaseAdmin();
    const { data } = await admin
      .from("settings")
      .select("value")
      .eq("key", "ml_enabled")
      .maybeSingle();
    mlEnabled = data?.value === "true";
  } catch {
    // Settings table unreachable at build time — default to false
  }

  return (
    <html lang={mlEnabled ? "ml" : "en"} className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full antialiased">
        <LanguageProvider mlEnabled={mlEnabled}>
          {children}
        </LanguageProvider>
        <Toaster
          position="top-center"
          toastOptions={{ duration: 4000, style: { fontSize: "0.875rem" } }}
        />
      </body>
    </html>
  );
}
