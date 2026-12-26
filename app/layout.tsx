import type { Metadata } from "next";
import { Footer } from "@/modules/home/components/footer";
import { Navbar } from "@/modules/home/components/navbar";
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

const SITE_URL = "https://www.ecesocbitm.in";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ECE Society | BIT Mesra",
    template: "%s | ECE Society – BIT Mesra",
  },
  description:
    "Official website of ECE Society (ECESOC), Department of Electronics and Communication Engineering at BIT Mesra. Explore upcoming events, Friday Facts technical blogs, alumni, and team.",
  keywords: [
    "ECE Society",
    "ECESOC",
    "ECESOC BIT Mesra",
    "BIT Mesra",
    "Electronics and Communication Engineering",
    "Friday Facts",
    "Tech-A-Thon",
    "VLSI",
    "Embedded Systems",
    "BIT Mesra Tech Club",
  ],
  authors: [{ name: "ECE Society, BIT Mesra", url: SITE_URL }],
  creator: "ECE Society, BIT Mesra",
  publisher: "ECE Society, BIT Mesra",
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
  openGraph: {
    title: "ECE Society | BIT Mesra",
    description:
      "Empowering the next generation of engineers through technical excellence, workshops, hackathons, Friday Facts, and hardware innovation at BIT Mesra.",
    url: SITE_URL,
    siteName: "ECE Society BIT Mesra",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "ECE Society | BIT Mesra",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ECE Society | BIT Mesra",
    description:
      "Official Electronics & Communication Engineering Society at BIT Mesra — events, workshops, and Friday Facts.",
    images: ["/opengraph-image"],
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.GOOGLE_SITE_VERIFICATION.trim(),
        },
      }
    : {}),
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "ECE Society, BIT Mesra",
  alternateName: "ECESOC BIT Mesra",
  url: SITE_URL,
  logo: `${SITE_URL}/home/logo.png`,
  email: "ecesoc@bitmesra.ac.in",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Department of ECE, Birla Institute of Technology, Mesra",
    addressLocality: "Ranchi",
    addressRegion: "Jharkhand",
    postalCode: "835215",
    addressCountry: "IN",
  },
  sameAs: [
    "https://www.instagram.com/ecesociety/",
    "https://linkedin.com/company/ece-society-bit-mesra",
    "https://github.com/ecesoc",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
