import { NextResponse } from 'next/server';
import { doc, increment, updateDoc } from 'firebase/firestore/lite';
import { db, withTimeout } from '@/lib/firebase';
import { garantirSessaoServidor } from '@/lib/server-session';
import { incrementDailyViews } from '@/data/analytics';

const COLLECTION_BY_TYPE: Record<string, string> = {
  noticias: 'news',
  colunas: 'columns',
  reportagens: 'reportagens',
  'raio-x': 'raiox',
  tirinhas: 'tirinhas',
  'voz-torcedor': 'voz_torcedor',
  flahistoria: 'history',
  videos: 'videos',
};

const BOT_UA_RE =
  /bot|crawler|spider|slurp|mediapartners|adsbot|inspectiontool|facebookexternalhit|facebookcatalog|meta-externalagent|whatsapp|telegram|twitterbot|linkedinbot|discordbot|slackbot|applebot|bingpreview|lighthouse|headless|phantom|playwright|puppeteer|selenium|curl|wget|python|axios|node-fetch|undici|gptbot|claudebot|bytespider|petalbot|semrush|ahrefs|mj12bot/i;

export async function POST(request: Request) {
  try {
    const ua = request.headers.get('user-agent') || '';
    if (!ua || BOT_UA_RE.test(ua)) {
      return new NextResponse(null, { status: 204 });
    }

    const body = (await request.json().catch(() => null)) as {
      type?: string;
      id?: string;
    } | null;

    const type = body?.type?.trim() || '';
    const id = body?.id?.trim() || '';
    const collectionName = COLLECTION_BY_TYPE[type];

    if (!collectionName || !id || id.startsWith('static') || id.length > 128) {
      return new NextResponse(null, { status: 400 });
    }

    await garantirSessaoServidor();
    await Promise.allSettled([
      withTimeout(
        updateDoc(doc(db, collectionName, id), {
          views: increment(1),
        }),
        5000
      ),
      incrementDailyViews(),
    ]);

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error('Error in /api/track-view:', err);
    return new NextResponse(null, { status: 204 });
  }
}
