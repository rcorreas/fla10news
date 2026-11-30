import { garantirSessaoServidor } from '@/lib/server-session';
import { CommentsSection } from '@/components/comments-section';

import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { getColumnBySlug, getAllColumnSlugs, getColumns } from '@/data/columns'
import type { Metadata, ResolvingMetadata } from 'next'
import { format, differenceInMinutes, differenceInHours, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { AdBanner } from '@/components/ad-banner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Clock, Eye, MessageSquare } from 'lucide-react'
import { slugify, formatPublishedTime , getSocialMetaImageUrl } from '@/lib/utils';
import { ShareButton } from '@/components/share-button'
import { insertVideoIntoContent } from '@/lib/youtube'
import { AdsKeeperWidget } from '@/components/adskeeper-widget'
import { ArticleShareButton } from '@/components/article-share-button'
import { RichTextRenderer } from '@/components/rich-text-renderer'
import { JsonLd } from '@/components/json-ld'
import { absoluteUrl, siteName, truncateDescription } from '@/lib/site'
import { PreviewBar } from '@/components/admin/preview-bar'
import { publishDraftActionColumn } from "@/app/admin/colunas/actions";

export const revalidate = 3600; // Revalidate at most every hour

// Helper function to generate slugs
function generateSlug(name: string): string {
    return name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, '-')
        .replace(/[^\w-]+/g, '');
}

