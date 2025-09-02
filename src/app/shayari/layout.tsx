import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shayari Categories | RuroWorld',
  description: 'Explore Shayari by categories like love, friendship, sad, and more.',
};

export default function ShayariLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
