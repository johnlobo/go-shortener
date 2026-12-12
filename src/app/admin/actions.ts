'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { publicHost } from '@/lib/config';
import { getDb } from '@/lib/db';
import { parseExpiry, validateAlias, validateUrl } from '@/lib/links';
import { createLink, deleteLink, getLink, updateLink } from '@/lib/repo';

export type FormState = { error?: string };

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

export async function createLinkAction(_prev: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser();
  const now = new Date();
  const url = validateUrl(field(form, 'url'), publicHost());
  if (!url.ok) return { error: url.error };
  const aliasInput = field(form, 'alias').trim();
  let alias: string | null = null;
  if (aliasInput) {
    const a = validateAlias(aliasInput);
    if (!a.ok) return { error: a.error };
    alias = a.value;
  }
  const expiry = parseExpiry(field(form, 'expiresAt'), now);
  if (!expiry.ok) return { error: expiry.error };
  const created = createLink(getDb(), { owner, url: url.value, alias, expiresAt: expiry.value }, now);
  if (!created.ok) return { error: created.error };
  revalidatePath('/admin');
  redirect(`/admin/links/${created.value.id}?created=1`);
}

export async function updateLinkAction(_prev: FormState, form: FormData): Promise<FormState> {
  const owner = await requireUser();
  const now = new Date();
  const id = Number(field(form, 'id'));
  const existing = getLink(getDb(), owner, id);
  if (!existing) return { error: 'Enlace no encontrado.' };
  const url = validateUrl(field(form, 'url'), publicHost());
  if (!url.ok) return { error: url.error };
  const codeInput = field(form, 'code').trim().toLowerCase();
  let code = existing.code;
  if (codeInput !== existing.code) {
    const a = validateAlias(codeInput);
    if (!a.ok) return { error: a.error };
    code = a.value;
  }
  // Keeping an already-past expiry unchanged is allowed; a new one must be future.
  const expiryInput = field(form, 'expiresAt');
  const unchanged = expiryInput && existing.expires_at && new Date(expiryInput).getTime() === new Date(existing.expires_at).getTime();
  const expiry = parseExpiry(expiryInput, now, !unchanged);
  if (!expiry.ok) return { error: expiry.error };
  const updated = updateLink(getDb(), owner, id, { url: url.value, code, expiresAt: expiry.value }, now);
  if (!updated.ok) return { error: updated.error };
  revalidatePath('/admin');
  redirect(`/admin/links/${id}?saved=1`);
}

export async function deleteLinkAction(form: FormData): Promise<void> {
  const owner = await requireUser();
  deleteLink(getDb(), owner, Number(field(form, 'id')));
  revalidatePath('/admin');
  redirect('/admin');
}
