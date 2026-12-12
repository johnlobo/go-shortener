import QRCode from 'qrcode';
import { currentUser } from '@/lib/auth';
import { shortUrl } from '@/lib/config';
import { getDb } from '@/lib/db';
import { getLink } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const owner = await currentUser();
  if (!owner) return new Response('No autenticado', { status: 401 });
  const { id } = await params;
  const link = getLink(getDb(), owner, Number(id));
  if (!link) return new Response('No encontrado', { status: 404 });
  const png = await QRCode.toBuffer(shortUrl(link.code), { type: 'png', margin: 2, width: 512 });
  return new Response(new Uint8Array(png), {
    headers: {
      'content-type': 'image/png',
      'content-disposition': `attachment; filename="go-${link.code}.png"`,
      'cache-control': 'private, no-store',
    },
  });
}
