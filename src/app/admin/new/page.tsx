import { createLinkAction } from '../actions';
import { publicBaseUrl } from '@/lib/config';
import { LinkForm } from '@/components/link-form';

// Target of the bookmarklet: /admin/new?url=<current page>
export default async function NewLink({ searchParams }: { searchParams: Promise<{ url?: string }> }) {
  const { url } = await searchParams;
  return (
    <main className="card max-w-xl">
      <h1 className="mb-4 text-lg font-semibold">Acortar enlace</h1>
      <LinkForm action={createLinkAction} baseUrl={publicBaseUrl()} submitLabel="Acortar" initial={{ url: typeof url === 'string' ? url : '' }} />
    </main>
  );
}
