'use client';

import { deleteLinkAction } from '@/app/admin/actions';

export function DeleteButton({ id, code }: { id: number; code: string }) {
  return (
    <form
      action={deleteLinkAction}
      onSubmit={(e) => {
        if (!confirm(`¿Eliminar /${code} y sus estadísticas?`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn-danger">Eliminar</button>
    </form>
  );
}
