import { NextResponse } from 'next/server';
import { doc, increment, updateDoc } from 'firebase/firestore/lite';
import { db, withTimeout } from '@/lib/firebase';
import { garantirSessaoServidor } from '@/lib/server-session';
import {
  COLLECTION_BY_TYPE,
  isBotUserAgent,
  type TrackableContentType,
} from '@/lib/analytics-utils';

export async function POST(request: Request) {
  try {
    const ua = request.headers.get('user-agent');
    if (isBotUserAgent(ua)) {
      return new NextResponse(null, { status: 204 });
    }

    const body = (await request.json().catch(() => null)) as {
      type?: string;
      id?: string;
    } | null;

    const type = (body?.type?.trim() || '') as TrackableContentType;
    const id = body?.id?.trim() || '';
    const collectionName = COLLECTION_BY_TYPE[type];

    if (!collectionName || !id || id.startsWith('static') || id.length > 128) {
      return new NextResponse(null, { status: 400 });
    }

    await garantirSessaoServidor();
    await withTimeout(
      updateDoc(doc(db, collectionName, id), {
        views: increment(1),
      }),
      5000
    );

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error('Error in /api/track-view:', err);
    return new NextResponse(null, { status: 204 });
  }
}
