import Link from 'next/link';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) {
    return (
      <main className="mx-auto max-w-md p-10 text-center">
        <h1 className="text-xl font-semibold">No autenticado</h1>
        <p className="mt-2 text-sm text-zinc-500">Accede a través del dominio público de Go para iniciar sesión.</p>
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
          <a href="/outpost.goauthentik.io/sign_out" className="hover:underline">Salir</a>
        </nav>
      </header>
      {children}
    </div>
  );
}
