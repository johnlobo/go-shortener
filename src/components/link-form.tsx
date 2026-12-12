'use client';

import { useActionState, useState } from 'react';
import type { FormState } from '@/app/admin/actions';

type Props = {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  baseUrl: string;
  submitLabel: string;
  initial?: { id?: number; url?: string; code?: string; expiresAt?: string | null };
  codeRequired?: boolean;
};

// datetime-local works in the browser's time zone; convert to and from ISO here.
function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function LinkForm({ action, baseUrl, submitLabel, initial = {}, codeRequired = false }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [local, setLocal] = useState(toLocalInput(initial.expiresAt));
  const iso = local ? new Date(local).toISOString() : '';
  // Keep the exact stored value when the user did not touch the field.
  const expiresAt = initial.expiresAt && local === toLocalInput(initial.expiresAt) ? initial.expiresAt : iso;

  return (
    <form action={formAction} className="space-y-4">
      {initial.id !== undefined && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="expiresAt" value={expiresAt} />
      <div>
        <label className="label" htmlFor="url">URL de destino</label>
        <input className="input" id="url" name="url" type="url" required defaultValue={initial.url} placeholder="https://…" autoFocus={!initial.url} />
      </div>
      <div>
        <label className="label" htmlFor="code">{codeRequired ? 'Código' : 'Alias (opcional)'}</label>
        <div className="flex items-center gap-1">
          <span className="whitespace-nowrap text-sm text-zinc-500">{baseUrl}/</span>
          <input className="input" id="code" name={codeRequired ? 'code' : 'alias'} required={codeRequired} defaultValue={initial.code} placeholder={codeRequired ? '' : 'aleatorio'} pattern="[A-Za-z0-9][A-Za-z0-9\-]{1,48}[A-Za-z0-9]" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="expires">Caducidad (opcional)</label>
        <div className="flex gap-2">
          <input className="input" id="expires" type="datetime-local" value={local} onChange={(e) => setLocal(e.target.value)} />
          {local && <button type="button" className="btn-secondary" onClick={() => setLocal('')}>Sin caducidad</button>}
        </div>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? 'Guardando…' : submitLabel}</button>
    </form>
  );
}
