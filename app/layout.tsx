import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Mascot } from "@/components/mascot";
import { USER } from "@/data/user";
import { SOCIAL_LINKS } from "@/data/social-links";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "June Chakma — Fullstack Developer",
    template: "%s — June Chakma",
  },
  description: SITE_DESCRIPTION,
  applicationName: "June Chakma",
  authors: [{ name: "June Chakma", url: SITE_URL }],
  creator: "June Chakma",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "June Chakma",
    title: "June Chakma — Fullstack Developer",
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@junechakma",
    title: "June Chakma — Fullstack Developer",
    description: SITE_DESCRIPTION,
  },
};

// Structured data so search engines can tie the name to the profiles and roles.
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: USER.name,
  url: SITE_URL,
  image: `${SITE_URL}${USER.avatarLight}`,
  jobTitle: "Fullstack Developer",
  email: `mailto:${USER.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
  worksFor: [{ "@type": "Organization", name: "Wydiz" }, { "@type": "Organization", name: "UCSI University Bangladesh" }],
  alumniOf: { "@type": "CollegeOrUniversity", name: "University of Frontier Technology, Bangladesh" },
  knowsAbout: ["Next.js", "React", "Node.js", "Flutter", "TypeScript", "Chakma language computing"],
  sameAs: SOCIAL_LINKS.map((l) => l.href),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col bg-background">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
        />
        <Providers>
          <SiteHeader />
          <main className="max-w-screen overflow-x-hidden px-2 flex-1">
            {children}
          </main>
          <SiteFooter />
          <Mascot />
        </Providers>
      </body>
    </html>
  );
}
