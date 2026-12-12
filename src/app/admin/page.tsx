import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { shortUrl } from '@/lib/config';
import { getDb } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { isExpired } from '@/lib/links';
import { listLinks } from '@/lib/repo';
import { CopyButton } from '@/components/copy-button';

export default async function AdminHome() {
  const owner = await currentUser();
  if (!owner) return null; // the layout shows the unauthenticated message
  const links = listLinks(getDb(), owner);
  const now = new Date();

  return (
    <main>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Mis enlaces ({links.length})</h1>
        <Link href="/admin/new" className="btn-primary">Nuevo enlace</Link>
      </div>
      {links.length === 0 ? (
        <p className="card text-sm text-zinc-500">Aún no tienes enlaces. Crea uno o usa el bookmarklet.</p>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="text-left text-zinc-500">
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="p-3">Enlace corto</th>
                <th className="p-3">Destino</th>
                <th className="p-3 text-right">Clics</th>
                <th className="p-3">Caduca</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {links.map((l) => (
                <tr key={l.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                  <td className="p-3 font-mono">
                    <Link href={`/admin/links/${l.id}`} className="text-indigo-600 hover:underline">/{l.code}</Link>
                  </td>
                  <td className="max-w-xs truncate p-3" title={l.url}>{l.url}</td>
                  <td className="p-3 text-right tabular-nums">{l.clicks}</td>
                  <td className="p-3 whitespace-nowrap">
                    {isExpired(l.expires_at, now) ? <span className="text-red-600">Caducado</span> : formatDate(l.expires_at)}
                  </td>
                  <td className="p-3 text-right"><CopyButton text={shortUrl(l.code)} className="btn-secondary px-2 py-1" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
