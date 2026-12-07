'use client';

import { useEffect } from 'react';

interface ArticleViewTrackerProps {
  type:
    | 'noticias'
    | 'colunas'
    | 'reportagens'
    | 'raio-x'
    | 'tirinhas'
    | 'voz-torcedor'
    | 'flahistoria'
    | 'videos';
  id: string;
}

/**
 * Registra a visualização apenas em navegadores reais (ignorando robôs/crawlers)
 * e evita duplicidade na mesma sessão do navegador.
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

    const payload = JSON.stringify({ type, id });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/track-view', blob);
    } else {
      fetch('/api/track-view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  }, [type, id]);

  return null;
}
