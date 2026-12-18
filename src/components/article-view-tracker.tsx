'use client';

import { useEffect } from 'react';
import { trackArticleView } from '@/app/actions/analytics';
import type { TrackableContentType } from '@/lib/analytics-utils';

interface ArticleViewTrackerProps {
  type: TrackableContentType;
  id: string;
}

/**
 * Registra a visualização apenas em navegadores reais (ignorando robôs/crawlers)
 * via Server Action (evita bloqueio por AdBlockers) e evita duplicidade na mesma sessão.
 */
export function ArticleViewTracker({ type, id }: ArticleViewTrackerProps) {
  useEffect(() => {
    if (!id || id.startsWith('static')) return;
    if (typeof navigator !== 'undefined' && navigator.webdriver) return;

    const storageKey = `fla10_viewed:${type}:${id}`;
    try {
      if (sessionStorage.getItem(storageKey)) return;
      sessionStorage.setItem(storageKey, '1');
    } catch {
      // sessionStorage pode estar bloqueado em modo privado restrito; segue normalmente
    }

    trackArticleView(type, id).catch(() => {});
  }, [type, id]);

  return null;
}
