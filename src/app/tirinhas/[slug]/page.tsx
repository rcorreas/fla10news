import { garantirSessaoServidor } from '@/lib/server-session';
import { CommentsSection } from '@/components/comments-section';
import { formatPublishedTime, getSocialMetaImageUrl } from '@/lib/utils';
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Clock, Eye, MessageSquare } from 'lucide-react'
import { getTirinhaBySlug, getAllTirinhasSlugs, getTirinhas } from '@/data/tirinhas'
import type { Metadata, ResolvingMetadata } from 'next'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { AdBanner } from '@/components/ad-banner'
import { AdsKeeperWidget } from '@/components/adskeeper-widget'
import { ArticleShareButton } from '@/components/article-share-button'
import { JsonLd } from '@/components/json-ld'
import { RichTextRenderer } from '@/components/rich-text-renderer'
import { insertVideoIntoContent } from '@/lib/youtube'
import { absoluteUrl, siteName, truncateDescription } from '@/lib/site'
import { db } from '@/lib/firebase'
import { doc, updateDoc, increment } from 'firebase/firestore/lite'
import { incrementDailyViews } from '@/data/analytics'

export const revalidate = 3600; // Revalidate at most every hour

export async function generateStaticParams() {
  const slugs = await getAllTirinhasSlugs();
  return slugs.map((item) => ({
    slug: item.slug,
  }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const tirinha = await getTirinhaBySlug(slug);

  if (!tirinha) {
    return {
      title: 'Tirinha não encontrada',
    }
  }

  const desc = truncateDescription(tirinha.description || 'Confira esta tirinha do Fla10.');
  const url = absoluteUrl(`/tirinhas/${tirinha.slug}`);
  const socialImageUrl = getSocialMetaImageUrl(tirinha.imageHome || tirinha.image);

  return {
    title: tirinha.title,
    description: desc,
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: tirinha.title,
      description: desc,
      url,
      images: [
        {
          url: socialImageUrl,
          secureUrl: socialImageUrl,
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: tirinha.title,
        }
      ],
      type: 'article',
      publishedTime: tirinha.publishedAt.toISOString(),
    },
    twitter: {
      card: 'summary_large_image',
      title: tirinha.title,
      description: desc,
      images: [socialImageUrl],
    },
  }
}

export default async function TirinhaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tirinha = await getTirinhaBySlug(slug)
  const latestTirinhas = await getTirinhas(4);
  const otherTirinhas = latestTirinhas.filter(t => t.slug !== slug).slice(0, 3);

  if (!tirinha) {
    notFound()
  }

  // Increment dynamic view count in Firebase asynchronously (non-blocking for SSR)
  void (async () => {
    try {
      const docRef = doc(db, 'tirinhas', tirinha.id);
      await garantirSessaoServidor();
      await updateDoc(docRef, {
        views: increment(1)
      });
    } catch (err) {
      console.error("Error incrementing tirinha views:", err);
    }
    try {
      await incrementDailyViews();
    } catch (err) {
      console.error("Error incrementing daily views:", err);
    }
  })();

  const publishDate = format(tirinha.publishedAt, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
  const pageUrl = absoluteUrl(`/tirinhas/${tirinha.slug}`);
  const description = truncateDescription(tirinha.description || 'Confira esta tirinha do Fla10.');

  return (
    <div className="w-full pt-12">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: tirinha.title,
          description: description,
          image: [tirinha.image],
          datePublished: tirinha.publishedAt.toISOString(),
          dateModified: tirinha.publishedAt.toISOString(),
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
            '@id': pageUrl,
          },
        }}
      />
      
      <div className="container mx-auto mb-8 flex justify-center">
         <AdBanner width={728} height={90} />
      </div>

      <article>
        <header className="container mx-auto mb-8 relative">
          <div className="text-right mb-2">
            <Link href="/tirinhas" className="text-sm text-primary font-bold hover:underline">
              Ver todas as tirinhas
            </Link>
          </div>
          <h1 className="font-headline text-4xl md:text-5xl font-bold leading-tight mb-4 text-center">{tirinha.title}</h1>
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground mb-6">
            <span>{publishDate}</span>
            <span>&bull;</span>
            <div className="flex items-center gap-1.5">
                <Eye className="h-4 w-4" />
                <span>{tirinha.views || 0} acessos</span>
            </div>
            <span>&bull;</span>
            <a href="#comentarios" className="flex items-center gap-1.5 hover:text-[#FF073A] transition-colors">
                <MessageSquare className="h-4 w-4" />
                <span>{tirinha.commentsCount || 0} {(tirinha.commentsCount || 0) === 1 ? 'comentário' : 'comentários'}</span>
            </a>
          </div>
          <div className="flex justify-center">
             <ArticleShareButton title={tirinha.title} slug={tirinha.slug} type="tirinhas" />
          </div>
        </header>

        {/* Formato Webtoon: 100% da largura em telas pequenas, centralizado em telas grandes */}
        <div className="w-full max-w-[800px] mx-auto mb-8 flex flex-col gap-6">
          {tirinha.image && (
            <div className="bg-white sm:shadow-2xl sm:rounded-lg overflow-hidden">
              <Image
                src={tirinha.image}
                alt={`${tirinha.title}`}
                width={1200}
                height={2400}
                className="w-full h-auto block m-0 p-0"
                data-ai-hint={tirinha.dataAiHint}
                priority
              />
            </div>
          )}
          
          {tirinha.image2 && (
            <div className="bg-white sm:shadow-2xl sm:rounded-lg overflow-hidden">
              <Image
                src={tirinha.image2}
                alt={`${tirinha.title} - Parte 2`}
                width={1200}
                height={2400}
                className="w-full h-auto block m-0 p-0"
              />
            </div>
          )}
          
          {tirinha.image3 && (
            <div className="bg-white sm:shadow-2xl sm:rounded-lg overflow-hidden">
              <Image
                src={tirinha.image3}
                alt={`${tirinha.title} - Parte 3`}
                width={1200}
                height={2400}
                className="w-full h-auto block m-0 p-0"
              />
            </div>
          )}
          
          {tirinha.image4 && (
            <div className="bg-white sm:shadow-2xl sm:rounded-lg overflow-hidden">
              <Image
                src={tirinha.image4}
                alt={`${tirinha.title} - Parte 4`}
                width={1200}
                height={2400}
                className="w-full h-auto block m-0 p-0"
              />
            </div>
          )}
        </div>

        {(tirinha.description || tirinha.videoUrl) && (
             <div className="container mx-auto mb-8 text-lg text-center text-muted-foreground max-w-3xl space-y-4">
                 <RichTextRenderer content={insertVideoIntoContent(tirinha.description || '', tirinha.videoUrl)} />
             </div>
        )}
        
        <div className="container mx-auto mt-12 pt-8 border-t flex flex-col items-center gap-6">
            <AdBanner width={728} height={90} />
            <AdsKeeperWidget widgetId="2046585" />
        </div>
      </article>

      <div className="container mx-auto max-w-4xl">
        <CommentsSection
          articleType="tirinhas"
          articleId={tirinha.id}
          articleSlug={tirinha.slug}
          articleTitle={tirinha.title}
        />
      </div>

      {otherTirinhas.length > 0 && (
        <section className="container mx-auto mt-12 pt-8 border-t pb-12">
          <h2 className="text-3xl font-headline font-bold mb-6">Mais Tirinhas</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {otherTirinhas.map((item) => (
               <Link key={item.slug} href={`/tirinhas/${item.slug}`} className="group block">
                   <div className="bg-white rounded-lg shadow-sm border border-border overflow-hidden transition-transform group-hover:-translate-y-1">
                       <Image src={item.imageHome} alt={item.title} width={400} height={300} className="w-full object-contain aspect-square bg-gray-50" />
                       <div className="p-4 text-center">
                           <h3 className="font-bold font-headline group-hover:text-primary transition-colors">{item.title}</h3>
                       </div>
                   </div>
               </Link>
            ))}
          </div>
        </section>
      )}

    </div>
  )
}
