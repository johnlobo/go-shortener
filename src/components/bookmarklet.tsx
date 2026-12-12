'use client';

import { useEffect, useRef } from 'react';

export function Bookmarklet({ code }: { code: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  // React blocks javascript: URLs in JSX, so set it directly.
  useEffect(() => {
    ref.current?.setAttribute('href', code);
  }, [code]);
  return (
    <div className="rounded-lg bg-zinc-100 p-5 text-center dark:bg-zinc-800">
      <a ref={ref} href="#bookmarklet" draggable className="btn-primary" onClick={(e) => e.preventDefault()} title="Arrastra a la barra de marcadores">
        Acortar con Go
      </a>
    </div>
  );
}
