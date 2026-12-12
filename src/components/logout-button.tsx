'use client';

import { useRef } from 'react';

export function LogoutButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="hover:underline" onClick={() => dialog.current?.showModal()}>
        Salir
      </button>
      <dialog
        ref={dialog}
        className="rounded-lg border border-zinc-200 bg-white p-6 text-zinc-900 shadow-xl backdrop:bg-black/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <h2 className="text-lg font-semibold">¿Cerrar sesión?</h2>
        <p className="mt-2 text-sm text-zinc-500">Se cerrará tu sesión en Go y en Authentik.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()} autoFocus>
            Cancelar
          </button>
          {/* POST: ends Go's session, then Authentik's, and comes back to the login. */}
          <form action="/auth/logout" method="post">
            <button className="btn-danger">Cerrar sesión</button>
          </form>
        </div>
      </dialog>
    </>
  );
}
