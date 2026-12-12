import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { updateLinkAction } from '../../actions';
import { currentUser } from '@/lib/auth';
import { publicBaseUrl, shortUrl } from '@/lib/config';
import { getDb } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { isExpired } from '@/lib/links';
import { getLink, linkStats } from '@/lib/repo';
import { CopyButton } from '@/components/copy-button';
import { DeleteButton } from '@/components/delete-button';
import { LinkForm } from '@/components/link-form';

export default async function LinkDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string }>;
}) {
  const owner = await currentUser();
  if (!owner) return null; // the layout shows the unauthenticated message
  const { id } = await params;
  const flags = await searchParams;
  const link = getLink(getDb(), owner, Number(id));
  if (!link) notFound();

  const now = new Date();
  const short = shortUrl(link.code);
  const qrSvg = await QRCode.toString(short, { type: 'svg', margin: 1, width: 192 });
  const stats = linkStats(getDb(), link.id, now);
  const max = Math.max(1, ...stats.daily.map((d) => d.clicks));
  const last30 = stats.daily.reduce((a, d) => a + d.clicks, 0);

  return (
    <main className="space-y-6">
      {flags.created && <p className="rounded-md bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">Enlace creado.</p>}
      {flags.saved && <p className="rounded-md bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">Cambios guardados.</p>}

      <section className="card flex flex-col gap-6 sm:flex-row">
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <a href={short} className="font-mono text-xl text-indigo-600 hover:underline" target="_blank" rel="noreferrer">{short}</a>
            <CopyButton text={short} />
          </div>
          <p className="break-all text-sm text-zinc-500">→ {link.url}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-zinc-500">Clics totales</dt><dd className="tabular-nums">{link.clicks}</dd>
            <dt className="text-zinc-500">Últimos 30 días</dt><dd className="tabular-nums">{last30}</dd>
            <dt className="text-zinc-500">Último clic</dt><dd>{formatDate(link.last_clicked_at)}</dd>
            <dt className="text-zinc-500">Creado</dt><dd>{formatDate(link.created_at)}</dd>
            <dt className="text-zinc-500">Caduca</dt>
            <dd>{isExpired(link.expires_at, now) ? <span className="text-red-600">Caducado ({formatDate(link.expires_at)})</span> : formatDate(link.expires_at)}</dd>
          </dl>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="rounded bg-white p-1" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <a className="text-sm text-indigo-600 hover:underline" href={`/admin/links/${link.id}/qr`} download>Descargar PNG</a>
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Clics por día (30 días)</h2>
        <div className="flex h-32 items-end gap-1" aria-label="Clics por día">
          {stats.daily.map((d) => (
            <div key={d.day} className="flex-1 rounded-t bg-indigo-500/80" style={{ height: `${(d.clicks / max) * 100}%`, minHeight: d.clicks ? 2 : 0 }} title={`${d.day}: ${d.clicks}`} />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-zinc-500"><span>{stats.daily[0].day}</span><span>{stats.daily.at(-1)!.day}</span></div>
        <h2 className="mb-2 mt-5 font-semibold">Principales orígenes</h2>
        {stats.referrers.length === 0 ? (
          <p className="text-sm text-zinc-500">Sin clics todavía.</p>
        ) : (
          <ul className="text-sm">
            {stats.referrers.map((r) => (
              <li key={r.host} className="flex justify-between border-b border-zinc-100 py-1 last:border-0 dark:border-zinc-800">
                <span>{r.host}</span><span className="tabular-nums">{r.clicks}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card max-w-xl">
        <h2 className="mb-4 font-semibold">Editar</h2>
        <LinkForm
          action={updateLinkAction}
          baseUrl={publicBaseUrl()}
          submitLabel="Guardar"
          codeRequired
          initial={{ id: link.id, url: link.url, code: link.code, expiresAt: link.expires_at }}
        />
        <div className="mt-6 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <DeleteButton id={link.id} code={link.code} />
        </div>
      </section>
    </main>
  );
}
