import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { PostHogProvider } from "@/components/analytics/PostHogProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Selah Duo — Daily 3-Min Bible Pet",
  description:
    "Co-parent a shared Lamb or Dove with one partner through a daily 3-minute Bible study & blind-reveal takeaway.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Selah Duo",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#FDF8F2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full font-sans flex justify-center items-start bg-[#EFE7DC] sm:px-4 sm:py-6 md:py-8"
      >
        <PostHogProvider>
          <div className="relative flex min-h-dvh w-full max-w-[430px] flex-col bg-[#FDF8F2] text-[#252320] sm:min-h-[calc(100dvh-3rem)] md:min-h-[calc(100dvh-4rem)] sm:rounded-[32px] sm:border sm:border-[#E2D6C5] sm:shadow-[0_20px_50px_-15px_rgba(62,50,36,0.16)] sm:overflow-x-clip">
            {children}
          </div>
        </PostHogProvider>
      </body>
    </html>
  );
}
