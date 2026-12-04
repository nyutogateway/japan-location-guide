import locationsJson from '../data/locations.json';
import newsJson from '../data/news.json';
import pagesJson from '../data/pages.json';
import taxJson from '../data/taxonomies.json';
import siteJson from '../data/site.json';

export interface Contact {
  person?: string;
  phone?: string;
  email?: string;
  company?: string;
  companyUrl?: string;
  other?: string;
}

export interface Location {
  id: number;
  slug: string;
  no: string;
  title: string;
  excerpt: string;
  date: string;
  modified: string;
  areas: string[];
  types: string[];
  conditions: string[];
  photos: string[];
  businessHours?: string;
  parkingCount?: number;
  shootingHours?: string;
  address?: string;
  areaSize?: number;
  closedDay?: string;
  other: string;
  contact: Contact;
}

export interface News {
  slug: string;
  title: string;
  date: string;
  content: string;
}

export interface Term {
  slug: string;
  name: string;
}
export interface AreaGroup extends Term {
  children: Term[];
}

export const site = siteJson;
export const locations = (locationsJson as Location[])
  .slice()
  .sort((a, b) => b.date.localeCompare(a.date));
export const news = (newsJson as News[]).slice().sort((a, b) => b.date.localeCompare(a.date));
export const pages = pagesJson as Record<string, { title: string; content: string }>;
export const taxonomies = taxJson as { area: AreaGroup[]; type: Term[]; condition: Term[] };

export const locationUrl = (l: Location) => `/location/${l.slug}/`;
export const newsUrl = (n: News) => `/news/${n.slug}/`;

export const firstPhoto = (l: Location) => l.photos[0] ?? '';

const allAreaTerms: Term[] = taxonomies.area.flatMap((g) => [g, ...g.children]);
const termName = (list: Term[], slug: string) => list.find((t) => t.slug === slug)?.name ?? slug;
export const areaName = (slug: string) => termName(allAreaTerms, slug);
export const typeName = (slug: string) => termName(taxonomies.type, slug);
export const conditionName = (slug: string) => termName(taxonomies.condition, slug);

/** 子エリア（都道府県・区）だけを返す。親（東京都・関東など）は除く */
export const childAreas = (l: Location) =>
  l.areas.filter((a) => !taxonomies.area.some((g) => g.slug === a));

/** 件数は投稿データから算出（WPのcountと違い、常に実データと一致） */
export const countBy = (key: 'areas' | 'types' | 'conditions', slug: string) =>
  locations.filter((l) => l[key].includes(slug)).length;

export const formatDate = (iso: string, sep = '.') => {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return [y, m, d].join(sep);
};
export const formatDateJa = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${y}年${m}月${d}日`;
};

/** 抜粋が空の施設が多いので、無い場合は「エリア / タイプ」で代替 */
export const summary = (l: Location) => {
  if (l.excerpt) return l.excerpt;
  const parts = [childAreas(l).map(areaName).join('・'), l.types.map(typeName).join('・')].filter(Boolean);
  return parts.join(' / ');
};

export const stripHtml = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export const truncate = (s: string, n = 110) => (s.length > n ? s.slice(0, n) + '…' : s);
