import type { Metadata } from 'next';

import type { KaomojiItem } from '@/types/Kaomoji';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://kaomojilab.vercel.app'
).replace(/\/$/, '');

export const SITE_URL_OBJ = new URL(`${SITE_URL}/`);
export const OG_IMAGE_URL = `${SITE_URL}/images/og-image.png`;
export const SITE_NAME = '顏文字實驗室';

export const formatRoundedCount = (total: number): string => {
  if (total < 100) return `${total}`;
  const rounded = Math.floor(total / 100) * 100;
  return `${rounded.toLocaleString()}+`;
};

interface OgTwitterOptions {
  title: string;
  description: string;
  path: string;
}

export const buildOgAndTwitter = ({
  title,
  description,
  path,
}: OgTwitterOptions): Pick<Metadata, 'openGraph' | 'twitter'> => ({
  openGraph: {
    title,
    description,
    url: path,
    siteName: SITE_NAME,
    locale: 'zh_TW',
    type: 'website',
    images: [
      {
        url: OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [OG_IMAGE_URL],
  },
});

export const buildWebsiteJsonLd = (description: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      alternateName: 'Kaomoji Lab',
      description,
      inLanguage: 'zh-TW',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: 'Kaomoji Lab',
      url: `${SITE_URL}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/icons/icon-512x512.png`,
        width: 512,
        height: 512,
      },
    },
  ],
});

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const buildFaqJsonLd = (items: FaqItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
});

export const HOME_FAQ_ITEMS: FaqItem[] = [
  {
    question: '顏文字怎麼複製貼上到 Threads、IG 或 LINE？',
    answer:
      '在顏文字實驗室中，直接點擊任何一個喜歡的顏文字即可自動複製到剪貼簿，接著到 Threads、Instagram 限動／留言、LINE 或 Dcard 貼上就能立即使用，免安裝任何輸入法或 App。',
  },
  {
    question: '如何快速找到特定情緒或動作的顏文字？',
    answer:
      '你可以直接在首頁搜尋框輸入中文口語（例如「貓咪」「哭哭」「翻桌」「比中指」），也支援空白複合搜尋（例如「貓 開心」「兔子 睡覺」）與減號排除（例如「生氣 -翻桌」），或從下方分類與熱門標籤瀏覽。',
  },
  {
    question: '為什麼部分特殊顏文字在某些手機上會顯示成方框？',
    answer:
      '少數冷門顏文字使用了特定 Unicode 罕見字元，若裝置系統字型尚未收錄就會顯示成空白方框。建議優先挑選常見符號組成的顏文字，或在不同裝置貼上前先預覽確認。',
  },
  {
    question: '可以免費商用或用在社群貼文與個人簡介嗎？',
    answer:
      '可以！顏文字是由標準 Unicode 文字與標點符號組合而成，可自由免費使用於社群貼文、Instagram 自我介紹、YouTube 留言、聊天訊息與筆記排版。',
  },
];

export const GENERATOR_FAQ_ITEMS: FaqItem[] = [
  {
    question: '顏文字產生器怎麼使用？',
    answer:
      '在輸入框中打入你現在的心情、動作或動物關鍵字（例如「開心 貓咪」「好累想睡」「生氣」），或直接點擊下方的情緒快捷標籤，系統會即時推薦最符合情境的顏文字，點擊即可一鍵複製。',
  },
  {
    question: '產生器與首頁搜尋有什麼不同？',
    answer:
      '顏文字產生器針對日常對話與社群常用情境精選高人氣顏文字，並支援自然語意關鍵字與心情標籤快速配對；若想從超過 15,900 款完整顏文字庫中深入挖寶，可回到首頁、分類頁或標籤頁探索。',
  },
  {
    question: '找不到完全符合的顏文字怎麼辦？',
    answer:
      '你可以嘗試換個相近的情緒詞，或前往「分類一覽」與「標籤一覽」頁面，透過動作、動物、愛心、無言、裝飾等細分標籤組合尋找更多冷門特殊顏文字。',
  },
];

export const buildBreadcrumbJsonLd = (items: BreadcrumbItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: `${SITE_URL}${item.path === '/' ? '/' : item.path}`,
  })),
});

interface CollectionPageJsonLdOptions {
  name: string;
  description: string;
  path: string;
  itemCount: number;
  sampleItems?: KaomojiItem[];
  breadcrumbs: BreadcrumbItem[];
}

export const buildCollectionPageJsonLd = ({
  name,
  description,
  path,
  itemCount,
  sampleItems = [],
  breadcrumbs,
}: CollectionPageJsonLdOptions) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}${path}#webpage`,
      url: `${SITE_URL}${path}`,
      name,
      description,
      inLanguage: 'zh-TW',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      ...(sampleItems.length > 0
        ? {
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: itemCount,
              itemListElement: sampleItems.slice(0, 10).map((item, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: item.text,
              })),
            },
          }
        : {}),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: `${SITE_URL}${crumb.path === '/' ? '/' : crumb.path}`,
      })),
    },
  ],
});

export const buildGeneratorJsonLd = (description: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      '@id': `${SITE_URL}/generator#webapp`,
      url: `${SITE_URL}/generator`,
      name: `顏文字產生器 - ${SITE_NAME}`,
      description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      inLanguage: 'zh-TW',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'TWD',
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: '顏文字產生器',
          item: `${SITE_URL}/generator`,
        },
      ],
    },
  ],
});
