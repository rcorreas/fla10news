import type { MetadataRoute } from 'next';
import { getNews } from '@/data/news';
import { getColumns } from '@/data/columns';
import { getHistoryArticles } from '@/data/history';
import { getVideos } from '@/data/videos';
import { getVozTorcedores } from '@/data/voz-torcedor';
import { getReportagens } from '@/data/reportagens';
import { getRaiox } from '@/data/raiox';
import { getTirinhas } from '@/data/tirinhas';
import { getAuthors } from '@/data/authors';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

const staticRoutes = [
  '/',
  '/noticias',
  '/colunas',
  '/reportagens',
  '/raio-x',
  '/tirinhas',
  '/videos',
  '/flahistoria',
  '/voz-torcedor',
  '/futebol',
  '/basquete',
  '/volei',
  '/e-sports',
  '/olimpicos',
  '/historia',
  '/titulos',
  '/estadio',
  '/ct',
  '/socio-torcedor',
  '/quem-somos',
  '/contato',
  '/fale-conosco',
  '/trabalhe-conosco',
  '/responsabilidade',
  '/politica-de-privacidade',
  '/termos-de-uso',
  '/politica-de-cookies',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [news, columns, history, videos, vozTorcedor, reportagens, raiox, tirinhas, authors] =
    await Promise.all([
      getNews(120),
      getColumns(80),
      getHistoryArticles(50),
      getVideos(60),
      getVozTorcedores(60),
      getReportagens(50),
      getRaiox(50),
      getTirinhas(50),
      getAuthors(),
    ]);

  const now = new Date();
  const isPublished = (item: { status?: string; publishedAt: Date }) =>
    item.status !== 'draft' && item.publishedAt <= now;

  const latestDate = news.find(isPublished)?.publishedAt || new Date('2026-01-01T00:00:00Z');

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: absoluteUrl(route),
    lastModified: latestDate,
    changeFrequency: route === '/' || route === '/noticias' ? 'hourly' : 'daily',
    priority: route === '/' ? 1 : 0.8,
  }));

  const dynamicEntries: MetadataRoute.Sitemap = [
    ...news.filter(isPublished).map((item) => ({
      url: absoluteUrl(`/noticias/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    })),
    ...columns.filter(isPublished).map((item) => ({
      url: absoluteUrl(`/colunas/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...reportagens.filter((item) => item.slug).map((item) => ({
      url: absoluteUrl(`/reportagens/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...raiox.filter((item) => item.slug).map((item) => ({
      url: absoluteUrl(`/raio-x/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...history.filter(isPublished).map((item) => ({
      url: absoluteUrl(`/flahistoria/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...videos.filter(isPublished).map((item) => ({
      url: absoluteUrl(`/videos/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...vozTorcedor.filter(isPublished).map((item) => ({
      url: absoluteUrl(`/voz-torcedor/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...tirinhas.filter((item) => item.slug).map((item) => ({
      url: absoluteUrl(`/tirinhas/${item.slug}`),
      lastModified: item.publishedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...authors.filter((a) => a.slug).map((a) => ({
      url: absoluteUrl(`/autor/${a.slug}`),
      lastModified: latestDate,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
  ];

  return [...staticEntries, ...dynamicEntries];
}
