import { Dock } from "@/components/layout/dock";
import { AppModals } from "@/components/layout/app-modals";
import { BackgroundMusic } from "@/components/layout/background-music";
import { MobileTopChrome } from "@/components/layout/mobile-top-chrome";
import { SectionProgressRail } from "@/components/layout/section-progress-rail";
import { SplashScreen } from "@/components/layout/splash-screen";
import { ActiveSectionProvider } from "@/components/providers/active-section-provider";
import { HeroModeProvider } from "@/components/providers/hero-mode-provider";
import { absoluteUrl, siteConfig } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.shortName,
  title: {
    default: `${siteConfig.name} | ${siteConfig.role}`,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.url,
    siteName: `${siteConfig.name} Portfolio`,
    title: `${siteConfig.name} | ${siteConfig.role}`,
    description: siteConfig.description,
    images: [
      {
        url: siteConfig.image,
        width: 1200,
        height: 1200,
        alt: `${siteConfig.name} portrait`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | ${siteConfig.role}`,
    description: siteConfig.description,
    images: [absoluteUrl(siteConfig.image)],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "portfolio",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0d0d10",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: siteConfig.name,
        alternateName: ["Bao Trong", "NHBT", "Nguyễn Huỳnh Bảo Trọng"],
        url: siteConfig.url,
        image: absoluteUrl(siteConfig.image),
        jobTitle: siteConfig.role,
        email: `mailto:${siteConfig.email}`,
        sameAs: [siteConfig.github, siteConfig.linkedin, siteConfig.messenger],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Ho Chi Minh City",
          addressCountry: "VN",
        },
      },
      {
        "@type": "WebSite",
        name: `${siteConfig.name} Portfolio`,
        url: siteConfig.url,
        inLanguage: ["en", "vi"],
      },
    ],
  };

  return (
    <html lang={locale} className="dark" style={{ colorScheme: "dark" }} suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/models/macbook.glb"
          as="fetch"
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ActiveSectionProvider>
            <HeroModeProvider>
              <SplashScreen>{children}</SplashScreen>
              <MobileTopChrome />
              <Dock />
              <SectionProgressRail />
              <BackgroundMusic />
              <AppModals />
            </HeroModeProvider>
          </ActiveSectionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