// This generates the routes at build time
export async function generateStaticParams() {
  const columns = await getAllColumnSlugs();
  return columns.map((column) => ({
    slug: column.slug,
  }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const column = await getColumnBySlug(slug);

  if (!column) {
    return {
      title: 'Coluna não encontrada',
    }
  }

  const desc = column.metaDescription || truncateDescription(column.excerpt || column.content || '');
  const url = absoluteUrl(`/colunas/${column.slug}`);
  const metaTitle = column.metaTitle || column.title;
  let imageUrl = column.columnImage || '';

  if (!imageUrl) {
      if (column.columnName === "É Mengão na veia!!!") {
          imageUrl = "https://i.postimg.cc/YCT3F8nY/Chat-GPT-Image-9-de-jul-de-2025-23-06-12-removebg-preview.png";
      } else if (column.columnName === "Cesta de Três") {
          imageUrl = "https://i.postimg.cc/YCBZF1X4/Chat-GPT-Image-9-de-jul-de-2025-23-25-49-removebg-preview.png";
      } else if (column.columnName === "Panorama do Canela") {
          imageUrl = "https://i.imgur.com/Ivq88KP.png";
      } else if (column.columnName === "Na Pena do Urubu") {
          imageUrl = "https://i.imgur.com/ICtiAp0.png";
      } else {
          imageUrl = column.authorImage || '/imagem-canal.png';
      }
  }

  const socialImageUrl = getSocialMetaImageUrl(imageUrl);

  return {
    title: metaTitle,
    description: desc,
    keywords: [column.focusKeyword || '', ...(column.secondaryKeywords || '').split(',').map(k => k.trim())].filter(Boolean),
    robots: column.status === 'draft'
      ? { index: false, follow: false }
      : { index: true, follow: true, 'max-image-preview': 'large' },
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: metaTitle,
      description: desc,
      url,
      images: [
        {
          url: socialImageUrl,
          secureUrl: socialImageUrl,
          width: 1200,
          height: 630,
          alt: metaTitle,
        }
      ],
      type: 'article',
      publishedTime: column.publishedAt.toISOString(),
      authors: [column.author],
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: desc,
      images: [socialImageUrl],
    },
  }
}



import { db } from '@/lib/firebase'
import { doc, updateDoc, increment } from 'firebase/firestore/lite'

export default async function ColumnPage({ 
  params,
  searchParams 
}: { 
  params: Promise<{ slug: string }>,
  searchParams: Promise<{ preview?: string }>
}) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const column = await getColumnBySlug(slug)
  const allColumns = await getColumns(3); 
  
  if (!column) {
    notFound()
  }

  const isDraft = column.status === 'draft' || column.publishedAt > new Date();

  if (isDraft && preview !== '1') {
      return (
       <div className="container mx-auto py-32 text-center flex flex-col items-center justify-center min-h-[50vh]">
          <h1 className="text-2xl md:text-3xl font-bold text-muted-foreground">
             Matéria em construção, aguarde alguns minutos e ela estará disponível online
          </h1>
       </div>
      );
  }
  
  // Increment dynamic view count in Firebase asynchronously (non-blocking for SSR)
  void (async () => {
    try {
      const columnRef = doc(db, 'columns', column.id);
      await garantirSessaoServidor();
      await updateDoc(columnRef, {
        views: increment(1)
      });
    } catch (err) {
      console.error("Error incrementing column views:", err);
    }
    try {
      const { incrementDailyViews } = await import('@/data/analytics');
      await incrementDailyViews();
    } catch (err) {
      console.error("Error incrementing daily views:", err);
    }
  })();
  
  const otherColumns = allColumns.filter(c => c.id !== column.id).slice(0, 2);
  const columnDate = format(column.publishedAt, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
  const authorSlug = generateSlug(column.author);
  const columnUrl = absoluteUrl(`/colunas/${column.slug}`);
  const columnDescription = truncateDescription(column.excerpt || column.content || '');

  const parseContent = (content: string): string[] => {
      // Process shortcodes globally first!
      let processed = content.replace(/\[img(?: credit="([^"]*)")?\](.*?)\[\/img\]/gi, (match, credit, url) => {
        if (credit) {
          return `<figure class="my-6"><img src="${url}" alt="Imagem inserida" class="block w-[70%] mx-auto h-auto rounded-lg shadow-md" /><figcaption class="text-center text-sm text-muted-foreground mt-2">Foto: ${credit}</figcaption></figure>`;
        }
        return `<img src="${url}" alt="Imagem inserida" class="block w-[70%] mx-auto h-auto rounded-lg shadow-md my-6" />`;
      });

      // If content has </p> tags, split by them safely
      if (processed.toLowerCase().includes('</p>')) {
          const parts = processed.split(/(<\/p>)/i);
          const result = [];
          let current = '';
          for (const part of parts) {
              current += part;
              if (part.toLowerCase() === '</p>') {
                  result.push(current.trim());
                  current = '';
              }
          }
          if (current.trim().length > 0) {
              result.push(current.trim());
          }
          return result;
      }
      
      // If content is plain text with double newlines
      if (processed.includes('\n\n')) {
          return processed.split('\n\n').map(p => p.trim()).filter(p => p.length > 0).map(p => {
              if (p.startsWith('<div') || p.startsWith('<table') || p.startsWith('<iframe') || p.startsWith('<blockquote') || p.startsWith('<script') || p.startsWith('<img')) {
                  return p;
              }
              return `<p>${p.replace(/\n/g, '<br/>')}</p>`;
          });
      }

      // If content has single newlines
      if (processed.includes('\n')) {
          return processed.split('\n').map(p => p.trim()).filter(p => p.length > 0).map(p => {
              if (p.startsWith('<div') || p.startsWith('<table') || p.startsWith('<iframe') || p.startsWith('<blockquote') || p.startsWith('<script') || p.startsWith('<img')) {
                  return p;
              }
              return `<p>${p}</p>`;
          });
      }

      // Fallback
      return [processed];
  };

  const rawContent = column.content ? insertVideoIntoContent(column.content, column.videoUrl) : '';
  const parsedContent = rawContent ? parseContent(rawContent).join('\n') : '';

  return (
    <>
      {preview === '1' && isDraft && (
        <PreviewBar articleId={column.id} slug={column.slug} editPath={`/admin/colunas/edit/${column.id}`} publishAction={publishDraftActionColumn} />
      )}
    <div className="container mx-auto max-w-4xl py-12">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: column.title,
            description: columnDescription,
            image: [column.columnImage || column.authorImage],
            datePublished: column.publishedAt.toISOString(),
            dateModified: column.publishedAt.toISOString(),
            author: {
              '@type': 'Person',
              name: column.author,
              url: absoluteUrl(`/autores/${authorSlug}`),
            },
            publisher: {
              '@type': 'Organization',
              name: siteName,
              logo: {
                '@type': 'ImageObject',
                url: absoluteUrl('/icon.png'),
              },
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': columnUrl,
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: absoluteUrl('/'),
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Colunas',
                item: absoluteUrl('/colunas'),
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: column.title,
                item: columnUrl,
              },
            ],
          }
        ]}
      />
      <div className="mb-8 flex justify-center px-4">
        <a href="https://meli.la/1yUshX3" target="_blank" rel="noopener noreferrer" className="block w-full max-w-[728px] hover:opacity-90 transition-opacity">
          <Image src="https://i.imgur.com/JzHwtHD.jpeg" alt="Publicidade" width={728} height={90} className="w-full h-auto rounded-lg shadow-md border border-border" />
        </a>
      </div>
      <article>
        <header className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <Badge variant="default">{column.category}</Badge>
            <ArticleShareButton title={column.title} slug={column.slug} type="colunas" />
          </div>
          <div className="relative flex items-center justify-center h-40">
            {column.columnImage ? (
                <div className="absolute left-[-30px] h-40 w-40 flex-shrink-0">
                    <Image src={column.columnImage} alt={`Ilustração da coluna ${column.columnName}`} fill className="object-contain" unoptimized />
                </div>
            ) : (
                <>
                    {column.columnName === "É Mengão na veia!!!" && (
                        <div className="absolute left-[-30px] h-40 w-40 flex-shrink-0">
                            <Image
                            src="https://i.postimg.cc/YCT3F8nY/Chat-GPT-Image-9-de-jul-de-2025-23-06-12-removebg-preview.png"
                            alt="Ilustração da coluna É Mengão na veia!!!"
                            fill
                            className="object-contain"
                            />
                        </div>
                    )}
                    {column.columnName === "Cesta de Três" && (
                        <div className="absolute left-[-30px] h-52 w-52 flex-shrink-0">
                            <Image
                            src="https://i.postimg.cc/YCBZF1X4/Chat-GPT-Image-9-de-jul-de-2025-23-25-49-removebg-preview.png"
                            alt="Ilustração da coluna Cesta de Três"
                            fill
                            className="object-contain"
                            />
                        </div>
                    )}
                    {column.columnName === "Panorama do Canela" && (
                      <div className="absolute left-[-30px] h-40 w-40 flex-shrink-0">
                        <Image src="https://i.imgur.com/Ivq88KP.png" alt="Panorama do Canela" fill className="object-contain" />
                      </div>
                    )}
                    {column.columnName === "Na Pena do Urubu" && (
                      <div className="absolute left-[-30px] h-40 w-40 flex-shrink-0">
                        <Image src="https://i.imgur.com/ICtiAp0.png" alt="Ilustração da coluna Na Pena do Urubu" fill className="object-contain" />
                      </div>
                    )}
                </>
            )}
