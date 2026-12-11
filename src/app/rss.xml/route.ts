import { NextResponse } from 'next/server';
import { getNews } from '@/data/news';
import { getColumns } from '@/data/columns';
import { getReportagens } from '@/data/reportagens';
import { getRaiox } from '@/data/raiox';
import { getHistoryArticles } from '@/data/history';
import { absoluteUrl, siteName, siteUrl, truncateDescription } from '@/lib/site';
import { getSocialMetaImageUrl } from '@/lib/utils';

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
    getNews(30),
    getColumns(10),
    getReportagens(10),
    getRaiox(10),
    getHistoryArticles(10),
  ]);

  const now = new Date();
  const isPublished = (item: { status?: string; slug?: string; publishedAt: Date }) =>
    Boolean(item.slug) && item.status !== 'draft' && item.publishedAt <= now;

  const items = [
    ...news.filter(isPublished).map((n) => ({
      title: n.title,
      url: absoluteUrl(`/noticias/${n.slug}`),
      description: truncateDescription(n.metaDescription || n.excerpt || n.content || ''),
      publishedAt: n.publishedAt,
      category: n.category || n.mainCategory || 'Notícias',
      image: getSocialMetaImageUrl(n.image),
    })),
    ...columns.filter(isPublished).map((c) => ({
      title: c.title,
      url: absoluteUrl(`/colunas/${c.slug}`),
      description: truncateDescription(c.metaDescription || c.excerpt || c.content || ''),
      publishedAt: c.publishedAt,
      category: c.columnName || 'Colunas',
      image: getSocialMetaImageUrl(c.columnImage || c.authorImage),
    })),
    ...reportagens
      .filter((r) => Boolean(r.slug) && r.publishedAt <= now)
      .map((r) => ({
        title: r.title,
        url: absoluteUrl(`/reportagens/${r.slug}`),
        description: truncateDescription(r.metaDescription || r.excerpt || r.content || ''),
        publishedAt: r.publishedAt,
        category: r.category || 'Reportagens',
        image: getSocialMetaImageUrl(r.image),
      })),
    ...raiox
      .filter((r) => Boolean(r.slug) && r.publishedAt <= now)
      .map((r) => ({
        title: r.title,
        url: absoluteUrl(`/raio-x/${r.slug}`),
        description: truncateDescription(r.metaDescription || r.excerpt || r.content || ''),
        publishedAt: r.publishedAt,
        category: r.category || 'Raio-X',
        image: getSocialMetaImageUrl(r.image),
      })),
    ...history.filter(isPublished).map((h) => ({
      title: h.title,
      url: absoluteUrl(`/flahistoria/${h.slug}`),
      description: truncateDescription(h.metaDescription || h.subtitle || h.content || ''),
      publishedAt: h.publishedAt,
      category: 'Flamengo na História',
      image: getSocialMetaImageUrl(h.image),
    })),
  ]
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, 50);

  const itemsXml = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.url)}</link>
      <guid isPermaLink="true">${escapeXml(item.url)}</guid>
      <pubDate>${item.publishedAt.toUTCString()}</pubDate>
      <category>${escapeXml(item.category)}</category>
      <description>${escapeXml(item.description)}</description>
      <enclosure url="${escapeXml(item.image)}" length="0" type="image/jpeg" />
      <media:content url="${escapeXml(item.image)}" medium="image" type="image/jpeg" />
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Últimas notícias do Flamengo, análises táticas, colunas e história do Mengão.</description>
    <language>pt-BR</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(absoluteUrl('/rss.xml'))}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
}
