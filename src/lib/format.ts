const fmt = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short', timeZone: process.env.TZ || 'Europe/Madrid' });

export const formatDate = (iso: string | null) => (iso ? fmt.format(new Date(iso)) : '—');
