import { gunzipSync } from 'zlib';

/** The search a trade-site query link carries, as `{query}`: the gzipped, base64url-encoded last path segment. */
export function decodeTradeLink(link: string): { query: Record<string, unknown> } {
  const packed = link.slice(link.lastIndexOf('/') + 1);
  return { query: JSON.parse(gunzipSync(Buffer.from(packed, 'base64url')).toString('utf8')) };
}
