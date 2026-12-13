import { notFound } from 'next/navigation';
import { HoroscopePage, horoscopeMetadata, horoscopeModel } from '@/components/WeeklyHoroscopePage';

export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: 'fr' }];
}

export function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return horoscopeMetadata('fr', props);
}

export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  if (locale !== 'fr') notFound();
  return <HoroscopePage model={horoscopeModel('fr', new Date())} />;
}
