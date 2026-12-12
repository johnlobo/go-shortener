import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { oidcEnabled } from '@/lib/oidc';
import { LogoutButton } from '@/components/logout-button';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) {
    // Expired or invalid session: log in again (middleware covers the no-cookie case).
    if (oidcEnabled()) redirect('/auth/login?next=/admin');
    return (
      <main className="mx-auto max-w-md p-10 text-center">
        <h1 className="text-xl font-semibold">No autenticado</h1>
        <p className="mt-2 text-sm text-zinc-500">Configura OIDC_* o DEV_USER para entrar.</p>
      </main>
    );
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="text-2xl font-bold tracking-tight">
          Go<span className="text-indigo-600">.</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/admin" className="hover:underline">Enlaces</Link>
          <Link href="/admin/new" className="hover:underline">Nuevo</Link>
          <Link href="/admin/bookmarklet" className="hover:underline">Bookmarklet</Link>
          <span className="text-zinc-500">{user}</span>
          <LogoutButton />
        </nav>
      </header>
      {children}
    </div>
  );
}
