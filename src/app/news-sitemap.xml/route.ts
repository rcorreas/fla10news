import { NextResponse } from 'next/server';
import { getNews } from '@/data/news';
import { getColumns } from '@/data/columns';
import { getReportagens } from '@/data/reportagens';
import { getRaiox } from '@/data/raiox';
import { getHistoryArticles } from '@/data/history';
import { absoluteUrl, siteName } from '@/lib/site';

export const dynamic = 'force-dynamic';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const [news, columns, reportagens, raiox, history] = await Promise.all([
    getNews(50),
    getColumns(20),
    getReportagens(20),
    getRaiox(20),
    getHistoryArticles(20),
  ]);

  const now = Date.now();
  const cutoff = now - 48 * 60 * 60 * 1000; // Últimas 48 horas (padrão Google News)

  const items = [
    ...news
      .filter((n) => n.status !== 'draft' && n.slug && n.publishedAt.getTime() <= now && n.publishedAt.getTime() >= cutoff)
      .map((n) => ({
        url: absoluteUrl(`/noticias/${n.slug}`),
        title: n.title,
        publishedAt: n.publishedAt,
      })),
    ...columns
      .filter((c) => c.status !== 'draft' && c.slug && c.publishedAt.getTime() <= now && c.publishedAt.getTime() >= cutoff)
      .map((c) => ({
        url: absoluteUrl(`/colunas/${c.slug}`),
        title: c.title,
        publishedAt: c.publishedAt,
      })),
    ...reportagens
      .filter((r) => r.slug && r.publishedAt.getTime() <= now && r.publishedAt.getTime() >= cutoff)
      .map((r) => ({
        url: absoluteUrl(`/reportagens/${r.slug}`),
        title: r.title,
        publishedAt: r.publishedAt,
      })),
    ...raiox
      .filter((r) => r.slug && r.publishedAt.getTime() <= now && r.publishedAt.getTime() >= cutoff)
      .map((r) => ({
        url: absoluteUrl(`/raio-x/${r.slug}`),
        title: r.title,
        publishedAt: r.publishedAt,
      })),
    ...history
      .filter((h) => h.status !== 'draft' && h.slug && h.publishedAt.getTime() <= now && h.publishedAt.getTime() >= cutoff)
      .map((h) => ({
        url: absoluteUrl(`/flahistoria/${h.slug}`),
        title: h.title,
        publishedAt: h.publishedAt,
      })),
  ].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());

  const urlNodes = items
    .map(
      (item) => `  <url>
    <loc>${escapeXml(item.url)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(siteName)}</news:name>
        <news:language>pt</news:language>
      </news:publication>
      <news:publication_date>${item.publishedAt.toISOString()}</news:publication_date>
      <news:title>${escapeXml(item.title)}</news:title>
    </news:news>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urlNodes}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
}
