import { publicBaseUrl } from '@/lib/config';
import { Bookmarklet } from '@/components/bookmarklet';

export default function BookmarkletPage() {
  const target = `${publicBaseUrl()}/admin/new`;
  // Opens the authenticated app in a popup (no fetch), so Authentik handles the session.
  const code = `javascript:(()=>{window.open(${JSON.stringify(target)}+'?url='+encodeURIComponent(location.href),'go-shorten','popup,width=560,height=640')})()`;
  return (
    <main className="card max-w-xl space-y-4">
      <h1 className="text-lg font-semibold">Bookmarklet</h1>
      <p className="text-sm text-zinc-500">
        Arrastra este botón a la barra de marcadores. Al pulsarlo en cualquier página se abre Go con esa URL lista para acortar.
      </p>
      <Bookmarklet code={code} />
    </main>
  );
}