<Link href={`/colunas/caderno/${slugify(column.columnName)}`} className="hover:underline transition-all">
    <p className="font-sans text-6xl font-bold text-primary text-center">{column.columnName}</p>
</Link>
          </div>
          <Separator className="my-4" />
          <h1 className="font-headline text-3xl md:text-4xl font-bold leading-tight">{column.title}</h1>
          <div className="flex items-center justify-start gap-4 mt-4">
            <Link href={`/autores/${authorSlug}`}>
              <Avatar className="h-16 w-16">
                <AvatarImage src={column.authorImage} alt={column.author} />
                <AvatarFallback>{column.author.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
            </Link>
            <div className="text-sm">
                <p className="font-bold text-base text-foreground">
                    <Link href={`/autores/${authorSlug}`} className="hover:text-primary transition-colors">
                        Por {column.author}
                    </Link>
                </p>
                {column.authorLink && (
                    <a href={column.authorLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline transition-colors text-muted-foreground">
                        @{column.author.toLowerCase().replace(/\s+/g, '')}
                    </a>
                )}
              <div className="flex items-center gap-4 text-muted-foreground mt-1">
                <p>{columnDate}</p>
                <div className="flex items-center gap-1.5">
                    <Eye className="h-4 w-4" />
                    <span>{column.views || 0} acessos</span>
                </div>
                <a href="#comentarios" className="flex items-center gap-1.5 hover:text-[#FF073A] transition-colors">
                    <MessageSquare className="h-4 w-4" />
                    <span>{column.commentsCount || 0} {(column.commentsCount || 0) === 1 ? 'comentário' : 'comentários'}</span>
                </a>
              </div>
            </div>
          </div>
        </header>
        
        {parsedContent && (
          <div className="text-lg space-y-6 [&_h3]:text-2xl [&_h3]:font-headline [&_h3]:font-bold [&_h3]:my-4 [&_strong]:font-bold [&_a]:text-[#ff073a] [&_a]:font-bold [&_a]:hover:underline">
            <RichTextRenderer 
                content={parsedContent} 
                adSlot={<AdsKeeperWidget widgetId="2046582" />}
            />
          </div>
        )}

        {column.authorDescription && (
          <div className="mt-12 mb-8 p-6 bg-muted/30 rounded-lg border border-border">
            <h3 className="text-lg font-bold font-headline mb-2 text-primary">Sobre {column.author}</h3>
            <p className="text-muted-foreground leading-relaxed text-base">
              {column.authorDescription}
            </p>
          </div>
        )}

        <div className="mt-12 pt-8 border-t flex flex-col items-center gap-6">
            <AdBanner width={728} height={90} />
            <AdsKeeperWidget widgetId="2046585" />
        </div>
      </article>

      <CommentsSection
        articleType="colunas"
        articleId={column.id}
        articleSlug={column.slug}
        articleTitle={column.title}
      />

      {otherColumns.length > 0 && (
        <section className="mt-12 pt-8 border-t">
          <h2 className="text-3xl font-headline font-bold mb-6">Outras Colunas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {otherColumns.map((col) => (
                <Card key={col.slug} className="relative flex flex-col group transition-all duration-300 hover:shadow-primary-lg hover:-translate-y-1">
                    <ShareButton title={col.title} slug={col.slug} type="colunas" />
                    <CardHeader>
                        <div className="flex items-center justify-between mb-4">
                            <Badge variant="default">{col.category}</Badge>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                <span>{formatPublishedTime(col.publishedAt)}</span>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <Avatar className="h-12 w-12 border-2 border-primary/20">
                                <AvatarImage src={col.authorImage} alt={col.author} />
                                <AvatarFallback>{col.author.slice(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div>
                                <Link href={`/colunas/caderno/${slugify(col.columnName)}`} className="hover:underline">
                                    <p className="font-bold text-primary">{col.columnName}</p>
                                </Link>
                                <p className="text-sm text-muted-foreground">Por {col.author}</p>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="flex-grow space-y-2">
                        <CardTitle className="text-xl font-bold font-body leading-tight">
                            <Link href={`/colunas/${col.slug}`} className="hover:text-[#FF073A] transition-colors duration-200">
                            {col.title}
                            </Link>
                        </CardTitle>
                        <p className="text-muted-foreground text-sm line-clamp-3">"{col.excerpt}"</p>
                    </CardContent>
                </Card>
            ))}
          </div>
        </section>
      )}

      <div className="mt-12">
        <AdBanner width={728} height={90} />
      </div>
    </div>
    </>
  )
}
