import { getDb } from '@/lib/db';
import { referrerHost } from '@/lib/links';
import { resolveAndCount } from '@/lib/repo';

export const dynamic = 'force-dynamic';

const page = (status: number, title: string, text: string) =>
  new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="robots" content="noindex"><title>${title}</title>` +
      `<body style="font-family:system-ui;display:grid;place-items:center;min-height:90vh;color:#3f3f46">` +
      `<div style="text-align:center"><h1>${title}</h1><p>${text}</p></div></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const result = resolveAndCount(getDb(), code, referrerHost(request.headers.get('referer')), new Date());
  if (result.status === 'missing') return page(404, 'Enlace no encontrado', 'Este enlace corto no existe.');
  if (result.status === 'expired') return page(410, 'Enlace caducado', 'Este enlace corto ya no está disponible.');
  // 302 + no-store so every visit reaches us and is counted.
  return new Response(null, {
    status: 302,
    headers: { location: result.url, 'cache-control': 'no-store' },
  });
}
