import { getSocialMetaImageUrl } from '@/lib/utils';
import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getGalleryItemById } from '@/data/gallery';
import { ArticleViewTracker } from '@/components/article-view-tracker';
import { Eye, ArrowLeft } from 'lucide-react';
import { ShareButton } from '@/components/share-button';
import { absoluteUrl } from '@/lib/site';
import { AdBanner } from '@/components/ad-banner';
import { AdsKeeperWidget } from '@/components/adskeeper-widget';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const item = await getGalleryItemById(resolvedParams.id);
  
  if (!item) {
    return {
      title: 'Imagem não encontrada | FLA10 News',
    };
  }

  

  const socialImageUrl = getSocialMetaImageUrl(item.imageUrl);

  return {
    title: `${item.title.substring(0, 50)}... | Galeria FLA10 News`,
    description: item.legenda || item.title,
    openGraph: {
      title: `${item.title.substring(0, 50)}... | Galeria FLA10 News`,
      description: item.legenda || item.title,
      url: absoluteUrl(`/galeria/${item.id}`),
      images: [
        {
          url: socialImageUrl,
          secureUrl: socialImageUrl,
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: item.title,
        }
      ],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${item.title.substring(0, 50)}... | Galeria FLA10 News`,
      description: item.legenda || item.title,
      images: [socialImageUrl],
    },
  };
}

export default async function GalleryItemPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const item = await getGalleryItemById(resolvedParams.id);

  if (!item) {
    notFound();
  }

  // A visualização é contabilizada no cliente via <ArticleViewTracker /> para ignorar robôs/crawlers.

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <ArticleViewTracker type="galeria" id={item.id} />
      <div className="mb-8 flex justify-center">
         <AdBanner width={728} height={90} />
      </div>
      <div className="mb-6">
        <Link href="/galeria" className="inline-flex items-center text-primary hover:underline font-medium">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar para a Galeria
        </Link>
      </div>
      
      <div className="bg-card rounded-xl overflow-hidden shadow-xl border border-border flex flex-col lg:flex-row">
        <div className="relative flex-1 flex justify-center items-center bg-black/5 overflow-hidden">
          <Image 
            src={item.imageUrl} 
            alt={item.title} 
            width={1200} 
            height={800} 
            className="w-full h-auto max-h-[80vh] object-contain" 
            priority
          />
        </div>
        
        <div className="p-6 lg:p-8 lg:w-[400px] shrink-0 border-t lg:border-t-0 lg:border-l border-border bg-card/50 flex flex-col">
          <div className="flex-1 space-y-6">
            <div>
              <h1 className="text-2xl lg:text-3xl font-headline font-bold mb-4">{item.title}</h1>
              
              <div className="flex flex-col gap-2 text-sm text-muted-foreground mb-6">
                {item.artist && <span className="font-medium text-foreground">Por {item.artist}</span>}
                <span>{new Date(item.date).toLocaleDateString('pt-BR')}</span>
                <span className="flex items-center gap-1.5"><Eye className="h-4 w-4" /> {item.views || 0} visualizações</span>
              </div>
            </div>

            {item.legenda && (
              <div className="prose prose-sm dark:prose-invert">
                <p className="text-base leading-relaxed text-muted-foreground" dangerouslySetInnerHTML={{ __html: item.legenda }}></p>
              </div>
            )}
            
            {item.texto && (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <div className="text-base leading-relaxed text-foreground whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: item.texto }} />
              </div>
            )}
          </div>
          
          <div className="pt-8 mt-auto shrink-0 border-t border-border/50">
             <div className="flex items-center gap-3">
               <span className="text-sm font-medium">Compartilhar:</span>
               <div className="relative w-8 h-8">
                 <ShareButton title={item.title} slug={item.id} type="galeria" />
               </div>
             </div>
          </div>
        </div>
      </div>

      <div className="mt-12 pt-8 border-t flex flex-col items-center gap-6">
          <AdBanner width={728} height={90} />
          <AdsKeeperWidget widgetId="2046585" />
      </div>
    </div>
  );
}
