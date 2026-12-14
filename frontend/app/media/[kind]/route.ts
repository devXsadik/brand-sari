import { renderers } from '@/lib/media-svg';

export const runtime = 'nodejs';

/** GET /media/<kind>?... → generated SVG (see lib/media-svg.ts). */
export function GET(req: Request, { params }: { params: { kind: string } }) {
  const render = renderers[params.kind];
  if (!render) return new Response('Unknown media kind', { status: 404 });

  const query = Object.fromEntries(new URL(req.url).searchParams);
  return new Response(render(query), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
