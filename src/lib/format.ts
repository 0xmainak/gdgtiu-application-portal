const DAY_MS = 24 * 60 * 60 * 1000;

export function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Human-friendly time left before an application closes. */
export function deadlineLabel(endAt: string | Date) {
  const ms = new Date(endAt).getTime() - Date.now();
  if (ms <= 0) return { label: 'Closed', urgent: true };
  const days = Math.floor(ms / DAY_MS);
  if (days === 0) {
    const hours = Math.max(1, Math.floor(ms / (60 * 60 * 1000)));
    return { label: `Closes in ${hours}h`, urgent: true };
  }
  if (days === 1) return { label: 'Closes tomorrow', urgent: true };
  return { label: `${days} days left`, urgent: days <= 3 };
}
