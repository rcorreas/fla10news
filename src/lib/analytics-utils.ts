export const COLLECTION_BY_TYPE = {
  noticias: 'news',
  colunas: 'columns',
  reportagens: 'reportagens',
  'raio-x': 'raiox',
  tirinhas: 'tirinhas',
  'voz-torcedor': 'voz_torcedor',
  flahistoria: 'history',
  videos: 'videos',
  galeria: 'gallery',
} as const;

export type TrackableContentType = keyof typeof COLLECTION_BY_TYPE;

const BOT_UA_RE =
  /bot|crawler|spider|slurp|mediapartners|adsbot|inspectiontool|facebookexternalhit|facebookcatalog|meta-externalagent|whatsapp|telegram|twitterbot|linkedinbot|discordbot|slackbot|applebot|bingpreview|lighthouse|headless|phantom|playwright|puppeteer|selenium|curl|wget|python|axios|node-fetch|undici|gptbot|claudebot|bytespider|petalbot|semrush|ahrefs|mj12bot/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return true;
  return BOT_UA_RE.test(ua);
}
