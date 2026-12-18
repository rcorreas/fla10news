"use server";

import { headers } from "next/headers";
import { doc, increment, updateDoc } from "firebase/firestore/lite";
import { incrementDailyViews } from "@/data/analytics";
import { db, withTimeout } from "@/lib/firebase";
import { garantirSessaoServidor } from "@/lib/server-session";
import {
  COLLECTION_BY_TYPE,
  isBotUserAgent,
  type TrackableContentType,
} from "@/lib/analytics-utils";

export async function trackPageView(): Promise<void> {
  try {
    const reqHeaders = await headers();
    const ua = reqHeaders.get("user-agent");
    if (isBotUserAgent(ua)) {
      return;
    }
    await incrementDailyViews();
  } catch (err) {
    console.error("Error in trackPageView:", err);
  }
}

export async function trackArticleView(
  type: TrackableContentType,
  id: string
): Promise<void> {
  try {
    const reqHeaders = await headers();
    const ua = reqHeaders.get("user-agent");
    if (isBotUserAgent(ua)) {
      return;
    }

    const cleanId = id?.trim() || "";
    const collectionName = COLLECTION_BY_TYPE[type];
    if (!collectionName || !cleanId || cleanId.startsWith("static") || cleanId.length > 128) {
      return;
    }

    await garantirSessaoServidor();
    await withTimeout(
      updateDoc(doc(db, collectionName, cleanId), {
        views: increment(1),
      }),
      5000
    );
  } catch (err) {
    console.error("Error in trackArticleView:", err);
  }
}
