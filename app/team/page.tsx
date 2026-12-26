import type { Metadata } from 'next';
import { TeamPageClient } from '@/modules/team/components/team-page-client';

export const metadata: Metadata = {
  title: 'Our Team',
  description:
    'Meet the Faculty Advisors, Office Bearers, Executive Members, Hall of Fame, and Web Contributors behind ECE Society at BIT Mesra.',
  alternates: {
    canonical: '/team',
  },
  openGraph: {
    title: 'Our Team | ECE Society – BIT Mesra',
    description:
      'Faculty advisors, student leadership body, executives, and contributors of ECE Society BIT Mesra.',
    url: 'https://www.ecesocbitm.in/team',
  },
};

export default function TeamPage() {
  return <TeamPageClient />;
}
