import Screen, { tonightMetadata } from '@/components/TonightSkyScreen';

export const dynamic = 'force-dynamic';

export function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return tonightMetadata(props);
}

export default function Page(props: { params: Promise<{ locale: string }> }) {
  return <Screen {...props} slug="ciel-ce-soir" />;
}
