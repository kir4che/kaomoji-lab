import type { Metadata } from 'next';

import JsonLd from '@/components/atoms/JsonLd';
import Breadcrumb from '@/components/molecules/Breadcrumb';
import FaqSection from '@/components/molecules/FaqSection';
import { t } from '@/lib/i18n';
import {
  buildFaqJsonLd,
  buildGeneratorJsonLd,
  buildOgAndTwitter,
  GENERATOR_FAQ_ITEMS,
  SITE_NAME,
} from '@/lib/seo';
import type { Language } from '@/types/Language';

import GeneratorPage from './client';

export const dynamic = 'force-static';

export async function generateMetadata(): Promise<Metadata> {
  const lang: Language = 'zh-tw';
  const title = t('metaGeneratorTitle', lang);
  const description = t('metaGeneratorDescription', lang);

  return {
    title,
    description,
    keywords: t('metaGeneratorKeywords', lang).split(','),
    alternates: {
      canonical: '/generator',
    },
    ...buildOgAndTwitter({
      title: t('metaGeneratorOgTitle', lang),
      description: t('metaGeneratorOgDescription', lang),
      path: '/generator',
    }),
  };
}

const GeneratorPageContainer = async () => {
  const description = t('metaGeneratorDescription', 'zh-tw');
  const breadcrumbs = [
    { name: SITE_NAME, path: '/' },
    { name: '顏文字產生器', path: '/generator' },
  ];

  return (
    <>
      <JsonLd data={buildGeneratorJsonLd(description)} />
      <JsonLd data={buildFaqJsonLd(GENERATOR_FAQ_ITEMS)} />
      <Breadcrumb items={breadcrumbs} />
      <GeneratorPage />
      <FaqSection title="顏文字產生器常見問題" items={GENERATOR_FAQ_ITEMS} className="px-4" />
    </>
  );
};

export default GeneratorPageContainer;
