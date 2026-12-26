import type { Metadata } from "next";
import { AlumniHero } from "@/modules/alumni/components/alumni-hero";
import { AlumniArchive } from "@/modules/alumni/components/alumni-archive";
import { AlumniNetwork } from "@/modules/alumni/components/alumni-network";

export const metadata: Metadata = {
  title: "Alumni Network",
  description:
    "Connect with BIT Mesra ECE Society alumni working across top semiconductor, software, core electronics, and research organizations worldwide.",
  alternates: {
    canonical: "/alumni",
  },
  openGraph: {
    title: "Alumni Network | ECE Society – BIT Mesra",
    description:
      "Meet notable graduates and alumni mentors from the Department of ECE at BIT Mesra.",
    url: "https://www.ecesocbitm.in/alumni",
  },
};

export default function AlumniPage() {
  return (
    <main className="min-h-screen bg-[#080808] text-white pt-24 pb-32">
      <AlumniHero />
      <AlumniArchive />
      <AlumniNetwork />
    </main>
  );
}
